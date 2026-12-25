"""Replay Shed 1 survey fits and write actual ray samples for test/port-workshop.mjs."""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares

THETA = np.pi/9 - np.arctan(.017)
C, S = np.cos(THETA), np.sin(THETA)


def cloud(root):
    rows = []
    for n in (3505, 3506, 3605, 3606):
        name = root/f'CL2_BA32_2024_1000_{n}.laz'
        if not name.exists():
            name = root/f'BA32_{n}.laz'
        with laspy.open(name, laz_backend=laspy.LazBackend.Lazrs) as lidar:
            for g in lidar.chunk_iterator(200000):
                x, z = np.asarray(g.x)-1758311.114, 5920855.021-np.asarray(g.y)
                u, v = C*x+S*z, C*z-S*x
                m = ((u > 34) & (u < 158) & (v > -65) & (v < 45)
                     & (g.classification == 6))
                if m.any():
                    rows.append(np.stack((u[m], v[m], np.asarray(g.z)[m]), axis=1))
    return np.vstack(rows).T


def check(root):
    u, v, y = cloud(root)
    x, z = C*u-S*v+2311.114, S*u+C*v-1255.021
    held = (np.floor((x-2310)/2)*7 + np.floor((z+1255)/2)*3) % 5 == 0
    reserved = np.zeros(len(y), dtype=bool)

    def fit(name, mask, fn, initial, target):
        # Repeat with a fifth of 2 m cells excluded. Report all their
        # class-6 hits inside each test rectangle, including fittings.
        train, test = mask & ~held, mask & held
        p = least_squares(lambda q: fn(q, train)-y[train], initial,
                          loss='cauchy', f_scale=.037).x
        residual = np.abs(fn(p, test)-y[test])
        delta = max(abs(fn(target, test)-fn(p, test)))
        err = np.quantile(residual, [.5, .90])
        print(name, train.sum(), test.sum(), p.round(6), 'median, P90',
              err.round(4), 'repeat difference', round(float(delta), 4))
        assert train.sum() >= 55 and test.sum() >= 10
        # The western service run rises over the rear gable. Its high
        # returns stay in the validation set and reach the P90 tail.
        limit = .245 if name == 'Rear west' else .105
        assert err[0] < .05 and err[1] < limit and delta < .025
        reserved[test] = True

    # Dimensions are local survey coordinates in metres. Fit pitches
    # from both faces together. A small drift and rise along the ridge
    # account for the orientation and fall of each individual span.
    for name, l, r, a, b, lo, hi, across, datum, initial, target in [
            ('Shed west', 36.52, 59.97, -63.5, 41.86, 12.8, 18, False, -10.82,
             [16.7, .27, 48.39], [16.585, .26786, 48.602, -.00289, .000165]),
            ('Shed east', 61.23, 84.55, -63.5, 41.86, 12.8, 18, False, -10.82,
             [16.7, .27, 72.45], [16.573, .26756, 72.25, -.003176, .000085]),
            ('Centre', 85.35, 104.8, -15.1, 14.58, 17, 21.6, False, .605,
             [20.4, .27, 95.1], [20.388, .26543, 95.08, -.00228, -.000351]),
            ('Across', 105.65, 142.8, -15, 7.81, 9, 14, True, 124.05,
             [12.7, .27, -3.53], [12.653, .26217, -3.475, .002636, .000173]),
            ('Rear west', 85.58, 98.09, 17.4, 32.85, 14, 18, False, 25.125,
             [16.3, .27, 92], [16.32, .2684, 92.179, -.00423, -.000861]),
            ('Rear east', 98.9, 110.9, 17.4, 32.85, 14, 18, False, 25.125,
             [16.3, .27, 104.6], [16.317, .26938, 104.774, -.00248, -.000831]),
            ('High', 113.35, 130.98, 8.8, 28.35, 18, 23, True, 122.165,
             [21.7, .27, 18.28], [21.641, .26773, 18.645, .002746, .000785]),
            ('End', 143.76, 150.5, -14.92, 7.82, 13, 17, False, -3.55,
             [15.8, .58, 147.2], [15.779, .58292, 147.212, .000352, .000955])]:
        U, V = (v, u-datum) if across else (u, v-datum)

        def ridge(p, m):
            return p[0]+p[4]*V[m]-p[1]*abs(U[m]-p[2]-p[3]*V[m])

        mask = (u > l) & (u < r) & (v > a) & (v < b) & (y > lo) & (y < hi)
        fit(name, mask, ridge, [*initial, 0, 0], target)

    for name, l, r, a, b, lo, hi, target in [
            ('Lean', 151.55, 156.36, -15.1, 7.79, 7, 11, [10.528, -.57765, -.000556]),
            ('Cover', 105.65, 112.45, 8.78, 16.45, 8.1, 9.22, [8.639, .0225, -.00749]),
            ('Docks', 36.95, 69.9, 42.115, 43.1, 6.4, 7.41, [7.1644, .0008, -.49044])]:
        def plane(p, m):
            return p[0]+p[1]*(u[m]-l)+p[2]*(v[m]-a)

        mask = (u > l) & (u < r) & (v > a) & (v < b) & (y > lo) & (y < hi)
        fit(name, mask, plane, [(lo+hi)*.5, 0, 0], target)

    # Do not discard the old ten plant candidates by their appearance.
    # Require a continuous pitch at every old centre, with no support
    # for a projecting box even after allowing the rooflight frame.
    def pitch(mid, drift, top, rise, grade):
        return top+rise*(v+10.82)-grade*abs(u-mid-drift*(v+10.82))

    actual = np.maximum(pitch(48.602, -.00289, 16.585, .000165, .26786),
                        pitch(72.25, -.003176, 16.573, .000085, .26756))
    checks = []
    for a, b in [(42.49, 5.78), (54.67, 5.82), (66.24, 5.95), (42.25, 15.81),
                 (54.86, 15.59), (42.53, 24.6), (54.93, 24.66),
                 (42.44, 34.15), (54.52, 34.53), (66.13, 34.45)]:
        err = abs(actual-y)[(abs(u-a) < .9) & (abs(v-b) < .8)]
        checks.append([len(err), float(max(err))])
        assert len(err) >= 20 and max(err) < .15
    print('Archive centres, hit range and max residual', np.min(checks, axis=0)[0],
          np.max(checks, axis=0))
    print('Mesh controls', reserved.sum())
    return np.stack((x[reserved], z[reserved], y[reserved]), axis=1).round(3).tolist()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz_dir', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(check(args.laz_dir), separators=(',', ':'))+'\n')
