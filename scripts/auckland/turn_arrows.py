"""Extract explicit directed turn markings for turn-arrows.mjs.

Run after osm.py with the same local OpenStreetMap extract.
python3 scripts/auckland/turn_arrows.py CITY | node scripts/auckland/turn-arrows.mjs OUTPUT.js
"""
import gzip
import json
import math
from pathlib import Path
import sys

import osmium

from common import E, N

DIRECTIONS = {'left': 1, 'through': 2, 'right': 4, 'none': 0}
TAGS = ('turn:lanes', 'turn:lanes:forward', 'turn:lanes:backward')


def encode(tags, suffix):
    lanes = tags.get('turn:lanes' + suffix, '').split('|')
    if tags.get('lanes' + suffix) != str(len(lanes)) or len(lanes) > 6:
        return None
    # Preserve explicit 'none'. Empty, slight, merge and U-turn lane
    # descriptions have no exact match in the atlas arrow shapes.
    code = 1
    for lane in lanes:
        mask = 0
        for word in lane.split(';'):
            if word not in DIRECTIONS:
                return None
            mask |= DIRECTIONS[word]
        code = code * 8 + mask
    return code


def candidates(root):
    # ways.gz has the precise NZTM centres the renderer sees, but only
    # the unqualified turn:lanes tag. Read both directions from the PBF.
    source = osmium.FileProcessor(root / 'nz.osm.pbf', osmium.osm.WAY)
    turns = {way.id: dict(way.tags) for way in source.with_filter(osmium.filter.KeyFilter(*TAGS))}
    with gzip.open(root / 'ways.gz') as ways:
        for line in ways:
            fid = int(line[1:line.index(b',')])
            t = turns.get(fid)
            if not t or not t.get('lanes', '').isdigit():
                continue
            _, points, tags = json.loads(line)
            n = int(t['lanes'])
            one = t.get('oneway') in ('yes', '1', 'true')
            if n < 1 or n > 9 or not tags.get('highway') or tags.get('lanes') != str(n):
                continue
            if not one and t.get('oneway', 'no') not in ('no', '0', 'false'):
                continue
            if not one:
                forward = t.get('lanes:forward', '')
                reverse = t.get('lanes:backward', '')
                if not forward.isdigit() or not reverse.isdigit() or int(forward) + int(reverse) != n:
                    continue
            distance = sum(math.dist(a, b) for a, b in zip(points, points[1:]))
            if distance < 10:
                continue
            for sign in ([1] if one else [1, -1]):
                code = encode(t, '' if one else ':forward' if sign == 1 else ':backward')
                if code is None:
                    continue
                x, z = points[-1 if sign == 1 else 0]
                yield [fid * sign, round(x - E, 2), round(N - z, 2), n, one, code, round(distance, 2)]


if __name__ == '__main__':
    json.dump(list(candidates(Path(sys.argv[1]))), sys.stdout, separators=(',', ':'))
