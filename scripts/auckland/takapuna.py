"""Cross-check linked tower, podium, roof garden and canopies on BA32_1000_2705."""
from argparse import ArgumentParser
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

import numpy as np
import shapely as sh

from mahunga import controls, original


# Rounded NZTM in the same 5 cm grid as the route archive. © OpenStreetMap
# contributors, ODbL. Keep the domains separate from the new wall vertices.
sentinel = [
    [2035.75, -7393.3], [2062.7, -7409.5], [2047.95, -7433.8], [2021, -7417.6],
]
northcroft = [
    [2025.7, -7468.6], [2033.5, -7455.9], [2036, -7455.55], [2047.15, -7435.1],
    [2051, -7436.95], [2053.35, -7432.9], [2068.15, -7407.55], [2028, -7384.45],
    [2025.45, -7388.6], [2006.95, -7419], [1989.55, -7446.85], [1999.25, -7452.7],
]


byron = [
    [2024.85, -7295.85], [2042.85, -7291.9], [2046.6, -7286.35], [2044.65, -7277.5],
    [2042.4, -7267.3], [2039.55, -7265.55], [2036.7, -7263.85], [2018.7, -7267.75],
    [2014.95, -7273.3], [2016.25, -7277.95], [2019.15, -7292.35],
]
parking = [
    [2054.1, -7321.9], [2062.45, -7308.15], [2059.5, -7306.4], [2056.95, -7304.9],
    [2065.85, -7290.3], [2055.45, -7284.0], [2044.65, -7277.5], [2046.6, -7286.35],
    [2042.85, -7291.9], [2024.85, -7295.85], [2019.15, -7292.35], [2016.25, -7277.95],
    [2006.2, -7279.95], [2004.55, -7278.95], [1985.55, -7267.5], [1979.7, -7277.1],
]


def survey(path, bounds=(1968, -7476, 2100, -7225)):
    import laspy
    left, top, right, bottom = bounds
    rows = []
    flights = {}
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        assert src.header.global_encoding.gps_time_type == 1
        for q in src.chunk_iterator(300000):
            x, z = np.asarray(q.x)-1756000, 5919600-np.asarray(q.y)
            mask = (x > left) & (x < right) & (z > top) & (z < bottom)
            if not mask.any():
                continue
            ids = np.asarray(q.point_source_id)[mask]
            t = np.asarray(q.gps_time)[mask]
            for v in np.unique(ids):
                flights[v] = min(flights.get(v, np.inf), float(t[ids == v].min()))
            rows.append(np.column_stack([
                x[mask], z[mask], np.asarray(q.z)[mask], np.asarray(q.classification)[mask],
                ids, np.asarray(q.number_of_returns)[mask]]))
    epoch = datetime(1980, 1, 6, tzinfo=timezone.utc)
    for n, t in flights.items():
        when = epoch+timedelta(seconds=t+1e9-18)
        print('flight', int(n), when.astimezone(ZoneInfo('Pacific/Auckland')))
    return np.vstack(rows)


def check(site, domain, plan="takapuna"):
    code = f"""import {{{site} as s}} from './src/auckland/architecture-{plan}-plan.js'
    console.log(JSON.stringify([s.former.map(q=>q[0]),s.units.map(u=>u.trace.map(p=>s.point(...p)))]))"""
    ids, rings = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
    old = original('1_-7', [1200, -8400])
    former = sh.union_all([old.pop(k) for k in ids])
    walls = sh.union_all([sh.Polygon(r) for r in rings])
    print(site, 'former, overlap, new, OSM, OSM overlap', [round(q.area, 1) for q in
          (former, former.intersection(walls), walls, domain, domain.intersection(walls))])
    print('nearest retained wall', min((walls.distance(p), k) for k, p in old.items()))
    assert all(not walls.intersects(q) for q in old.values())


def local(data, xz, angle):
    a = np.deg2rad(angle)
    c, s = np.cos(a), np.sin(a)
    return ((data[:, :2]-xz) @ np.array([[c, -s], [s, c]])).T


def promenade(data):
    x, z, h, kind, flight, _ = data.T
    u, v = local(data, [2044.345, -7416.968], -30.96)
    valid = (kind != 18) & (kind != 7)
    for l, t, r, d in [(21.34, -9.824, 28.69, 3.94), (18.54, -41.02, 25.85, -27.233)]:
        m = valid & (u > l) & (u < r) & (v > t) & (v < d)
        ground = m & (kind == 2)
        roof = m & (h > 20.8)
        print('pedestrian roof', int(m.sum()), 'ground', int(ground.sum()), 'overhead', int(roof.sum()))
        assert ground.sum() > 250 and roof.sum() >= 500 and len(np.unique(flight[ground])) == 2
        assert not np.any(m & (h > 18) & (h < 20.4))
        for axis in np.linspace(l, r, 6):
            a = roof & (np.abs(u-axis) < .164)
            assert a.sum() > 16
            print('rail', round(axis, 3), round(float(np.median(h[a])), 3), int(a.sum()))
        centre = roof & (np.abs(u-(l+r)*.5) < .39)
        print('centre channel', np.quantile(h[centre], [.15, .85]).round(3))
    for l, t, r, d in [(22, 6, 28, 13), (21, -22, 26.6, -15), (18.5, -49.1, 25.5, -42.7)]:
        bed = valid & (u > l) & (u < r) & (v > t) & (v < d) & (h > 17.872) & (h < 19)
        print('planted bed', int(bed.sum()), np.quantile(u[bed], [.03, .97]).round(3),
              np.quantile(v[bed], [.03, .97]).round(3), np.quantile(h[bed], [.5, .97]).round(3))
        assert bed.sum() > 180 and 18.5 < np.median(h[bed]) < 18.8


def first(data):
    x, z, h, kind, flight, n = data.T
    u, v = local(data, [2044.345, -7416.968], -30.96)
    area = sh.Polygon(northcroft)
    tower = sh.Polygon(sentinel)
    check('sentinel', area)
    limit = sh.contains_xy(area, x, z)
    mast = limit & (kind != 7) & (kind != 18) & (h > 141)
    print('upper mast', len(h[mast]), np.median(u[mast]), np.median(v[mast]), h[mast].max())
    assert (kind[mast] == 1).all() and np.ptp(u[mast]) < 1.3 and np.ptp(v[mast]) < 1.6
    wall = limit & (kind == 6) & (n == 1) & (h > 30) & (h < 115)
    for strip in np.unique(flight[wall]):
        candidate = wall & (flight == strip)
        ix = np.rint((h-26.79)/3.596)
        mask = candidate & (abs(h-26.79-ix*3.596) < .16)
        print(int(strip), 'slab edges', int(mask.sum()), 'pitch/base',
              np.polyfit(ix[mask], h[mask], 1).round(4))
        for axis, tangent in [(u, v), (-u, v), (v, u), (-v, u)]:
            mask = candidate & (abs(tangent) < 11.5) & (abs(axis-12.2) < .53)
            if mask.sum() >= 32:
                print('wall', int(mask.sum()), np.quantile(axis[mask], [.1, .5, .9]).round(3))
    for i, j in [(2035, -7455), (2037, -7447), (2009, -7434), (2022, -7434),
                 (2042, -7434), (2030, -7429), (2009, -7423), (2012, -7415)]:
        a = (np.hypot(x-i-.5, z-j-.5) < 1.1) & (kind != 18) & (kind != 7)
        print('apparent ground tree', i, j, int(a.sum()), np.quantile(h[a], [.1, .5, .99]).round(3))
        assert h[a].size >= 30 and np.quantile(h[a], .1) > 20
    # Keep every non-noise return in the survey bands. Include low
    # unclassified or vegetation-labelled structures on the terrace.
    roof = sh.contains_xy(tower, x, z) & (kind == 6) & (n == 1) & (h > 115)
    terrace = area.difference(tower.buffer(1.5))
    estate = (kind != 7) & (kind != 18)
    return [controls(data[roof, :3], tower), controls(data[estate, :3], terrace)]


def frontage(u, v, h, kind, flight, n):
    # Two projections above the service route and two clipped beds
    # either side. The five raised panels interrupt the low parapet.
    valid = (kind != 7) & (kind != 18)
    front = valid & (v > 23) & (v < 24.67) & (u > 2.5) & (u < 36.6)
    tall = front & (h > 30.91) & (h < 31.51)
    for x in (4.85, 12.76, 20.8, 28.9, 35.2):
        q = tall & (abs(u-x) < 1.6)
        print('high panel', int(q.sum()), np.quantile(u[q], [.05, .95]).round(2), round(np.median(h[q]), 2))
        assert q.sum() > 16 and abs(np.median(h[q])-31.2) < .133
    for lo, hi, x0, x1, count, target in [(28.96, 29.78, 5.9, 34.1, 109, 29.37),
            (23.7, 24.49, 5, 36, 98, 24.15), (23, 23.51, 22, 27, 15, 23.25)]:
        q = front & (h > lo) & (h < hi) & (u > x0) & (u < x1)
        print('horizontal', int(q.sum()), np.quantile(h[q], [.1, .5, .9]).round(3))
        assert q.sum() >= count and abs(np.median(h[q])-target) < .129
    for l, r in [(15, 22), (28, 35)]:
        q = valid & (u > l) & (u < r) & (v > 23.4) & (v < 27.8) & (h > 20.07) & (h < 21.38)
        print('island', int(q.sum()), np.quantile(h[q], [.1, .5, .9]).round(3))
        assert q.sum() >= 194 and abs(np.median(h[q])-20.626) < .111
    q = valid & (u > -34.55) & (u < -33.623) & (v > 9.2) & (v < 14.48) & (h > 19.68)
    print('centre strip', int(q.sum()), np.quantile(h[q], [.1, .5, .9]).round(3))
    assert q.sum() >= 60 and abs(np.median(h[q])-20.838) < .063
    foliage = (kind >= 3) & (kind <= 5) & (n > 1)
    for l, t, r, d, peak in [(-42, 29, -28, 44, 29.30), (-23, 34, -15.5, 40, 26.37),
            (11, 34, 19.8, 40.1, 24.04), (28, 26, 46.5, 45, 34.13)]:
        q = foliage & (u > l) & (u < r) & (v > t) & (v < d) & (h > 19.3+(peak-19.3)*.405)
        print('branches', int(q.sum()), np.quantile(h[q], [.5, .987]).round(2),
              np.quantile(u[q], [.01, .99]).round(2), np.quantile(v[q], [.01, .99]).round(2))
        assert q.sum() > 80 and len(np.unique(flight[q])) == 2
        assert abs(np.quantile(h[q], .987)-peak) < .27


def second(data):
    x, z, h, kind, flight, n = data.T
    u, v = local(data, [2020.6, -7291.85], -31.92)
    tower = sh.Polygon(byron)
    domain = sh.union_all([tower, sh.Polygon(parking)])
    check('spencer', domain, 'spencer')
    limit = (u > -45) & (u < 38) & (v > -10) & (v < 34)
    building = limit & (kind == 6) & (n == 1)
    wall = building & (h > 31) & (h < 80)
    for strip in np.unique(flight[wall]):
        ix = np.rint((h-36.66)/2.897)
        a = wall & (flight == strip) & (ix >= 0) & (abs(h-36.66-ix*2.897) < .157)
        rise, first = np.polyfit(ix[a], h[a], 1)
        print(int(strip), 'slab edges', int(a.sum()), 'pitch/base', round(rise, 4), round(first, 4))
        assert abs(rise-2.89749) < .004 and abs(first-36.658) < .04
    # Fold the four diagonal wings onto a single elevation.
    east, south = u+3.776, v-11.984
    nx, nz = abs(east-south)/np.sqrt(2), abs(east+south)/np.sqrt(2)
    along, out = np.minimum(nx, nz), np.maximum(nx, nz)
    for lo, hi, r in [(3.93, 6.153, 15.023), (7, 13.08, 14.067)]:
        a = wall & (along > lo) & (along < hi) & (h < 38) & (abs(out-r) < .826)
        print('pier', a.sum(), np.quantile(out[a], [.1, .5, .9]).round(3))
        assert a.sum() >= 27 and abs(np.median(out[a])-r) < .092
    for lo, hi in [(36, 39), (42, 75)]:
        a = wall & (h > lo) & (h < hi) & (abs(abs(east)-abs(south)) > 18 if lo < 40 else along > 10.95)
        radial = np.maximum(abs(east[a]), abs(south[a]))
        print('corner', int(a.sum()), np.quantile(radial, [.05, .5, .95]).round(2))
    for l, t, r, d in [(19, -6, 35, 22), (-37.7, -2.9, -26, 1), (-12, 4, 4, 19)]:
        a = building & (u > l) & (u < r) & (v > t) & (v < d)
        print('height', int(a.sum()), np.quantile(h[a], [.01, .5, .99]).round(2))
    mast = limit & (h > 94) & (kind == 6)
    print('aerial', int(mast.sum()), h[mast].max(), np.median(u[mast]), np.median(v[mast]))
    assert mast.sum() >= 5 and np.ptp(u[mast]) < .861 and np.ptp(v[mast]) < .86
    frontage(u, v, h, kind, flight, n)
    original_site = original('1_-7', [1200, -8400])[3820210]
    return [controls(data[building, :3], original_site), controls(data[building, :3], domain)]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    points = survey(args.las)
    promenade(points)
    args.output.write_text(json.dumps({'sentinel': first(points), 'spencer': second(points)}))
