"""Find abrupt changes of height on ordinary commercial roofs.

Work in the two dominant wall directions. A rise across the full plan,
a row of skylights and a plateau with only a few high points should
never acquire a new storey. A final fifth is held outside the detector.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely as sh
from replacement_sites import photo, tiles

tier = import_module('architecture-tiers')


def divide(xy, high, bounds, corners, depth=0):
    """Recursively split on the wall-parallel line with largest separation."""
    n = len(high)
    f = high.mean()
    if depth >= 3 or min(f, 1 - f) < 0.044 or n < 36:
        return [sh.box(*bounds)] if f > 0.5 else []
    best = None
    for axis, row in enumerate(xy.T):
        order = np.argsort(row)
        x = row[order]
        cut = (x[1:] + x[:-1]) * 0.5
        m = np.arange(1, n)
        ok = (m >= 18) & (m <= n - 18) & (cut > x[0] + 1.9) & (cut < x[-1] - 1.9) & (np.diff(x) > 0.001)
        if not ok.any():
            continue
        # Gini reduction is large only for two broad, different groups.
        gain = (np.cumsum(high[order])[:-1] - m * f) ** 2 / (m * (n - m))
        gain[~ok] = 0
        i = gain.argmax()
        if gain[i] > 0.007 and (not best or gain[i] > best[0]):
            best = gain[i], axis, cut[i]
    if not best:
        return [sh.box(*bounds)] if f > 0.5 else []
    _, axis, t = best
    edges = corners[:, axis]
    vertex = edges[np.argmin(abs(edges - t))]
    if abs(t - vertex) < 0.54:
        t = vertex
    left, right = bounds.copy(), bounds.copy()
    left[axis + 2] = right[axis] = t
    q = xy[:, axis] < t
    return sum(
        (divide(xy[m], high[m], side, corners, depth + 1) for m, side in [(q, left), (~q, right)]), []
    )


def model(path, poly, xy, high):
    rotation = tier.axis(tier.orient(path))
    corners = path @ rotation
    aligned = np.abs(np.roll(corners, -1, axis=0) - corners)
    if aligned.min(1).sum() > 0.065 * poly.length:
        return
    bounds = np.r_[corners.min(0) - 1, corners.max(0) + 1]
    parts = divide(xy @ rotation, high, bounds, corners)
    if not parts:
        return
    cells = sh.union_all([sh.Polygon(np.array(q.exterior.coords) @ rotation.T) for q in parts])
    # Leave coping between the two walls, including after rounding the
    # upper ring to decimetres. Do not invent courtyards or thin strips.
    upper = poly.buffer(-0.36, join_style=2).intersection(cells)
    if upper.is_empty or upper.geom_type not in ('Polygon', 'MultiPolygon'):
        return
    rings = []
    for part in sh.get_parts(upper):
        if part.area < 2:
            continue
        q = part.simplify(0.41)
        if q.geom_type != 'Polygon' or q.interiors:
            return
        p = np.rint(np.array(q.exterior.coords[:-1]) * 10).astype(int)
        q = sh.Polygon(p * 0.1)
        if (
            not q.is_valid
            or q.area < 54
            or len(p) > 18
            or q.minimum_clearance < 1.02
            or not poly.contains(q)
            or poly.boundary.distance(q) < 0.21
            or q.buffer(-2).buffer(2.05).area < 0.83 * q.area
        ):
            return
        rings.append(p.ravel().tolist())
    shape = sh.MultiPolygon([sh.Polygon(np.reshape(r, (-1, 2)) * 0.1) for r in rings])
    if 1 <= len(rings) <= 3 and shape.is_valid and shape.minimum_clearance >= 1.02:
        return shape, rings


def evidence(r, surface, ground, key, counts):
    path = np.reshape(r[1], (-1, 2)) * 0.1
    poly = sh.Polygon(path)
    if not poly.is_valid or poly.area < 172 or poly.area > 7500 or path.min() < 0 or path.max() > 1200:
        return
    x, z = np.floor(path.min(0)).astype(int)
    u, v = np.ceil(path.max(0)).astype(int)
    j, i = np.mgrid[z:v, x:u]
    inside = sh.contains_xy(poly.buffer(-0.84), i + 0.5, j + 0.5)
    j, i = j[inside], i[inside]
    if len(j) < 105:
        return
    group = (i + 3 * j) % 5
    used = group < 4
    ii, jj = i[used], j[used]
    dsm = surface[jj, ii].astype(float)
    dem = ground[jj, ii]
    if not (np.isfinite(dsm).all() and np.isfinite(dem).all()):
        return
    if min(dsm.min(), dem.min()) < -30 or np.mean(dsm - dem > 1.66) < 0.989:
        return
    counts['covered'] += 1
    fit = group[used] < 3
    h = dsm - r[2] * 0.1
    sample = h[fit]
    lo, hi = np.quantile(sample, [0.09, 0.91])
    for _ in range(4):
        if hi - lo < 1.66:
            return
        tall = sample > (lo + hi) * 0.5
        if min(tall.sum(), (~tall).sum()) < 23:
            return
        lo, hi = np.median(sample[~tall]), np.median(sample[tall])
    lo, hi = np.round([lo, hi], 1)
    if (
        lo < 2.9
        or hi > 16
        or not 1.7 <= hi - lo <= 9.5
        or abs(hi - 0.1 * r[4]) > 1.04
        or r[7]
        and abs(lo - 0.1 * r[3]) > 1.14
        or min(tall.mean(), 1 - tall.mean()) < 0.1
    ):
        return
    for band, centre in [(sample[tall], hi), (sample[~tall], lo)]:
        if (
            np.quantile(abs(band - centre), 0.9) > min(0.89, 0.23 * (hi - lo))
            or abs(band - centre).mean() > 0.45
        ):
            return
    counts['levels'] += 1
    xy = np.c_[ii + 0.5, jj + 0.5]
    fitted = model(path, poly, xy[fit], tall)
    if not fitted:
        return
    upper, rings = fitted
    counts['plan'] += 1
    high = sh.contains_xy(upper, *xy.T)
    target = h > (hi + lo) * 0.5
    old = 0.1 * r[3] + (0.1 * (r[4] - r[3])) * (xy @ np.array(r[12])[:, :2].T + np.array(r[12])[:, 2]).min(
        1
    ).clip(0, 1)
    before = abs(old - h)
    after = abs(np.where(high, hi, lo) - h)
    for mask1, tolerance in [(fit, 0.072), (~fit, 0.14)]:
        for mask in [high, ~high, target, ~target]:
            chosen = mask & mask1
            if chosen.sum() < 6 or np.mean(high[chosen] != target[chosen]) > tolerance:
                return
        a, b = before[mask1], after[mask1]
        if b.mean() > min(0.54, 0.60 * a.mean(), a.mean() - 0.36) or (b**2).mean() > 0.55 * (a**2).mean():
            return
    counts['height'] += 1
    # A genuine seam rises abruptly within two metres. Adjacent cells
    # can straddle mixed returns at the edge. Never fill withheld cells.
    step = np.zeros((v - z, u - x))
    step[jj - z, ii - x] = np.where(high, 1, -1)
    values = np.zeros_like(step)
    values[jj - z, ii - x] = h
    for d, minimum, contrast in [(1, 4, 0.35), (2, 8, 0.67)]:
        edges = []
        for q, y in [(step, values), (step.T, values.T)]:
            a, b = q[d:] - q[:-d], y[d:] - y[:-d]
            crosses = abs(a) == 2
            edges.extend((b[crosses] * np.sign(a[crosses]) / (hi - lo)).tolist())
        if (
            len(edges) < minimum
            or np.mean(np.array(edges) > contrast) < 0.6
            or np.median(edges) < contrast + 0.13
        ):
            return
    counts['jumps'] += 1
    image = photo(key)
    if image is None:
        return
    red, green, blue = (
        image[1 + np.floor(xy[:, 1] / 0.6).astype(int), 1 + np.floor(xy[:, 0] / 0.6).astype(int)]
        .astype(float)
        .T
    )
    plant = (green > red * 1.08 + 3) & (green > blue * 1.1 + 3)
    for side in [high, ~high]:
        if plant[side].mean() > 0.052:
            return
    return [r[0], int(round(10 * lo)), int(round(10 * hi)), rings, r[8]], i[~used], j[~used]


def main():
    parser = ArgumentParser(description=__doc__)
    for name in ['rows', 'survey', 'out', 'test']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    available = tiles(args.survey)
    counts = Counter()
    pages = {}
    samples = {}
    for key, rows in map(json.loads, args.rows.open()):
        rows = [r for r in rows if r[5] in (4, 6)]
        if not rows or key not in available:
            continue
        sx, sz = np.array(key.split('_'), int) * 1200

        def grid(layer):
            with rio.open(args.survey / layer / available[key]) as src:
                assert src.res == (1, 1) and src.crs.to_epsg() == 2193
                return src.read(
                    1,
                    window=rio.windows.Window(
                        sx + 1756000 - src.bounds.left, sz + src.bounds.top - 5919600, 1200, 1200
                    ),
                )

        dsm, dem = grid('dsm'), grid('dem')
        for r in rows:
            result = evidence(r, dsm, dem, key, counts)
            if result is None:
                continue
            row, i, j = result
            counts['passed'] += 1
            pages.setdefault(key, []).append(row)
            samples[r[0]] = (
                np.c_[i, j, np.rint((dsm[j, i].astype(float) - r[2] * 0.1) * 100)]
                .astype(int)
                .ravel()
                .tolist()
            )
    print(counts)
    for path, data in [(args.out, pages), (args.test, samples)]:
        path.write_text(json.dumps(data, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
