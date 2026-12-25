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


def read(files, bounds):
    west, east, north, south = bounds
    records = []
    for path in files:
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as tile:
            for block in tile.chunk_iterator(190000):
                x = np.asarray(block.x) - 1756000
                z = 5919600 - np.asarray(block.y)
                use = (x > west) & (x < east) & (z > north) & (z < south)
                if use.any():
                    records.append(np.column_stack([
                        x[use], z[use], np.asarray(block.z)[use],
                        np.asarray(block.classification)[use], np.asarray(block.intensity)[use]
                    ]))
    if not records:
        raise ValueError('No observations in the control area')
    return np.concatenate(records)


class Sample:
    def __init__(self, points, frame):
        x, z, c, s = frame
        near = points[np.sum((points[:, :2]-[x, z])**2, axis=1) < 34**2]
        self.u, self.w = ((near[:, :2]-[x, z]) @ [[c, s], [s, -c]]).T
        self.y, self.category, self.intensity = near[:, 2:].T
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


def selwyn(data):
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('las', type=Path, nargs=2)
    parser.add_argument('--selwyn', action='store_true', help='Use Howick tiles BA32_4335 and BA32_4336')
    args = parser.parse_args()
    if args.selwyn:
        return selwyn(read(args.las, (16780, 16912, 4430, 4543)))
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
