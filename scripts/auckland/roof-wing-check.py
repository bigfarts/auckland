"""Evaluate already registered wings on unseen DSM cells and dense returns.

These statistics do not influence registration. Dense, classified points
come from the same Auckland 2024 survey and are spatially clustered.
"""

from argparse import ArgumentParser
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.spatial import cKDTree
import shapely as sh

model = import_module("roof-wing")


def sites(args):
    report = json.loads(args.accepted.read_text())
    ids = {item['id']: item['check'] for item in report}
    assert len(ids) == len(report)
    rows = {r[0]: r for key, page in map(json.loads, args.plans.open()) for r in page if r[0] in ids}
    assert len(rows) == len(ids)
    for key, page in map(json.loads, args.candidates.open()):
        origin = np.array([int(a) * 1200 for a in key.split('_')])
        for ident, stamp, ring, params, metrics in page:
            if ident not in ids:
                continue
            row = rows[ident]
            assert metrics == ids[ident] and stamp == row[10] and ring == row[1]
            site = sh.Polygon(np.reshape(ring, (-1, 2)) * 0.1 + origin)
            yield row, origin, site, params, metrics


def dense(path, entries):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        x, t, _ = src.header.mins
        r, b, _ = src.header.maxs
        coverage = sh.box(x - 1756000, 5919600 - b, r - 1756000, 5919600 - t)
        inside = [entry for entry in entries if coverage.contains(entry[2])]
        if not inside:
            return
        cloud = src.read()
    usable = (cloud.classification == 6) & (cloud.number_of_returns == 1)
    points = np.column_stack(
        (
            np.asarray(cloud.x)[usable] - 1756000,
            5919600 - np.asarray(cloud.y)[usable],
            np.asarray(cloud.z)[usable],
        )
    )
    tree = cKDTree(points[:, :2])
    for row, origin, site, params, _ in inside:
        x, z, r, b = site.bounds
        hit = tree.query_ball_point((0.5 * (x + r), 0.5 * (z + b)), 0.51 * np.hypot(r - x, b - z))
        p = points[hit]
        core = sh.contains_xy(site.buffer(-0.48), p[:, 0], p[:, 1])
        old, new, lower = model.elevations(row, p[core, :2] - origin, params)
        height = p[core, 2] - row[2] * 0.1
        if len(height) < 100 or lower.sum() < 14:
            continue

        def errors(mask):
            return [
                int(mask.sum()),
                float(abs(old[mask] - height[mask]).sum()),
                float(abs(new[mask] - height[mask]).sum()),
            ]

        yield row[0], errors(np.ones(len(height), dtype=bool)), errors(lower)


def summary(source, checks):
    if not checks:
        return
    n, a, b = np.sum(checks, axis=0)
    print(
        source,
        len(checks),
        int(n),
        round(a / n, 4),
        round(b / n, 4),
        sum(y >= x for _, x, y in checks),
        'unchanged or worse',
    )


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('candidates', type=Path)
    parser.add_argument('accepted', type=Path)
    parser.add_argument('clouds', type=Path, nargs='*')
    args = parser.parse_args()
    entries = list(sites(args))
    info = [entry[-1] for entry in entries]
    print(
        len(entries),
        'roofs',
        sum(row[4] - row[3] < 24 for row, *_ in entries),
        'small rise',
        sum(x[6] for x in info),
        'same ridge',
        round(sum(x[2] for x in info), 2),
        'm²',
    )
    summary('DSM full plan', [q[0] for q in info])
    summary('DSM on lower wing', [q[1] for q in info])
    dense_results = {}
    for path in args.clouds:
        for ident, old, lower in dense(path, entries):
            assert ident not in dense_results
            dense_results[ident] = (old, lower)
            print(path.name, ident, old[0], lower[0])
    summary('Dense full plan', [q[0] for q in dense_results.values()])
    summary('Dense on lower wing', [q[1] for q in dense_results.values()])
