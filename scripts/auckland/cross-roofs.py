"""Fit mono-pitch ends and crossing pitches to classified returns.
python scripts/auckland/cross-roofs.py CL2_BA31_2024_1000_2832.laz OUT
Inputs, selection limits and photo geometry are in terrace-frontages.json.
"""
import importlib
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

samples = importlib.import_module('terrace-bands').samples


def solve(data, points):
    u, v, y, cls, echo = points.T
    ends = [data['monoLeft'], data['monoRight']]
    centre = data['crossRoof']
    first = (cls == 6) & (echo == 1) & (y > 27.8) & (y < 31.3)
    # Spatial patches reserved before regression. The locations of the
    # visible gables and extent of each roof were examined before the split.
    held = (np.floor(u*1.4) + 2*np.floor(v*1.4)) % 5 == 2
    residual = []
    results = []
    centres = [o['centreU'] for o in data['panels']]
    for i, part in enumerate([ends[0], centre, ends[1]]):
        left, right = part['U']
        start, stop = part['V']
        mask = (v > start+.15) & (v < stop-.15) & (u > left+.15) & (u < right-.15)
        if 'extendedU' in part:
            a, b = part['extendedV']
            x = part['extendedU']
            extra = ((u > x+.14) & (u < left+.16)) if i == 0 else ((u < x-.14) & (u > right-.16))
            mask |= extra & (v > a+.13) & (v < b-.13)
        else:
            for lo, hi, lip in part['streetLip']:
                mask |= (u > lo+.15) & (u < hi-.15) & (v < lip-.1) & (v > stop-.21)
            for lo, hi, lip in part['rearLip']:
                mask |= (u > lo+.15) & (u < hi-.15) & (v > lip+.1) & (v < start+.21)
        fit = first & mask & ~held
        check = first & mask & held
        if fit.sum() < 190 or check.sum() < 40:
            raise ValueError('Insufficient coverage')
        if i == 1:
            def model(a, x, z):
                h = np.minimum(a[0]+a[1]*z, a[2]+a[3]*z)
                for j in range(len(centres)):
                    h = np.maximum(h, a[6+j*2] - a[4]*np.abs(x-a[5+j*2]))
                return h
            # Start from rounded, broad estimates. Enforce one pitch for
            # the repeated panels but allow independent peaks and centres.
            initial = [29., -.15, 30.5, .15, .58] + sum(
                [[round(q*2)/2, 30.] for q in centres], [])
        else:
            def model(a, x, z):
                return a[0]+a[1]*x
            initial = [28., .4] if i == 0 else [40., -.4]
        a = least_squares(lambda q: model(q, u[fit], v[fit])-y[fit], initial,
                          loss='soft_l1', f_scale=.032).x.round(6)
        predictions = model(a, u[check], v[check])
        err = np.abs(predictions-y[check])
        if np.quantile(err, .90) > .16 or np.median(err) > .045:
            raise ValueError(('Roof misfit', i, np.quantile(err, [.5, .75, .9])))
        if i == 1 and np.max(np.abs(a[5::2]-centres)) > .08:
            raise ValueError('Roof no longer registered with openings')
        print(i, 'fit/check', fit.sum(), check.sum(), 'median / p90 / mean cm',
              [round(q*100, 2) for q in [np.median(err), np.quantile(err, .9), np.mean(err)]], a)
        results.append(a.tolist())
        residual.append(np.column_stack([u[check], v[check], y[check], predictions]))
    return results, np.concatenate(residual)


if __name__ == '__main__':
    data = json.loads(Path(__file__).with_name('terrace-frontages.json').read_text())
    origin = np.array(data['origin'])
    axes = np.array([data['forward'], data['out']])
    tile = samples(sys.argv[1], origin, axes)
    models, checks = solve(data, tile)
    checks[:, :2] = origin + checks[:, :2] @ axes
    work = Path(sys.argv[2])
    work.mkdir(exist_ok=True, parents=True)
    (work/'cross-planes.json').write_text(json.dumps(models))
    (work/'cross-checks.json').write_text(json.dumps(checks.round(5).tolist()))
