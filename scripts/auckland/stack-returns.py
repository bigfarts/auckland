"""Optional pulse-level validation of the residential summit interpretation."""
from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import json
import numpy as np

from stack_points import plans, windows


def positions(path, candidates):
    for row, cloud in windows(path, candidates):
        ident, x, z, c, s, h, rise = row
        px, pz, y, category, pulse = cloud.T
        dx, dz = px - x, z - pz
        radius = np.hypot(dx, dz)
        near = radius <= 1.1
        ring = (radius >= 1.22) & (radius <= 1.97)
        cap = (abs(dx*c+dz*s) < .48) & (abs(dz*c-dx*s) < .375)
        count = np.sum(cap & (pulse == 1))
        if count < 3 or np.sum(near) < 16 or np.sum(ring) < 20:
            continue
        top = np.max(y[near])
        yield [int(ident), int(count), round(float(top-h), 3),
               round(float(top-np.percentile(y[ring], 97)), 3),
               round(float(top-np.percentile(y[near], 87)), 3)]


def report(peaks, pulses):
    rules = import_module('stack-ridges')
    candidates, usable, matched = set(), set(), set()
    for _, rows in map(json.loads, peaks.open()):
        page = np.asarray(rows)
        keep = rules.usable(page)
        accept = keep & rules.smooth(page[:, 14:20]) & rules.plain(page[:, 20:25])
        candidates.update(page[:, 0].astype(int))
        usable.update(page[keep, 0].astype(int))
        matched.update(page[accept, 0].astype(int))
    counts = {'initial': Counter(), 'reserved': Counter()}
    for k, (name, rows) in enumerate(map(json.loads, pulses.open())):
        result = counts['initial' if k % 3 == 0 else 'reserved']
        for ident, _, top, ring, tip in rows:
            if ident not in candidates:
                continue
            result['sites'] += 1
            if ident not in usable:
                continue
            result['eligible'] += 1
            if ident not in matched:
                continue
            result['matched'] += 1
            if top > .56 or ring > .78 or tip > .43:
                print('Conflict', name, ident, top, ring, tip)
                result['conflicts'] += 1
            if ident not in rules.uncertain and ident not in rules.conflict:
                result['retained'] += 1
    print(counts)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('candidates', type=Path)
    parser.add_argument('clouds', type=Path, nargs='+')
    parser.add_argument('--check', action='store_true', help='Compare the report with pulses in tile order')
    args = parser.parse_args()
    if args.check:
        report(args.candidates, args.clouds[0])
        raise SystemExit
    candidates = np.asarray([p for p in plans(args.candidates) if p[-1]])
    for path in args.clouds:
        print(json.dumps([path.stem, list(positions(path, candidates))]), flush=True)
