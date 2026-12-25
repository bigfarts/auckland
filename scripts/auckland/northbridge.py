"""Replay the four Northbridge roof and ground checks on Akoranga Drive."""
from argparse import ArgumentParser
from datetime import datetime, timezone, timedelta
import json
import math
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

import numpy as np
import shapely as sh

from mahunga import fit, controls, survey, original


# Projected OSM reference ways, local metres. © OpenStreetMap contributors,
# ODbL 1.0. Keep the sampling domain independent of the fitted walls.
ways = {
    832516648: [
        [652.7, -6466.85], [652.25, -6466.45], [641.25, -6455.95], [648.65, -6448.3],
        [649.25, -6448.8], [656.9, -6440.7], [658.45, -6439.1], [655.5, -6436.1],
        [661.55, -6430.0], [664.5, -6432.85], [665.7, -6431.6], [672.05, -6425.05],
        [677.75, -6419.1], [678.05, -6418.85], [690.9, -6428.6], [660.05, -6461.1],
        [659.1, -6460.15],
    ],
    1088754398: [
        [690.9, -6428.6], [678.05, -6418.85], [684.6, -6409.55], [681.35, -6407.2],
        [686.15, -6400.3], [689.7, -6402.45], [690.35, -6401.55], [701.85, -6385.65],
        [714.3, -6394.6], [710.35, -6400.15], [711.1, -6400.55],
    ],
    1088754399: [
        [714.3, -6394.6], [701.85, -6385.65], [700.6, -6384.75], [713.25, -6367.15],
        [710.7, -6365.3], [715.3, -6358.8], [715.65, -6358.3], [718.3, -6360.1],
        [720.55, -6357.05], [720.2, -6356.75], [722.9, -6353.9], [733.85, -6341.75],
        [736.15, -6343.5], [744.95, -6349.6], [733.25, -6362.65], [737.1, -6365.35],
        [720.3, -6388.55], [718.6, -6387.15], [714.45, -6392.9], [715.15, -6393.55],
    ],
    1088754400: [
        [737.55, -6342.1], [736.15, -6343.5], [733.85, -6341.75], [722.9, -6353.9],
        [719.5, -6350.85], [696.75, -6330.25], [690.95, -6325.0], [690.75, -6324.85],
        [699.6, -6315.05], [702.95, -6311.3], [706.7, -6314.55], [720.65, -6326.75],
        [721.6, -6327.5], [723.55, -6325.3], [729.9, -6331.4], [728.2, -6333.45],
    ],
}


def check_flight(path, roof, garden):
    import laspy
    seen = {}
    counts = np.zeros(256, dtype=int)
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        assert src.header.global_encoding.gps_time_type == 1
        for q in src.chunk_iterator(300000):
            classes = np.asarray(q.classification)
            mask = (classes == 6) & (np.asarray(q.number_of_returns) == 1)
            x = np.asarray(q.x)-1756000
            z = 5919600-np.asarray(q.y)
            counts += np.bincount(classes[sh.contains_xy(garden, x, z)], minlength=256)
            group = mask & sh.contains_xy(roof, x, z)
            flights = np.asarray(q.point_source_id)[group]
            time = np.asarray(q.gps_time)[group]
            for n in np.unique(flights):
                seen[n] = min(seen.get(n, np.inf), float(time[flights == n].min()))
    print('3868745 ground, building, total', counts[2], counts[6], counts.sum())
    assert counts[2] > 350 and counts[6] == 0
    epoch = datetime(1980, 1, 6, tzinfo=timezone.utc)
    for n, t in seen.items():
        when = epoch+timedelta(seconds=t+1e9-18)
        print('flight', int(n), when.astimezone(ZoneInfo('Pacific/Auckland')))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA32_1000_2802 LAZ or class 6 single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 593000) & (x < 785000) & (z > -6504000) & (z < -6281000)]*.001
    samples = []
    roofs = []
    for way, ring in ways.items():
        shape = sh.Polygon(ring)
        roofs.append(shape)
        print(way, 'single returns', int(sh.contains_xy(shape, *laser[:, :2].T).sum()))
        samples.extend(controls(laser, shape))
    cover = sh.union_all(roofs)
    old = original('0_-6', [0, -7200])
    if args.las.suffix != '.npz':
        check_flight(args.las, cover, old[3868745])
    code = """import {northbridge as s} from './src/auckland/architecture-northbridge-plan.js'
    console.log(JSON.stringify([s.former.map(q=>q[0]),s.units.map(u=>u.outline.map(u.coords.point))]))"""
    ids, rings = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
    former = sh.union_all([old.pop(k) for k in ids])
    walls = sh.union_all([sh.Polygon(r) for r in rings])
    print('original, shared, new, roof', [round(q.area, 1) for q in
          (former, former.intersection(walls), walls, cover)])
    print('nearest retained wall', min((walls.distance(p), k) for k, p in old.items()))
    assert all(not walls.intersects(q) for q in old.values())

    def rotation(degrees):
        a = math.radians(degrees)
        c, s = math.cos(a), math.sin(a)
        return np.array([[c, -s], [s, c]])

    central = (laser[:, :2]-[700.6, -6384.75])@rotation(-35.71)
    end = (central-[1.59, -41.04])@rotation(-7.8)
    turn = (central-[.1, 38.07])@rotation(-6.5)
    for label, local, bounds, h in [
        ('Endeavour west', end, [2, -38, 7, -12], (33.4, 35)),
        ('Endeavour east', end, [10.7, -38, 15, -12], (33.4, 35)),
        ('Endeavour return', end, [2, -8, 15, -1], (34.6, 36.4)),
        ('Fernlea west', central, [3.5, -39, 9, -1], (33.4, 35.1)),
        ('Fernlea east', central, [11.8, -39, 17, -1], (33.4, 35.1)),
        ('Gardenia west', central, [3, 6, 8, 29], (39.6, 41.25)),
        ('Gardenia east', central, [12.8, 13, 17.3, 31], (39.6, 41.25)),
        ('Gardenia corner', turn, [10, 2, 13, 10], (41.6, 42.8)),
        ('Hauraki north', turn, [-36, .9, -2, 6.9], (39.8, 41.4)),
        ('Hauraki south', turn, [-35, 10, -2, 15], (39.8, 41.4)),
    ]:
        fit(laser, local, label, sh.box(*bounds), h)
    args.output.write_text(json.dumps(samples)+'\n')


if __name__ == '__main__':
    main()
