"""Classified echoes and the 60 cm orthophoto in shutter coordinates.

Read only the local Auckland survey cache. The classifier never uses a
reserved laser square, photo cell, house ID or neighbourhood.
"""

from argparse import ArgumentParser
from pathlib import Path
from garage_chips import key_at
from replacement_sites import photo
import json
import laspy
import numpy as np
import rasterio as rio
from scipy.spatial import cKDTree


def cloud(path, targets):
    # Coarse 1m rectangle masks retain points needed for all fits,
    # then query each complete neighbourhood separately.
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
        org = reader.header.mins
        xmax, ymax, _ = reader.header.maxs
        i, j = round(org[0]) - 1756000, 5919600 - round(ymax)
        size = (round(ymax - org[1]) + 2, round(xmax - org[0]) + 2)
        centre = np.array([q['edge'][:2] for q in targets])
        centres = centre - [i, j]
        grid = np.zeros(size, bool)
        for a, b in centres.astype(int):
            grid[b - 8 : b + 9, a - 8 : a + 9] = 1
        parts = []
        for entry in reader.chunk_iterator(200000):
            X = np.asarray(entry.x) - 1756000
            Z = 5919600 - np.asarray(entry.y)
            use = grid[(Z - j).astype(int), (X - i).astype(int)]
            if not use.any():
                continue
            Y = np.asarray(entry.z)[use]
            codes = np.asarray(entry.classification)[use]
            parts.append(np.column_stack([X[use], Z[use], Y, codes]))
    if not parts:
        return
    data = np.vstack(parts)
    table = cKDTree(data[:, :2])
    for q, c in zip(targets, centre):
        ids = table.query_ball_point(c, 7.9)
        if len(ids) < 60:
            continue
        sub = data[ids]
        x, z, nx, nz, w = q['edge'][:5]
        dx, dz = sub[:, 0] - x, sub[:, 1] - z
        sub[:, 0], sub[:, 1] = dx * nz - dz * nx, dx * nx + dz * nz
        yield q, sub


def get_dem(source, origin):
    x, z = origin
    name = key_at(x, z)
    f = Path(source) / 'dem' / (name + '.tiff')
    if not f.exists():
        return
    with rio.open(f) as ds:
        l, t = ds.bounds.left - 1756000, 5919600 - ds.bounds.top
        return ds.read(1, window=rio.windows.Window(x - l, z - t, 1200, 1200))


def photo_section(q, rgb):
    x, z, nx, nz, w = q['edge'][:5]
    origin = np.array(q['key'].split('_'), int) * 1200
    x, z = x - origin[0], z - origin[1]
    # The packed image has one pixel of overlap on each edge.
    j, i = np.mgrid[
        int(z / 0.6) - 14 : int(z / 0.6) + 15, int(x / 0.6) - 14 : int(x / 0.6) + 15
    ].reshape(2, -1)
    X, Z = (i + 0.5) * 0.6 - x, (j + 0.5) * 0.6 - z
    a, b = X * nz - Z * nx, X * nx + Z * nz
    mask = (abs(a) < w * 0.5 - 0.07) & (b > 1.02) & (b < 4.98)
    side = (abs(a) > w * 0.5 - 0.01) & (abs(a) < w * 0.5 + 0.97) & (b > 1.02) & (b < 4.98)
    R, G, B = rgb[j + 1, i + 1].astype(float).T
    light = 0.24 * R + 0.63 * G + 0.13 * B
    ex = (2 * G - R - B) / (1 + light)
    natural = (
        ((G - R > 3) & (G - B > 5)) | ((G - B > 13) & (G - R > -4)) | ((G - B > 24) & (G - R > -9))
    )
    hard = ~natural & (np.ptp(np.array([R, G, B]), axis=0) < 24) & (light > 47) & (light < 232)
    reserve = (i + 3 * j) % 5 == 4
    fit = mask & ~reserve
    near = fit & (b < 2.73)
    central = fit & (abs(a) < 0.71)
    along = side & ~reserve
    alt = mask & reserve
    if (
        fit.sum() < 12
        or near.sum() < 4
        or central.sum() < 4
        or along.sum() < 5
        or np.any(light[fit] < 2)
    ):
        return
    return [
        int(fit.sum()),
        natural[fit].mean(),
        hard[fit].mean(),
        np.median(ex[central]),
        np.quantile(ex[fit], 0.25),
        np.median(light[fit]),
        natural[near].mean(),
        natural[along].mean(),
        hard[near].mean(),
        int(alt.sum()),
        int(natural[alt].sum()),
        int(hard[alt].sum()),
    ]


def barrier(u, v, veg, width):
    # Width of the widest gap between low vegetation hits. Include
    # both edges of the proposed aperture. Favour repeated low returns
    # across a transverse band, avoiding tall overhead crowns.
    radius = 0.5 * width
    a = u[veg].clip(-radius, radius)
    b = v[veg]
    if not len(a):
        return [width, 0, 0, 0, 0, 0, 0]
    order = np.argsort(a)
    a = a[order]
    b = b[order]
    best = None
    for slope in [-0.45, 0, 0.45]:
        D = b - slope * a
        for centre in np.arange(1.65, 3.91, 0.25):
            keep = abs(D - centre) <= 0.91
            cut = a[keep]
            if not len(cut):
                continue
            # An isolated high hit in a longer gap is unreliable.
            # Count two separated samples in all plausible car paths.
            edges = np.r_[-radius, cut, radius]
            gap = np.diff(edges).max()
            pair = (edges[2:] - edges[:-2]).max()
            cost = gap + 0.45 * pair - 0.003 * min(len(cut), 36)
            if best is None or cost < best[0]:
                best = [cost, gap, pair, len(cut), centre, slope, min(cut), max(cut)]
    return best[1:] if best else [width, width, 0, 0, 0, 0, 0]


def controls(q, points, ground, rgb):
    x, z, nx, nz, w = q['edge'][:5]
    u, v, h, k = points.T
    origin = np.array(q['key'].split('_'), int) * 1200
    x, z = x - origin[0], z - origin[1]
    ix = np.floor(x + nz * u + nx * v).astype(int)
    iz = np.floor(z - nx * u + nz * v).astype(int)
    good = (k != 7) & (k != 18) & (ground[iz, ix] > -10)
    height = h - ground[iz, ix]
    # Disjoint half-metre squares. Keep every echo from the same
    # ground cell together rather than sampling individual returns.
    i = np.floor(2 * (x + nz * u + nx * v)).astype(int)
    j = np.floor(2 * (z - nx * u + nz * v)).astype(int)
    reserve = (i + 3 * j) % 5 == 4
    roof = (abs(u) < w * 0.5 - 0.13) & (v < -0.9) & (v > -2.85) & good
    top = (h > q['floor'] * 0.1 + 1.77) & (k == 6)
    served = (abs(u) < w * 0.5 - 0.08) & (v > 1.08) & (v < 4.5) & good
    space = (abs(u) < w * 0.5 + 0.18) & (v > 1.08) & (v < 4.5) & good
    if (roof & ~reserve).sum() < 6 or (served & ~reserve).sum() < 20:
        return
    growth = (k >= 3) & (k <= 5) & (height > 0.42) & (height < 2.14)
    low = growth & (height < 1.47)
    fit = space & ~reserve
    plant = fit & growth
    clear = served & ~reserve
    inside = roof & ~reserve
    shelf = (abs(u) < w * 0.5 + 0.64) & (v > 1.16) & (v < 3.96) & good & ~reserve
    covered = shelf & (height > 0.55)
    lowmask = (k == 2) & fit
    measure = [
        inside.sum(),
        top[inside].mean(),
        fit.sum(),
        plant.sum(),
        (low & fit).sum(),
        (plant & (v <= 2.87)).sum(),
        (height[clear] < 0.25).mean(),
        (covered & (k == 6)).sum(),
        (lowmask & (abs(height) > 0.26)).sum(),
        np.median(height[plant]) if plant.any() else -1,
    ]
    across = barrier(u, v, plant, w)
    if across[2]:
        band = space & (abs(v - across[3] - across[4] * u) <= 0.91)
    else:
        band = space
    test = band & reserve
    check = [
        (roof & reserve).sum(),
        (roof & reserve & top).sum(),
        test.sum(),
        (growth & test).sum(),
        (low & test).sum(),
        ((height < 0.25) & test).sum(),
    ]
    palette = photo_section(q, rgb)
    if palette is None:
        return
    return {
        k: [round(float(v), 3) for v in data]
        for k, data in [('roof', measure), ('band', across), ('val', check), ('rgb', palette)]
    }


def accepted(score):
    # Demand both a roof immediately behind the wall and a band of low
    # vegetation across the opening. Reject partial cover and pale paving.
    n, high, _, plant, low, near, clear, cover, bad, _ = score["roof"]
    gap, pair, hits = score["band"][:3]
    _, green, hard, median, p25, light, close, side = score["rgb"][:8]
    return (
        n >= 17
        and high >= 0.69
        and clear < 0.81
        and bad < 3
        and cover <= 3
        and plant >= 12
        and low >= 4
        and near >= 5
        and gap < 1.05
        and pair < 1.3
        and hits >= 9
        and median > 0.135
        and p25 > 0.092
        and green > 0.83
        and hard <= 0.1
        and close > 0.74
        and side > 0.54
        and light > 31
    )


def catalogue(files):
    result = []
    for name, p in sorted(files.items()):
        with laspy.open(p, laz_backend=laspy.LazBackend.Lazrs) as reader:
            x, y, _ = reader.header.mins
            r, t, _ = reader.header.maxs
            result.append(
                [name, round(x - 1756000), round(5919600 - t), round(r - x), round(t - y)]
            )
    return result


def measure(source, rows, files):
    for tile, sites in rows:
        if not sites:
            continue
        cache = {}
        for q, points in cloud(files[tile], sites):
            key = q['key']
            if key not in cache:
                origin = np.array(key.split('_'), int) * 1200
                cache[key] = get_dem(source, origin), photo(key)
            ground, rgb = cache[key]
            if ground is None or rgb is None:
                continue
            score = controls(q, points, ground, rgb)
            if score:
                yield [tile, q, score, accepted(score)]


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("--survey", type=Path)
    p.add_argument("--rows", type=Path)
    p.add_argument("tiles", nargs="+", type=Path)
    args = p.parse_args()
    files = {f.stem: f for f in args.tiles}
    if len(files) != len(args.tiles):
        p.error("Duplicate LAZ filename")
    if args.rows and args.survey:
        with args.rows.open() as rows:
            for row in measure(args.survey, map(json.loads, rows), files):
                print(json.dumps(row, separators=(",", ":")))
    elif args.rows or args.survey:
        p.error("Supply both --survey and --rows or neither")
    else:
        print(json.dumps(catalogue(files)))
