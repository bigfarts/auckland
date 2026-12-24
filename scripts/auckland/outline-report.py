"""Audit the actual walking sheets and write optional, paged evidence for survey.html.

The polygon comparison is against the LINZ source by ID, not a statement
about present-day accuracy. A separate set of measurements compares the
same final polygons with the 2024 one-metre elevation grids.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import struct

# Little-endian, no alignment. Store IDs as doubles to cover the synthetic
# ID range exactly in JS without truncation. Counts are full integers, not
# estimated areas. survey/evidence.js reads this layout.
CELL_GROUP = 5
ENTRY = struct.Struct('<dIBBBHHIIIHHh')
STATES = ('sparse', 'low', 'mixed', 'volume', 'edges')
MATCH = ('unknown', 'invalid', 'different', 'close')
PROFILE = ('modelled', 'fitted', 'stepped')


def support(a):
    # Reject partial raster coverage. The surface can include trees,
    # shelters and parked vehicles. A high sample is not a verified roof.
    if not a:
        return 'sparse'
    total, valid, high, _, attempted, pairs, edges = a[2:9]
    if total < 15 or valid < .9 * total:
        return 'sparse'
    if high < .22 * valid:
        return 'low'
    if high < .8 * valid:
        return 'mixed'
    if pairs >= 12 and pairs >= .8 * attempted and edges >= .6 * pairs:
        return 'edges'
    return 'volume'


def compare(m):
    if not m:
        return 'unknown'
    if m[5] < 0:
        return 'invalid'
    return 'close' if m[-2] <= 30 and m[-1] >= 9500 else 'different'


def encode(r, a, m):
    fid, stamp, _, _, _, _, shape, landmark = r[:8]
    yt, mt = m[3:5] if m else (0, 0)
    def y(t):
        return t - 1900 if t else 0
    flags = (shape | (landmark << 2) | (MATCH.index(compare(m)) << 3)
             | (STATES.index(support(a)) << 5))
    distance, overlap = m[-2:] if m and m[5] > 0 else (65535, 65535)
    n, valid, high, _, _, pairs, edges = a[2:9] if a else [0]*7
    height = a[12] if a and valid else -32768
    if abs(fid) > 2**53 - 1 or (distance >= 65535 and overlap != 65535):
        raise ValueError(('Out of range', fid, distance))
    return ENTRY.pack(fid, stamp, flags, y(yt), y(mt), overlap, distance,
                      n, valid, high, pairs, edges, height)


def table(file):
    # Index offsets to keep memory bounded even at full regional coverage.
    index = {}
    with file.open('rb') as f:
        while (line := f.readline()):
            key = json.loads(line[:line.index(b',')][1:])
            if key in index:
                raise ValueError(('Repeated sheet', key))
            index[key] = f.tell() - len(line)
    return index


def report(folder: Path, output: Path):
    output.mkdir(exist_ok=True, parents=True)
    matches = {}
    for line in (folder/'matched.jsonl').open('rb'):
        fid = int(line[1:line.index(b',')])
        if fid in matches:
            raise ValueError(('Repeated ID', fid))
        matches[fid] = line
    locations = table(folder/'laser.jsonl')
    pages = defaultdict(bytearray)
    groups = defaultdict(Counter)
    count = Counter()
    review, empty = [], []
    for key, rows in map(json.loads, (folder/'pages.jsonl').open('rb')):
        i, j = map(int, key.split('_'))
        count['sheets'] += 1
        laser = {}
        if key in locations:
            with (folder/'laser.jsonl').open('rb') as f:
                f.seek(locations.pop(key))
                _, data = json.loads(f.readline())
            laser = {s[0]: s for s in data}
            if len(laser) != len(data):
                raise ValueError(('Duplicate return', key))
        if not rows:
            continue
        page = pages[(i//CELL_GROUP, j//CELL_GROUP)]
        page.extend(struct.pack('<hhH', i, j, len(rows)))
        seen = set()
        for r in sorted(rows, key=lambda v: v[0]):
            fid, stamp = r[:2]
            if fid in seen:
                raise ValueError(('Non-unique ID', key, fid))
            seen.add(fid)
            m = json.loads(matches.pop(fid)) if fid in matches else None
            a = laser.pop(fid, None)
            if any(t and t[1] != stamp for t in (m, a)):
                raise ValueError(('Archive changed', key, fid))
            start, signal = compare(m), support(a)
            if signal == 'low':
                empty.append([key, r, a, m])
            if m and start != 'close':
                review.append([key, r, m])
            page.extend(encode(r, a, m))
            source = 'linz' if fid > 0 else 'osm' if fid > -10**11 else 'inferred'
            groups['source'][source] += 1
            groups['outline'][start] += 1
            groups['laser'][signal] += 1
            groups['roofs'][PROFILE[r[6]]] += 1
            if m:
                groups['vintage'][m[3]] += 1
            count['plans'] += 1
            count['landmarks'] += r[7]
            if a:
                count['readings'] += 1
                count['interior'] += a[3]
                count['pairs'] += a[7]
        if laser:
            raise ValueError(('Missing records', key))
    if matches or locations:
        raise ValueError('Outline or height rows are newer than the walking sheets')
    for label, rows in [('bad', review), ('empty', empty)]:
        (folder/(label+'.json')).write_text(json.dumps(rows, separators=(',', ':')))
    for (x, z), content in sorted(pages.items()):
        blob = gzip.compress(b'AKP1' + content, compresslevel=7, mtime=0)
        (output/f'{x}_{z}.bin').write_bytes(blob)
        count['bytes'] += len(blob)
    count['groups'] = len(pages)
    meta = {**count, **groups}
    (output/'coverage.json').write_text(json.dumps(meta, sort_keys=True, indent=2)+'\n')
    print(meta)
    return meta


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='pages, laser and matched JSONL directory')
    parser.add_argument('output', type=Path, help='public directory for optional evidence')
    args = parser.parse_args()
    report(args.folder, args.output)
