"""Measure the rising portion of a straight public stair, excluding flat approaches.

The OSM step way controls the axis and concrete finish. Its step count,
if present, is a constraint. Elevation evidence comes from Auckland 2024.
See public-steps.md for data sources and the second-stage mesh fit.
"""
from argparse import ArgumentParser
import base64
from collections import Counter
import gzip
import json
import math
from pathlib import Path
import struct

import numpy as np
import osmium
import rasterio as rio
from replacement_sites import tiles


def eligible(t):
    if t.get('highway') != 'steps' or t.get('surface') != 'concrete':
        return False
    if t.get('foot') in ('no', 'private') or t.get('access', 'yes') not in ('yes', 'public'):
        return False
    if t.get('incline', 'up') not in ('up', 'down'):
        return False
    reserved = ('layer', 'level', 'bridge', 'tunnel', 'indoor', 'conveying', 'covered', 'ramp')
    return not any((k in reserved or k.startswith('ramp:')) and v not in ('no', '0') for k, v in t.items())


def sections(row, tags, dem, above):
    ident, kind, width, _, flags, _, _, path = row[:8]
    if kind != 14 or len(path) != 4 or flags & (6 | 8 | 16384) or not 110 <= width <= 231:
        return
    x, z, a, b = (v / 20 for v in path)
    if min(x, z, a, b) < 6 or max(x, z, a, b) > 1194:
        return
    length = math.hypot(a - x, b - z)
    if not 1.5 < length < 17:
        return
    dx, dz = (a - x) / length, (b - z) / length
    n = math.ceil(length / .29)
    t, v = np.meshgrid(np.linspace(0, length, n + 1), [-.43, 0, .43])
    sx, sz = x + dx * t + dz * v - .5, z + dz * t - dx * v - .5
    i, j = sx.astype(int), sz.astype(int)

    def sample(grid):
        return sum(grid[j + c, i + r] * abs(sx - i - 1 + r) * abs(sz - j - 1 + c)
                   for c in (0, 1) for r in (0, 1))

    bed, delta = sample(dem), sample(above)
    if not (.8 < bed.min() and bed.max() < 210 and -.32 < delta.min() and delta.max() < 1.03):
        return
    if np.median(delta) > .16 or np.percentile(delta, 90) > .46 or np.ptp(bed, axis=0).max() > .51:
        return
    y = np.median(bed, axis=0)
    reverse = y[0] > y[-1]
    if tags.get('incline') == ('up' if reverse else 'down'):
        return
    if reverse:
        y = y[::-1]
    slope = np.gradient(y, length / n)
    steep = np.flatnonzero(slope > .207)
    if not len(steep) or np.diff(y).min() < -.049:
        return
    start, end = map(int, (steep[0], steep[-1]))
    run = length * (end - start) / n
    rise = y[end] - y[start]
    if run < 1.2 or rise < .425 or rise / run > .61 or slope[start:end].min() < .112:
        return
    if np.abs(y[start:end+1] - np.linspace(y[start], y[end], end-start+1)).max() > .199:
        return
    try:
        steps = int(tags.get('step_count', 0))
    except ValueError:
        return
    if steps and (not 3 <= steps <= 25 or not .105 < rise / steps < .199 or not .245 < run / steps < .68):
        return
    hand = tags.get('handrail')
    rail = {'yes': 3, 'left': 1 if reverse else 2, 'right': 2 if reverse else 1}.get(hand, 0)
    return [ident, -1 if reverse else 1, round(t[0, start], 3), round(run, 3), steps, rail,
            round(y[start], 3), round(y[end], 3)]


def main():
    parser = ArgumentParser(description=__doc__)
    for name in ('pbf', 'survey', 'out'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    ways = osmium.FileProcessor(args.pbf, osmium.osm.WAY).with_filter(osmium.filter.KeyFilter('highway'))
    tags = {w.id: dict(w.tags) for w in ways if w.tags.get('highway') == 'steps'}
    available = tiles(args.survey)
    rows = {}
    for key in sorted(available):
        path = Path('Auckland-data/sheets') / (key + '.js')
        if not path.exists():
            continue
        buf = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
        data = json.loads(buf[-struct.unpack_from('<I', buf, 16)[0]:])
        stairs = [r for r in data['r'] if r[1] == 14 and eligible(tags.get(r[0], {}))]
        if not stairs:
            continue
        x, z = (int(v) * 1200 for v in key.split('_'))

        def block(layer):
            with rio.open(args.survey / layer / available[key]) as src:
                assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
                window = rio.windows.Window(x + 1756000 - src.bounds.left, z + src.bounds.top - 5919600, 1200, 1200)
                return src.read(1, window=window)

        dem = block('dem')
        above = block('dsm') - dem
        for row in stairs:
            p = sections(row, tags[row[0]], dem, above)
            if p:
                rows.setdefault(key, []).append(p)
    seen = Counter(p[0] for group in rows.values() for p in group)
    result = [[key, *p] for key, group in rows.items() for p in group if seen[p[0]] == 1]
    args.out.write_text(json.dumps(result) + '\n')
    print(len(result), 'candidate flights')


if __name__ == '__main__':
    main()
