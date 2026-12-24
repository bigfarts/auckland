"""Locate a shallower outer pitch on a measured hip or gable.

The existing crest, high slope, ends, wall height and lower clearance
stop remain fixed. A second, coaxial pair of planes can only raise the
outer slopes. As in roof-primary, group 4 is reserved for reporting.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely as sh

catalogue = import_module("roof-wing").catalogue


def eligible(row):
    _, ring, _, wall, peak, _, levels, _, shape, _, _, _, _ = row
    if not shape or len(shape) != 6 or levels > 2 or wall < 22 * levels:
        return False
    angle, slope, rise, start, end, cross = shape
    if not (30 <= slope <= 92 and 13 <= rise <= 55 and abs(rise + wall - peak) <= 5):
        return False
    if len(ring) > 52 or end < start or end - start > 480:
        return False
    c, s = np.cos(angle * np.pi / 720), np.sin(angle * np.pi / 720)
    x, z = np.reshape(ring, (-1, 2)).T
    offsets = (z - z.min()) * c - (x - x.min()) * s - cross
    return max(abs(offsets)) > 42 and offsets.min() < -21 and offsets.max() > 21


def sample(row, grid):
    poly = np.reshape(row[1], (-1, 2)) * 0.1
    l, t = np.floor(poly.min(axis=0)).astype(int)
    r, b = np.ceil(poly.max(axis=0)).astype(int)
    if min(l, t) < 0 or max(r, b) > 1200 or max(r - l, b - t) > 57:
        return
    window = grid[t:b, l:r]
    if window.min() < -990 or not np.isfinite(window).all():
        return
    shape = sh.Polygon(poly)
    if not shape.is_valid or not 65 < shape.area < 750:
        return
    j, i = np.indices(window.shape)
    i += l
    j += t
    inset = sh.contains_xy(shape.buffer(-0.48), i + 0.5, j + 0.5)
    if inset.sum() < 52:
        return
    return i[inset], j[inset], window[inset].astype(float)


def plans(directory, source, rejected, stats):
    catalogue_pages = catalogue(directory)
    reserved = set()
    for name in ["empty.json", "bad.json"]:
        for _, (ident, *_), *_ in json.loads((rejected / name).read_text()):
            reserved.add(ident)
    for key, rows in map(json.loads, source.open()):
        if key not in catalogue_pages:
            continue
        selected = [r for r in rows if r[0] not in reserved and eligible(r)]
        if not selected:
            continue
        stats["eligible"] += len(selected)
        path, window = catalogue_pages[key]
        with rio.open(path) as src:
            grid = src.read(1, window=window)
        for row in selected:
            observations = sample(row, grid)
            if observations is not None:
                stats["measured"] += 1
                yield key, row, observations
        stats["pages"] += 1
        if stats["pages"] % 200 == 0:
            print(stats, flush=True)


def radial(row, x, z):
    """Run from the old crest on each of the four potential facets."""
    angle, slope, rise, start, end, cross = row[8]
    poly = np.reshape(row[1], (-1, 2)) * 0.1
    a, b = poly.min(axis=0)
    c, s = np.cos(angle * np.pi / 720), np.sin(angle * np.pi / 720)
    u = (x - a) * c + (z - b) * s
    v = (z - b) * c - (x - a) * s - 0.1 * cross
    axis = (poly[:, 0] - a) * c + (poly[:, 1] - b) * s
    edges = np.stack([v, -v, 0.1 * start - u, u - 0.1 * end])
    if 0.1 * start <= axis.min() + 0.052:
        edges[2] = -1e3
    if 0.1 * end >= axis.max() - 0.052:
        edges[3] = -1e3
    return edges.max(0), edges.argmax(0), u, v


def outer_pitch(distance, y, slope, rise, floor):
    # Compare quantised candidates the browser can represent without
    # introducing sub-decimetre offsets between the two roofs.
    k, h = np.mgrid[12 : min(48, slope - 10), 1 : rise - 1].reshape(2, -1)
    joins = (rise - h) * 10 / (slope - k)
    visible = (joins >= 1.25) & (joins <= distance.max() - 1.59)
    visible &= (rise * 0.1 - slope * 0.01 * joins) >= floor + 0.395
    if not visible.any():
        return
    k, h = k[visible], h[visible]
    old = np.maximum(floor, rise * 0.1 - slope * 0.01 * distance)
    new = np.maximum(old, h[:, None] * 0.1 - k[:, None] * 0.01 * distance)
    errors = np.minimum(abs(new - y), 0.39).sum(axis=1)
    j = int(errors.argmin())
    return int(k[j]), int(h[j]), joins[visible][j]


def simple_pitch(d, y, floor):
    # If both parts could have been a single straight pitch, do not
    # claim a break. Ignore extreme canopy returns in this alternative.
    good = np.ones(len(y), bool)
    for _ in range(3):
        x, t = d[good], y[good]
        if len(x) < 4 or np.ptp(x) < 0.25:
            return
        k = np.mean((x - x.mean()) * (t - t.mean())) / np.var(x)
        h = np.median(t - k * x)
        good = (abs(h + k * d - y) < 0.36) & (h + k * d > floor)
    return h, k


def crease(d, along, y, error, side, train, check, joint, changed, floor):
    # A straight pitch at a slightly different angle or offset can also
    # look like an outer rise when compared with the original profile.
    # Challenge the proposed bend on one complete face with an independent
    # plane whose direction, slope and intercept are all unconstrained.
    fit, guard = side & train, side & check
    lower = fit & changed & (error < 0.16)
    upper = fit & (d < joint - 0.26) & (error < 0.18)
    if lower.sum() < 6 or upper.sum() < 5 or np.ptp(d[lower]) < 1.06:
        return False
    if np.ptp(along[lower]) < 2.58 or (guard & changed & (error < 0.21)).sum() < 2:
        return False
    if min(along[upper].max(), along[lower].max()) - max(along[upper].min(), along[lower].min()) < 1.8:
        return False
    matrix = np.column_stack((d, along, np.ones(len(y))))
    weights = fit
    for _ in range(3):
        if weights.sum() < 7:
            return False
        regression, _, rank, _ = np.linalg.lstsq(matrix[weights], y[weights], rcond=None)
        if rank < 3:
            return False
        plane = matrix @ regression
        residual = abs(y - np.maximum(floor, plane))
        weights = fit & (residual < 0.36) & (plane > floor)
    extra = np.minimum(residual, 0.39) - np.minimum(error, 0.39)
    return extra[fit].mean() > 0.012 and extra[guard].mean() > 0.004


def proposal(row, cells, stats):
    i, j, height = cells
    group = (i + 3 * j) % 5
    train, check = group < 3, group == 3
    y = height - 0.1 * (row[2] + row[3])
    d, side, u, v = radial(row, i + 0.5, j + 0.5)
    _, slope, rise, start, end, cross = row[8]
    floor = -row[9] * 0.0001
    old = np.maximum(floor, 0.1 * rise - 0.01 * slope * d)
    # Count controls but do not alter the selection of profiles. A
    # low-error existing roof is a useful test of false positives.
    prior = abs(old - y)
    steady = (
        prior[train].sum() <= 0.08 * train.sum()
        and prior[check].sum() <= 0.08 * check.sum()
        and prior[train | check].max() < 0.36
    )
    if steady:
        stats["accurate"] += 1
    upper = train & (d < 1.72)
    if upper.sum() < 9 or (abs(y[upper] - old[upper]) < 0.16).mean() < 0.65:
        return
    outside = train & (d > 2.42)
    if (y[outside] > old[outside] + 0.17).sum() < 8:
        return
    stats["potential"] += 1
    alt = outer_pitch(d[train], y[train], slope, rise, floor)
    if not alt:
        return
    k, h, span = alt
    new = np.maximum(old, 0.1 * h - 0.01 * k * d)
    if (new[train] > old[train] + 0.162).sum() < 8:
        return
    stats["visible"] += 1
    changed = new > old + 0.052
    error = abs(new - y)
    gain = np.minimum(prior, 0.42) - np.minimum(error, 0.42)
    fit, guard = changed & train, changed & check
    if fit.sum() < 11 or guard.sum() < 4 or gain[train].mean() < 0.021 or gain[check].mean() < 0.015:
        return
    if gain[fit].mean() < 0.098 or gain[guard].mean() < 0.061:
        return
    if (prior[fit] - error[fit]).mean() < 0.11 or (prior[guard] - error[guard]).mean() < 0.079:
        return
    stats["improves"] += 1
    if (error[fit] < 0.185).mean() < 0.72 or (error[guard] < 0.21).mean() < 0.60:
        return
    if (error[train] < 0.205).mean() < 0.76 or (error[check] < 0.24).mean() < 0.69:
        return
    if error[train].mean() > 0.227 or error[check].mean() > 0.265:
        return
    stats["clean"] += 1
    straight = simple_pitch(d[train], y[train], floor)
    if straight is None:
        return
    a, b = straight
    single = np.maximum(floor, a + b * d)
    excess = np.minimum(abs(single - y), 0.39) - np.minimum(error, 0.39)
    if min(excess[train].mean(), excess[check].mean()) < 0.011:
        return
    stats["bend"] += 1
    ok = error < 0.16
    support = train & ok
    low = support & changed
    centre = support & (d < span - 0.324)
    if min(centre.sum(), low.sum()) < 10:
        return
    if np.ptp(d[low]) < 1.24 or np.ptp(d[centre]) < 0.91:
        return
    stats["range"] += 1
    measured_cells = train | check
    if error[measured_cells].max() > 1.68:
        return
    if (new[measured_cells] - old[measured_cells]).max() > 0.724:
        return
    if floor - (0.1 * h - 0.01 * k * d[measured_cells].max()) > 0.107:
        return
    # Direct evidence for the low slope, away from any clipped end.
    base = low & (new > floor + 0.046)
    if base.sum() < 9 or np.ptp(d[base]) < 1.2:
        return
    x, t = d[base], y[base]
    measured = -np.mean((x - x.mean()) * (t - t.mean())) / np.var(x)
    if abs(measured - k * 0.01) > 0.071 or measured < 0.093:
        return
    stats["slope"] += 1
    facets = 0
    for face in range(4):
        mask = fit & (side == face)
        if mask.sum() < 3:
            continue
        if gain[mask].mean() < 0.041 or (error[mask] < 0.185).mean() < 0.56:
            return
        # No substantial return may get worse in the checking group.
        check_face = guard & (side == face)
        if check_face.sum() >= 2 and gain[check_face].mean() <= 0:
            return
        along = v if face >= 2 else u
        if crease(d, along, y, error, side == face, train, check, span, changed, floor):
            facets += 1
    if not facets:
        return
    stats["facets"] += 1
    metrics = []
    for mask in (train, check):
        metrics.extend(
            [
                int(mask.sum()),
                int((mask & ok).sum()),
                prior[mask].sum(),
                error[mask].sum(),
                gain[mask].mean(),
                excess[mask].mean(),
            ]
        )
    if steady:
        stats["accurate_changed"] += 1
    # No acceptance test below this point. Preserve the first sixteen
    # fields of the primary packer's report layout for the full roof.
    test = group == 4
    metrics.extend([int(test.sum()), int((test & ok).sum()), prior[test].sum(), error[test].sum()])
    area = test & changed
    metrics.extend([int(area.sum()), prior[area].sum(), error[area].sum(), span, measured, facets])
    return [
        row[0],
        row[10],
        *row[2:9],
        row[1],
        [row[3], row[4], *row[8], k, h, start, end, cross],
        [round(v, 5) for v in metrics],
        0,
    ]


def write_results(source, destination, stats):
    pages = {}
    for key, row, observations in source:
        result = proposal(row, observations, stats)
        if result:
            pages.setdefault(key, []).append(result)
    with destination.open("w") as out:
        for key, records in sorted(pages.items()):
            out.write(json.dumps([key, records], separators=(",", ":")) + "\n")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("rows", type=Path)
    parser.add_argument("dsm", type=Path)
    parser.add_argument("outlines", type=Path)
    parser.add_argument("proposals", type=Path)
    args = parser.parse_args()
    stats = Counter()
    source = plans(args.dsm, args.rows, args.outlines, stats)
    write_results(source, args.proposals, stats)
    print(stats)


if __name__ == "__main__":
    main()
