"""Reproduce the Eastport fascia, bay and roof checks from Auckland BA32 3505."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import numpy as np
from scipy.optimize import least_squares


def thresholds(x, z, y, c, s):
    # Nearest portion of the untyped western fence within this crop.
    # Its highest returns constrain the crest but not the wire pattern.
    west = (z > -66.71) & (z < -52) & (abs(x+67.35) < .7)
    raised = west & (y > 3.8)
    height = y[raised].max()-np.median(y[west])
    print('Western fence', int(west.sum()), int(raised.sum()), round(height, 3))
    assert west.sum() >= 160 and 5 <= raised.sum() <= 16 and abs(height-1.6) < .09

    across = z + .013*(x+55)
    plate = (x > -66.86) & (x < -43.94) & (across > -50.6) & (across < -47.21)
    field = plate & (y > 9.64) & (y < 11.87)
    print('Head fascia', int(field.sum()), np.median(across[field]))
    assert field.sum() > 40 and abs(np.median(across[field])+47.688) < .02
    side = (across > -50.6) & (across < -48.31) & (y > 9.64) & (y < 13.11)
    for a in [-67.07, -43.35]:
        points = side & (abs(x-a) < .38)
        print('Return cheek', int(points.sum()), np.median(x[points]))
        assert points.sum() >= 15 and abs(np.median(x[points])-a) < .08

    # Sample the raised noses and intervening wheel tracks at the
    # same distances from each end. No height split between them.
    observations = []
    for north, centres in [(True, [-66.45, -61.08, -55.96, -50.84, -45.14]),
                           (False, [-65.99, -60.57, -55.34, -50.37, -45.29])]:
        field = (across < -48.65) & (across > -50.35) if north else (z < -15.58) & (z > -16.68)
        floor = field & (y > 2.8) & (y < 3.95)
        levels = []
        for j in range(9):
            a = np.interp(j/2, np.arange(5), centres)
            sample = floor & (abs(x-a) < (.85 if j % 2 else .58))
            assert sample.sum() >= 4
            levels.append(np.median(y[sample]))
            if j % 2 == 0:
                b = -49.5-.013*(a+55) if north else -16.13
                observations.append([2311.114+c*a-s*b, -1255.021+s*a+c*b, levels[-1]])
        print('Entry' if north else 'Exit', np.round(levels, 3))
        assert min(levels[::2]) - max(levels[1::2]) > .18
    return observations


def measure(path):
    u, v, y = import_module('cement-terminal').cloud(path)
    c, s = np.cos(np.pi / 9), np.sin(np.pi / 9)
    x = (u-1.114)*c+(v+.021)*s
    z = (v+.021)*c-(u-1.114)*s
    reserved = (np.floor(u/2)*7 + np.floor(v/2)*3) % 5 == 0
    field = (x > -66) & (x < -44)
    step = field & (z > -47.29) & (z < -42.42) & (y > 11.74) & (y < 12.68)
    ridge = field & (z > -41.5) & (z < -25.37) & (y > 24.51) & (y < 25.39)
    lip = field & (z > -50.18) & (z < -48.45) & (y > 8.75) & (y < 9.35)

    # The upper cabinets are independently resolved as eight raised
    # clusters. Verify the three smaller housings on the north shoulder.
    units = []
    for level, locations, half, threshold in [
            (26.02, [(-64, -39.4), (-58.4, -39.4), (-53, -39.4), (-46.8, -39.5),
                     (-63.9, -26.4), (-58.3, -26.4), (-52.9, -26.5), (-45.7, -26.6)], 1, 22),
            (12.7, [(-64.8, -45.8), (-59.4, -45.8), (-53.8, -45.9)], .65, 4)]:
        for a, b in locations:
            cover = (abs(x-a) < half) & (abs(z-b) < half)
            seen = cover & (abs(y-level) < .17)
            assert seen.sum() >= threshold
            units.append(np.median(np.column_stack((u[seen]+2310, v[seen]-1255, y[seen])), axis=0))
            ridge &= ~cover
            step &= ~cover

    def height(p, m):
        along = x[m]+55
        cross = z[m]+38 if len(p) == 3 else abs(z[m]-p[3]-p[4]*along)
        return p[0]+p[1]*along+p[2]*cross

    controls = []
    for name, points, nominal in [
            ('lip', lip, [9.432, .00082, .04106]),
            ('step', step, [12.509, -.000056, .05086]),
            ('ridge', ridge, [25.231, .000456, -.05607, -33.248, -.00414])]:
        mask = points & ~reserved
        fit = least_squares(lambda p: height(p, mask)-y[mask], nominal,
                            loss='cauchy', f_scale=.04).x
        test = points & reserved
        err = np.quantile(abs(height(fit, test)-y[test]), [.5, .9])
        delta = abs(height(nominal, test)-height(fit, test)).max()
        print(name, fit.round(6), int(mask.sum()), int(test.sum()),
              'repeat median / P90', err.round(4), 'model change', round(delta, 4))
        assert err[0] < .035 and delta < .035
        controls.extend(np.column_stack((u[test]+2310, v[test]-1255, y[test])))

    # Check both the vertical face and the six outboard returns. Use
    # broad windows here so the fit does not require the rendered line.
    wall = (x > -46) & (x < -42) & (z > -49.7) & (z < -16) & (y > 4) & (y < 8)
    front = field & (z > -43.5) & (z < -40.5) & (y > 13) & (y < 24)
    for name, m, residual in [
            ('east wall', wall, x+43.115-.01325*(z+33.4)),
            ('north wall', front, z+41.901+.01292*(x+55))]:
        print(name, int(m.sum()), 'median', np.median(abs(residual[m])))
        assert m.sum() > 90 and np.median(abs(residual[m])) < .06
    for a in (-63.3, -59.91, -56.52, -53.13, -49.74, -46.35):
        fin = (abs(x-a) < .62) & (z > -24.24) & (z < -23.28) & (y > 13) & (y < 24)
        assert fin.sum() >= 3
    print('Height and cabinet checks', len(controls), len(units))
    pads = thresholds(x, z, y, c, s)
    return [np.asarray(q).round(3).tolist() for q in (controls, units, pads)]


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(measure(args.laz), separators=(',', ':'))+'\n')
