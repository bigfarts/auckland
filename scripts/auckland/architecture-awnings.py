"""Detect low street canopies attached to higher commercial fronts.

    python -B scripts/auckland/architecture-awnings.py /path/to/survey/cache

The 1m surface, 2m terrain and aerial colours are the same sources as the
roof fitter. No source tile is changed. Each match references one of the
eaves in the packed polygon, not a guessed building centre or a street name.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path
import struct
import time

import cv2
import numpy as np

from common import pack, store, tag
from sample import gather, lookup

ROOT = Path(__file__).resolve().parents[2]
SHEETS = ROOT / 'Auckland-data/sheets'
OUTPUT = ROOT / 'src/auckland/architecture-awning-data.js'
PAD = 80


def decode(path):
    data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    magic, i, j, _, n = struct.unpack_from('<4siiII', data)
    if magic != b'AKL2' or path.stem != tag((i, j)):
        raise ValueError(path)
    return json.loads(data[-n:])


def candidates(data):
    """Street edges whose normal points out onto a mapped road."""
    roads = []
    for _, kind, width, _, flags, _, _, row, *_ in data['r']:
        if not 3 <= kind <= 9 or flags & 6:
            continue
        for i in range(2, len(row), 2):
            x, z, u, v = row[i-2:i+2]
            roads.append((x*.05, z*.05, (u-x)*.05, (v-z)*.05, width*.005))
    if not roads:
        return
    segments = np.asarray(roads, np.float64)
    start, span, half = segments[:, :2], segments[:, 2:4], segments[:, 4]
    length = np.maximum(.001, np.linalg.norm(span, axis=1))
    axis = span / length[:, None]
    business = np.array([q[:2] for q in data.get('n', []) if q[3] in (1, 2) and q[2]], np.float32)
    for r in data['b']:
        if r[6] not in (3, 4, 5, 6) or r[3] > 295 or r[4] < 35:
            continue
        p = np.array(r[1], np.float32).reshape(-1, 2)*.1
        if r[6] != 4 and not any(cv2.pointPolygonTest(p, t, False) >= 0 for t in business):
            continue
        if cv2.contourArea(p, oriented=True) > 0:
            p = p[::-1]
        for i, a in enumerate(p):
            delta = p[(i+1) % len(p)] - a
            width = float(np.linalg.norm(delta))
            if width < 4.14:
                continue
            tangent = delta / width
            normal = np.array([-tangent[1], tangent[0]])
            centre = a + delta*.5
            ground = centre - start
            proj = np.clip(np.sum(ground * axis, axis=1), 0, length)
            offsets = axis * proj[:, None] - ground
            distance = np.sum(offsets*normal, axis=1)
            clear = distance - half
            alongside = np.abs(np.sum(offsets*tangent, axis=1))
            parallel = np.abs(np.sum(axis*tangent, axis=1))
            if not np.any((parallel > .869) & (distance > 2.16) &
                          (clear > -2.14) & (clear < 5.34) & (alongside < 4.03)):
                continue
            if cv2.pointPolygonTest(p, centre-normal*5.4, False) < 0:
                continue
            yield r, i, centre+PAD, width, tangent, normal


def measure(edge, dem, heights, colours):
    """Require a continuous low canopy and a second sustained height step.

    Reject surface samples under tree crowns. Median window positions are
    used because returns near a parapet depend on flight direction.
    """
    r, i, centre, w, tangent, normal = edge
    n = min(71, max(6, int(w)))
    along = np.linspace(-w*.5+.781, w*.5-.781, n, dtype=np.float32)
    steps = np.arange(-1.1, 16.1, .5, dtype=np.float32)
    points = centre + tangent*along[:, None, None] - normal*steps[None, :, None]
    x, z = points[:, :, 0], points[:, :, 1]
    surface = lookup(heights, x, z, 1)
    ground = lookup(dem, x, z, 1)
    y = surface + ground - r[2]*.1
    grade = np.median(ground[:, :4], axis=1) - r[2]*.1
    cover = np.median(y[:, 3:6], axis=1)
    low, high = cover - grade, np.median(y[:, 14:20], axis=1) - cover
    valid = (low >= 2.31) & (low <= 5.168) & (high >= 1.926) & (high <= 22.71)
    if np.count_nonzero(valid) < n*.44:
        return
    threshold = (cover + np.minimum(2.09, .667*high))[:, None]
    front = y > threshold
    sustained = front[:, 5:16] & front[:, 7:18] & front[:, 9:20] & front[:, 11:22]
    index = sustained.argmax(axis=1) + 5
    rows = np.arange(n)
    onset = steps[index]
    wall = np.median(np.stack([y[rows, index+j] for j in (1, 2, 3, 4, 5)]), axis=0)
    valid &= (sustained.any(axis=1) & (onset > 1.62) & (onset < 5.71) &
              (wall > cover + 1.971) & (wall - grade > 5.326))
    rgb = lookup(colours, x[rows, index+3], z[rows, index+3]).astype(np.float32)
    red, green, blue = rgb.T
    valid &= ~((green > red*1.12) & (green > blue*1.23))
    if np.count_nonzero(valid) < max(4, n*.55):
        return
    depth = float(np.median(onset[valid])) - .251
    consistent = valid & (np.abs(onset-depth) < 1.177)
    if np.count_nonzero(consistent) < max(4, n*.54):
        return
    head = float(np.median(cover[consistent]))
    value = float(np.median(wall[consistent]))
    if not 1.68 < head < 18. or value > r[3]*.1+23.:
        return
    # Stop the higher section where the profile drops, e.g. above a low
    # extension at the back of a shop. Do not fill across an open courtyard.
    inside = np.mean(front[consistent], axis=0)
    shorter = np.flatnonzero((steps > depth + 2.002) & (inside < .57))
    back = float(steps[shorter[0]]) if len(shorter) else 14.71
    return [i, round(depth*10), round(head*10), round(value*10), round((back-depth)*10)]


def module(result):
    chunks = [
        '// Generated by scripts/auckland/architecture-awnings.py.',
        '// Edge index, pavement depth, canopy top, facade height and length',
        '// of the raised front section. Distances in decimetres, heights',
        '// relative to the building survey datum.',
        'export const surveyedAwnings={'
    ]
    for fid in sorted(result):
        chunks.append('  "'+str(fid)+'":'+pack(result[fid]).decode()+',')
    return ('\n'.join(chunks)+'\n}\n').encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--out', type=Path, default=OUTPUT)
    parser.add_argument('--cell', type=lambda x: tuple(map(int, x.split(','))), action='append')
    parser.add_argument('--diagnostics', type=Path)
    args = parser.parse_args()
    if args.cell and args.out.resolve() == OUTPUT:
        parser.error('Use --out when analysing a subset of sheets.')
    keys = args.cell or [tuple(map(int, p.stem.split('_'))) for p in SHEETS.glob('*.js')]
    keys.sort(key=lambda k: (((k[0] // 4) * 4 + 2) ** 2 + (((k[1] + 22) // 6) * 6 - 19) ** 2,
                             k[1], k[0]))
    start = time.monotonic()
    result, details = {}, []
    surveyed = count = 0
    for j, key in enumerate(keys, 1):
        raw = decode(SHEETS/(tag(key)+'.js'))
        fronts = list(candidates(raw))
        if fronts:
            dem, h, rgb = gather(args.root, key, PAD)
            grade = cv2.resize(dem, h.shape[::-1])
            surveyed += 1
            for edge in fronts:
                v = measure(edge, grade, h, rgb)
                if not v:
                    continue
                r = edge[0]
                result.setdefault(r[0], []).append(v)
                count += 1
                if args.diagnostics:
                    details.append([key, r[0], r[6], r[2], r[3], r[4],
                                    bool(len(r) > 10 and r[10]), v, int(edge[3])])
        if j % 125 == 0 or j <= 5 or j == len(keys):
            print(f'{j}/{len(keys)} cells, {surveyed} with candidates, '
                  f'{count} fronts, {len(result)} buildings, {time.monotonic()-start:.1f}s', flush=True)
    store(module(result), args.out)
    if args.diagnostics:
        store(pack(details), args.diagnostics)


if __name__ == '__main__':
    main()
