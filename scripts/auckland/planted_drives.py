"""Evaluate obstruction and ground cover on the inferred vehicle strip."""

from pathlib import Path
from argparse import ArgumentParser
from collections import Counter
import json
import sys
import numpy as np
import rasterio as rio
from replacement_sites import tiles, photo


def grid(edge, end, origin, step):
    x, z, nx, nz, w = edge
    u, v = end
    dx, dz = u - x, v - z
    n = np.hypot(dx, dz)
    tx, tz = dx / n, dz / n
    start = np.array([x, z]) - origin
    finish = np.array(end) - origin
    a, b = np.floor((np.minimum(start, finish) - 6) / step).astype(int)
    c, d = np.ceil((np.maximum(start, finish) + 6) / step).astype(int)
    if min(a, b) < 0 or max(c, d) > 1200 / step:
        return
    j, i = np.mgrid[b:d, a:c].reshape(2, -1)
    X, Z = (i + 0.5) * step - start[0], (j + 0.5) * step - start[1]
    reserve = (i + 3 * j) % 5 == 4
    return i, j, reserve, X * nz - Z * nx, X * nx + Z * nz, X * tz - Z * tx, X * tx + Z * tz


def span(u, v, h, ok, w):
    # Require occupied cells across the full width of an approach.
    # Count the largest remaining gap, then repeat with any single
    # occupied cell dropped to reduce reliance on one object.
    radius = w * 0.5
    used = ok & (abs(u) < radius + 0.29) & (v > 1.31) & (v < 4.95)
    mid = used & (h > 0.52) & (h < 2.19)
    if mid.sum() < 2:
        return
    s, t, b = u[used], v[used], h[used]
    best = None
    for slope in [-0.39, 0, 0.39]:
        depth = t - slope * s
        for centre in np.arange(1.94, 4.41, 0.25):
            group = abs(depth - centre) < 1.15
            occ = group & (b > 0.52) & (b < 2.19)
            if occ.sum() < 2:
                continue
            xx = np.sort(s[occ].clip(-radius, radius))
            edges = np.r_[-radius, xx, radius]
            gap = np.diff(edges).max()
            pair = (edges[2:] - edges[:-2]).max()
            count = occ.sum()
            cover = np.sum(group & (b > 2.18))
            low = np.sum(occ & (b < 1.59))
            cost = gap + 0.23 * pair + 0.11 * cover - 0.02 * low - 0.01 * count
            if best is None or cost < best[0]:
                best = [cost, gap, pair, count, low, cover, centre, slope]
    return best[1:] if best is not None else None


def measure(q, origin, dem, dsm, rgb):
    edge = q['edge']
    x, z, nx, nz, w = edge
    # Signed or lane-aligned control openings use a fixed eight metre
    # section normal to the wall. Never register such a control.
    end = q['drive'][:2] if 'drive' in q else [x + 8 * nx, z + 8 * nz]
    run = np.hypot(end[0] - x, end[1] - z)
    points = grid(edge, end, origin, 1)
    if points is None:
        return
    i, j, reserve, u, v, s, t = points
    height = dsm[j, i] - dem[j, i]
    inside = (abs(u) < w * 0.5 - 0.13) & (v < -0.89) & (v > -4.3)
    outside = (abs(u) < w * 0.5 + 0.3) & (v > 1.31) & (v < 4.95)
    good = (dem[j, i] > -10) & (dsm[j, i] > -10)
    if not good[inside | outside].all():
        return
    # The same reserve rule applies separately on the 1 m and 60 cm grids.
    roof = inside & ~reserve
    if roof.sum() < 4:
        return
    upper = dsm[j, i] > q['floor'] * 0.1 + 1.83
    outer = outside & ~reserve
    low = (height > 0.52) & (height < 2.19)
    barrier = span(u, v, height, ~reserve, w)
    if not barrier:
        barrier = [w, w, 0, 0, 0, 3, 0]
    check = outside & reserve & (abs(v - barrier[6] * u - barrier[5]) < 1.15)
    laser = [
        roof.sum(),
        upper[roof].mean(),
        outer.sum(),
        low[outer].sum(),
        ((height < 0.32) & outer).sum(),
        (outer & (height > 2.19)).sum(),
    ]
    withheld = [
        (inside & reserve).sum(),
        (inside & reserve & upper).sum(),
        check.sum(),
        (check & low).sum(),
        (check & (height > 0.52)).sum(),
    ]
    px = grid(edge, end, origin, 0.6)
    if px is None:
        return
    i, j, reserve, u, v, s, t = px
    R, G, B = rgb[j + 1, i + 1].astype(float).T
    light = 0.24 * R + 0.63 * G + 0.13 * B
    # An isolated patch of shadow or a dark vehicle has little
    # positive excess green. Inspect the shoulders separately.
    natural = (
        ((G - R > 3) & (G - B > 5))
        | ((G - B > 13) & (G - R > -4))
        | ((G - B > 24) & (G - R > -9))
    )
    hard = ~natural & (np.ptp(np.array([R, G, B]), axis=0) < 24) & (light > 47) & (light < 232)
    ex = (2 * G - R - B) / (light + 1)
    fit = ~reserve
    aperture = (abs(u) < w * 0.5 - 0.08) & (v > 1.18) & (v < 4.95)
    runmask = (abs(s) < w * 0.5 - 0.16) & (t > 1.18) & (t < run - 1.21)
    shoulder = (abs(u) > w * 0.5) & (abs(u) < w * 0.5 + 1.06) & (v > 1.18) & (v < 4.95) & fit
    far = (t > 3.8) & runmask & fit
    near = aperture & fit
    centre = near & (abs(u) < 0.85)
    strip = runmask & fit
    if min(near.sum(), strip.sum()) < 12 or min(shoulder.sum(), centre.sum()) < 5:
        return
    if np.any(light[near | strip] < 2):
        return
    palette = [
        near.sum(),
        natural[near].mean(),
        hard[near].mean(),
        np.quantile(ex[near], 0.25),
        np.median(ex[centre]),
        natural[shoulder].mean(),
        np.median(light[near]),
        strip.sum(),
        natural[strip].mean(),
        hard[strip].mean(),
        natural[far].mean() if far.any() else -1,
        hard[far].mean() if far.any() else -1,
    ]
    imagecheck = reserve & (runmask | aperture)
    withheld.extend([imagecheck.sum(), (imagecheck & natural).sum(), (imagecheck & hard).sum()])
    return {
        k: [round(float(x), 3) for x in a]
        for k, a in [('roof', laser), ('span', barrier), ('rgb', palette), ('held', withheld)]
    }


def supports(q, s):
    # Keep near-ground obstacles with width support, a standing roof
    # behind the opening and green cover along the inferred strip.
    n, upper, _, _, _, higher = s['roof']
    gap, pair, count, low, cover = s['span'][:5]
    _, green, hard, p25, median, edge, light, _, strip, concrete, outer, near = s['rgb']
    return (
        upper >= 0.8
        and n >= 5
        and gap < 1.53
        and pair < 2.38
        and count >= (5 if q['edge'][4] > 4 else 3)
        and low >= 2
        and cover <= 1
        and higher <= 3
        and green > 0.84
        and hard <= 0.11
        and p25 > 0.1
        and median > 0.145
        and edge > 0.53
        and light > 31
        and strip > 0.78
        and concrete <= 0.17
        and outer > 0.64
        and near <= 0.29
        and not q.get('hint')
    )


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument('rows', type=Path)
    p.add_argument('survey', type=Path)
    args = p.parse_args()
    sources = tiles(args.survey)
    total = Counter()
    candidates = []
    for key, rows in map(json.loads, args.rows.open()):
        if key not in sources:
            continue
        origin = np.array(key.split('_'), int) * 1200

        def griddata(layer):
            with rio.open(args.survey / layer / sources[key]) as src:
                assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
                x = origin[0] + 1756000 - src.bounds.left
                z = origin[1] + src.bounds.top - 5919600
                return src.read(1, window=rio.windows.Window(x, z, 1200, 1200))

        dem = griddata('dem')
        dsm = griddata('dsm')
        rgb = photo(key)
        if rgb is None:
            continue
        for q in rows:
            reading = measure(q, origin, dem, dsm, rgb)
            if reading is None:
                continue
            group = q.get('control', 'candidate')
            total[group] += 1
            if supports(q, reading):
                total[group + 'Supports'] += 1
                if 'control' not in q:
                    candidates.append(dict(key=key, q=q, evidence=reading))
    print(total, file=sys.stderr)
    print(json.dumps(candidates, separators=(',', ':')))


if __name__ == '__main__':
    main()
