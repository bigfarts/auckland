"""Check slab and guard-height echoes without feeding them into the grid fit.

Use the JSON from balcony-ground.py followed by classified LINZ Auckland
2024 LAZ tiles. Exclude noise and later returns. A point can be under leaves,
so only count the first echo reaching a low surface as evidence of open air.
"""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json

import laspy
import numpy as np
from scipy.spatial import cKDTree


def signatures(row, points):
    x, z, y, nx, nz, width = row[-1]
    along, distance, height = points.T
    valid = abs(along) < width * 50 - 17
    inner = valid & (distance >= -135) & (distance < -38)
    floor = valid & (distance >= 35) & (distance <= 94)
    edge = valid & (distance >= 48) & (distance <= 110)
    low = (floor | edge) & (height < -110)
    deck = floor & (height >= -76) & (height < 88)
    rail = edge & (height >= -36) & (height < 140)
    return Counter(
        spans=1, low=int(low.sum()), deck=int(deck.sum()), rail=int(rail.sum()),
        high=int((floor & (height > 88)).sum()), roof=int((inner & (height > 110)).sum()),
        sparse=int(low.sum() < 10), disputed=int(deck.any() or rail.any()),
    )


def read(file, rows, measure=signatures):
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as fp:
        left, bottom, _ = fp.header.mins
        right, top, _ = fp.header.maxs
        origin = np.array([left - 1756000, 5919600 - top])
        width, depth = right - left, top - bottom
        if width > 481 or depth > 721:
            raise ValueError('Expected NZTopo 1:1000 subdivisions')
        selected = []
        mask = np.zeros((int(depth) + 2, int(width) + 2), bool)
        for row in rows:
            x, z = np.array(row[-1][:2]) - origin
            if min(x, z, width - x, depth - z) < 6:
                continue
            selected.append((row, x, z))
            mask[int(z)-6:int(z)+7, int(x)-6:int(x)+7] = True
        if not selected:
            return
        parts = []
        for chunk in fp.chunk_iterator(500000):
            x = (np.asarray(chunk.x) - left).astype('f4')
            z = (top - np.asarray(chunk.y)).astype('f4')
            keep = mask[z.astype(int), x.astype(int)] & (np.asarray(chunk.return_number) == 1)
            cls = np.asarray(chunk.classification)
            keep &= (cls != 7) & (cls != 18)
            if keep.any():
                parts.append(np.column_stack([x[keep], z[keep], np.asarray(chunk.z)[keep]]).astype('f4'))
        pts = np.concatenate(parts) if parts else np.empty((0, 3))
        tree = cKDTree(pts[:, :2])
        for row, x, z in selected:
            _, _, y, nx, nz, w = row[-1]
            q = pts[tree.query_ball_point((x, z), 5.8)]
            dx, dz = q[:, 0] - x, q[:, 1] - z
            data = np.column_stack([dx*nz - dz*nx, dx*nx + dz*nz, q[:, 2] - y])
            yield row, measure(row, np.rint(data*100).astype(int))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('decisions', type=Path)
    parser.add_argument('tiles', nargs='+', type=Path)
    args = parser.parse_args()
    rows = [r for r, score in json.loads(args.decisions.read_text())]
    total, seen = Counter(), set()
    for tile in args.tiles:
        for row, obs in read(tile, rows):
            key = (row[1], *row[-1])
            if key in seen:
                raise ValueError('Overlapping laser samples for ' + str(key))
            seen.add(key)
            total.update(obs)
            if obs['disputed'] or obs['sparse']:
                print(tile.name, key, obs)
    print(total)


if __name__ == '__main__':
    main()
