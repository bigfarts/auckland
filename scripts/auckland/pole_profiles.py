"""Prepare paired crossarms from mapped and sampled overhead spans.

After pole_heights.py, street_poles.py CACHE --fetch, and pole_arms.py:
    python pole_profiles.py arms.json proposals.json --cache CACHE
    node pole-profiles.mjs proposals.json
Use --spans for an existing JSON geometry cache of street_poles.spans().
Sources are the Vector public street corridors, LINZ heights, Auckland
LiDAR and OpenStreetMap geometry. No feeder labels or other attributes.
"""
import argparse
import base64
from collections import defaultdict
from functools import lru_cache
import json
import math
from pathlib import Path
import struct

import numpy as np
from scipy.spatial import cKDTree
from pole_sheets import page

ROOT = Path(__file__).resolve().parents[2]


@lru_cache(maxsize=8)
def inventory(i, j):
    data = page(i, j)
    poles = {(x, z) for k, x, z, h, *_ in data['p'] if k == 15 and not h}
    other = [(x, z) for k, x, z, *_ in data['p'] if k in (4, 15, 16)]
    spans = set()
    for k, _, _, path in data['l']:
        if k not in (14, 15):
            continue
        points = list(zip(path[::2], path[1::2]))
        if k == 14:
            poles.difference_update(points)
        else:
            for a, b in zip(points, points[1:]):
                spans.add((min(a, b), max(a, b)))
    return poles, other, spans


def mapped(corridors):
    # OSM can have a support every 35 m but no indication of crossarm
    # count. Require measured street heights at both ends, same length
    # and alignment as a *single* official overhead segment.
    path = ROOT / 'src/auckland/streetscape-pole-heights.js'
    records = json.loads(path.read_text().split('export default ')[1])
    groups = {}
    for key, data in records.items():
        i, j = map(int, key.split('_'))
        tops = {(x, z): h for x, z, h in struct.iter_unpack('<hhB', base64.b64decode(data))
                if 81 <= h < 110}
        if len(tops) < 2:
            continue
        for a, b in inventory(i, j)[2]:
            if a not in tops or b not in tops or abs(tops[a]-tops[b]) > 13:
                continue
            if 182 <= math.dist(a, b) <= 572:
                groups[(i, j, a, b)] = tops[a], tops[b], 0
    candidates = sorted(groups)
    seg = np.asarray([[(12000*i+x, 12000*j+z) for x, z in (a, b)]
                      for i, j, a, b in candidates])
    vectors = np.asarray(corridors)
    _, ix = cKDTree(vectors.mean(axis=1)).query(seg.mean(axis=1))
    same = np.linalg.norm(seg-vectors[ix], axis=2).max(axis=1)
    reverse = np.linalg.norm(seg-vectors[ix, ::-1], axis=2).max(axis=1)
    return {k: groups[k] for k, d in zip(candidates, np.minimum(same, reverse)) if d <= 21}


def samples(fits, rows):
    # Both centres must be in the same sheet. Give measured crossarms
    # precedence over the grid. A new span is eligible only when no
    # prior support is present at either end.
    for a, b in rows:
        _, x, z, _, _, kind, h, *_ = a
        _, u, v, _, _, other, top, *_ = b
        i, j = math.floor(x/1200), math.floor(z/1200)
        if i != math.floor(u/1200) or j != math.floor(v/1200):
            continue
        first = round(10*x)-i*12000, round(10*z)-j*12000
        end = round(10*u)-i*12000, round(10*v)-j*12000
        height, peak = round((h-.151)*10), round((top-.151)*10)
        if not 68 <= min(height, peak) or max(height, peak) > 112:
            continue
        poles, hardware, lines = inventory(i, j)
        lamp = int('lamp' in kind)*2
        light = int('lamp' in other)*4
        flags = 8
        if kind.startswith('double'):
            if not poles:
                continue
            p, q = first, end
            first = min(poles, key=lambda r: (math.dist(p, r), r))
            end = min(poles, key=lambda r: (math.dist(q, r), r))
            if math.dist(p, first) > 19 or math.dist(q, end) > 19:
                continue
            if (min(first, end), max(first, end)) not in lines:
                continue
        else:
            if any(min(math.dist(p, first), math.dist(p, end)) < 34 for p in hardware):
                continue
            flags |= 1
        if first > end:
            first, end = end, first
            height, peak = peak, height
            lamp, light = light//2, lamp*2
        fits[i, j, first, end] = height, peak, flags | lamp | light


def encode(fits):
    # A cloud top shared by a grid-only neighbour keeps its cloud height.
    override = {}
    for (i, j, a, b), (h, k, flags) in fits.items():
        if flags & 8:
            override[i, j, a] = h, bool(flags & 2)
            override[i, j, b] = k, bool(flags & 4)
    packets = defaultdict(bytearray)
    for (i, j, a, b), (h, k, flags) in sorted(fits.items()):
        h, lamp = override.get((i, j, a), (h, False))
        k, light = override.get((i, j, b), (k, False))
        value = flags | int(lamp)*2 | int(light)*4
        packets[f'{i}_{j}'] += struct.pack('<hhhhBBB', *a, *b, h, k, value)
    return {key: base64.b64encode(buf).decode() for key, buf in packets.items()}


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cloud', type=Path)
    cli.add_argument('proposals', type=Path)
    source = cli.add_mutually_exclusive_group(required=True)
    source.add_argument('--spans', type=Path)
    source.add_argument('--cache', type=Path)
    args = cli.parse_args()
    if args.spans:
        lines = json.loads(args.spans.read_text())
    else:
        from street_poles import paths, spans
        lines = spans(paths(args.cache))
    fits = mapped(lines)
    print('Aligned overhead segments', len(fits))
    samples(fits, json.loads(args.cloud.read_text()))
    print('Including cloud measurements', len(fits))
    args.proposals.write_text(json.dumps(encode(fits)))
