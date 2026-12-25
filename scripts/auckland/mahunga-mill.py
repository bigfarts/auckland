"""Replay outline and height checks for Mahunga Drive factory 4076293."""
from argparse import ArgumentParser
from pathlib import Path
import math
import json

import numpy as np
import shapely as sh
from mahunga import survey, original, controls, fit


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BB32_1000_0108 LAZ or class 6 single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    xyz = survey(args.las)
    x, z, _ = xyz.T
    laser = xyz[(x > 3699000) & (x < 3797000) & (z > 9700000) & (z < 9813000)]*.001
    origin = [3702.5, 9730.25]
    a = math.atan2(-14.6, 69.1)+.0102
    c, s = math.cos(a), math.sin(a)
    axes = np.array([[c, -s], [s, c]])
    local = (laser[:, :2]-origin)@axes

    def ring(plan):
        return sh.Polygon(np.asarray(plan)@axes.T+origin)

    wall = ring([[.48, -.13], [.48, 64.16], [45.7, 64.16], [45.7, 71.12], [57.87, 71.12],
                 [57.87, 64.16], [61.21, 64.16], [61.21, 37.08], [70.92, 37.08], [70.92, -.13]])
    roof = ring([[.22, -.41], [.22, 15.08], [.48, 15.08], [.48, 64.39], [10.89, 64.39],
                 [10.89, 64.16], [45.7, 64.16], [45.7, 71.12], [57.87, 71.12], [57.87, 64.16],
                 [61.21, 64.16], [61.21, 50.854], [62.698, 50.854], [62.698, 46.886],
                 [61.21, 46.886], [61.21, 37.08], [70.92, 37.08], [70.92, 22.221],
                 [73.948, 22.221], [73.948, 16.039], [70.92, 16.039], [70.92, 15.08],
                 [71.39, 15.08], [71.39, -.41], [62, -.41], [62, -6.064],
                 [45.26, -6.064], [45.26, -.41]])
    plans = original('3_8', [3600, 9600])
    former = plans.pop(4076293)
    print('prior, revised, roof area', *(round(p.area, 2) for p in [former, wall, roof]))
    assert wall.is_valid and roof.is_valid
    other = min(roof.distance(p) for p in plans.values())
    assert other > 3
    print('nearest other archived plan', round(other, 2))
    for name, box, band in [
        ('north', (1, .5, 62, 6.8), (13.7, 16)),
        ('north return', (1, 8, 62, 14.7), (13.7, 16)),
        ('east hip', (66.8, 6, 71, 8.7), (13.75, 16)),
        ('west', (2, 16, 10, 63), (12, 14.7)),
        ('office', (62, 18, 68.9, 36), (11, 12.6)),
        ('one', (11, 16, 59, 24.2), (10.5, 13.36)),
        ('two', (11, 26, 59, 34), (10.5, 13.36)),
        ('three', (11, 35.5, 59, 43.7), (10.5, 13.36)),
        ('four', (11, 45.5, 59, 53.1), (10.5, 13.36)),
        ('rear', (12, 54, 54, 61), (13.6, 16.4)),
        ('rear return', (11, 62.5, 56, 63.3), (13, 13.67)),
        ('extension', (46, 65.6, 56, 70.6), (10, 11.6)),
        ('dock', (46, -5.6, 61, -.9), (11, 14.4))
    ]:
        fit(laser, local, name, sh.box(*box), band)

    # The small lower plane west of the canopy is behind the surface
    # directly overhead. Hold to the class 6 single-return sample here.
    u, v = local.T
    y = laser[:, 2]
    reach = (u > 35.9) & (u < 41) & (v > -.59) & (v < .46)
    shutter = v[reach & (y > 5.34) & (y < 8.14)]
    upper = v[reach & (y > 10) & (y < 11.3)]
    print('north recess', len(shutter), np.median(shutter), len(upper), np.median(upper))
    assert len(shutter) >= 10 and len(upper) >= 10
    assert .19 < np.median(shutter) < .31 and -.31 < np.median(upper) < -.17
    assert .42 < np.median(shutter)-np.median(upper) < .56

    # At all nine old rooftop rectangles the sampled returns follow
    # the varying base of a sawtooth. Check those planes independently.
    old = np.array([[1450, 1408], [1504, 1396], [1398, 1428], [1267, 1520], [1320, 1511],
                    [1215, 1537], [1419, 1509], [1323, 1529], [1374, 1521]])*.1+[3600, 9600]
    for i, (u, v) in enumerate((old-origin)@axes):
        nearby = (abs(local[:, 0]-u) < 1.12) & (abs(local[:, 1]-v) < .97)
        samples = local[nearby, 1]
        h = 6.969+.24676*samples if i < 3 else 4.569+.24746*samples
        e = abs(h-laser[nearby, 2])
        assert len(e) >= 15 and np.median(e) < .052
        print('prior fixture', i, len(e), np.round(np.quantile(e, [.5, .9]), 4))
    sample = controls(laser, roof)
    print('prior misses', int((~sh.contains_xy(former, *np.asarray(sample)[:, :2].T)).sum()))
    args.output.write_text(json.dumps(sample, separators=(',', ':')))


if __name__ == '__main__':
    main()
