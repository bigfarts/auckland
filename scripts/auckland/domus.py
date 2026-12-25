"""Compare Rose Road roof plates with BA31_1000_3750 and the 2017 plans."""
from argparse import ArgumentParser
from pathlib import Path
import math
import json

import numpy as np
import shapely as sh

from mahunga import fit, controls, survey, original


def frontage(path, origin, rotation):
    """Keep non-building returns for the three trees west of the frontage."""
    import laspy
    from datetime import datetime, timezone, timedelta
    from zoneinfo import ZoneInfo
    pieces = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        assert src.header.global_encoding.gps_time_type == 1
        for q in src.chunk_iterator(300000):
            x, z = np.asarray(q.x)-1756000, 5919600-np.asarray(q.y)
            m = (x > -270) & (x < -196) & (z > 169) & (z < 190)
            if m.any():
                pieces.append(np.c_[x[m], z[m], np.asarray(q.z)[m], np.asarray(q.classification)[m],
                                    np.asarray(q.point_source_id)[m], np.asarray(q.gps_time)[m]])
    p = np.vstack(pieces)
    u, v = ((p[:, :2]-origin)@rotation).T
    y, kind, flight, gps = p[:, 2:].T
    front = (kind == 6) & (u > 2.5) & (u < 34.9) & (v > -1) & (v < 4)
    toe = front & (y > 71.8) & (y < 72.1)
    print('upper front m', len(v[toe]), np.quantile(v[toe], [.1, .5, .9]).round(2))
    assert toe.sum() >= 10 and abs(np.median(v[toe])-3.03) < .12
    epoch = datetime(1980, 1, 6, tzinfo=timezone.utc)
    for n in np.unique(flight[front]):
        adjusted = float(gps[front & (flight == n)].min())
        when = epoch+timedelta(seconds=adjusted+1e9-18)
        print('flight', int(n), when.astimezone(ZoneInfo('Pacific/Auckland')))
    crown = (v > -5) & (v < .15) & (kind == 5)
    for west, east in [(-16, -10), (-10, -6), (-6, 0)]:
        m = (u > west) & (u < east) & crown
        print('berm', west, east, m.sum(), 'median U/V', np.median(u[m]).round(2),
              np.median(v[m]).round(2), 'P99 Y', np.quantile(y[m], .99).round(2))
        assert m.sum() > 55


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA31_1000_3750 LAZ or class-6 single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > -258000) & (x < -202000) & (z > 162000) & (z < 221000)]*.001
    origin = [-251, 181.81]
    a = math.radians(-4.12)
    c, s = math.cos(a), math.sin(a)
    rotation = np.array([[c, -s], [s, c]])
    if args.las.suffix != '.npz':
        frontage(args.las, origin, rotation)
    local = (laser[:, :2]-origin)@rotation
    u, v = local.T
    y = laser[:, 2]
    fit(laser, local, 'street', sh.box(10.5, 3.2, 24.8, 9), (73, 76))
    fit(laser, local, 'west', sh.box(3.52, 7.5, 7, 11.2), (73, 76))
    fit(laser, local, 'east', sh.box(29.63, 7.6, 34, 12.4), (73, 76))
    fit(laser, local, 'service-west', sh.box(8, 13, 13.2, 18.4), (73, 76))
    fit(laser, local, 'service-east', sh.box(23.6, 14, 30.35, 18), (73, 76))
    for h in (59, 62, 65, 68):
        pick = (u > 0) & (u < 36) & (v > -.24) & (v < 1.25) & (y > h-.3) & (y < h+.65)
        q = y[pick]
        print('Rose Road slab', h, len(q), np.quantile(q, [.1, .5, .9]).round(3))
        assert len(q) > 54 and abs(np.median(q)-h-.197) < .088

    def outline(q):
        return sh.Polygon(np.asarray(q)@rotation.T+origin)

    sides = [[0, 14.38], [5.45, 14.38], [5.45, 24.98], [2.22, 25.94], [3.61, 30.68],
             [16.91, 26.79], [16.91, 20.34], [19.04, 20.34], [19.04, 26.16], [30.96, 22.62],
             [30.96, 13.63], [36.49, 13.63], [36.49, 2.06]]
    deck = outline([[0, 0], *sides, [35.96, 2.06], [35.96, 0]])
    ground = outline([[0, .4], *sides, [36.49, .4], [36.06, .4], [36.06, 5.81],
                      [30.46, 5.81], [30.46, .4], [17.77, .4], [17.77, 1.43],
                      [13.01, 1.43], [13.01, .4]])
    prior = original('-1_0', [-1200, 0])
    old = sh.union_all([prior.pop(k) for k in (3977199, 3977201, 3977203)])
    clearance = min(ground.distance(q) for q in prior.values())
    print('old m²', old.area, 'ground m²', ground.area, 'deck m²', deck.area,
          'clearance', clearance)
    assert ground.is_valid and deck.is_valid and clearance > .08
    rays = np.asarray(controls(laser, deck))
    covered = sh.contains_xy(old, *rays[:, :2].T)
    print('over original', covered.sum(), 'beyond original', (~covered).sum(),
          'over 70 m', (rays[:, 2] > 70).sum())
    assert (~covered).sum() > 850 and (rays[:, 2] > 70).mean() > .97
    args.output.write_text(json.dumps(rays.round(3).tolist(), separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
