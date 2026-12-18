"""Confirm lost wings in the raw classified LINZ flight strips.

Supply one or more LAS/LAZ files in NZTM2000 / NZVD2016. Merge the
result with other edits before architecture-registration.mjs. This
scan is deliberately limited to completely observed buildings.
"""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import json, math
import laspy
import numpy as np
import shapely as sh

source = import_module('architecture-reconcile')


def candidates(path):
    with laspy.open(path) as reader:
        west, south, _ = reader.header.mins
        east, north, _ = reader.header.maxs
        bounds = sh.box(west - 1756000, 5919600 - north, east - 1756000, 5919600 - south).buffer(-2)
        x, z, u, v = bounds.bounds
        proposals = []
        for i in range(math.floor(x / 1200), math.floor(u / 1200) + 1):
            for j in range(math.floor(z / 1200), math.floor(v / 1200) + 1):
                key = (i, j)
                page = source.data / 'sheets' / ('%s_%s.js' % key)
                if not page.exists():
                    continue
                for row in source.records(key)['b']:
                    if (
                        row[0] <= 0
                        or row[6] not in (3, 4, 5, 6, 7, 8)
                        or any(row[10:])
                        or len(row[1]) > 158
                    ):
                        continue
                    p = source.polygon(key, row)
                    if not p.is_valid or p.area < 390 or not bounds.contains(p):
                        continue
                    arms = [a for a in source.spurs(p) if a.area >= 56]
                    if arms:
                        proposals.append((key, row, p, arms))
        if not proposals:
            return
        cloud = []
        for points in reader.chunk_iterator(600000):
            k = np.asarray(points.classification)
            keep = (k == 2) | (k == 6)
            cloud.append(
                np.stack(
                    (
                        np.asarray(points.x)[keep] - 1756000,
                        5919600 - np.asarray(points.y)[keep],
                        k[keep],
                    ),
                    axis=1,
                )
            )
        cloud = np.concatenate(cloud)
    for key, row, p, arms in proposals:
        x, z, u, v = p.bounds
        points = cloud[(cloud[:, 0] >= x) & (cloud[:, 0] <= u) & (cloud[:, 1] >= z) & (cloud[:, 1] <= v)]

        def hits(g):
            q = g.buffer(-0.3)
            mask = sh.contains_xy(q, points[:, 0], points[:, 1])
            n = int(mask.sum())
            ground = int(np.sum(points[mask, 2] == 2))
            return ground, n - ground

        best = 0
        result = None
        for arm in arms:
            g, r = hits(arm)
            if g < arm.area * 4 or g < 0.966 * (g + r):
                continue
            remnant = p - arm
            if not remnant.is_valid or remnant.geom_type != 'Polygon' or remnant.interiors:
                continue
            a, b = hits(remnant)
            if b < remnant.area * 4 or b < 0.933 * (a + b):
                continue
            # Keep complete wall returns, including any narrow surviving
            # verandah. The preferred cut maximises ground evidence and
            # penalises every roof hit before snapping to survey corners.
            score = g - 1.5 * r
            if score <= best:
                continue
            old = list(p.exterior.coords)[:-1]
            ring = set(remnant.exterior.coords)
            retained = [v for i, q in enumerate(old) if q in ring for v in row[1][2 * i : 2 * i + 2]]
            if not retained or not remnant.equals(source.polygon(key, [0, retained])):
                continue
            best = score
            result = [row[0], row[1], retained, None, [g, r, a, b]]
        if result:
            yield '%s_%s' % key, result


def main():
    parser = ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('cloud', type=Path, nargs='+')
    args = parser.parse_args()
    seen = set()
    changes = defaultdict(list)
    for filename in sorted(args.cloud):
        for page, row in candidates(filename):
            if row[0] in seen:
                continue
            seen.add(row[0])
            changes[page].append(row)
            print(page, row[0], row[4])
    args.output.write_text(json.dumps(changes, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
