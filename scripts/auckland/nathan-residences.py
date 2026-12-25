"""Check the measured stepped outline and prepare laser-to-mesh control rays."""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import base64
import gzip
import json
import struct

import numpy as np
import shapely as sh

survey = import_module('slab-coverage').survey


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('controls', type=Path)
    opts = parser.parse_args()
    x, z, y = survey(opts.source).T*.001
    clip = (x > 2673) & (x < 2762) & (z > 704) & (z < 787)
    x, z, y = x[clip], z[clip], y[clip]
    direction = np.array([43.85, -48.6])
    direction /= np.linalg.norm(direction)
    axis = np.array([direction, [-direction[1], direction[0]]])
    start = np.array([2685.15, 760.45])
    u, v = axis @ (np.array([x, z])-start[:, None])

    # Measure each straight outer return independently. The inner corners
    # and outlying projecting balustrades do not set the wall plane.
    base = [[-.55, -.57], [-.55, 23.19], [41.46, 23.19],
            [41.46, 35.09], [65.27, 35.09], [65.27, -.57]]
    upper = [[1.68, -.36], [1.68, 22.94], [43.12, 22.94],
             [43.12, 31.90], [63.22, 31.90], [63.22, -.36]]
    footprint = sh.Polygon(np.array(base)@axis+start)
    for loop, low, high in [(base, 74.1, 74.8), (upper, 80.9, 81.52)]:
        for i, a in enumerate(loop):
            vec = np.subtract(loop[(i+1) % 6], a)
            w = np.linalg.norm(vec)
            c, s = vec/w
            along = (u-a[0])*c+(v-a[1])*s
            offset = -(u-a[0])*s+(v-a[1])*c
            pick = ((along > .7) & (along < w-.7) & (abs(offset) < 1.6)
                    & (y > low) & (y < high))
            groups = np.floor(along/2).astype(int) % 2
            edges = [np.quantile(offset[pick & (groups == j)], .95) for j in (0, 1)]
            print(low, i, int(pick.sum()), np.round(edges, 3).tolist())
    data = (Path('Auckland-data')/'sheets'/'2_0.js').read_bytes()
    sheet = gzip.decompress(base64.b64decode(data.split(b'"')[3]))
    size = struct.unpack_from('<I', sheet, 16)[0]
    old = [sh.Polygon(np.asarray(r[1]).reshape(-1, 2)*.1+[2400, 0])
           for r in json.loads(sheet[-size:])['b'] if r[0] in (3961178, 3961180, -166256534247)]
    assert len(old) == 3
    prior = sh.unary_union(old)
    print('plan m2', round(footprint.area, 1), 'covered by prior', round(footprint.intersection(prior).area, 1))

    # A single roof hit can stand in front of a parapet in the same
    # cell. Use one upper envelope observation per 50 cm square.
    core = footprint.buffer(-.65)
    mask = sh.contains_xy(core, x, z)
    samples = {}
    for a, b, h in zip(x[mask], z[mask], y[mask]):
        key = (int(a*2), int(b*2))
        if key not in samples or samples[key][2] < h:
            samples[key] = [float(a), float(b), float(h)]
    pts = np.asarray(list(samples.values()))
    print('roof rays', len(pts), 'outside previous', int((~sh.contains_xy(prior, *pts.T[:2])).sum()))
    opts.controls.write_text(json.dumps(pts.tolist(), separators=(',', ':')))


if __name__ == '__main__':
    main()
