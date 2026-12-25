"""Replay the 2024 roof and plan checks on Tennyson Avenue, Takapuna."""
from argparse import ArgumentParser
from datetime import datetime, timezone, timedelta
import json
import math
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
import shapely as sh

from mahunga import fit, controls, survey, original


def dates(path, origin, rotation):
    import laspy
    seen = {}
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        assert src.header.global_encoding.gps_time_type == 1
        for q in src.chunk_iterator(300000):
            mask = (np.asarray(q.classification) == 6) & (np.asarray(q.number_of_returns) == 1)
            coords = np.c_[np.asarray(q.x)[mask]-1756000, 5919600-np.asarray(q.y)[mask]]
            u, v = ((coords-origin)@rotation).T
            group = ((u > 0) & (u < 26) & (v > 3) & (v < 41))
            flights = np.asarray(q.point_source_id)[mask][group]
            time = np.asarray(q.gps_time)[mask][group]
            for n in np.unique(flights):
                seen[n] = min(seen.get(n, np.inf), float(time[flights == n].min()))
    epoch = datetime(1980, 1, 6, tzinfo=timezone.utc)
    for n, t in seen.items():
        when = epoch+timedelta(seconds=t+1e9-18)
        print('flight', int(n), when.astimezone(ZoneInfo('Pacific/Auckland')))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA32_1000_2805 LAZ or class 6 single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 1995000) & (x < 2055000) & (z > -6910000) & (z < -6845000)]*.001
    origin = [2002.6, -6889.45]
    a = math.radians(-27.06)
    c, s = math.cos(a), math.sin(a)
    rotation = np.array([[c, -s], [s, c]])
    if args.las.suffix != '.npz':
        dates(args.las, origin, rotation)
    local = (laser[:, :2]-origin)@rotation

    def plan(poly):
        return sh.Polygon(np.asarray(poly)@rotation.T+origin)

    front = plan([[-.78, 2.62], [-.78, 10.65], [1.18, 10.65], [1.18, 16.18],
                  [-.78, 16.18], [-.78, 22.92], [27.77, 22.92], [27.77, 2.62]])
    back = plan([[-.39, 28.78], [-.39, 41.42], [26.71, 41.42], [26.71, 28.78],
                 [16.21, 28.78], [16.21, 26.78], [10.71, 26.78], [10.71, 28.78]])
    old = original('1_-6', [1200, -7200])
    ids = [3820328, 3820330, 3820331, 3820332, -165245250597]
    former = sh.union_all([old.pop(k) for k in ids])
    wall = front.union(back)
    print('front, rear, inner gap', round(front.area, 1), round(back.area, 1), round(front.distance(back), 2))
    print('former, intersection', round(former.area, 1), round(former.intersection(wall).area, 1))
    print('closest', min((wall.distance(roof), k) for k, roof in old.items()))
    assert all(not wall.intersects(q) for q in old.values())

    for label, bounds, h in [
        ('street', [8, 4, 20, 10], (29.7, 30.5)),
        ('west', [1.5, 9, 6, 16], (29.7, 30.5)),
        ('east', [23, 9, 27, 16], (29.7, 30.5)),
        ('court', [8, 16.8, 22, 22.2], (29.7, 30.5)),
        ('rear north', [11, 29, 22, 33.3], (26.7, 27.5)),
        ('rear south', [11, 36, 21, 41], (26.7, 27.5)),
        ('rear east', [23, 32, 26.2, 38], (26.7, 27.5)),
        ('terrace', [.8, 30, 9, 41], (23.5, 24.4)),
    ]:
        fit(laser, local, label, sh.box(*bounds), h)
    u, v = local.T
    y = laser[:, 2]
    for low, high in [(2, 10), (11, 19.3), (20, 25.4)]:
        p = (v > 3.1) & (v < 4.61) & (u > low) & (u < high) & (y > 29.75) & (y < 30.27)
        print('front', low, int(p.sum()), np.array([u[p].min(), u[p].max()]).round(2))
    bridge = (v > 23) & (v < 26.7) & (u > 10.8) & (u < 13.23)
    print('bridge', bridge.sum(), np.quantile(y[bridge], [.1, .5, .9]).round(2))
    samples = controls(laser, wall)
    args.output.write_text(json.dumps(samples)+'\n')


if __name__ == '__main__':
    main()
