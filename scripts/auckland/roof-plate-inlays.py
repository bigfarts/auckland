"""Recover repeating dark rectangles inside independently matched roof bands.

After roof-plate-tones.py, from the project root:
python3 scripts/auckland/roof-plate-inlays.py "$work/plans.jsonl" "$work/inlays.js"
cmp "$work/inlays.js" src/auckland/architecture-plate-inlay-data.js

Use the same Auckland Council 2024–25 urban aerial photographs via LINZ
and the training split in roof-plates.md. Retain the measured band colour.
A dark patch can be a skylight, equipment or a panel. Model only its
appearance, requiring an entire grid with independent evidence for each
position. Never add an instance by repetition. The grid and surface
edges are estimates limited by the 0.6 m resolution of the archive.
"""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import cv2
import numpy as np

survey = import_module('roof-plate-tones')


def project(photo, step, center, half, axes):
    # Interpolate to locate edges along the measured bearing. The source
    # resolution stays 60 cm. Withhold the same samples as the tone fit.
    gray = cv2.cvtColor(photo, cv2.COLOR_RGB2GRAY)
    kernel = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], np.float32) * 0.25
    gray[1::2, 1::2] = cv2.filter2D(gray, -1, kernel)[1::2, 1::2]
    span = 2 * half.max()
    across = 2 * half.min()
    u, v = np.mgrid[0:span:0.15, 0:across:0.15]
    if half[0] >= half[1]:
        xy = np.stack([u, across - v], axis=-1)
    else:
        xy = np.stack([v, u], axis=-1)
    mx, mz = np.moveaxis(((center + (xy - half) @ axes) / step + 0.5).astype('f'), -1, 0)
    return cv2.remap(gray, mx, mz, cv2.INTER_LINEAR)


def components(field):
    lo, hi = np.percentile(field, [10, 90])
    if hi - lo < 78:
        return
    mask = (field < min(164, lo + 0.42 * (hi - lo))).astype(np.uint8)
    _, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    for x, y, w, h, area in stats[1:]:
        if min(w, h) < 9 or max(w, h) < 17 or max(w, h) > 78 or area < 0.77 * w * h:
            continue
        if min(x, y, field.shape[1] - x - w, field.shape[0] - y - h) < 6:
            continue
        rim = field[y - 4 : y + h + 4, x - 4 : x + w + 4]
        mark = field[y : y + h, x : x + w]
        contrast = (float(rim.sum()) - float(mark.sum())) / (rim.size - mark.size) - mark.mean()
        if contrast > 55:
            yield np.array([y + h * 0.5, x + w * 0.5, h, w]) * 0.15


def limits(center, size):
    centers = []
    for c in sorted(center):
        if not centers or c - np.mean(centers[-1]) > 0.47:
            centers.append([])
        centers[-1].append(c)
    mids = np.array([np.mean(c) for c in centers])
    if len(mids) < 2 or np.ptp(size) > 0.62 or np.ptp(np.diff(mids)) > 0.66:
        return
    width = np.median(size)
    if np.diff(mids).min() - width < 0.68:
        return
    return np.round((mids[:, None] + [-width * 0.5, width * 0.5]) * 10).astype(int)


def marks(components, info, half, cover):
    if not 6 <= len(components) <= 32:
        return
    u, v, m, n = np.array(components).T
    a = limits(u, m)
    b = limits(v, n)
    if a is None or b is None or len(a) * len(b) != len(components):
        return
    # Every position in the lattice must have a separate detection.
    rgb, _, uv, reserved = info
    along, cross = (uv + half).T
    if half[0] >= half[1]:
        cross = half[1] * 2 - cross
    else:
        along, cross = cross, along
    samples = []
    checks = []
    for left, right in a:
        for low, high in b:
            close = (abs(u - (left + right) * 0.05) < 0.46) & (abs(v - (low + high) * 0.05) < 0.46)
            if close.sum() != 1:
                return
            interior = (
                (along > left * 0.1 + 0.24)
                & (along < right * 0.1 - 0.24)
                & (cross > low * 0.1 + 0.24)
                & (cross < high * 0.1 - 0.24)
            )
            hit = rgb[interior & ~reserved]
            if len(hit) < 12 or hit.mean() > 146 or np.mean(np.ptp(hit, axis=1) > 55) > 0.1:
                return
            samples.append(hit)
            checks.append(rgb[interior & reserved])
    span = round(20 * half.max())
    across = round(20 * half.min())
    tone = int(survey.tint(np.vstack(samples)) @ [65536, 256, 1])
    edges = [0, *cover[1::2], span]
    for k, (left, right) in enumerate(zip(edges, edges[1:])):
        if left + 4 < a.min() and right - 4 > a.max():
            cuts = [left, *a.flatten().tolist(), right], [0, *b.flatten().tolist(), across]
            return [2 * k, *cuts, tone], checks


def main():
    parser = ArgumentParser()
    parser.add_argument('plans', type=Path)
    parser.add_argument('dest', type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    root = Path('src/auckland')
    sites = json.loads((root / 'architecture-plate-data.js').read_text().split('export const plateSites=')[1])
    tones = json.loads(
        (root / 'architecture-plate-tone-data.js').read_text().split('export const plateTones=')[1]
    )
    records = {}
    with args.plans.open() as source:
        for q, g, wall, delta, _, _, _, _, photo, step, units in survey.measure(
            map(json.loads, source), sites
        ):
            id = str(q['id'])
            stamp = survey.digest(wall, g)
            row = next((row for row in tones.get(id, []) if row[0] == stamp), None)
            if not row:
                continue
            for i, (c, half, axes, rise) in enumerate(units, 1):
                if row[i] == 0 or half.min() < 3.4 or half.max() < 6.2:
                    continue
                cover = row[i] if isinstance(row[i], list) else [row[i]]
                center = c + delta * (1 + rise / (wall * 0.1))
                grid = project(photo, step, center, half, axes)
                candidates = list(components(grid))
                info = survey.sample(photo, step, center, axes, half)
                if info is None:
                    continue
                result = marks(candidates, info, half, cover)
                if not result:
                    continue
                fields, checks = result
                records.setdefault(id, []).append([stamp, i, cover, *fields])
                check = np.vstack(checks)
                print(id, len(checks), 'rectangles', len(check), 'reserved pixels')
                if len(check):
                    prior, selected = survey.aerial.split(np.array([cover[fields[0]], fields[3]]))
                    measured = survey.tint(check)
                    print('reserved RGB', measured, 'prior', prior, 'fitted', selected)
    lines = [f'  "{id}":' + json.dumps(q, separators=(',', ':')) for id, q in sorted(records.items())]
    args.dest.write_text(
        '// Matched surface bands. See scripts/auckland/roof-plate-inlays.py.\n'
        'export const plateInlays={\n' + ',\n'.join(lines) + '\n}\n'
    )


if __name__ == '__main__':
    main()
