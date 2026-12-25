"""Replay the isolated circular vessel between the east annex and Shed 1."""

from argparse import ArgumentParser
from importlib import import_module
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


def measure(path):
    u, v, y = import_module("cement-terminal").cloud(path)
    c, s = np.cos(np.pi / 9), np.sin(np.pi / 9)
    x = (u-1.114)*c+(v+.021)*s
    z = (v+.021)*c-(u-1.114)*s
    dx, dz = x-30.601, z+33.824
    d = np.hypot(dx, dz)
    shell = (d > 3.04) & (d < 3.8) & (y > 14.11) & (y < 20.21)
    stripe = np.floor(3*y) % 5 == 0

    def error(p, mask):
        return np.hypot(dx[mask]-p[0], dz[mask]-p[1])-p[2]

    def fit(mask):
        return least_squares(error, [0, 0, 3.36], args=(mask,),
                             loss='cauchy', f_scale=.04).x

    full = fit(shell)
    repeat = fit(shell & ~stripe)
    check = shell & stripe
    assert np.allclose(full, [.006, -.005, 3.365], atol=.001)
    assert np.allclose(full, repeat, atol=.006)
    for name, p, m in [('shell', full, shell), ('omitted stripes', repeat, check)]:
        residual = np.quantile(abs(error(p, m)), [.5, .9])
        print(name, int(m.sum()), p.round(5), 'median / P90', residual.round(5))
        assert residual[0] < .04 and residual[1] < .10

    for low, high, r in [(5.03, 5.3, 3.145), (8.94, 9.18, 3.087), (12.04, 12.39, 3.513)]:
        rows = (d > 2.48) & (d < 4.01) & (y >= low) & (y <= high)
        print('steelwork', int(rows.sum()), np.median(y[rows]), np.median(d[rows]))
        assert rows.sum() >= 20 and abs(np.median(d[rows])-r) < .02

    floor = (d < 2.5) & (y < 4)
    assert floor.sum() >= 50 and not ((d < 2.5) & (y > 4) & (y < 8)).any()
    lid = (d > .6) & (d < 3.04) & (y > 20.48) & (y < 20.99)
    lid &= np.hypot(dx-1.05, dz-1.56) > 1.05
    vent = (d < 3.04) & (y > 22.04) & (y < 22.3)
    mid = np.median(np.column_stack((dx[vent], dz[vent], y[vent])), axis=0)
    print('ground, lid, upper fitting', int(floor.sum()), int(lid.sum()), int(vent.sum()), mid)
    assert lid.sum() > 200 and abs(np.median(y[lid])-20.824) < .02
    assert vent.sum() >= 12 and np.allclose(mid, [1.05, 1.56, 22.14], atol=.17)
    return [np.column_stack((u[m]+2310, v[m]-1255, y[m])).round(3).tolist()
            for m in (lid, floor, vent)]


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(measure(args.laz), separators=(',', ':'))+'\n')
