"""Check the two port shed profiles against CL2_BA32_2024_1000_3505.laz."""

from argparse import ArgumentParser
from importlib import import_module
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


def check(path):
    u, v, y = import_module("cement-terminal").cloud(path)
    c, s = np.cos(np.pi / 9), np.sin(np.pi / 9)
    x = (u-1.114)*c+(v+.021)*s
    z = (v+.021)*c-(u-1.114)*s
    # Repeat each fit leaving out one fifth of 2 m horizontal cells.
    # These are the same cells held back in the parent dome check.
    reserved = (np.floor(u/2)*7 + np.floor(v/2)*3) % 5 == 0
    west = ((x > -65.8) & (x < -44) & (z > -23) & (z < -15.9)
            & (y > 9) & (y < 10.8))
    east = ((x > 18) & (x < 33.8) & (z > -59.25) & (z < -39.4)
            & (y > 6.7) & (y < 13.8))

    def plane(p, mask):
        return p[0] + p[1]*x[mask] + p[2]*z[mask] - y[mask]

    def cylinder(p, mask):
        along = x[mask]-25
        return np.hypot(z[mask]-p[0]-p[3]*along, y[mask]-p[1]-p[4]*along)-p[2]

    checks = []
    for field, fn, start, nominal in [
            (west, plane, [9, 0, -.05], [9.072, -.001238, -.05622]),
            (east, cylinder, [-49, 1, 12.5, 0, 0],
             [-48.783, 1.639, 11.8815, -.01136, -.00422])]:
        test = field & reserved
        fit = field & ~reserved
        p = least_squares(lambda t: fn(t, fit), start, loss='cauchy', f_scale=.046).x
        errors = np.quantile(abs(fn(p, test)), [.5, .95])
        difference = np.max(abs(fn(p, test)-fn(nominal, test)))
        print(fn.__name__, p.round(6), int(fit.sum()), int(test.sum()),
              'median, P95', errors.round(4), 'repeat difference', round(difference, 4))
        assert errors[0] < .025 and errors[1] < .075 and difference < .012
        # A vertical ray can miss the steep lip by a few centimetres due
        # to finite thickness. Retain every test sample inside the skin.
        if fn is cylinder:
            test &= abs(z+48.783+.01136*(x-25)) < 10.02
        checks.append(np.column_stack((u[test]+2310, v[test]-1255, y[test])).round(3).tolist())

    for field in ((x > -65.8) & (x < -44) & (z > -16.77) & (z < -15.73),
                  (x > 17.35) & (x < 19.52) & (z > -58.22) & (z < -39.3)):
        ground = y[field & (y < 4)]
        print('Clear apron', len(ground), 'ground median', np.median(ground))
        assert len(ground) >= 90 and 3 < np.median(ground) < 3.6
    print('Mesh controls', [len(row) for row in checks])
    return checks


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(check(args.laz), separators=(',', ':'))+'\n')
