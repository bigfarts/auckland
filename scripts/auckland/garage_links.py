"""Identify supported short links between existing shutters and private lanes."""
import argparse
import json
from pathlib import Path

import numpy as np

from turnouts import samples
from shed_surveys import pages, tiles


def observed(q, r):
    # Test the proposed corridor on both sides of the centre line.
    # Leave one fifth of the 60 cm and 1 m source cells out.
    width = q['half'] - 0.14
    u, v = r['u'], r['v']
    section = (abs(u) < width) & (v > 0.77) & (v < q['stop'])
    fit = section & r['A']
    # Dark tree shadows can produce the same hue as an asphalt strip.
    if fit.sum() < 9 or np.median(r['light'][fit]) < 100:
        return
    if r['paved'][fit].mean() < 0.89 or r['lawn'][fit].mean() > 0.04:
        return
    for side in (u < 0, u > 0):
        half = fit & side
        if half.sum() < 3 or r['paved'][half].mean() < 0.78:
            return
    a, b = r['a'], r['b']
    lane = (abs(a) < width) & (b > 1.04) & (b < q['stop'])
    inside = (abs(a) < width) & (b < -0.68) & (b > 0.5-q['depth'])
    roof, pad = inside & r['B'], lane & r['B']
    if min(roof.sum(), pad.sum()) < 4 or not r['valid'][roof | pad].all():
        return
    if (r['height'][roof] > 1.79).mean() < 0.91:
        return
    if r['ground'][pad].mean() < 0.95 or r['height'][pad].max() > 0.63:
        return
    held = section & ~r['A']
    other = lane & ~r['B'] & r['valid']
    q['check'] = [int(v.sum()) for v in (held & r['paved'], held, other & r['ground'], other)]
    return q


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    names = tiles(args.survey)
    possible = []
    with args.rows.open() as src:
        for q in map(json.loads, src):
            if q['key'] not in names:
                continue
            sample = samples(q, names[q['key']], args.survey, pages)
            if observed(q, sample):
                possible.append(q)
    records = sorted([q['id'], q['record']] for q in possible)
    body = ',\n'.join('  ' + json.dumps(row, separators=(',', ':')) for row in records)
    args.output.write_text('export const garageLinks=new Map([\n' + body + '\n])\n')
    print('matched', len(possible), 'checks', np.sum([q['check'] for q in possible], axis=0))
