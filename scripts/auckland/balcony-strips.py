"""Test the outer half of a proposed 1.164 m cantilever against first echoes.

Supply LINZ Auckland 2024 1:1000 tiles, one per name. The first pass
limits the worker replay to surveyed streets. See balcony-ground.md.
"""
import argparse
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np

laser = import_module('balcony-returns')
rays = import_module('balcony-rays')


def bounds(file):
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as fp:
        a, b, _ = fp.header.mins
        c, d, _ = fp.header.maxs
        if not (0 < c-a <= 481 and 0 < d-b <= 721):
            raise ValueError('Expected NZTopo 1:1000 tile ' + str(file))
        return [round(x, 3) for x in (a-1756000, 5919600-d, c-1756000, 5919600-b)]


def proposals(source):
    with source.open() as stream:
        for line in stream:
            sheet, items = json.loads(line)
            for fid, stamp, base, wall, roof, kind, levels, slabs in items:
                if kind not in (1, 2) or levels not in (2, 3):
                    continue
                for slab in slabs:
                    if 2.05 < slab[2]-base*.1 < 4.6 and 3.2 < slab[5] < 8.2:
                        yield [sheet, fid, stamp, base, wall, roof, kind, levels, slab]


def strip_test(row, points, stats, pending=None):
    _, _, _, base, wall, crest, _, _, slab = row
    _, _, y, _, _, width = slab
    s, d, h = points.T
    valid = np.abs(s) < width*50 - 18
    # Roof ownership. The same wall must be high within the footprint.
    ref = valid & (d >= -145) & (d <= -43)
    top = ref & (h > 110) & (h+100*y >= 10*(wall+base)-135) & (h+100*y <= 10*(crest+base)+125)
    if top.sum() < max(14, .72*ref.sum()) or np.ptp(s[top]) < 65*width:
        stats['roof'] += 1
        return
    # Never remove a slab when returns at the landing, under its
    # outer lip or in its railing suggest solid geometry.
    apron = valid & (d >= 45) & (d <= 128)
    if np.any(apron & (h >= -88) & (h <= 160)):
        stats['occupied'] += 1
        return
    reason, score = dense_strip(s, d, h, valid, top, y, base, width)
    if score is None:
        score = level_strip(s, d, h, valid, top, y, base, width)
        if score:
            reason = 'level'
    stats[reason] += 1
    # Keep the roof and occupancy checks. Attempt the oblique fit only
    # where a straight vertical strip could not establish the clearance.
    if score is None and pending is not None:
        pending.append((row, int(top.sum())))
    return score


def level_strip(s, d, h, valid, top, y, base, width):
    # A short frontage can have fewer than thirteen central hits.
    # Require nearly level ground under the span, including both ends.
    # Keep wider margins around every possible lip or railing.
    apron = valid & (d >= 35) & (d <= 135)
    if np.any(apron & (h >= -117) & (h <= 168)):
        return
    ground = (h < -145) & (np.abs(h+100*y-10*base) < 60)
    beyond = valid & (d >= 110) & (d <= 139)
    if (beyond & ground).sum() < max(3, .8*beyond.sum()):
        return
    outer = valid & (d >= 43) & (d <= 109)
    low = outer & ground
    if low.sum() < max(8, .5*outer.sum(), 2*width):
        return
    central = valid & (d >= 47) & (d <= 95) & ground
    if central.sum() < max(6, 1.5*width) or np.ptp(s[central]) < 56*width:
        return
    band = np.sort(np.r_[-width*50, s[central], width*50])
    if np.max(np.diff(band)) > 85:
        return
    if np.ptp(s[low]) < 72*width or np.ptp(h[low]) > 55:
        return
    stations = np.sort(np.r_[-width*50, s[low], width*50])
    gap = np.max(np.diff(stations))
    if gap > 76:
        return
    return [int(v) for v in (low.sum(), np.ptp(s[low]), np.min(h[low]), top.sum(), np.max(h[low]),
                             central.sum(), np.ceil(gap))]


def dense_strip(s, d, h, valid, top, y, base, width):
    near = valid & (d >= 36) & (d <= 54)
    beyond = valid & (d >= 106) & (d <= 137)
    if ((near & (h < -90)).sum() < max(1, .2*near.sum()) or
            (beyond & (h < -90)).sum() < max(3, .75*beyond.sum())):
        return 'margin', None
    target = valid & (d >= 55) & (d <= 105)
    low = target & (h < -88)
    if low.sum() < max(13, .81*target.sum()):
        return 'sparse', None
    floor = h[low] + 100*y - 10*base
    if np.abs(np.median(floor)) > 72 or floor.min() < -177 or floor.max() > 209:
        return 'grade', None
    bands = np.histogram(s[low], bins=5, range=(-width*50, width*50))[0]
    if not bands.min() or np.ptp(s[low]) < 70*width or (d[low] >= 88).sum() < 3:
        return 'narrow', None
    return 'matched', [int(v) for v in (low.sum(), np.ptp(s[low]), np.min(h[low]), top.sum(), np.max(h[low]))]


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dest', type=Path)
    p.add_argument('tiles', nargs='+', type=Path)
    p.add_argument('--proposals', type=Path)
    p.add_argument('--rays', action='store_true', help='Also test nearby split-return directions')
    p.add_argument('--ground-rays', action='store_true',
                   help='Also require paired ground and slab coverage for single lines')
    args = p.parse_args()
    if args.ground_rays and not args.rays:
        p.error('--ground-rays needs --rays')
    files = sorted(args.tiles, key=lambda q:q.name)
    if len({f.name for f in files}) != len(files):
        raise ValueError('Supply each tile only once')
    if not args.proposals:
        args.dest.write_text(json.dumps(list(map(bounds, files))))
        return
    rows = list(proposals(args.proposals))
    accepted, seen, stats = [], set(), Counter()
    for file in files:
        pending = [] if args.rays else None
        for row, points in laser.read(file, rows, lambda r, p: p):
            key = row[1], *row[-1]
            if key in seen:
                raise ValueError('Duplicate points for ' + str(key))
            seen.add(key)
            score = strip_test(row, points, stats, pending)
            if score:
                accepted.append([row, score])
        if pending:
            accepted.extend(rays.survey(file, pending, stats, args.ground_rays))
    accepted.sort(key=lambda r:(r[0][0], r[0][1], r[0][-1]))
    args.dest.write_text(json.dumps(accepted))
    print(stats, len(seen), 'probes')


if __name__ == '__main__':
    main()
