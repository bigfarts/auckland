"""Fit one measured roof plane over the entire dwelling, never an isolated wing."""
from argparse import ArgumentParser
from collections import Counter
import json
import math
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh


def profile(ring, xy, y, shed=False):
    # No roof classification or street name supplies a pitch or an aspect.
    # Refit only once, to limit leverage from a few vents at the high side.
    x = np.column_stack((xy, np.ones(len(y))))
    p = np.linalg.lstsq(x, y, rcond=None)[0]
    err = abs(x @ p - y)
    if np.count_nonzero(err > .35) > .18 * len(err):
        return
    stable = err < .29
    if not stable.all():
        p = np.linalg.lstsq(x[stable], y[stable], rcond=None)[0]
    slope = math.hypot(*p[:2])
    if not .054 <= slope <= .61:
        return
    # Test alignment with real wall directions, allowing small plan and
    # surface errors. Require a majority of the perimeter to support it.
    theta = math.atan2(-p[0], p[1])
    angle = round(theta * 720 / math.pi)
    theta = angle * math.pi / 720
    c, s = math.cos(theta), math.sin(theta)
    along, up = np.array([c, s]), np.array([-s, c])
    delta = np.roll(ring, -1, axis=0) - ring
    length = np.linalg.norm(delta, axis=1)
    aligned = np.minimum(abs(delta @ along), abs(delta @ up)) < length * .112
    if length[aligned].sum() < .65 * length.sum():
        return
    u, v = ring @ along, ring @ up
    if min(np.ptp(u), np.ptp(v)) < (3.08 if shed else 4.2):
        return
    if not (.46 if shed else .68) <= np.ptp(v) * slope <= 6.44:
        return
    # In the shared envelope encoding, a crest beyond the uphill edge
    # leaves only the rising face. Neither hip lies inside the outline.
    low = math.floor(10 * u.min()) - 1
    high = math.ceil(10 * u.max()) + 1
    offset = math.ceil(10 * v.max()) + 1
    rise = round(slope * 100)
    slope = .01 * rise
    peak = round(10 * np.median(y - slope * (xy @ up - .1 * offset)))
    wall = math.floor(peak + slope * (v.min() * 10 - offset))
    plan = [wall, peak, angle, rise, peak - wall, low, high, offset]
    return plan, up, along, u, v


def fit(row, grid, ox, oz, stats, dem=None):
    ident, raw, base, old_wall, old_peak, kind, levels, shape, _, _, stamp, planes, prior = row
    shed = kind == 9
    workshop = kind in (4, 6)
    if (shed or workshop) != (dem is not None):
        raise ValueError("Use --dem only with the --workshops catalogue")
    polygon = np.asarray(raw).reshape(-1, 2) * .1
    low = polygon.min(axis=0)
    i, j = np.floor(low - 2).astype(int)
    a, b = np.ceil(polygon.max(axis=0) + 2).astype(int)
    if min(ox + i, oz + j) < 0 or ox + a > grid.shape[1] or oz + b > grid.shape[0]:
        return
    if min(a - i, b - j) < (7 if shed else 9) or max(a - i, b - j) > (85 if workshop else 52):
        return
    plan = sh.Polygon(polygon)
    extent = 140 if shed else 1650 if workshop else 560
    if not plan.is_valid or not (21 if shed else 60) <= plan.area <= extent:
        return
    heights = grid[oz+j:oz+b, ox+i:ox+a]
    z, x = np.mgrid[j:b, i:a]
    inner = sh.contains_xy(plan.buffer(-.62), x + .5, z + .5)
    if inner.sum() < (15 if shed else 48) or heights[inner].min() < -990:
        return
    stats['interiors'] += 1
    # Ensure the blind lattice never contributes an elevation to a fit,
    # to the registration test or to a rejection criterion.
    group = (x + 3 * z) % 5
    folds = group[inner]
    train, guard, test = folds < 3, folds == 3, folds == 4
    if min(guard.sum(), test.sum()) < (3 if shed else 9) or (shed and train.sum() < 9):
        return
    p = np.column_stack([x[inner], z[inner]]) + .5
    y = heights[inner].astype(float) - .1 * base
    if dem is not None:
        terrain = dem[oz+j:oz+b, ox+i:ox+a][inner]
        if terrain.min() < -990:
            return
        grade = terrain.astype(float) - .1 * base
        if abs(np.median(grade)) > (.57 if shed else 1.2):
            return
        if np.min(y[train] - grade[train]) < (2.12 if shed else 2.25):
            return
    result = profile(polygon - low, p[train] - low, y[train], shed)
    if result is None:
        return
    roof, up, along, u, v = result
    wall, peak, _, percent, _, _, _, offset = roof
    stats['planes'] += 1
    max_wall = 4.42 if shed else levels * 5.4 + 2.7 if workshop else levels * 3.32 + 1.2
    if not (2.24 if shed else 2.38 * levels + .18) <= wall * .1 <= max_wall:
        return
    if abs(old_wall - wall) > 18 or abs(old_peak - peak) > 28:
        return
    max_peak = 5.6 if shed else levels * 5.46 + 4.42 if workshop else levels * 3.46 + 4.42
    if peak - wall > 67 or peak * .1 > max_peak:
        return
    # Avoid a plausible middle strip in an otherwise different roof.
    run = (p - low) @ up
    direction = (run - v.min()) / np.ptp(v)
    width = ((p - low) @ along - u.min()) / np.ptp(u)
    estimate = peak * .1 + percent * .01 * (run - offset * .1)
    new = np.abs(y - estimate)
    if shed:
        # Small plans need close support on every sample in the training
        # and guard folds. A plate tilted by a single tree is inadequate.
        residual = y[train] - estimate[train]
        if residual @ residual > .144 * np.var(y[train]) * train.sum():
            return
        if np.max(new[~test]) > .172 or np.mean(new[~test]) > .07:
            return
        if np.min(estimate - grade) < 2.21 or np.max(estimate - grade) > 5.45:
            return
    for axis in (direction, width):
        for edge in (axis < (.36 if shed else .30), axis > (.64 if shed else .70)):
            support = new[edge & train]
            if len(support) < (2 if shed else 4) or np.minimum(support, .6).mean() > .139:
                return
    stats['edges'] += 1
    first = np.column_stack([p, np.ones(len(y))]) @ np.asarray(planes).T
    old = np.abs(y - (prior + np.clip(old_peak * .1 - prior, .24, 6.85)
                      * first.min(1).clip(0, 1)))
    metrics = []
    for flag, name in [(train, 'train'), (guard, 'guard')]:
        start, after = old[flag], new[flag]
        # Both raw error and clipped values must improve. One outlying
        # tree cell alone cannot justify an alternate roof.
        if after.mean() > .17 or np.mean(after > .29) > .10:
            return
        if np.minimum(after, .65).mean() > .128:
            return
        if np.minimum(start, .85).mean() - np.minimum(after, .85).mean() < .099:
            return
        if after.sum() > .59 * start.sum() or start.mean() - after.mean() < .102:
            return
        metrics.extend([len(start), float(start.sum()), float(after.sum())])
        stats[name] += 1
    # Verify the roof ends at this plan. Use a collar beyond ordinary
    # eave projections. Ignore adjacent roofs and overhanging trees.
    collar = (group < 3) & (heights > -990)
    collar &= sh.contains_xy(plan.buffer(2), x + .5, z + .5)
    collar &= ~sh.contains_xy(plan.buffer(.93), x + .5, z + .5)
    if collar.sum() < .34 * plan.length:
        return
    outside = np.column_stack([x[collar], z[collar]]) + .5 - low
    extension = peak * .1 + percent * .01 * (outside @ up - offset * .1)
    drop = extension + .1 * base - heights[collar]
    if np.mean(drop > .98) < (.68 if shed else .59):
        return
    if dem is not None:
        # Check the original outline too. A stable inner plate can be
        # smaller than its recorded perimeter. Use only non-reporting
        # cells with the same 1.6 m cutoff as the outline inventory.
        inside = sh.contains_xy(plan, x + .5, z + .5) & (group < 4)
        ground = dem[oz+j:oz+b, ox+i:ox+a]
        valid = inside & (ground > -990) & (heights > -990)
        if valid.sum() < .9 * inside.sum():
            return
        if np.mean(heights[valid] - ground[valid] >= 1.6) < .8:
            return
    stats['registered'] += 1
    # Report only. Holdout heights do not choose records or dimensions.
    metrics.extend([int(test.sum()), float(old[test].sum()), float(new[test].sum()),
                    float((new[test] > .3).sum()), float(np.max(new[test]))])
    # Preserve the proposal layout used for independent building-return checks.
    return [ident, stamp, base, old_wall, old_peak, kind, levels, shape, None, raw, roof, metrics, 0]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('dsm', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--dem', type=Path)
    args = parser.parse_args()
    pages = {}
    for key, rows in map(json.loads, args.plans.open()):
        pages[tuple(int(n) * 1200 for n in key.split('_'))] = (key, rows)
    stats = Counter()
    with args.output.open('w') as out:
        for path in sorted(args.dsm.glob("*.tiff")):
            with rasterio.open(path) as src:
                if src.crs.to_epsg() != 2193 or src.res != (1, 1):
                    raise ValueError(path)
                left = round(src.bounds.left - 1756000)
                top = round(5919600 - src.bounds.top)
                grid = src.read(1, out_dtype="float32")
                transform = src.transform
            dem = None
            if args.dem:
                with rasterio.open(args.dem / path.name) as ground:
                    if transform != ground.transform or grid.shape != ground.shape or ground.crs.to_epsg() != 2193:
                        raise ValueError(path)
                    dem = ground.read(1, out_dtype="float32")
            for (x, z), (key, rows) in pages.items():
                if left <= x < left + grid.shape[1] and top <= z < top + grid.shape[0]:
                    stats['plans'] += len(rows)
                    result = [fit(row, grid, x - left, z - top, stats, dem) for row in rows]
                    accepted = [q for q in result if q]
                    if accepted:
                        print(json.dumps([key, accepted], separators=(',', ':')), file=out)
    print(dict(stats))


if __name__ == '__main__':
    main()
