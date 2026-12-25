"""Replay the 2024 roof planes and retained-neighbour checks at 18 Kawana Street."""
from argparse import ArgumentParser
from pathlib import Path
import json
import math

import numpy as np
import shapely as sh

from mahunga import survey, original, fit, controls


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA31_1000_3049 LAZ or single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > -650000) & (x < -560000) & (z > -5525000) & (z < -5390000)]*.001
    origin = [-632.5, -5514.02]
    a = math.atan2(.69, 20.7)+.001
    c, s = math.cos(a), math.sin(a)
    rotation = np.array([[c, -s], [s, c]])
    local = (laser[:, :2]-origin)@rotation

    def plan(outline):
        return sh.Polygon(np.asarray(outline)@rotation.T+origin)

    def box(l, t, r, d):
        return plan([[l, t], [l, d], [r, d], [r, t]])

    for label, l, t, r, d, lo, hi in [
        ('W1', 0, 9, 18.4, 29.5, 17.3, 21),
        ('W3', 0, 30.79, 18.5, 51.9, 17.3, 21),
        ('W5', 0, 53, 18.5, 74.16, 18.4, 22),
        ('W7', 0, 75.58, 18.5, 98.4, 18.4, 22),
        ('E2', 40, 22.3, 59, 51.4, 17, 21),
        ('E4', 40, 53, 59, 74, 18, 22),
        ('E6', 40, 75.58, 59, 93, 18, 22),
        ('office W', 7.71, .48, 18.74, 7.01, 15, 17),
        ('office E front', 40, 10.4, 59, 15.12, 15, 16),
        ('office E rear', 40, 16.67, 59, 21.2, 15, 16),
        ('deck', 52, 6.62, 59.6, 9.62, 11, 12)
    ]:
        fit(laser, local, label, sh.box(l, t, r, d), (lo, hi))

    roof = [box(-1.1, .52, 7.69, 8.05), box(7.69, .018, 20.11, 8.05),
            box(-1.1, 8.05, 19.31, 99.36), box(39.12, 9.82, 60.8, 21.94),
            box(51.72, 6.31, 60.09, 9.82),
            plan([[39.6, 21.94], [39.6, 99.36], [59.96, 93.54], [59.96, 21.94]])]
    for label, wall, outer, t, d in [
        ('W1', 19.31, 24.82, 23.04, 29.98), ('W3', 19.31, 24.76, 30.3, 37.44),
        ('W5', 19.31, 24.79, 68.09, 75.04), ('W7', 19.31, 24.69, 75.36, 82.25),
        ('E2', 39.6, 34.24, 28.27, 35.74), ('E4', 39.6, 34.12, 68.07, 75.02),
        ('E6', 39.6, 34.09, 75.33, 82.44)
    ]:
        l, r = sorted((wall, outer))
        roof.append(box(l, t, r, d))
        fit(laser, local, 'cover '+label, sh.box(l+.6, t+.18, r-.18, d-.18), (14, 16.12))
    for wall, outer, t, d in [
        (19.31, 21.344, 42.08, 52.53), (19.31, 21.344, 52.67, 63.1),
        (19.31, 21.344, 88.31, 99.36), (39.6, 37.566, 52.67, 63.1),
        (39.6, 37.566, 87.97, 99.36)
    ]:
        roof.append(box(wall, t, outer, d))
    wall = sh.union_all([
        plan([[-1.1, .52], [-1.1, 99.36], [19.31, 99.36], [19.31, 8.05],
              [18.91, 8.05], [18.91, 1.39], [7.69, 1.39], [7.69, .52]]),
        plan([[39.93, 11.54], [39.93, 21.94], [39.6, 21.94], [39.6, 99.36],
              [59.96, 93.54], [59.96, 21.94], [60.8, 21.94], [60.8, 11.54]])])
    # Retain shared edges when rotating disconnected rectangles by
    # using a millimetre grid for the roof union.
    roof = sh.union_all(roof, grid_size=.001)
    prior = original('-1_-5', [-1200, -6000])
    former = sh.union_all([prior.pop(i) for i in [3824570, 3824571, 3824609, 3860733]])
    print('old m²', round(former.area, 1), 'retired m²', round(former.difference(wall).area, 1),
          'new m²', round(wall.difference(former).area, 1))
    for key, p in [('wall', wall), ('roof', roof)]:
        gap, neighbour = min((p.distance(g), i) for i, g in prior.items())
        assert gap > .5
        print(key, 'm²', round(p.area, 1), 'gap', round(gap, 3), 'neighbour', neighbour)
    for key, p in [('old-only', former.difference(roof)), ('new-only', roof.difference(former))]:
        inside = p.buffer(-.63)
        sample = laser[sh.contains_xy(inside, *laser[:, :2].T)]
        print(key, 'interior m²', round(inside.area, 1), 'returns', len(sample),
              'above 12 m', (sample[:, 2] > 12).sum())
    args.output.write_text(json.dumps(controls(laser, roof), separators=(',', ':')))


if __name__ == '__main__':
    main()
