"""Estimate the material of mapped hardstands from local LINZ orthophotos.

Run python3 scripts/auckland/forecourt_survey.py /path/to/city OUTPUT.js
after packing the normal sheets. Use the nearby sealed carriageways as
radiometric controls. A patch in shadow or with too little road evidence
keeps its normal mixed paving. No imagery is stored with the result.
"""

import argparse
import base64
import gzip
import json
import struct
from collections import defaultdict, Counter
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np

from sample import SPAN, catalog

project = Path(__file__).resolve().parents[2]
tiles = project / 'Auckland-data' / 'sheets'
step = 1.2
n = int(SPAN / step)


def objects(path):
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    count = struct.unpack_from('<I', raw, 16)[0]
    return json.loads(raw[-count:])


@lru_cache(maxsize=16)
def image(path):
    return cv2.imread(str(path), cv2.IMREAD_COLOR) if path.is_file() else None


def sample(root, i, j, mask):
    # Sample each source only in the footprint of the road and forecourts.
    # The 1.2m grid is aligned to the 0.6m projection across tile boundaries.
    zz, xx = np.nonzero(mask)
    if not len(xx):
        return None
    codes = mask[zz, xx]
    x = (xx + 0.5) * step + i * SPAN
    z = (zz + 0.5) * step + j * SPAN
    bgr = np.zeros((len(x), 3), np.uint8)
    for layer, name, left, top, w, h in catalog(root)[i, j]:
        if layer not in ('urban', 'rural'):
            continue
        use = (x >= left) & (z >= top) & (x < left + w) & (z < top + h)
        if not use.any():
            continue
        tile = image(root / 'ortho60' / (name + '.webp'))
        if tile is None:
            continue
        u = ((x[use] - left) * tile.shape[1] / w).astype(np.int32)
        v = ((z[use] - top) * tile.shape[0] / h).astype(np.int32)
        bgr[use] = tile[v, u]
    # Reject vegetation, very dark shadows, lane markings and saturated
    # paint. Retain enough dark pixels to reject fully shaded courts.
    b, g, r = bgr.astype(np.float32).T
    light = 0.223 * r + 0.672 * g + 0.105 * b
    neutral = (bgr.max(axis=1) - bgr.min(axis=1)) < 0.108 * light + 10
    green = (g > 1.033 * r) & (g > 1.087 * b)
    clear = neutral & ~green & (light >= 53) & (light < 222)
    road = light[(codes == 1) & clear]
    if road.size < 116:
        return None
    black = float(np.median(road))
    if not 65 <= black <= 162:
        return None
    idx = np.argsort(codes, kind='stable')
    start = np.searchsorted(codes[idx], np.arange(int(codes.max()) + 2))
    samples = {}
    for code in range(2, len(start) - 1):
        group = idx[start[code] : start[code + 1]]
        total = len(group)
        if total < 10:
            continue
        subset = group[clear[group]]
        if len(subset) < max(9, total * 0.43):
            continue
        # Upper-middle percentile discounts car shadows. The spread to
        # either side rejects lots dominated by vehicles or patchy canopy.
        low, mid, high = np.percentile(light[subset], [28, 56, 75])
        samples[code - 2] = (total, len(subset), black, float(low), float(mid), float(high))
    return samples


def sheet(root, path, sites):
    i, j = map(int, path.stem.split('_'))
    obj = objects(path)
    if not any(a[0] == 7 for a in obj['a']):
        return
    mask = np.zeros((n, n), np.uint16)
    for _, kind, width, _, flags, _, _, line, *_ in obj['r']:
        if not 3 <= kind <= 8 or flags & 94 or (flags >> 10 & 3) == 2 or width < 452:
            continue
        pts = np.array(line, np.float64).reshape(-1, 2) * (0.05 / step)
        cv2.polylines(
            mask,
            [(pts - 0.5).round().astype(np.int32)],
            False,
            1,
            max(1, round((width * 0.01 - 3.26) / step)),
        )
    targets = {}
    for index, area in enumerate(obj['a']):
        if area[0] != 7:
            continue
        p = np.array(area[2], np.int32).reshape(-1, 2)
        if len(p) < 3 or cv2.contourArea(p) < 3450:
            continue
        pts = (p * (0.1 / step) - 0.5).round().astype(np.int32)
        cv2.fillPoly(mask, [pts], index + 2)
        pts = p + [i * SPAN * 10, j * SPAN * 10]
        key = tuple(pts.ravel().tolist())
        targets[index] = key
        sites[key]['ids'].append((path.stem, index))
    if not targets:
        return
    frame = sample(root, i, j, mask)
    if not frame:
        return
    for index, result in frame.items():
        sites[targets[index]]['cells'].append(result)


def classify(cells):
    if not cells:
        return 0
    total, used, black, low, mid, high = max(cells)
    if used < 18 or used / total < 0.51:
        return 0
    if (high - low) / black > 0.487:
        return 0
    if mid / black < 1.062 and high / black < 1.226 and low / black >= 0.684:
        return 1
    if mid / black >= 1.321 and low / black > 1.096:
        return 2
    return 0


def adjoining(sites):
    # Some parking courts are mapped in separate tenancy polygons.
    # One long common edge and a similar local luminance are a second
    # control for tiny courts, even if one contains more parked cars.
    # Only trust direct matches so a chain cannot propagate an error.
    edges = defaultdict(list)
    for key, site in sites.items():
        site['kind'] = classify(site['cells'])
        if not site['cells']:
            continue
        ring = list(zip(key[::2], key[1::2]))
        for a, b in zip(ring, ring[1:]):
            if (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 > 36**2:
                edges[(a, b) if a < b else (b, a)].append(site)
    updates = {}
    for neighbours in edges.values():
        if len(neighbours) != 2:
            continue
        a, b = sorted(neighbours, key=lambda v: v['kind'])
        if a['kind'] or not b['kind']:
            continue
        total, used, black, low, mid, high = max(a['cells'])
        control = max(b['cells'])
        if used < max(18, total * 0.51) or high - low > 0.437 * black:
            continue
        if abs(mid / black - control[4] / control[2]) > 0.075:
            continue
        sealed = b['kind'] == 1 and 0.695 <= low / black and mid / black < 1.115 and high / black < 1.28
        pale = b['kind'] == 2 and low / black > 1.062 and mid / black > 1.263
        if sealed or pale:
            updates[id(a)] = (a, b['kind'])
    for data, kind in updates.values():
        data['kind'] = kind
    return len(updates)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--keys', nargs='*')
    cli.add_argument('--audit', type=Path)
    args = cli.parse_args()
    sites = defaultdict(lambda: {'ids': [], 'cells': []})
    files = [tiles / (key + '.js') for key in args.keys] if args.keys else sorted(tiles.glob('*.js'))
    for count, path in enumerate(files):
        sheet(args.root, path, sites)
        if (count + 1) % 500 == 0:
            print(count + 1, 'sheets checked,', len(sites), 'unique footprints', flush=True)
    print(adjoining(sites), 'additional matches via shared pavement')
    output, classes = defaultdict(list), Counter()
    for data in sites.values():
        kind = data['kind']
        classes[kind] += 1
        if not kind:
            continue
        for key, index in data['ids']:
            output[key].append((index + 1) * (1 if kind == 1 else -1))
    print(len(sites), 'unique footprints,', classes, len(output), 'affected sheets')
    if args.audit:
        args.audit.write_text(json.dumps(list(sites.values()), separators=(',', ':')))
    header = (
        '// Measured hardstands, generated by scripts/auckland/forecourt_survey.py\n'
        '// 1-based shape indices on each sheet. Positive is sealed, negative is light concrete.\n'
    )
    out = [
        json.dumps(k) + ':' + json.dumps(sorted(v, key=abs), separators=(',', ':'))
        for k, v in sorted(output.items())
    ]
    args.output.write_text(header + 'export default {\n' + ',\n'.join(out) + '\n}\n')
