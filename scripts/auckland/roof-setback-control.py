"""Check a packed setback supplement against withheld dense laser returns.

Select building-class, single-return points and keep the inner half metre
of the footprint free of boundary noise. These returns belong to the same
flight as the surface model and provide a finer spatial check.
"""

import argparse
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.spatial import cKDTree
import shapely as sh

model = import_module("roof-setback")


def cases(args):
    accepted = {r["id"] for r in json.loads(args.accepted.read_text())}
    groups = {}
    for key, rows in map(json.loads, args.plans.open()):
        for r in rows:
            if r[0] in accepted:
                groups[r[0]] = r
    for key, rows in map(json.loads, args.profiles.open()):
        origin = np.array([int(k) * 1200 for k in key.split('_')])
        for id, _, ring, upper, params, _ in rows:
            if id not in groups:
                continue
            site = np.array(ring).reshape(-1, 2) * 0.1
            core = np.array(upper).reshape(-1, 2) * 0.01 + site.min(axis=0)
            area = site + origin
            yield id, groups[id], origin, site, core, params, area.min(axis=0), area.max(axis=0)


def check(path, data):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        l, b, _ = src.header.mins
        r, t, _ = src.header.maxs
        start = np.array([l - 1756000, 5919600 - t])
        end = np.array([r - 1756000, 5919600 - b])
        sites = [row for row in data if np.all(row[-2] >= start) and np.all(row[-1] <= end)]
        if not sites:
            return
        cloud = src.read()
    keep = (cloud.classification == 6) & (cloud.number_of_returns == 1)
    pos = np.column_stack(
        [np.asarray(cloud.x)[keep] - 1756000, 5919600 - np.asarray(cloud.y)[keep]]
    )
    above = np.asarray(cloud.z)[keep]
    tree = cKDTree(pos)
    for id, row, origin, site, core, (angle, high, low), p, q in sites:
        indices = tree.query_ball_point(0.5 * (p + q), 0.501 * np.linalg.norm(q - p))
        points = pos[indices] - origin
        valid = sh.contains_xy(sh.Polygon(site).buffer(-0.49), *points.T)
        if valid.sum() < 150:
            continue
        xy = points[valid]
        y = above[indices][valid] - row[2] * 0.1
        before = model.split.base.elevation(row, xy, row[8], row[3])
        uv = (xy - site.min(axis=0)) @ model.tier.axis(angle)
        inside = sh.contains_xy(sh.Polygon(core), *xy.T)
        after = np.where(inside, model.tier.predict(uv, high), model.beyond(uv, low))
        start_error = np.abs(before - y)
        end_error = np.abs(after - y)
        yield [
            id,
            path.stem,
            len(xy),
            float(start_error.sum()),
            float(end_error.sum()),
            int(inside.sum()),
        ]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for k in ('plans', 'profiles', 'accepted', 'out'):
        cli.add_argument(k, type=Path)
    cli.add_argument('cloud', type=Path, nargs='+')
    args = cli.parse_args()
    data = list(cases(args))
    report = {}
    for f in sorted(set(args.cloud)):
        for row in check(f, data):
            report.setdefault(row[0], row)
        print(f.stem, len(report), flush=True)
    rows = list(report.values())
    args.out.write_text(json.dumps(rows, separators=(',', ':')) + '\n')
    if not rows:
        raise SystemExit("No overlapping roofs")
    n, a, b, _ = np.asarray([r[2:] for r in rows]).T
    print(
        "Dwellings",
        len(rows),
        "Points",
        int(sum(n)),
        "Mean absolute height error in metres",
        round(sum(a) / sum(n), 4),
        round(sum(b) / sum(n), 4),
        "Improved",
        int((a > b).sum()),
    )


if __name__ == '__main__':
    main()
