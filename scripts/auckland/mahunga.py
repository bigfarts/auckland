"""Replay the 2024 roof observations and outline checks at 13 Mahunga Drive."""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import base64
import gzip
import json
import math
import struct

import numpy as np
import shapely as sh

survey = import_module('slab-coverage').survey


def original(key, anchor):
    data = (Path('Auckland-data')/'sheets'/(key+'.js')).read_bytes()
    sheet = gzip.decompress(base64.b64decode(data.split(b'"')[3]))
    size = struct.unpack_from('<I', sheet, 16)[0]

    def path(p):
        return np.asarray(p).reshape(-1, 2)*.1+anchor

    return {r[0]: sh.Polygon(path(r[1]), [path(p) for p in r[11]] if len(r) > 11 and r[11] else [])
            for r in json.loads(sheet[-size:])['b']}


def fit(laser, local, label, region, heights):
    h = laser[:, 2]
    q = sh.contains_xy(region, *local.T) & (h > heights[0]) & (h < heights[1])
    x, z, h = laser[q].T
    # Hold out complete two-metre cells, even across the bounds of
    # fitting windows. Reject residual outliers only in the training set.
    hold = ((x//2 + 7*(z//2)) % 5 == 0)
    a = np.column_stack([np.ones(len(h)), local[q]])
    keep = ~hold
    for _ in range(5):
        p = np.linalg.lstsq(a[keep], h[keep], rcond=None)[0]
        keep = ~hold & (abs(a@p-h) < .11)
    e = abs(a@p-h)[hold]
    print(label, 'plane', p.round(5), 'hold', len(e), 'median/P90', np.quantile(e, [.5, .9]).round(4))


def controls(laser, roof):
    # No height filtering or slope trimming here. Keep mechanical plant,
    # flashing, braces and parapets with the same sampling as the roof.
    beams = {}
    for x, z, h in laser[sh.contains_xy(roof.buffer(-.63), *laser[:, :2].T)]:
        cell = int(np.floor(x*2)), int(np.floor(z*2))
        if cell not in beams or beams[cell][2] < h:
            beams[cell] = [float(x), float(z), float(h)]
    print('rays', len(beams))
    return list(beams.values())


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BB32_1000_0108 LAZ or single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 3745000) & (x < 3815000) & (z > 9784000) & (z < 9842000)]*.001
    origin = [3751, 9799.7]
    a = math.atan2(-10.91, 43.89)+.038
    c, s = math.cos(a), math.sin(a)
    rotation = np.array([[c, -s], [s, c]])
    local = (laser[:, :2]-origin)@rotation
    fit(laser, local, 'north', sh.box(6, 10, 43, 22), (15, 18))
    fit(laser, local, 'south', sh.box(6, 24, 43, 36), (15, 18))
    fit(laser, local, 'loading', sh.box(6, 0, 43, 8), (12, 15))
    fit(laser, local, 'office', sh.box(45, 21, 49.6, 36), (13, 14.4))

    def plan(outline):
        return sh.Polygon(np.asarray(outline)@rotation.T+origin)

    wall = plan([[5.16, 8.96], [5.16, 37.19], [51.22, 37.19],
                 [49.66, 22.11], [43.89, 22.11], [43.89, 8.96]])
    roof = plan([[5.16, -1.04], [5.16, 37.19], [51.72, 37.19],
                 [50.02, 20.64], [43.89, 20.64], [43.89, -1.04]])
    prior = original('3_8', [3600, 9600])
    former = prior.pop(4161649)
    assert wall.contains(former)
    print('former', round(former.area, 1))
    for key, p in [('wall', wall), ('roof', roof)]:
        gap = min(p.distance(g) for g in prior.values())
        assert gap > 3
        print(key, 'm2', round(p.area, 1), 'gap', round(gap, 3))
    args.output.write_text(json.dumps(controls(laser, roof), separators=(',', ':')))


if __name__ == '__main__':
    main()
