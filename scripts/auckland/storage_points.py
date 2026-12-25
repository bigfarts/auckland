"""Optional direct inspection of the 2024 LiDAR through each old shutter.

The depth of a rectangle alone need not indicate a detached building.
Measure returns immediately beyond the estimated rear edge too. Include
unclassified outbuilding roofs and exclude known noise points.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import laspy
import numpy as np
from scipy.spatial import cKDTree


def controls(rows, path):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        a, b, _ = src.header.mins
        c, d, _ = src.header.maxs
        chosen = []
        for row in rows:
            g = row['old']
            x, z = 1756000 + g['x'], 5919600 - g['z']
            if a+8 < x < c-8 and b+8 < z < d-8:
                chosen.append([row['id'], x, z, g['nx'], g['nz'],
                               row['shape'][1]*.1, row['evidence'][0]])
        if not chosen:
            return
        plans = np.array(chosen)
        points = cKDTree(plans[:, 1:3])
        samples = [[] for _ in chosen]
        for part in src.chunk_iterator(160000):
            code = np.asarray(part.classification)
            keep = (code != 7) & (code != 18)
            x, y, z = (np.asarray(v)[keep] for v in (part.x, part.y, part.z))
            xy = np.column_stack([x, y])
            close = np.isfinite(points.query(xy, distance_upper_bound=6.1)[0])
            if not close.any():
                continue
            crop = np.column_stack([x[close], y[close], z[close]])
            for site, bucket in zip(plans, samples):
                ids = np.hypot(crop[:, 0]-site[1], crop[:, 1]-site[2]) < 6.1
                if ids.any():
                    bucket.append(crop[ids])
    for q, chunks in zip(chosen, samples):
        if not chunks:
            continue
        ident, x, z, nx, nz, floor, depth = q
        px, pz, elev = np.vstack(chunks).T
        normal = (x-px)*nx + (pz-z)*nz
        middle = abs((px-x)*nz + (pz-z)*nx) < .83
        roof = elev[middle & (normal > .27) & (normal < depth-.27)]
        rear = elev[middle & (normal > depth+.41) & (normal < depth+1.48)]
        if len(roof) < 6 or len(rear) < 3:
            continue
        drop = float(np.median(roof) - np.median(rear))
        yield [ident, len(roof), len(rear), round(float(np.median(roof) - floor), 2),
               round(drop, 2)]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('audit', type=Path)
    parser.add_argument('tiles', nargs='+', type=Path)
    args = parser.parse_args()
    rows = json.loads(args.audit.read_text())
    checks = []
    for path in args.tiles:
        records = list(controls(rows, path))
        print(path.stem, records)
        checks.extend(records)
    if checks:
        q = np.array(checks)
        print('sites', len(q), 'roof and rear samples', q[:, 1:3].sum(axis=0),
              'median estimated height, rear drop', np.median(q[:, 3:], axis=0),
              'drop over 1 m', (q[:, 4] > 1).sum())
