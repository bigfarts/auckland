"""Audit the six new teaching roofs at Manurewa Central School."""
from argparse import ArgumentParser
from pathlib import Path
import math
import json

import numpy as np
import shapely as sh
from mahunga import survey, original, controls

# Independent field reference. Axes follow the high edge of each steep sheet.
ORIGINS = [
    (12623.147, 18360.965, -.37693), (12652.360, 18349.424, -.37740),
    (12681.551, 18337.908, -.376), (12662.396, 18389.939, 1.011796),
    (12709.444, 18353.902, 2.586093), (12720.868, 18323.201, 1.089946)
]
ROOF = [
    [-12.59, -8.862], [-12.59, -.74], [-13.12, -.74], [-13.12, 9.04],
    [-6.16, 9.04], [-3.46, 7.88], [11.72, 7.88], [11.72, 0],
    [12.59, 0], [12.59, -8.862]
]
WALL = [
    [-11.72, -8.13], [-11.72, -.74], [-12.72, -.74], [-12.72, 6.77],
    [-6.16, 6.77], [-6.16, 5.6], [10.91, 5.6], [10.91, -.74],
    [11.74, -.74], [11.74, -8.13]
]


def fit(laser, local, label, region):
    mask = sh.contains_xy(region, *local.T)
    x, z, h = laser[mask].T
    a = np.column_stack([np.ones(len(h)), local[mask]])
    # Complete spatial folds avoid point-level leakage. A fixed single
    # holdout can miss a narrow veranda aligned to the cell diagonal.
    partitions = (x//2+7*(z//2)) % 5
    errors = []
    for fold in np.unique(partitions):
        reserved = partitions == fold
        keep = ~reserved
        for _ in range(5):
            p = np.linalg.lstsq(a[keep], h[keep], rcond=None)[0]
            keep = ~reserved & (abs(a@p-h) < .11)
        errors.extend(abs(a@p-h)[reserved])
    stats = np.quantile(errors, [.5, .9])
    print(label, 'plane', p.round(5), 'controls', len(errors), 'median/P90', stats.round(4))
    assert stats[0] < .05 and stats[1] < .13


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BB32_1000_1327 LAZ or class 6 single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 12584000) & (x < 12754000) & (z > 18288000) & (z < 18445000)]*.001
    roofs, walls = [], []
    for i, (x, z, angle) in enumerate(ORIGINS):
        c, s = math.cos(angle), math.sin(angle)
        rotation = np.array([[c, -s], [s, c]])
        local = (laser[:, :2]-[x, z])@rotation
        roofs.append(sh.Polygon(np.asarray(ROOF)@rotation.T+[x, z]))
        walls.append(sh.Polygon(np.asarray(WALL)@rotation.T+[x, z]))
        for which, area in [('high', (-11.62, -8.36, 11.62, -.68)),
                            ('low', (-11.62, .81, 11.62, 5.67)),
                            ('veranda', (-4.57, 6.57, 11.1, 7.86))]:
            fit(laser, local, str(i+1)+' '+which, sh.box(*area))
    cover = sh.union_all(roofs)
    walls = sh.union_all(walls)
    assert len(walls.geoms) == len(cover.geoms) == 6 and cover.buffer(.0001).contains(walls)
    prior = original('10_15', [12000, 18000])
    for key in [-1062533317, -1062533322]:
        prior.pop(key)
    # Test for surviving building returns outside the six roofs. The local
    # terrain on each of these former plots is less than 39 m NZVD2016.
    total = area = 0
    for key in [4174153, 4174155, 4174156, 4174157, 4174158, 4174159, 4174851,
                4174853, 4174854, 4174855, 4174856, 4174857, 4174858, 4174859]:
        old = prior.pop(key)
        rest = old.buffer(-.39).difference(cover.buffer(.35))
        mask = sh.contains_xy(rest, *laser[:, :2].T) & (laser[:, 2] > 39)
        count = int(mask.sum())
        print(key, 'remaining area, returns', round(rest.area, 2), count)
        total += count
        area += rest.area
    print('outside replacements', round(area, 2), total)
    assert total < .03*area
    for key in [4174154, 4174850, 4174852]:
        rest = prior[key].buffer(-.39).difference(cover.buffer(.35))
        mask = sh.contains_xy(rest, *laser[:, :2].T) & (laser[:, 2] > 39)
        print('retained', key, round(mask.sum()/rest.area, 2), 'returns/m2')
        assert mask.sum() > 13*rest.area
    gap = min(walls.distance(p) for p in prior.values())
    print('wall area, roof area, gap', round(walls.area, 2), round(cover.area, 2), round(gap, 3))
    assert gap > 1
    args.output.write_text(json.dumps(controls(laser, cover), separators=(',', ':')))


if __name__ == '__main__':
    main()
