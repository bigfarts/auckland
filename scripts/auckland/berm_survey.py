"""Survey concrete and planted verge sections around hardstands and shops.

Run python3 scripts/auckland/berm_survey.py /path/to/city /tmp/berms.json
then node scripts/auckland/berm_fit.mjs /tmp/berms.json src/auckland
after preparing the normal sheets and walkways.mjs. Only stable, sustained colour
profiles change a generated verge. Surveyed entrances are drawn on top.
"""

import argparse
import base64
import gzip
import json
import math
import re
import struct
from collections import defaultdict, Counter
from pathlib import Path

import cv2
import numpy as np

from forecourt_survey import project, tiles, image, SPAN, catalog

roads = project / 'src/auckland/streetscape-measured-walks.js'
measured = set(map(int, re.findall(r'-?\d+', roads.read_text().split('Set([')[1].split('])')[0])))
offsets = np.array(
    [
        0.24,
        0.62,
        1.0,
        1.38,
        1.76,
        2.14,
        2.52,
        2.9,
        3.28,
        3.66,
        4.04,
        4.42,
        4.80,
        5.18,
        5.56,
        5.94,
        6.32,
        6.70,
        7.08,
        7.46,
        7.84,
        8.22,
        8.6,
        9.0,
    ]
)
step = 0.81


def view(root, key, x, z):
    rgb = np.zeros((*x.shape, 3), np.uint8)
    for layer, name, left, top, w, h in catalog(root)[key]:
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
        rgb[use] = tile[v, u]
    return rgb


def spans(mask, end):
    edge = np.flatnonzero(mask[1:] != mask[:-1]) + 1
    if mask[0]:
        edge = np.r_[0, edge]
    if mask[-1]:
        edge = np.r_[edge, end]
    return edge.reshape(-1, 2)


def close(mask, allow, n):
    # A car, shadow or painted line can hide a few survey cells.
    # Never interpolate over a run of green observations.
    group = np.convolve(mask.astype(np.int16), np.ones(5, np.int16), 'same')
    a = mask | ((group >= 3) & allow)
    a[0] = mask[0]
    a[-1] = mask[-1]
    for l, r in spans(~a, len(a)):
        if 0 < l and r < len(a) and r - l <= n and allow[l:r].all():
            a[l:r] = True
    return a


def projected(path, dist, length, normal, lateral):
    i = np.clip(np.searchsorted(length, dist, side='right') - 1, 0, len(path) - 2)
    offset = (dist - length[i]) / np.maximum(0.001, length[i + 1] - length[i])
    xy = path + normal * lateral
    pts = xy[i] + (xy[i + 1] - xy[i]) * offset[:, None]
    return pts


def traces(shape, lines, refs, zone):
    uid, kind, width, lanes, flags, speed, name, p = shape[:8]
    if kind not in (5, 6, 7, 8) or not flags & 768 or flags & 86 or not flags & 128:
        return
    if speed > 65 or flags >> 10 & 3 == 2:
        return
    path = np.array(p, np.float64).reshape(-1, 2) * 0.05
    low = np.floor(path.min(axis=0) - width * 0.005 - 13).astype(int)
    high = np.ceil(path.max(axis=0) + width * 0.005 + 13).astype(int)
    if not refs[max(0, low[1]) : high[1], max(0, low[0]) : high[0]].any():
        return
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    if length[-1] < 4.6:
        return
    tangent = np.vstack((path[1:], path[-1:])) - np.vstack((path[:1], path[:-1]))
    normal = tangent[:, ::-1] * [1, -1] / np.maximum(0.001, np.linalg.norm(tangent, axis=1)[:, None])
    count = math.ceil(length[-1] / step)
    stride = length[-1] / count
    dist = (np.arange(count) + 0.5) * stride
    for sign, bit in ((1, 256), (-1, 512)):
        if not flags & bit or sign * uid in measured:
            continue
        edge = path + normal * (sign * width * 0.005)
        near = projected(edge, dist, length, normal, sign * 2.23)
        outside = projected(edge, dist, length, normal, sign * 9.0)
        steps = (outside - near) / 6.77
        x = near[:, 0, None] + steps[:, 0, None] * (offsets - 2.23)
        z = near[:, 1, None] + steps[:, 1, None] * (offsets - 2.23)
        use = (x[:, 6] >= 0) & (x[:, 6] < SPAN) & (z[:, 6] >= 0) & (z[:, 6] < SPAN)
        occupancy = refs[np.clip(z.astype(int), 0, SPAN - 1), np.clip(x.astype(int), 0, SPAN - 1)]
        deeper = near + steps * 10.5
        business = zone[
            np.clip((deeper[:, 1] * 0.25).astype(int), 0, 299),
            np.clip((deeper[:, 0] * 0.25).astype(int), 0, 299),
        ]
        if not np.any(use & ((business == 2) | occupancy.any(axis=1))):
            continue
        lines.append((uid, sign, edge, length, stride, normal, occupancy, business, use, x, z))


def sheet(root, path, audit, profiles, audit_ways=()):
    key = tuple(map(int, path.stem.split('_')))
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    size = struct.unpack_from('<I', raw, 16)[0]
    obj = json.loads(raw[-size:])
    if not any(r[4] & 768 for r in obj['r']):
        return []
    refs = np.zeros((SPAN, SPAN), np.uint8)
    for k, _, p, *_ in obj['a']:
        if k == 7:
            cv2.fillPoly(refs, [(np.array(p, np.float32).reshape(-1, 2) * 0.1).astype(np.int32)], 7)
    for row in obj['b']:
        k = row[6]
        if k not in (3, 4, 5, 6, 9, 10):
            continue
        p = (np.array(row[1], np.float32).reshape(-1, 2) * 0.1).astype(np.int32)
        cv2.fillPoly(refs, [p], k)
    if not refs.any():
        return []
    lines = []
    zone = np.frombuffer(raw, dtype=np.uint8, offset=20 + 301 * 301 * 2, count=90000).reshape(300, 300)
    for shape in obj['r']:
        traces(shape, lines, refs, zone)
    if not lines:
        return []
    X = np.concatenate([r[-2] for r in lines])
    Z = np.concatenate([r[-1] for r in lines])
    origin = np.array(key) * SPAN
    bgr = view(root, key, X + origin[0], Z + origin[1])
    b, g, r = bgr.astype(np.float32).transpose(2, 0, 1)
    light = 0.223 * r + 0.672 * g + 0.105 * b
    neutral = (bgr.max(axis=2) - bgr.min(axis=2)) < 0.153 * light + 8
    green = (g > 1.036 * r) & (g > 1.091 * b) & (light > 32)
    valid = neutral & ~green & (light >= 48) & (light < 227)
    pos = 20 + 301 * 301 * 2 + 90000
    canopy = np.frombuffer(raw, dtype=np.uint8, offset=pos, count=90000).reshape(300, 300)
    stems = canopy[np.clip((Z * 0.25).astype(int), 0, 299), np.clip((X * 0.25).astype(int), 0, 299)]
    start = 0
    output = []
    for uid, sign, edge, length, stride, normal, occupancy, business, use, x, z in lines:
        idx = slice(start, start + len(use))
        start += len(use)
        near = (occupancy > 0).any(axis=1)
        approach = (occupancy[:, 8:16] > 0).any(axis=1)
        loading = ((occupancy == 6).any(axis=1) | (business == 2)) & ~(occupancy[:, 6:14] == 7).any(axis=1)
        g = green[idx]
        m = valid[idx]
        t = stems[idx]
        # A continuous hard walking strip immediately behind the kerb
        # with a planted strip beyond it reverses the usual layout.
        # Pool all portions of each side before changing its geometry.
        inside = slice(0, 4)
        behind = slice(4, 8)
        basis = profiles[uid * sign]
        basis += (
            np.array(
                [
                    use.sum(),
                    m[use, inside].sum() / 4,
                    g[use, inside].sum() / 4,
                    g[use, behind].sum() / 4,
                    ((g[:, behind].sum(axis=1) >= 2) & (m[:, inside].sum(axis=1) >= 3) & use).sum(),
                ]
            )
            * stride
        )
        # Exclude canopy, painted cars, and deep shadows. Do not turn
        # lawns with isolated bare patches into a row of concrete stubs.
        clear = (g[:, :7].sum(axis=1) == 0) & (t[:, 1:4].max(axis=1) < 13)
        inner = (m[:, :7].sum(axis=1) >= 5) & clear & near
        outer = (m[:, 7:14].sum(axis=1) >= 5) & (g[:, 6:14].sum(axis=1) == 0) & approach
        outer &= t[:, 6:9].max(axis=1) < 13
        garden = (g[:, 4:14].sum(axis=1) >= 4) & (t[:, 9:13].max(axis=1) < 12) & loading
        # A car nose or a vehicle shadow can hide several samples.
        inner = close(inner, clear, 4) & use
        outer = close(outer, ~g[:, 6:12].any(axis=1), 2) & use
        garden = close(garden, loading, 2) & use
        if audit is not None and (not audit_ways or uid in audit_ways):
            for j in range(len(use)):
                if not use[j]:
                    continue
                audit.append(
                    [
                        uid,
                        sign,
                        round(float(x[j, 5] + origin[0]), 2),
                        round(float(z[j, 5] + origin[1]), 2),
                        ''.join('g' if a else 'o' if b else '.' for a, b in zip(g[j], m[j])),
                        ''.join(str(v) if v else '-' for v in occupancy[j]),
                        ''.join(str(n) if a[j] else '-' for n, a in enumerate((inner, outer, garden), 1)),
                    ]
                )
        for kind, mask, minimum in ((1, inner, 5.66), (2, outer, 4.85), (3, garden, 4.62)):
            for lo, hi in spans(mask, len(mask)):
                if (hi - lo) * stride < minimum:
                    continue
                if kind == 3:
                    if not loading[lo:hi].any():
                        continue
                    # Shadows directly below a tightly clipped hedge
                    # shift the visible top behind the plant base.
                    # Continue to the nearest surveyed grass return.
                    while lo > 0 and loading[lo - 1] and g[lo - 1, 4:14].any() and use[lo - 1]:
                        lo -= 1
                    while hi < len(mask) and loading[hi] and g[hi, 4:14].any() and use[hi]:
                        hi += 1
                u = lo * stride
                v = hi * stride
                distances = np.r_[u, length[(length > u + 0.06) & (length < v - 0.06)], v]
                line = projected(edge, distances, length, normal, 0) + origin
                if sign < 0:
                    line = line[::-1]
                # Retain the observed back edge of a hedge rather
                # than carrying the planting through a service aisle.
                if kind == 3:
                    rows = g[lo:hi, 4:17]
                    high = np.where(rows, offsets[4:17], 0).max(axis=1)
                    depth = float(np.clip(np.percentile(high, 72) + 0.157, 3.48, 6.40))
                else:
                    depth = 2.53 if kind == 1 else 5.96
                output.append((uid, sign, kind, depth, line))
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--keys')
    parser.add_argument('--audit', type=Path)
    parser.add_argument('--audit-ways', help='Include only these comma-separated OSM way IDs in --audit')
    args = parser.parse_args()
    audit_ways = set(map(int, args.audit_ways.split(','))) if args.audit_ways else ()
    files = (
        [tiles / (key + '.js') for key in args.keys.split(',')] if args.keys else sorted(tiles.glob('*.js'))
    )
    routes = []
    profiles = defaultdict(lambda: np.zeros(5))
    audit = [] if args.audit else None
    for i, path in enumerate(files):
        routes.extend(sheet(args.root, path, audit, profiles, audit_ways))
        if (i + 1) % 500 == 0:
            print(i + 1, 'sheets,', len(routes), 'runs', flush=True)
    if args.audit:
        args.audit.write_text(json.dumps(audit, separators=(',', ':')))
    shift = {}
    for token, (total, walk, inner, outer, match) in profiles.items():
        if total < 22 or match < 6.38:
            continue
        if walk / total > 0.819 and inner / total < 0.083 and outer - inner > total * 0.073:
            shift[token] = round(max(1.02, 1.174 - (outer - inner) / total), 2)
    print('candidate walking offsets', len(shift))
    data = defaultdict(list)
    length = Counter()
    count = Counter()
    for uid, sign, kind, depth, line in routes:
        gap = shift.get(sign * uid, 2.23)
        if kind == 3 and depth < gap + 1.524:
            continue
        x, z = np.floor(line[0] / SPAN).astype(int)
        pts = np.rint((line - np.array([x, z]) * SPAN) * 10).astype(np.int32).ravel().tolist()
        data[str(x) + '_' + str(z)].append([kind, uid * sign, round(depth * 10), *pts])
        length[kind] += float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())
        count[kind] += 1
    print('runs', count, 'metres', length, 'sheets', len(data))
    coverage = {k: round(float(profiles[k][0]), 2) for k in shift}
    args.output.write_text(json.dumps([shift, data, coverage], separators=(',', ':')))
