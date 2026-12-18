"""Identify false sidewalks through green medians on divided one-way roads.

Run python3 scripts/auckland/median_survey.py CITY OUTPUT.js [--audit rows.json]
after packing the street sheets and generating walkways.mjs plus berm_fit.mjs.
Retain all recorded pedestrian ways and explicit sidewalk side tags.
"""

from collections import defaultdict, Counter
from pathlib import Path
import gzip
import argparse
import json
import re
import numpy as np
from common import E, N, SPAN
from berm_survey import view, measured, spans
from forecourt_survey import project, tiles, objects


def roads(root):
    offsets = project / 'src/auckland/streetscape-berm-offsets.js'
    planned = {int(uid) for uid in re.findall(r'\[(-?\d+),\d+\]', offsets.read_text())}
    by_sheet = defaultdict(set)
    saved = {}
    with gzip.open(root / 'ways.gz', 'rb') as f:
        for raw in f:
            if b'"oneway"' not in raw or b'"name"' not in raw:
                continue
            uid, path, tags = json.loads(raw)
            if tags.get('highway') not in (
                'primary',
                'secondary',
                'tertiary',
                'unclassified',
                'residential',
                'living_street',
            ):
                continue
            sign = 1 if tags['oneway'] == '-1' else -1
            # The opposite road can have a surveyed sidewalk or none at all.
            # It is still a valid witness for the geometry of this median.
            eligible = (
                sign * uid not in measured
                and sign * uid not in planned
                and not any(
                    k in tags
                    for k in (
                        'sidewalk',
                        'sidewalk:both',
                        'sidewalk:left' if sign > 0 else 'sidewalk:right',
                    )
                )
            )
            xy = (np.asarray(path, dtype=float) - [E, N]) * [1, -1]
            if sign > 0:
                xy = xy[::-1].copy()
            saved[uid] = xy, eligible
            for key in set(map(tuple, np.floor(xy / SPAN).astype(int))):
                by_sheet[key].add(uid)
    groups = defaultdict(list)
    for (i, j), uses in sorted(by_sheet.items()):
        path = tiles / f'{i}_{j}.js'
        if not path.exists():
            continue
        for uid, k, width, _, flags, speed, name, *_ in objects(path)['r']:
            if uid not in uses or uid not in saved:
                continue
            if not flags & 1 or flags & 94 or not name:
                continue
            reverse = bool(flags & 8192)
            xy, eligible = saved.pop(uid)
            eligible = eligible and flags & 128 and flags & (256 if reverse else 512) and speed <= 60
            steps = np.r_[True, np.linalg.norm(np.diff(xy, axis=0), axis=1) > 0.01]
            if steps.sum() > 1:
                groups[name].append(
                    (
                        uid if reverse else -uid,
                        xy[steps],
                        width * 0.005,
                        (1.27 if k < 5 else 2.23) if eligible else 0,
                    )
                )
    return groups


def opposing(way, group):
    uid, xy, half, offset = way
    length = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(xy, axis=0), axis=1))]
    if length[-1] < 15:
        return
    n = int(np.ceil(length[-1] / 0.928))
    d = (np.arange(n) + 0.5) * length[-1] / n
    index = np.searchsorted(length, d) - 1
    t = (xy[index + 1] - xy[index]) / (length[index + 1] - length[index])[:, None]
    centre = xy[index] + t * (d - length[index])[:, None]
    # Auckland drives on the left. Require the opposite carriageway on
    # the right, with the same road name and nearly opposite bearing.
    normal = t[:, ::-1] * [-1, 1]
    gap = np.full(n, np.inf)
    other = np.zeros(n, np.int64)
    low = np.min(xy, axis=0) - 40
    high = np.max(xy, axis=0) + 40
    for q, p, w, _ in group:
        if q == uid or np.any(p.max(axis=0) < low) or np.any(p.min(axis=0) > high):
            continue
        for a, b in zip(p[:-1], p[1:]):
            v = b - a
            span = np.linalg.norm(v)
            v = v / span
            transverse = v[0] * t[:, 0] + v[1] * t[:, 1]
            u = np.sum((centre - a) * t, axis=1) / np.minimum(transverse, -0.01)
            step = a + v * u[:, None] - centre
            h = np.sum(step * normal, axis=1) - half - w
            hit = (
                (transverse < -0.938)
                & (u >= -1.32)
                & (u <= span + 1.32)
                & (h < gap)
                & (h > -0.43)
                & (h <= 15.42)
            )
            gap[hit] = h[hit]
            other[hit] = q
    if np.mean(other != 0) < 0.75:
        return
    return length[-1], centre, normal, gap, other


def classify(root, name, way, pair):
    uid, xy, half, offset = way
    length, centre, normal, gap, other = pair
    valid = other != 0
    depth = np.where(valid, gap, 0)
    target = half + np.minimum(depth * 0.5, offset)
    # Check the footprint of the synthetic walk, the intervening median
    # and the adjacent running surface as an image exposure control.
    u = np.stack(
        [
            target - 0.43,
            target,
            target + 0.43,
            half + 0.32 * depth,
            half + 0.5 * depth,
            half + 0.68 * depth,
            np.full_like(depth, half - 1.44),
        ],
        axis=1,
    )
    pts = centre[:, None, :] + normal[:, None, :] * u[:, :, None]
    rgb = np.zeros((*u.shape, 3), np.uint8)
    keys = np.floor(pts / SPAN).astype(int)
    for key in np.unique(keys.reshape(-1, 2), axis=0):
        used = np.all(keys == key, axis=-1)
        rgb[used] = view(root, tuple(key), *pts[used].T)
    b, g, r = rgb.astype(np.float32).transpose(2, 0, 1)
    light = 0.223 * r + 0.672 * g + 0.105 * b
    green = (g > 1.033 * r) & (g > 1.087 * b)
    clear = (light > 34) & (light < 244)
    usable = clear[:, 6] & valid & np.all(clear[:, :3], axis=1)
    if usable.mean() < 0.441:
        return
    asphalt = np.median(light[usable, 6])
    paired = np.mean(valid)
    width = np.median(gap[valid])
    verge = np.mean(green[usable, :3])
    planted = np.mean(green[usable, 3:6])
    hard = np.mean((~green[usable, :3]) & (light[usable, :3] > asphalt * 1.226))
    island = np.mean(np.any(green[usable, :6], axis=1))
    longest = max((r - l for l, r in spans(~valid, len(valid))), default=0) * length / len(valid)
    accepted = (
        paired > 0.94
        and longest < 3.16
        and width >= 2.26
        and planted > 0.444
        and verge > 0.355
        and island > 0.673
        and hard < 0.243
    )
    return dict(
        id=uid,
        name=name,
        metres=round(length, 3),
        paired=round(float(paired), 3),
        longest=round(float(longest), 3),
        width=round(float(width), 3),
        green=round(float(verge), 3),
        median=round(float(planted), 3),
        any=round(float(island), 3),
        pale=round(float(hard), 3),
        accepted=bool(accepted),
        partners=list(map(int, np.unique(other[valid]))),
        start=xy[0].round(2).tolist(),
        end=xy[-1].round(2).tolist(),
    )


# Short narrow returning ways have no second way ID. The right-hand
# offset lies in the opposing arm of the same carriageway. In each case
# check the survey extents, then both runs, before omitting that side.
# The LINZ sheets confirm the outer walk and a small landscaped or sealed
# median, including the parking strip down the centre of Rue d'Amarres.
reviewed_turns = {
    -1346850924: (13, 78.68),  # Craigs Way, BA31_1000_2834
    -61726861: (19, 353.56),  # Rue d'Amarres, AZ32_1000_5008–9
    -95629394: (15, 248.07),  # Topping Court, BB32_1000_0512
}


def overlaps_itself(way):
    uid, p, half, offset = way
    n, total = reviewed_turns[uid]
    if not offset or len(p) != n:
        return False
    segments = np.diff(p, axis=0)
    length = np.linalg.norm(segments, axis=1)
    if abs(length.sum() - total) > .12:
        return False
    ends = np.r_[0., np.cumsum(length)]
    unit = segments / length[:, None]
    steps = int(np.ceil(total / .53))
    along = (np.arange(steps) + .5) * ends[-1] / steps
    i = np.searchsorted(ends, along) - 1
    origin = p[i] + unit[i] * (along - ends[i])[:, None]
    normal = unit[i, ::-1] * [-1., 1.]
    q = origin + (half + offset) * normal
    d = np.clip(np.einsum('ijk,jk->ij', q[:, None, :] - p[:-1], unit), 0, length)
    near = p[:-1] + unit * d[:, :, None]
    gap = np.einsum('ijk,ik->ij', near - origin[:, None, :], normal)
    opposing = ((unit[i] @ unit.T < -.925) & (gap >= 1.55 * half)
                & (np.abs(i[:, None] - np.arange(n - 1)) > 1))
    conflict = (opposing & (np.linalg.norm(q[:, None, :] - near, axis=2) < half - .32)).any(axis=1)
    return all(side.mean() > .51 for side in np.array_split(conflict, 2))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('root', type=Path)
    ap.add_argument('dest', type=Path)
    ap.add_argument('--audit', type=Path)
    a = ap.parse_args()
    groups = roads(a.root)
    data = []
    for name, group in groups.items():
        if len(group) < 2:
            continue
        for way in group:
            if way[-1] == 0:
                continue
            pair = opposing(way, group)
            if pair is None:
                continue
            row = classify(a.root, name, way, pair)
            if row is not None:
                data.append(row)
    if a.audit:
        a.audit.write_text(json.dumps(data, ensure_ascii=False))
    valid = [q for q in data if q['accepted']]
    ids = sorted(r['id'] for r in valid)
    turns = sorted(way[0] for group in groups.values() for way in group
                   if way[0] in reviewed_turns and overlaps_itself(way))
    out = [
        '// Generated by scripts/auckland/median_survey.py from OSM and LINZ.',
        '// Planted inner edges in OSM node order (+left, −right).',
        'const planted=new Set([',
    ]
    for i in range(0, len(ids), 10):
        out.append('  ' + ','.join(map(str, ids[i : i + 10])) + ',')
    out.extend(
        [
            '])',
            '// The return and opposing lane share a single way ID.',
            'const turns=new Set([' + ','.join(map(str, turns)) + '])',
            'export const plantedMedian=(id,sign)=>planted.has(id*sign)||turns.has(id*sign)',
            'export function medianWalks(roads){',
            '  for(const r of roads){',
            '    const flags=r[4]',
            '    if(!(flags&1)||flags&94||!(flags&768))continue',
            '    const reversed=flags&8192',
            '    if(plantedMedian(r[0],reversed?1:-1))r[4]&=~(reversed?256:512)',
            '  }',
            '}',
            '',
        ]
    )
    a.dest.write_text('\n'.join(out))
    print(
        'candidate sides',
        len(data),
        'accepted',
        len(ids),
        'metres',
        round(sum(v['metres'] for v in valid), 1),
    )
    print(Counter(r['name'] for r in valid).most_common(15))


if __name__ == '__main__':
    main()
