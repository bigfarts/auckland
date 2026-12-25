"""Find steep roadside terrain with a potential missing flat projection.

Read local sheet archives and 1 m DSM rasters. Output JSON lines for
review, never generated geometry. Test current and adjoining sheet plans,
structure class, imagery, access and original cloud before acting.
"""

from argparse import ArgumentParser
import base64
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path
import struct
import sys

import cv2
import numpy as np
import rasterio as rio

root = Path(__file__).resolve().parents[2] / 'Auckland-data' / 'sheets'


def stations(roads):
    spans, labels = [], []
    for fid, kind, width, _, flags, speed, name, path, *_ in roads:
        if not 4 <= kind <= 9 or not name or not flags & 128 or flags & 15 or speed > 65:
            continue
        n = len(path) // 2 - 1
        if n < 1:
            continue
        labels.extend([(name, fid)] * n)
        a = np.reshape(path, (-1, 2)) * .05
        spans.append(np.column_stack((a[:-1], np.diff(a, axis=0), np.full(n, width * .005))))
    if not spans:
        return
    lines = np.vstack(spans)
    length = np.hypot(lines[:, 2], lines[:, 3])
    count = np.ceil(length / 2).astype(int)
    i = np.repeat(np.arange(len(lines)), count)
    t = ((np.arange(len(i)) - (count.cumsum() - count)[i] + .5) / count[i])[:, None]
    p = lines[i, :2] + lines[i, 2:4] * t
    keep = (p.min(1) > 23) & (p.max(1) < 1177)
    i = i[keep]
    if len(i):
        return p[keep], lines[i, 2:4] / length[i, None], lines[i, 4], [labels[j] for j in i]


def ramps(file, stats):
    raw = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
    delta = np.frombuffer(raw, dtype='<i2', count=301**2, offset=20).reshape((301, 301))
    h = delta.cumsum(1, dtype=np.int16).cumsum(0, dtype=np.int16).astype('float32') / 32
    if cv2.minMaxLoc(cv2.dilate(h, np.ones((3, 3), 'u1')) - h)[1] < 1.6:
        return []
    data = json.loads(raw[-struct.unpack_from('<I', raw, 16)[0]:])
    pos = stations(data['r'])
    if pos is None:
        return []
    p, axis, half, labels = pos
    stats['stations'] += len(p)

    def mesh(points):
        x, z = (points.T * .25).astype('float32')
        return cv2.remap(h, x, z, cv2.INTER_LINEAR).ravel()

    rows = []
    zero = mesh(p)
    mask = None
    for sign in [-1, 1]:
        normal = axis[:, ::-1] * [sign, -sign]
        start = p + normal * half[:, None]
        for d in [10, 17, 21]:
            dy = mesh(start + normal * d) - zero
            q = np.flatnonzero((dy > max(3.7, d * .28)) & (dy < 45))
            if not len(q):
                continue
            if mask is None:
                mask = np.zeros((1200, 1200), np.uint8)
                for row in data['b']:
                    if row[6] in (11, 13):
                        continue
                    pts = np.reshape(row[1], (-1, 2)) * .1 - .5
                    cv2.fillPoly(mask, [np.rint(pts).astype('i4')], 1)
            between = start[q, None, :] + normal[q, None, :] * np.arange(1, d)[None, :, None]
            x, z = between.astype(int).transpose((2, 0, 1))
            for k in q[~mask[z, x].any(1)]:
                values = [*start[k], *normal[k], zero[k], dy[k]]
                rows.append([*labels[k], sign, d, *[round(float(a), 3) for a in values]])
    return rows


def plate(key, rows, patch):
    xy = np.array([r[3:] for r in rows])
    d, edge, normal, base, rise = xy[:, :1], xy[:, 1:3], xy[:, 3:5], xy[:, 5], xy[:, 6]
    u, v = np.meshgrid(np.arange(-2, 3), np.arange(-4, 3))
    along = u.ravel()[None, :, None] * normal[:, None, ::-1] * [1, -1]
    across = (d + v.ravel()[None, :])[:, :, None] * normal[:, None, :]
    x, z = (edge[:, None, :] + across + along).astype(int).transpose((2, 0, 1))
    keep = (x.min(1) > 1) & (z.min(1) > 1) & (x.max(1) < 1199) & (z.max(1) < 1199)
    source, window = patch
    with rio.open(source) as f:
        heights = f.read(1, window=window)[z.clip(0, 1199), x.clip(0, 1199)]
    low, median = np.percentile(heights, 10, 1), np.median(heights, 1)
    keep &= (median - base - rise > 2.75) & (median - base < 40) & (median - base > 7.3)
    keep &= (low > base + 5.5) & (rise > 4.5)
    ordered = np.sort(heights)
    # A few treetops, vehicles or vertical returns can raise the median.
    # Test whether ten rotated sample positions share a narrow height band.
    width = (ordered[:, 9:] - ordered[:, :-9]).min(1)
    i, j = map(int, key.split('_'))
    for k in np.flatnonzero(keep & (width < .16)):
        pos = np.rint(edge[k] + d[k] * normal[k]).astype(int) + [i * 1200, j * 1200]
        yield [key, *rows[k], int(pos[0]), int(pos[1]), round(float(median[k]), 2)]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('dsm', type=Path)
    parser.add_argument('--sheet')
    args = parser.parse_args()
    cv2.setNumThreads(1)
    cat = import_module('roof-wing').catalogue(args.dsm)
    stats = Counter()
    for file in sorted(root.glob('*.js')):
        key = file.stem
        if args.sheet and key != args.sheet:
            continue
        stats['pages'] += 1
        rows = ramps(file, stats)
        stats['gradients'] += len(rows)
        if not rows or key not in cat:
            continue
        stats['survey'] += len(rows)
        for point in plate(key, rows, cat[key]):
            stats['review'] += 1
            print(json.dumps(point))
    print(dict(stats), file=sys.stderr)


if __name__ == '__main__':
    main()
