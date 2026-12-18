"""Witness OSM sidewalk:left and sidewalk:right against LINZ urban imagery.

python3 scripts/auckland/sidewalk_tags.py /path/to/city /tmp/side-tags.json
Pass this temporary observation file to sidewalk-tags.mjs.
"""
import argparse
from collections import defaultdict
import gzip
import json
from pathlib import Path

import numpy as np

from common import E, N, SPAN, hashes
from forecourt_survey import objects, tiles
from sidewalk_survey import sample

classes = {'primary', 'secondary', 'tertiary', 'unclassified', 'residential',
           'living_street', 'trunk'}


def candidates(root):
    by_tile = defaultdict(set)
    sides = {}
    original = {}
    with gzip.open(root / 'ways.gz') as source:
        for row in source:
            if b'"sidewalk:left"' not in row and b'"sidewalk:right"' not in row:
                continue
            uid, points, tags = json.loads(row)
            if tags.get('highway') not in classes or tags.get('foot') in ('no', 'use_sidepath'):
                continue
            if tags.get('sidewalk') or tags.get('sidewalk:both'):
                continue
            left, right = tags.get('sidewalk:left'), tags.get('sidewalk:right')
            for sign, tag, other in [(1, left, right), (-1, right, left)]:
                if tag in ('separate', 'no', 'none'):
                    sides[uid*sign] = dict(tag=tag, other=other, sheets=[])
            if uid not in sides and -uid not in sides:
                continue
            p = np.asarray(points)
            original[uid] = (p-[E, N])*[1, -1]
            for page in hashes((*p.min(0), *p.max(0)), 20):
                by_tile[page].add(uid)
    return by_tile, sides, original


def road_sample(shape, origin, source):
    # Keep way order even for one-way roads whose traffic runs backwards.
    path = np.asarray(shape, dtype=float).reshape(-1, 2)*.05 + origin
    delta = np.diff(path, axis=0)
    length = np.linalg.norm(delta, axis=1)
    reps = np.ceil(length/1.245).astype(int)
    segment = np.repeat(np.arange(len(length)), reps)
    t = (np.arange(len(segment))-(np.cumsum(reps)-reps)[segment]+.5)/reps[segment]
    xy = path[segment]+delta[segment]*t[:, None]
    keep = ((xy >= origin) & (xy < origin+SPAN)).all(axis=1)
    if not keep.any():
        return
    xy, segment = xy[keep], segment[keep]
    tangent = delta[segment]/length[segment, None]
    weight = length[segment]/reps[segment]
    # Verify the orientation against the source wherever the clipping
    # boundaries allow full survey legs. Reject reversed geometry.
    p = source[:-1]
    v = np.diff(source, axis=0)
    a = xy[:, None, :]-p
    span = np.maximum(.0001, (v*v).sum(axis=1))
    u = np.clip((a*v).sum(axis=2)/span, 0, 1)
    hit = ((a-v*u[:, :, None])**2).sum(axis=2).argmin(axis=1)
    aligned = (v[hit]*tangent).sum(axis=1) > .891*np.sqrt(span[hit])
    return xy, tangent[:, ::-1]*[1, -1], weight, aligned


def survey(root, output):
    by_tile, sides, source = candidates(root)
    totals = defaultdict(lambda: np.zeros(6))
    for page, ids in sorted(by_tile.items()):
        key = f'{page[0]}_{page[1]}'
        path = tiles / (key+'.js')
        if not path.exists():
            continue
        for r in objects(path)['r']:
            uid, kind, width, _, flags, _, _, line = r[:8]
            if uid not in ids or kind < 3 or kind > 8 or flags & 94:
                continue
            leg = road_sample(line, np.array(page)*SPAN, source[uid])
            if leg is None:
                continue
            xy, normal, weight, match = leg
            gap = 1.27 if kind < 5 else 2.23
            for sign, flag in ((1, 256), (-1, 512)):
                token = sign*uid
                if token not in sides or not flags & flag:
                    continue
                sides[token]['sheets'].append(key)
                # Use the actual seal as the origin. Compare grass and
                # concrete on the old centre and the two adjacent bands.
                d = np.array([-.92, gap-.45, gap, gap+.45])
                p = xy[:, None, :]+normal[:, None, :]*sign*(width*.005+d[None, :, None])
                bgr = sample(root, page, p[:, :, 0].astype('f4'), p[:, :, 1].astype('f4'))
                b, g, r = bgr.astype(float).transpose(2, 0, 1)
                y = .223*r+.672*g+.105*b
                spread = bgr.max(axis=2)-bgr.min(axis=2)
                usable = (y > 17).all(axis=1)
                colour = g-.64*r-.36*b
                grass = (g>r*1.023) & (g>b*1.066) & (colour>4.7) & (y>26)
                bright = (y>100) & (y>y[:, :1]*1.059+8) & (spread<8+.115*y) & (colour<6.1)
                grey = (spread<7+.10*y) & (colour<5.4) & (y>88)
                turf = grass[:, 1:].sum(axis=1) >= 2
                concrete = bright[:, 1:].sum(axis=1) >= 2
                seal = grey[:, 1:].sum(axis=1) >= 2
                obs = np.column_stack((weight, weight*match, weight*usable, weight*turf*usable,
                                       weight*concrete*usable, weight*seal*usable))
                totals[token] += obs.sum(axis=0)
    result = {}
    for uid, (length, aligned, seen, turf, bright, grey) in totals.items():
        record = sides[uid]
        record['sheets'] = sorted(set(record['sheets']))
        record.update(length=round(length, 2), alignment=round(aligned/length, 3),
                      seen=round(seen/length, 3), green=round(turf/length, 3),
                      bright=round(bright/length, 3), grey=round(grey/length, 3))
        result[uid] = record
    output.write_text(json.dumps(result, sort_keys=True, separators=(',', ':')))
    print('Signed side observations', len(result))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    survey(args.root, args.output)
