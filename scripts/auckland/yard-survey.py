"""Audit interpreted yard controls against 2024 NZTM / NZVD2016 LAS returns.

python scripts/auckland/yard-survey.py BA31_3631.laz BA31_3632.laz
Requires laspy with lazrs, numpy and scipy. No imagery or network required.
See yard-survey.md for control sources and uncertainty.
"""
import argparse
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.spatial import cKDTree


def read(files, bounds, pulses=False):
    west, east, north, south = bounds
    records = []
    for path in files:
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as tile:
            for block in tile.chunk_iterator(190000):
                x = np.asarray(block.x) - 1756000
                z = 5919600 - np.asarray(block.y)
                use = (x > west) & (x < east) & (z > north) & (z < south)
                if use.any():
                    fields = [
                        x[use], z[use], np.asarray(block.z)[use],
                        np.asarray(block.classification)[use], np.asarray(block.intensity)[use]
                    ]
                    if pulses:
                        fields.extend([np.asarray(block.return_number)[use],
                                       np.asarray(block.number_of_returns)[use]])
                    records.append(np.column_stack(fields))
    if not records:
        raise ValueError('No observations in the control area')
    return np.concatenate(records)


class Sample:
    def __init__(self, points, frame):
        x, z, c, s = frame
        near = points[np.sum((points[:, :2]-[x, z])**2, axis=1) < 34**2]
        self.u, self.w = ((near[:, :2]-[x, z]) @ [[c, s], [s, -c]]).T
        self.y, self.category, self.intensity = near[:, 2:5].T
        if near.shape[1] == 7:
            self.order, self.echoes = near[:, 5:7].T
        self.ground = self.category == 2
        xy = near[:, :2]
        if self.ground.sum() < 500:
            raise ValueError('Insufficient local ground support')
        _, ix = cKDTree(xy[self.ground]).query(xy, k=5)
        self.height = self.y - np.median(self.y[self.ground][ix], axis=1)

    def section(self, a, b, width, minimum, top, limit, required, absolute=False):
        # A narrow corridor around a chosen segment, excluding high wires
        # and deep canopy. The intensity measurement is independent of hue.
        x, z = a
        dx, dz = np.subtract(b, a)
        length = np.hypot(dx, dz)
        t = ((self.u-x)*dx+(self.w-z)*dz)/length
        v = ((self.w-z)*dx-(self.u-x)*dz)/length
        h = self.y if absolute else self.height
        region = (t >= 0) & (t < length) & (abs(v) < width)
        ok = region & (self.category < 7) & (h > minimum) & (h < limit)
        n = int(ok.sum())
        if required == 0:
            assert n <= 2 and self.ground[region].sum() > 22, (a, b, n)
            print('  opening', a, b, n, 'elevated returns')
            return
        assert n >= required, (a, b, n)
        centre = np.median(abs(v[ok]))
        crest = np.quantile(h[ok], .8)
        print('  edge', a, b, n, 'median plan distance', round(centre, 3),
              '80th percentile height', round(crest, 3))
        assert centre < min(.2, width*.75) and abs(crest-top) < .265, (a, b)

    def taper(self):
        # Compare the two shoulders of the apron against the middle
        # and a narrow strip following the adjacent planted edge.
        u, v = self.u, -self.w-7.65
        valid = self.ground & (v > .02) & (v < 2.51)
        groups = [(1.72+1.07*v, 4.43), (4.5, 7.5), (7.57, 8.44),
                  (1.12+.92*v, 1.78+.92*v)]
        medians = []
        for a, b in groups:
            values = self.intensity[valid & (u > a) & (u < b)]
            assert len(values) > 25
            medians.append(round(float(np.median(values))))
        print('  median left, centre, right and planted edge intensities', medians)
        assert max(medians[:3]) < .8*medians[3]

    def wheel_tracks(self, centre, near, far):
        local = self.ground & (self.w < near) & (self.w > far)
        medians = []
        for delta in (-.80, 0, .80):
            samples = self.intensity[local & (abs(self.u-centre-delta) < .211)]
            assert len(samples) > 32
            medians.append(round(float(np.median(samples))))
        print('  median left, centre, right intensities', medians)
        assert medians[1] > max(medians[0], medians[2])*1.21


def selwyn_walk(data):
    # The residential side of way 28462419. Near the junction, kerb
    # extensions and a sealed forecourt obscure the lawn contrast, so
    # use only the long, almost straight part of the street.
    xy = data[data[:, 3] == 2]
    road = np.array([[16917.65, 4421.15], [16846.75, 4472.4], [16813.5, 4496.35]])
    samples, offset = [], 0
    for a, b in zip(road[:-1], road[1:]):
        length = np.linalg.norm(b-a)
        tx, tz = (b-a) / length
        t, d = ((xy[:, :2]-a) @ [[tx, tz], [tz, -tx]]).T
        inside = (t >= 0) & (t < length)
        samples.append(np.c_[t[inside]+offset, d[inside]-4.86, xy[inside, 4]])
        offset += length
    along, lateral, strength = np.concatenate(samples).T
    fits = []
    for start in range(0, 116, 3):
        local = (along >= start) & (along < start+3) & (lateral > 1.88) & (lateral < 4.95)
        if local.sum() < 32:
            continue
        values = []
        for centre in np.arange(2., 4.91, .1):
            section = strength[local][abs(lateral[local]-centre) < .095]
            values.append(np.median(section) if len(section) >= 2 else 0)
        if sum(v > 2900 for v in values[:10]) < 5:
            continue
        lo = next((k for k in range(15, 4, -1) if values[k] > 2900), None)
        hi = next((k for k in range(17, 30) if values[k] > 2800), None)
        if lo is None or hi is None:
            continue
        width = (hi-lo-1)*.1
        if 1.05 < width < 1.8:
            fits.append([2 + (hi+lo)*.05, width])
    assert len(fits) >= 17
    centre, width = np.median(fits, axis=0)
    print('  paired transects', len(fits), 'centre, width', round(centre, 2), round(width, 2))
    assert abs(centre-3.60) < .07 and abs(width-1.3) < .11
    for d in [2.23, 3.60]:
        values = strength[(along < 115) & (abs(lateral-d) < .56)]
        grass = (values > 3000).sum()
        print('  high intensity ground', d, grass, 'of', len(values))
        assert len(values) > 750 and (grass/len(values) > .65 if d == 2.23 else grass/len(values) < .025)


def selwyn(data):
    selwyn_walk(data)
    print('4072972')
    p = Sample(data, (16666.8, 4480.8, .9994964753, .0317300468))
    # The crossing and the garden walk have separate grass shoulders.
    # Test the parking pad too. This distinguishes hard ground from
    # turf without assigning the material from intensity alone.
    for a, b, c, d, n, lawn in (
        (-7.75, -4.57, -8.5, -6.9, 82, False),
        (-4.26, -.82, -3.39, -1.1, 100, False),
        (7.47, 8.47, -5.72, -4.57, 16, False),
        (1, 3, -8.6, -7.4, 40, True),
        (10, 12, -5.9, -5.1, 22, True)
    ):
        sample = p.intensity[p.ground & (p.u > a) & (p.u < b) & (p.w > c) & (p.w < d)]
        assert sample.size >= n
        value = np.median(sample)
        print('  lawn' if lawn else '  paving', sample.size, 'median intensity', value)
        assert value > 3400 if lawn else value < 2400
    for a, b, c, d in ((-.45, 1.89, -3.8, -1.13), (3.5, 7.42, -4.84, -2.24)):
        inside = (p.u > a) & (p.u < b) & (p.w > c) & (p.w < d)
        upper = p.height[inside & (p.y > 24.6) & (p.y < 26.54)]
        assert upper.size > 98
        peak = np.quantile(upper, .95)
        print('  shrub', upper.size, '95th percentile', round(peak, 3))
        assert 2.1 < peak < 2.65
    print('4075709')
    p = Sample(data, (16848.5, 4490.4, -.78823398, .61537565))
    p.section((-2.51, -5.89), (14.285, -6.263), .24, 1.06, 1.614, 1.85, 25)
    p.section((14.55, -6.29), (16.42, -6.32), 1.42, .53, None, 2.24, 0)
    outer = (p.u > -.35) & (p.u < 13.95) & (p.w < -6.38 - .022*p.u) & (p.w > -7.57)
    leaves = outer & (p.category == 4) & (p.height > .27) & (p.height < 1.19)
    print('  outside palings', int(leaves.sum()), 'low class 4 returns')
    assert leaves.sum() >= 36
    print('4075712')
    p = Sample(data, (16811.4, 4515.5, -.83617677, .54846003))
    p.section((-2.317, -5.1), (14.113, -5.15), .273, 1.61, 1.98, 2.45, 55)
    p.section((11.43, -5.14), (13.86, -5.15), .31, 1.51, 2.02, 2.39, 6)
    print('4075739')
    p = Sample(data, (16901.2, 4449.2, -.82378339, .5669047))
    p.section((1.77, -3.08), (7.08, -2.98), .16, 1.28, 1.666, 1.91, 13)
    p.section((7.08, -2.98), (13.713, -2.841), .16, 1.19, 1.454, 1.77, 14)
    p.section((18.28, -2.744), (19.165, -2.562), .16, .97, 1.423, 1.85, 4)
    p.section((14.33, -2.817), (17.31, -2.733), .79, .45, None, 2.12, 0)
    # Compare the road crossing to its grass shoulders, then the wider
    # concrete turn and the narrow paving under the front windows.
    for a, b, left, right, lo, hi in [
        (14.69, 17.5, 11.4, 13.94, -7.15, -5.17),
        (7.95, 13.7, 2.19, 6.88, -2.39, -.94),
        (2.2, 7.5, 2.4, 6.9, -.35, 1.02),
    ]:
        hard = p.ground & (p.u > a) & (p.u < b) & (p.w > lo) & (p.w < hi)
        turf = p.ground & (p.u > left) & (p.u < right) & (p.w > min(lo, -2.39)) & (p.w < min(hi, -.94))
        values = [round(float(np.median(p.intensity[j]))) for j in (hard, turf)]
        print('  paving, lawn', int(hard.sum()), int(turf.sum()), 'median intensity', values)
        assert min(hard.sum(), turf.sum()) >= 28 and values[0] < .69*values[1]
    print('4075750')
    p = Sample(data, (16883.5, 4465.5, -.82676794, .56254313))
    p.section((-4.627, -5.982), (11.965, -5.58), .24, 1.12, 1.55, 1.73, 45)
    p.section((11.965, -5.58), (11.94, -.087), .27, 1.01, 1.46, 1.78, 15)
    p.section((12.59, -5.58), (15.51, -5.58), .88, .52, None, 2.72, 0)
    areas = []
    for lo, hi in [(12.46, 15.49), (6.3, 10.72)]:
        values = p.intensity[p.ground & (p.u > lo) & (p.u < hi) & (p.w < -.67) & (p.w > -3.72)]
        assert len(values) > 46
        areas.append(round(float(np.median(values))))
    print('  drive, lawn median intensities', areas)
    assert areas[0] < .61*areas[1]

    u, w = p.u, p.w
    live = np.isin(p.category, [3, 4, 5])
    yard = live & (u > 1.5) & (u < 6.2) & (w > -6.7) & (w < -3.4) & (p.height > 2.12)
    print('  feather palm', yard.sum(), 'upper returns, height', round(np.quantile(p.height[yard], .98), 2))
    assert yard.sum() >= 78 and 4.17 < np.quantile(p.height[yard], .98) < 4.7
    tree = live & (u > 1.5) & (u < 13.5) & (w > -15.4) & (w < -7.4) & (p.height > 2.12)
    # Position the fork by its low returns. A high-return centroid
    # alone would place the root on the asphalt beside a parked car.
    x = 16883.5-.82676794*u+.56254313*w
    z = 4465.5+.56254313*u+.82676794*w
    low = live & (np.hypot(x-16872.29, z-4461.81) < 1.02) & (p.height > .3) & (p.height < 1.75)
    base = p.ground & (np.hypot(x-16872.29, z-4461.81) < 1.5)
    tip = np.quantile(p.y[tree], .995) - np.median(p.y[base])
    extent = np.quantile(np.c_[x[tree], z[tree]], [.01, .99], axis=0)
    radii, centre = (extent[1]-extent[0])*.5, extent.mean(axis=0)
    print('  low fork', low.sum(), 'crown', tree.sum(), 'height', round(tip, 2),
          'centre', centre.round(2), 'radii', radii.round(2))
    assert low.sum() >= 8 and tree.sum() > 370 and base.sum() >= 20
    assert abs(tip-7.82) < .12 and max(abs(radii-[4.49, 3.35])) < .22
    assert max(abs(centre-[16871.11, 4460.06])) < .17


def hedges(control, files):
    """Use the actual compiled yard bases, gate axes and hedge spans."""
    rows = json.loads(control.read_text())
    origins = np.array([r['base'][:2] for r in rows])
    west, north = origins.min(axis=0)-35
    east, south = origins.max(axis=0)+35
    points = read(files, (west, east, north, south))
    for row in rows:
        print(row['id'])
        q = Sample(points, row['base'])
        for u, w, v, z, h, width in row['garden']:
            length = np.hypot(v-u, z-w)
            along = ((q.u-u)*(v-u)+(q.w-w)*(z-w))/length
            gap = abs((q.u-u)*(w-z)+(q.w-w)*(v-u))/length
            strip = (along >= 0) & (along < length) & (gap < width*.5)
            # Dense clipped rows include unclassified returns. Exclude
            # roofs, noise, ground cover and the overhead street trees.
            tips = strip & (q.category < 6) & (q.height > .4) & (q.height < 2.35)
            assert tips.sum() >= 5
            crest = np.quantile(q.height[tips], .8)
            print('  hedge', int(tips.sum()), 'elevated returns, 80th percentile height',
                  round(crest, 3), 'target', h)
            assert abs(crest-h) < .18
        if row.get('gates'):
            # Timber gates can be closed in the survey. The gaps in the
            # clipped hedge beyond them should all show bare ground.
            assert len(row['gates']) > 1
            y = q.y - row['datum']
            for centre, edge in row['gates']:
                lane = ((abs(q.u-centre) < .36) & (q.w < min(-3.28, edge-.47))
                        & (q.w > -4.96))
                ground = int(q.ground[lane].sum())
                raised = lane & (q.category < 6) & (q.height > .4) & (q.height < 2.25)
                # Returns on the two short side screens flank the gate.
                posts = ((abs(abs(q.u-centre)-.668) < .195) & (abs(q.w-edge) < 1.18)
                         & (y > 1.35) & (y < 1.91))
                print('  gate', round(centre, 3), ground, 'ground,',
                      int(raised.sum()), 'elevated,', int(posts.sum()), 'on screens')
                assert ground >= 8 and not raised.any() and posts.sum() >= 5
            continue
        route = (abs(q.u-row['u']) < .365) & (q.w > -3.4) & (q.w < -.61)
        ground = q.ground[route].sum()
        raised = (route & (q.height > .42) & (q.height < 2.23)).sum()
        print('  approach', int(ground), 'ground,', int(raised), 'elevated returns')
        assert ground > 17 and raised == 0


def paired(data):
    print('4101327')
    rows = json.loads(Path(__file__).with_name('veranda-surveys.json').read_text())
    row = next(q for q in rows if q['id'] == 4101327)
    p = Sample(data, row['base'])
    # The gate was closed during the flight. Check its support separately
    # from the fixed screen. The walkthrough uses the retracted position.
    p.section((1.74, -4.716), (6.65, -4.49), .31, .72, 1.29, 1.86, 18)
    p.section((6.85, -4.49), (14.258, -4.154), .29, .74, 1.33, 1.86, 25)
    u, w = p.u, p.w
    for left, right, start, stop, lo, hi in [
            (1.72, 7.47, 8.3, 13.6, -9.12, -7.89),
            (2.02, 6.47, 7.12, 12.8, -5.81, -5.14),
            (1.84, 6.34, 7.37, 13.1, -3.79, -1.49)]:
        band = p.ground & (w > lo) & (w < hi)
        a = p.intensity[band & (u > left) & (u < right)]
        b = p.intensity[band & (u > start) & (u < stop)]
        print('  intensity', lo, hi, len(a), len(b), np.median(a), np.median(b))
        assert min(len(a), len(b)) > 29
        if hi < -5:
            assert np.median(a) < .74*np.median(b)
        else:
            assert abs(np.median(a)-np.median(b)) < .25*np.median(a)
    # A low palm absent from the gridded crowns. Use the narrow band
    # beneath the foliage to locate its stem independently of the fronds.
    shaft = ((abs(u+.32) < .34) & (abs(w+1.94) < .30) & (p.category == 4)
             & (p.height >= 1.2) & (p.height <= 2.3))
    assert shaft.sum() >= 5
    a, b = np.median(np.column_stack((u[shaft], w[shaft])), axis=0)
    x, z, c, s = row['base']
    assert np.hypot(x+c*a+s*b-14410.41, z+s*a-c*b-13273.77) < .03
    radius = np.hypot(u-a, w-b)
    foliage = (radius < 3.12) & (p.category == 5) & (p.height > 2.56)
    assert foliage.sum() >= 190
    crest = p.height[foliage].max()
    spread = np.quantile(radius[foliage], .85)
    print('  palm', int(shaft.sum()), 'stem and', int(foliage.sum()), 'crown returns,',
          round(crest, 3), 'm peak,', round(spread, 3), 'm radius')
    assert abs(crest-5.6) < .12 and abs(spread-2.06) < .08
    court = (u > 6.8) & (u < 13.64) & (w > -3.82) & (w < -.28)
    greenery = (p.category >= 3) & (p.category <= 5) & (p.height > .62)
    print('  courtyard', p.ground[court].sum(), 'ground,', greenery[court].sum(), 'vegetation')
    assert p.ground[court].sum() > 230 and not greenery[court].any()
    # Use the returns on the vertical planes as an independent check of
    # the two offset fronts and the slight rotation of the side returns.
    y = p.y - row['datum']
    wall = (p.category == 6) & (y > .41) & (y < 4.97)
    for k in [0, 4, 5, 10]:
        left, right = np.asarray([row['path'][k], row['path'][(k+1) % len(row['path'])]])
        span = np.linalg.norm(right-left)
        x, z = (right-left)/span
        along = x*(u-left[0])+z*(w-left[1])
        offset = abs(x*(w-left[1])-z*(u-left[0]))
        use = wall & (along > .1) & (along < span-.1) & (offset < .45)
        print('  wall', k, use.sum(), 'median offset', round(np.median(offset[use]), 3))
        assert use.sum() >= 12 and np.median(offset[use]) < .13
    # The shallow rear plane extends beyond the enclosed footprint. Ground
    # and roof returns coexist. Do not extend the collision hull beneath it.
    (l, r, a, b), [(f, x, z)] = row['roofs'][-1]
    use = (u > l+.2) & (u < r-.2) & (w > a+1.2) & (w < b-.15)
    heights = use & (p.category == 6)
    delta = abs(y-f-x*u-z*w)
    print('  canopy', heights.sum(), 'median residual', round(np.median(delta[heights]), 3),
          'ground returns', (use & p.ground).sum())
    assert heights.sum() > 180 and np.median(delta[heights]) < .06
    assert (use & p.ground).sum() > 22


def hips(data):
    print('4100440')
    rows = json.loads(Path(__file__).with_name('veranda-surveys.json').read_text())
    row = next(q for q in rows if q['id'] == 4100440)
    p = Sample(data, row['base'])
    u, w = p.u, p.w
    # Ground intensity separates the lawn from the driveway inside the
    # verge and ahead of the garage, independently of the old road mask.
    for start, stop, paved in [
            (-8.88, -7.31, [(7.6, 12.91)]),
            (-4.64, -1.06, [(5.58, 6.84), (8.18, 10.75)])]:
        ground = p.ground & (w > start) & (w < stop)
        lawn = p.intensity[ground & (u > 2.20) & (u < 4.61)]
        assert len(lawn) > 29
        for l, r in paved:
            hard = p.intensity[ground & (u > l) & (u < r)]
            print('  paving at', start, l, len(lawn), len(hard), 'medians',
                  np.median(lawn), np.median(hard))
            assert len(hard) > 24 and np.median(hard) < .64*np.median(lawn)
    # Test the vertical part of the left bay below its pitched cap.
    wall = ((p.category == 6) & (u > 1.01) & (u < 5.35) & (abs(w-.66) < .24)
            & (p.height > .46) & (p.height < 4.95))
    print('  front wall', wall.sum(), 'returns, median distance',
          round(np.median(abs(w[wall]-.66)), 3))
    assert wall.sum() > 14 and np.median(abs(w[wall]-.66)) < .1
    # The flat canopy allows a route behind the enclosed wing.
    (l, r, a, b), [(f, x, z)] = row['roofs'][-1]
    covered = (u > l+.24) & (u < r-.23) & (w > 16.25) & (w < b-.12)
    err = abs(p.y-row['datum']-(f+x*u+z*w))
    upper = covered & (p.category == 6) & (p.height > 1.86)
    print('  rear canopy', upper.sum(), 'returns, median residual',
          round(np.median(err[upper]), 3), 'ground returns', p.ground[covered].sum())
    assert upper.sum() > 72 and np.median(err[upper]) < .078 and p.ground[covered].sum() > 18

    print('4100409')
    row = next(q for q in rows if q['id'] == 4100409)
    p = Sample(data, row['base'])
    u, w = p.u, p.w
    # Side walls and the perpendicular garage return establish the
    # bearing independently of the old rectangular roof trace.
    for x, start, stop, n, top in [(.40, 1.9, 8.51, 27, 4.92), (6.09, -.74, 1.76, 8, 4.92),
                                   (11.08, .8, 13.88, 41, 4.92), (2.46, 9.31, 19.37, 25, 2.46)]:
        use = ((p.category == 6) & (abs(u-x) < .32) & (w > start) & (w < stop)
               & (p.height > .22) & (p.height < top))
        delta = np.median(abs(u[use]-x))
        print('  side return', x, use.sum(), 'median distance', round(delta, 3))
        assert use.sum() >= n and delta < .112
    # Keep both the garage apron and the turn toward the entrance open.
    # Some of this paving was inside the earlier inferred footprint.
    for l, r, a, b in [(1.2, 5.67, -.063, 1.58), (5.73, 8.3, -2.7, -1.14)]:
        pad = (u > l) & (u < r) & (w > a) & (w < b)
        hits = pad & (p.category == 6) & (p.height > .44) & (p.height < 3.6)
        print('  former footprint', l, p.ground[pad].sum(), 'ground and', hits.sum(), 'low building returns')
        assert p.ground[pad].sum() > 16 and hits.sum() < 3
    lawn = (w > -7.86) & (w < -6.93) & (u > 6.99) & (u < 11.58)
    strip = (w > -5.02) & (w < -.73) & (u > 1.56) & (u < 5.32)
    verge = p.intensity[lawn & p.ground]
    court = p.intensity[strip & p.ground]
    print('  verge and court', len(verge), len(court), 'medians', np.median(verge), np.median(court))
    assert len(verge) > 18 and len(court) > 81 and np.median(court) < .78*np.median(verge)
    # Crown bands can overlap boundary fences. Restrict the height check
    # to returns classified as vegetation, excluding the public tree.
    for l, r, a, b in [(-.95, 1, -4.48, -1.21), (11.23, 13.76, -4.97, -.55)]:
        hits = ((p.category >= 3) & (p.category <= 5) &
                (u > l) & (u < r) & (w > a) & (w < b))
        crest = np.quantile(p.height[hits], .9)
        print('  shrubs', l, hits.sum(), '90th percentile height', round(crest, 2))
        assert hits.sum() >= 28 and 1.92 < crest < 2.85

    # This very short, high patch was labelled as a building. A nearby
    # tile roof in the same flight is a control for single vs split pulses.
    h = p.y - row['datum']
    upper = ((u > 9.53) & (u < 11.55) & (w > -1) & (w < .08) & (h > 2.56) & (h < 3.53))
    tiled = ((u > 1.35) & (u < 5.37) & (w > 1.75) & (w < 4.31) & (h > 5.06) & (h < 7.6))
    vegetation = ((p.category >= 3) & (p.category <= 5) & (u > 9.55) & (u < 11.74) &
                  (w > -1.14) & (w < .26) & (h > .24) & (h < 3.58))
    for label, region in [('high patch', upper), ('tiled roof', tiled)]:
        first = region & (p.order == 1)
        multi = first & (p.echoes > 1)
        later = region & (p.order > 1)
        print(' ', label, first.sum(), 'first,', multi.sum(), 'multiple,', later.sum(),
              'later returns, median intensity', np.median(p.intensity[first]))
        if region is upper:
            assert first.sum() >= 11 and multi.sum() >= 4 and later.sum() >= 4
        else:
            assert first.sum() >= 76 and not multi.any() and not later.any()
    top = np.quantile(p.height[upper & (p.order == 1)], [.5, .9])
    print('  possible ornamental', vegetation.sum(), 'vegetation returns, top', np.round(top, 2))
    assert vegetation.sum() >= 7 and 3.22 < top[0] < top[1] < 3.59
    assert np.median(p.intensity[upper & (p.order == 1)]) > 2*np.median(p.intensity[tiled])


def portico(data):
    print('4100188')
    rows = json.loads(Path(__file__).with_name('veranda-surveys.json').read_text())
    row = next(q for q in rows if q['id'] == 4100188)
    p = Sample(data, row['base'])
    u, w, h = p.u, p.w, p.height

    # Independent vertical strips below the eaves of the three walls.
    vertical = (p.category == 6) & (h > .49) & (h < 4.94)
    for axis, other, plane, lo, hi, depth in [
            (w, u, 2.08, 1.22, 4.80, .21),
            (w, u, 3.60, 7.51, 13.47, .28),
            (u, w, 1.20, 2.10, 6.21, .27)]:
        delta = abs(axis-plane)
        wall = vertical & (other > lo) & (other < hi) & (delta < depth)
        print('  wall', plane, wall.sum(), 'median offset', round(np.median(delta[wall]), 3))
        assert wall.sum() >= 8 and np.median(delta[wall]) < .094
    # This strip had been enclosed by the former roof outline.
    strip = p.ground & (u > 1.45) & (u < 5.53) & (w > 0) & (w < 1.8)
    print('  ground below forward eaves', strip.sum())
    assert strip.sum() > 27

    crossing = p.ground & (u > 8.54) & (u < 12.8) & (w > -6.5) & (w < -4.8)
    verge = p.ground & (u > 14.04) & (u < 15.1) & (w > -6.39) & (w < -4.87)
    court = p.ground & (u > 8.0) & (u < 10.9) & (w > -1.9) & (w < 2.9)
    values = []
    for name, mask, count in [('verge', verge, 13), ('crossing', crossing, 59), ('court', court, 48)]:
        median = np.median(p.intensity[mask])
        print(' ', name, mask.sum(), 'median intensity', median)
        assert mask.sum() >= count
        values.append(median)
    assert values[2] < .81*values[1] and values[1] < .62*values[0]

    # Keep the low hedge separate from the overhanging street tree.
    for l, r, a, b, quantile, expected in [
            (.12, 6.5, -2.90, -1.96, .5, 1.214), (.60, 5.26, -1, .50, .90, 1.786)]:
        hedge = h[(u > l) & (u < r) & (w > a) & (w < b) & (p.category == 4) & (h > .53)]
        top = np.quantile(hedge, quantile)
        print('  hedge', len(hedge), 'P'+str(round(100*quantile)), round(top, 3))
        assert len(hedge) > 34 and abs(top-expected) < .08
    for x, z, rx, rz, expected in [(3.86, .033, 1.12, .876, 3.73), (14.12, 1.26, .96, .84, 2.89)]:
        bed = ((u-x)/rx)**2 + ((w-z)/rz)**2 < 1
        canopy = h[bed & (p.category == 5) & (h > 1.95)]
        top = np.quantile(canopy, .90)
        print('  low crown', x, len(canopy), 'P90', round(top, 3))
        assert len(canopy) > 13 and abs(top-expected) < .12


def court(data):
    """Corner access, fence and canopy edge on a perpendicular return."""
    print('4100585')
    rows = json.loads(Path(__file__).with_name('veranda-surveys.json').read_text())
    row = next(q for q in rows if q['id'] == 4100585)
    p = Sample(data, row['base'])
    u, w, h = p.u, p.w, p.height
    # Runs on either side of an unobstructed opening. Wet, shaded ground
    # and different strips limit what the return intensity says about hue.
    p.section((-.69, 12.62), (-.56, 16.67), .28, .88, 1.27, 1.7, 5)
    p.section((-.55, 16.76), (2.77, 19.67), .31, .65, 1.21, 1.61, 11)
    p.section((3.4, 19.68), (9.05, 19.68), .38, .38, None, 2.2, 0)
    # Check the bright hedge centre. Adjacent timber is hidden here.
    p.section((9.86, 20.16), (13.76, 20.02), .34, .55, 1.41, 1.88, 14)
    gap = p.ground & (abs(w-19.64) < .59) & (u > 3.42) & (u < 9.01)
    centre = p.ground & (abs(w-23.69) < .86) & (u > 6.29) & (u < 10.58)
    for name, valid in [('court', gap), ('apron', centre)]:
        middle = np.median(p.intensity[valid])
        print(' ', name, valid.sum(), 'median intensity', round(middle))
        assert valid.sum() > 37 and 1700 < middle < 2660
    left, right, _, front, _, drip = row['shade'][:6]
    y = p.y - row['datum']
    edge = ((u > left+.26) & (u < right) & (abs(w-front) < .22)
            & (p.category < 7) & (y > 1.84) & (y < 2.37))
    print('  canopy lip', edge.sum(), 'median height', round(np.median(y[edge]), 3))
    assert edge.sum() >= 14 and abs(np.median(y[edge])-drip) < .06
    # The concave antenna is visible in the photographs. Two high hits
    # only support the approximate placement, not its exact orientation.
    x, z, level, radius = row['reflector'][:4]
    dish = (np.hypot(u-x, w-z) < radius) & (y > level) & (y < level+radius)
    print('  dish', dish.sum(), 'isolated high points')
    assert dish.sum() >= 2
    # The pitch of the transverse pattern comes from the aerial.
    # Check the dark and light strips independently on laser intensity.
    paving = p.ground & (u > .56) & (u < 13.1) & (w > -7.44) & (w < -3.29)
    stripe = u % 2.542
    print('  paving', paving.sum(), 'height deciles',
          np.quantile(y[paving], [.1, .5, .9]).round(3))
    assert paving.sum() > 360 and abs(np.median(y[paving])+.16) < .032
    dark = paving & (stripe > .12) & (stripe < .585)
    pale = paving & (stripe > .827) & (stripe < 1.22)
    for mask in [dark, pale]:
        print('  strip', mask.sum(), 'median intensity', round(np.median(p.intensity[mask])))
    # The first dark strip is largely outside the sample box.
    for i in range(1, 5):
        bay = (u // 2.542 == i)
        assert min((dark & bay).sum(), (pale & bay).sum()) >= 6
        assert np.median(p.intensity[dark & bay]) + 690 < np.median(p.intensity[pale & bay])
    # The small low roof beside the four crowns is missing from the
    # mapped buildings. Include 6 cm around its estimated outline.
    within = (u >= 11.371) & (u <= 13.602) & (w >= -8.837) & (w <= -6.316)
    residual = np.abs(y - (2.66927 - .05634*u + .0192*w))
    good = within & (residual < .06)
    q90 = np.quantile(residual[good], .9)
    print('  garden roof', good.sum(), '90th percentile residual', round(q90, 3))
    assert good.sum() >= 37 and q90 < .043
    # Check the heights of the taller crowns and the tapered planting
    # along the fence. Multiple returns can be part of the same plant.
    plants = [(2.874, -9.284, 3.83), (5.286, -9.377, 3.72), (8.061, -9.392, 3.676),
              (10.819, -9.522, 3.493), (11.77, 11.48, 2.638), (13.361, 17.259, 2.215),
              (13.28, 18.342, 2.041)]
    for a, b, estimate in plants:
        r = 1.19 if b < 0 else (.51 if b > 16 else .79)
        mask = (np.hypot(u-a, w-b) < r) & (h > 1.2) & np.isin(p.category, [4, 5])
        print('  crown', a, b, mask.sum(), 'top', round(np.max(h[mask]), 3))
        assert mask.sum() >= (28 if b < 0 else 4)
        assert abs(np.max(h[mask])-estimate) < .16

    print('4100583')
    row = next(q for q in rows if q['id'] == 4100583)
    p = Sample(data, row['base'])
    u, w, h = p.u, p.w, p.height
    y = p.y - row['datum']
    # A receding upper wall above the long side roof. Include both
    # visible windows, but exclude returns from the unobserved extension.
    _, _, wall, left, _, right = row['joints'][0]
    face = ((w > left) & (w < right) & (abs(u-wall) < .41)
            & (y > 3.54) & (y < 4.91) & (p.category == 6))
    error = np.median(abs(u[face]-wall))
    print('  upper wall', face.sum(), 'median offset', round(error, 3))
    assert face.sum() >= 14 and error < .09
    # Ground and sheet returns inside both outlines support an open
    # passage. The scan does not resolve all the individual supports.
    for k in [6, 7]:
        (l, r, a, b), [(level, x, z)] = row['roofs'][k]
        valid = (u > l+.08) & (u < r-.08) & (w > a+.08) & (w < b-.08)
        sheet = valid & (p.category == 6) & (y > 1.93) & (y < 2.49)
        under = valid & p.ground
        err = np.median(abs(y[sheet]-level-u[sheet]*x-w[sheet]*z))
        print('  awning', k, sheet.sum(), round(err, 3), 'ground', under.sum())
        assert sheet.sum() > 55 and err < .05 and under.sum() > 12
    # Check the contrast in the apron, adjacent lawn and paving under
    # the eaves. Intensity alone cannot determine the surface material.
    values = []
    for name, l, r, a, b in [('inner', 4.3, 9.94, -5.75, -.46),
                              ('apron', 5.12, 10.27, -11.21, -9.39),
                              ('lawn', .95, 4.12, -11.42, -9.59)]:
        valid = p.ground & (u > l) & (u < r) & (w > a) & (w < b)
        values.append(np.median(p.intensity[valid]))
        print(' ', name, valid.sum(), 'median intensity', round(values[-1]))
        assert valid.sum() >= 45
    assert min(np.diff(values)) > 510
    hedge = ((u > 9.7) & (u < 12.42) & (w > -6.52) & (w < -5.27)
             & np.isin(p.category, [3, 4, 5]))
    edge = ((u > -.12) & (u < 5.35) & (w > -6.45) & (w < -6.07)
            & (p.category == 1))
    print('  hedge', hedge.sum(), 'median height', round(np.median(h[hedge]), 3))
    print('  low edge', edge.sum(), 'height range', np.round([min(h[edge]), max(h[edge])], 3))
    assert hedge.sum() >= 31 and 1.69 < np.median(h[hedge]) < 2.36
    assert edge.sum() >= 8 and .11 < np.median(h[edge]) and np.max(h[edge]) < .47


def carport(data, row):
    # Return to the origin used by the neighbouring picket survey.
    q = Sample(data, row['base'])
    u, w = q.u + 21.5, q.w + 5.6
    y = q.y - row['datum']
    print(row['id'])
    apron = q.ground & (w > -13.16) & (w < -10.67)
    drive = q.intensity[apron & (u > 14.31) & (u < 17.97)]
    grass = q.intensity[apron & (((u > 12.85) & (u < 13.88)) | ((u > 18.42) & (u < 19.21)))]
    print('  apron and grass pulse medians', np.median(drive), np.median(grass))
    assert len(drive) > 75 and len(grass) > 26 and np.median(drive) < .65*np.median(grass)
    band = (w > -8.33) & (w < -7.67) & (abs(y-2.918) < .067)
    ends = np.sort(u[band & (u > 19.09) & (u < 27.87)])
    before, after = ends[ends < 21.87], ends[ends > 21.87]
    print('  wall pulses and ends beside the box', len(ends), np.round([before[-1], after[0]], 3))
    assert len(ends) >= 20 and before[-1] < 21.58 and after[0] > 22.24
    trees = np.isin(q.category, [3, 4, 5])
    for a, b, r, top in [(20.292, -6.931, 1.13, 3.48), (26.941, -6.624, 1.24, 3.80),
                         (23.873, -6.419, 1.68, 3.36), (27.11, -4.119, 1.5, 2.96)]:
        h = q.height[trees & ((u-a)**2 + (w-b)**2 < r*r) & (y < 6.23)]
        crown = np.quantile(h, .94)
        print('  bed', a, b, 'sample and high crown', len(h), round(crown, 3))
        assert len(h) > 31 and abs(crown-top) < .55


def rebuild(data, row):
    # Distinguish the flared crossing from its grass shoulders and
    # verify that the side shutter has an unobstructed approach.
    q = Sample(data, row['base'])
    u, w, h = q.u, q.w, q.height
    print(row['id'])
    band = q.ground & (w > -9.6) & (w < -7.52)
    centre = q.intensity[band & (u > .18) & (u < 2.77)]
    lawns = q.intensity[band & (((u > -3) & (u < -1.1)) | ((u > 4.1) & (u < 7.26)))]
    print('  seal and grass pulse medians', np.median(centre), np.median(lawns))
    assert len(centre) > 70 and len(lawns) > 115 and np.median(centre) < .62*np.median(lawns)
    q.section((-.25, -5.34), (2.66, -5.34), .394, .62, 0, 2.72, 0)
    q.section((5.05, -.52), (5.05, 3.362), .396, .61, 0, 2.72, 0)
    q.section((13.302, -5.289), (13.198, -.99), .246, .78, 1.362, 1.83, 17)
    q.section((13.198, -.99), (13.132, 19.735), .229, 1.67, 1.97, 2.43, 100)
    high = (u > 3.13) & (u < 13.35) & (w > -5.688) & (w < -4.54) & (h > .7)
    shrubs = high & np.isin(q.category, [3, 4, 5])
    centre = shrubs & (u > 3.7) & (u < 8.18)
    end = shrubs & (u > 11.74)
    clear = shrubs & (u > 8.4) & (u < 11.54)
    crest = np.quantile(h[centre], .85)
    print('  plant returns near rails', centre.sum(), clear.sum(), end.sum(),
          '85th percentile height', round(crest, 3))
    assert centre.sum() >= 27 and end.sum() >= 4 and clear.sum() <= 5
    assert 1.51 < crest < 2.23


def villa(data):
    plans = json.loads(Path(__file__).with_name('veranda-surveys.json').read_text())
    rebuild(data, next(p for p in plans if p['id'] == 3946889))
    carport(data, next(p for p in plans if p['id'] == 3946887))
    row = next(p for p in plans if p['id'] == 3946886)
    q = Sample(data, row['base'])
    q.w += 7.14  # Restore the origin used for photo measurements.
    u, w = q.u, q.w
    print(row['id'])
    # The front, left edge and unobstructed part of the entrance.
    q.section((3.5, -8.546), (7.4, -8.564), .236, .51, 1.024, 1.545, 11)
    q.section((-.938, -8.58), (-.955, 5.38), .231, .62, 1.089, 1.53, 20)
    q.section((-.52, -8.55), (3.13, -8.55), .327, .55, 0, 1.69, 0)
    q.section((3.81, .392), (10.867, .401), .846/2, .448, .886, 1.37, 18)
    wall = (q.category == 6) & (abs(u-1.355) < .18) & (w > 2.92) & (w < 11.1)
    wall &= (q.y > 52.31) & (q.y < 55.65)
    error = np.median(abs(u[wall]-1.355))
    print('  left wall samples and median residual', wall.sum(), round(error, 3))
    assert wall.sum() >= 23 and error < .108
    ground = q.ground & (w > -5.25) & (w < -1.19)
    road = q.intensity[ground & (u > -.61) & (u < 3.45)]
    grass = q.intensity[ground & (u > 5.51) & (u < 8.27)]
    print('  median drive and lawn intensity', np.median(road), np.median(grass))
    assert min(len(road), len(grass)) > 78 and np.median(road) < .62*np.median(grass)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('las', type=Path, nargs='+')
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--villa', action='store_true', help='Use Kensington tile BA32_4301')
    group.add_argument('--court', action='store_true', help='Use Flat Bush tile BB32_0632')
    group.add_argument('--portico', action='store_true', help='Use Flat Bush tile BB32_0631')
    group.add_argument('--hips', action='store_true', help='Use Flat Bush tile BB32_0632')
    group.add_argument('--paired', action='store_true', help='Use Flat Bush tiles BB32_0630 and BB32_0631')
    group.add_argument('--selwyn', action='store_true', help='Use Howick tiles BA32_4335 and BA32_4336')
    group.add_argument('--hedges', type=Path, help='Read JSON from node test/street-hedges.mjs --controls')
    args = parser.parse_args()
    if args.hedges:
        return hedges(args.hedges, args.las)
    if args.villa:
        return villa(read(args.las, (43, 128, 3868, 3934)))
    if args.court:
        return court(read(args.las, (14919, 15000, 13342, 13421)))
    if args.portico:
        return portico(read(args.las, (14781, 14868, 13330, 13417)))
    if args.hips:
        return hips(read(args.las, (14886, 14963, 13316, 13443), pulses=True))
    if len(args.las) != 2:
        parser.error('Two LiDAR tiles are required for this survey')
    if args.paired:
        return paired(read(args.las, (14388, 14425, 13242, 13310)))
    if args.selwyn:
        return selwyn(read(args.las, (16645, 16930, 4410, 4543)))
    data = read(args.las, (-9254, -8940, -590, -465))
    controls = Path(__file__).with_name('house-frontages.json')
    registered = {r['id']: r['base'] for r in json.loads(controls.read_text())}
    positions = {k: registered[k] for k in (3728257, -156254765136, -156254832326, 3728274)}
    positions.update({3704262: [-8970.1, -559.5, .996414887, -.084601264],
                      3728264: [-9163.6, -510, -.997630328, .068802092],
                      3728301: [-9105.95, -561.45, .9938876, -.1103965],
                      3728302: [-9119.55, -563.3, .9938876, -.1103965],
                      3728310: [-9067.65, -512.45, .9938876, -.1103965]})
    for house, frame in positions.items():
        p = Sample(data, frame)
        print(house)
        if house == -156254832326:
            p.section((-7.3, -2.75), (-3.7, -2.78), .27, .5, 1.43, 1.9, 28)
            p.section((.6, -2.91), (7.26, -2.96), .27, .5, 1.40, 1.9, 66)
            p.section((-3.39, -2.84), (.13, -2.84), .26, .47, None, 1.86, 0)
            p.section((-3.03, 5.55), (-3.03, 7.53), .36, 16.04, 16.98, 17.26, 10, True)
            p.section((-7.74, 4.95), (-7.73, 7.89), .26, .45, 1.61, 1.85, 12)
        elif house == -156254765136:
            p.section((-.73, -.79), (6.05, -.8), .28, .22, .57, .95, 29)
            p.section((6.63, -.57), (6.63, 8.59), .27, .58, None, 2, 0)
        elif house == 3728257:
            p.taper()
            p.section((-4, -9.6), (-.02, -13), .22, .5, None, 1.92, 0)
            p.section((-2.11, -5.03), (6.57, -14.44), .29, .10, .33, .71, 22)
        elif house == 3728274:
            p.section((2.06, -2.02), (11.53, -.511), .33, .46, 1.05, 1.35, 31)
            p.section((15.6, 1.57), (15.6, 6), .26, .56, None, 1.93, 0)
        elif house == 3704262:
            p.section((-3.92, -3.064), (-2.824, -3.035), .29, .5, 1.72, 2.12, 12)
            p.section((4.17, -2.932), (12.37, -2.687), .31, .5, 1.86, 2.13, 80)
            p.section((-2.57, -3.02), (3.91, -2.94), .33, .45, None, 2.12, 0)
            p.section((-1.42, -3.09), (-1.96, 18.23), .27, .55, None, 2.04, 0)
        elif house == 3728264:
            p.section((-1.036, -8.132), (9.623, -7.73), .28, .47, 1.6, 1.95, 112)
            p.section((9.623, -7.73), (9.55, -4.71), .32, .47, 1.58, 1.95, 20)
            p.section((9.55, -4.71), (10.427, -.107), .34, .5, 1.76, 2.16, 37)
            lawn = p.ground & (abs(p.u-4.58) < .53) & (p.w < -8.33) & (p.w > -10.85)
            values = p.intensity[lawn]
            assert len(values) > 65 and np.median(values) > 3050
            print('  frontage median lawn intensity', round(float(np.median(values))))
        elif house == 3728301:
            p.wheel_tracks(6.52, -13.58, -22.3)
            p.section((-6.37, -4.3), (-6.37, -17.15), .28, .56, None, 1.95, 0)
        elif house == 3728302:
            p.wheel_tracks(-5.87, -4.6, -13.33)
        elif house == 3728310:
            p.section((-12.24, 5.4), (-12.18, 10.8), .21, .5, 1.19, 1.46, 9)
            p.section((-7.48, 14.4), (-3.33, 15.76), .39, .65, 1.16, 1.36, 5)


if __name__ == '__main__':
    main()
