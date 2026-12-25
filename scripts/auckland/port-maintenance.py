"""Fit the straddle workshop to the Auckland 2024 BA32 3606 survey."""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares


def check(tile):
    rows = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as lidar:
        for g in lidar.chunk_iterator(200000):
            x, z = np.asarray(g.x)-1756000, 5919600-np.asarray(g.y)
            m = (x < 2450) & (z < -1152) & (g.classification == 6)
            if m.any():
                rows.append(np.stack((x[m], z[m], np.asarray(g.z)[m]), axis=1))
    x, z, y = np.vstack(rows).T
    # Keep the same datum and 2 m test cells as for the next workshop.
    angle = np.pi/9-np.arctan(.017)
    c, s = np.cos(angle), np.sin(angle)
    u = (x-2311.114)*c+(z+1255.021)*s
    v = (z+1255.021)*c-(x-2311.114)*s
    held = (np.floor((x-2310)/2)*7 + np.floor((z+1255)/2)*3) % 5 == 0
    field = (u > 114.15) & (u < 150.92) & (v > 29.25) & (v < 46.01) & (y > 17.8) & (y < 22.73)
    train, test = field & ~held, field & held

    def cylinder(p, m):
        q = u[m]-135
        return np.hypot(v[m]-p[0]-p[3]*q, y[m]-p[1]-p[4]*q)-p[2]

    p = least_squares(lambda q: cylinder(q, train), [37.6, 11, 11.5, 0, 0],
                      loss='cauchy', f_scale=.045).x
    nominal = [37.65433, 12.17714, 10.22022, .001401, -.000197]
    change = max(abs(cylinder(p, test)-cylinder(nominal, test)))
    errors = np.quantile(abs(cylinder(p, test)), [.5, .95])
    print('Fit', p.round(6), train.sum(), 'reserved', test.sum(),
          'radial median and P95', errors.round(4), 'change', round(float(change), 4))
    assert train.sum() > 4000 and test.sum() > 900
    assert errors[0] < .04 and errors[1] < .1 and change < .019

    # The north wall is hidden beside the taller workshop to the west.
    # The exposed ends establish the wall positions below the roof.
    for l, r, expected in [(133, 150, 29.1), (115, 150, 46.2)]:
        mask = (u > l) & (u < r) & (y > 5.1) & (y < 16.4) & (abs(v-expected) < .36)
        centre = np.median(v[mask])
        print('Wall', mask.sum(), round(float(centre), 3))
        assert mask.sum() > 90 and abs(centre-expected) < .07
    return np.stack((x[test], z[test], y[test]), axis=1).round(3).tolist()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(check(args.laz), separators=(',', ':'))+'\n')
