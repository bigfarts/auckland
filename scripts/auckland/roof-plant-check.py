"""Reject raised plant returns already accounted for in the roof geometry."""

from argparse import ArgumentParser
from collections import Counter
from functools import lru_cache
from importlib import import_module
from pathlib import Path
import json

import cv2
import numpy as np
import shapely as sh

tones = import_module('roof-plate-tones')
sample = import_module('mesh-sample')


def rectangle(c, half, axes, _):
    corners = np.array([[-1, 1], [1, 1], [1, -1], [-1, -1]])
    return sh.Polygon(c + corners * half @ axes)


def fixtures(q):
    # Only unknown covers, with all four corners on a single deck and
    # clear of openings, lights, registered cowls and newer enclosures.
    r = q['r']
    layers = [[r[3], r[1]], *r[10]]
    shells = [sh.Polygon(np.asarray(ring).reshape(-1, 2) * 0.1) for _, ring in layers]
    if not all(s.is_valid for s in shells):
        return
    boxes = list(tones.boxes(r[13]))
    bounds = [rectangle(*box) for box in boxes]
    others = [rectangle(*box) for _, _, group in q['plates'] or [] for box in tones.boxes(group)]
    by_tier = {}
    for i, b in enumerate(bounds):
        if i in q['blocked']:
            continue
        _, half, _, h = boxes[i]
        if h < 0.8 or min(half) < 1.55 or max(half) < 2.4:
            continue
        if q['covers'] and q['covers'][i] != '.':
            continue
        if not shells[0].contains(b) or any(z is not b and z.intersects(b) for z in bounds + others):
            continue
        levels = (j for j, s in enumerate(shells) if s.intersects(b))
        tier = max(levels, key=lambda j: layers[j][0])
        if shells[tier].contains(b):
            by_tier.setdefault(tier, []).append(i)
    for tier, ids in by_tier.items():
        yield tier, layers[tier][0], shells[tier], {i: boxes[i] for i in ids}


def elevations(probe, q, wall, deck, box):
    c, half, axes, h = box
    extent = int(np.linalg.norm(half) + 3)
    x, z = c.astype(int)
    coords = np.mgrid[x - extent : x + extent + 1, z - extent : z + extent + 1].reshape(2, -1).T
    local = (coords + 0.5 - c) @ axes.T
    distance = np.abs(local) - half
    offset = distance.max(axis=1)
    normal = distance.argmax(axis=1)
    side = 2 * normal + (local[np.arange(len(local)), normal] > 0)
    select = sh.contains_xy(deck.buffer(-0.54), *(coords + 0.5).T) & (offset < 2.5)
    cells = coords[select]
    values = np.asarray(probe(q['key'], cells), float)[:, 2] * 0.001
    y = values - (q['r'][2] + wall) * 0.1
    training = (cells[:, 0] % 2 != (q['id'] & 1)) | (cells[:, 1] % 2 != ((q['id'] >> 1) & 1))
    core = offset[select] < -0.75
    apron = offset[select] >= 0.5
    use = np.isfinite(y) & training
    inner = y[use & core]
    rim = [y[use & apron & (side[select] == k)] for k in range(4)]
    reserved = core & np.isfinite(y) & ~training
    return inner, rim, np.count_nonzero(core & training), cells[reserved], values[reserved]


def classify(inside, rim, expected, tier, h):
    if len(inside) < max(8, 0.8 * expected):
        return
    p5, middle, p95 = np.percentile(inside, [5, 50, 95])
    if abs(middle - h) < 0.50 and np.mean(abs(inside - h) < 0.48) >= 0.72:
        return 'raised'
    if middle > h * 0.4 or p95 > 0.52 or p5 < -0.71 or p95 - p5 > 0.78 or np.mean(inside > h * 0.45) >= 0.1:
        return
    # A real plant roof can set the height of a much larger deck.
    # Dropping just its box would match centre heights while flattening
    # the silhouette. Look for a drop independently along every edge,
    # including when an upper contour exists beneath the installation.
    joined = 0
    for face in rim:
        if len(face) < 2:
            continue
        step = np.median(face) - middle
        if len(face) >= 3 and step <= -0.55:
            return
        if abs(step) < 0.46 and np.mean(abs(face - middle) < 0.42) >= 0.5:
            joined += 1
    surround = np.concatenate(rim)
    if joined < 2 or len(surround) < 6:
        return
    if abs(np.median(surround) - middle) < 0.33 and np.mean(abs(surround - middle) < 0.42) >= 0.65:
        return 'tier' if tier else 'level'


@lru_cache(1)
def aerial(key):
    if not Path('Auckland-data', 'detail', key + '.js').exists():
        return
    photo = tones.aerial.read_page(key, 1)
    if len(photo) != 2002:
        return
    rgb = np.ascontiguousarray(photo[:, :, ::-1])
    return rgb, tones.gradients(rgb)


def covers(key, wall, deck, boxes):
    # The elevation confirms the enclosure. Look for an unbroken
    # surface rather than interpreting a dark patch as a fan.
    page = aerial(key)
    if page is None:
        return {}
    photo, g = page
    ring = np.asarray(deck.exterior.coords[:-1])
    shift, peak, gap, edge, support = tones.register(g, 0.6, ring, wall * 0.1, list(boxes.values()))
    if min(peak, edge) < 14 or gap < 1.05 or support < 8:
        return {}
    result = {}
    for i, (center, half, axes, h) in boxes.items():
        info = tones.sample(photo, 0.6, center + shift * (1 + h / (wall * 0.1)), axes, half)
        if not info:
            continue
        rgb, depth, _, reserved = info
        draw = (~reserved) & (depth >= 0.86)
        narrow = (~reserved) & (depth >= 1.34)
        if draw.sum() < 22 or narrow.sum() < 8:
            continue
        a = tones.average(rgb[draw])
        if np.max(abs(a - tones.average(rgb[narrow]))) > 10 or np.ptp(a) > 38:
            continue
        y = rgb[draw].mean(axis=1)
        lo, hi = np.percentile(y, [5, 95])
        pale = lo >= 164 and y.min() >= 135 and hi - lo <= 52 and y.std() <= 19
        steady = lo >= 91 and y.min() >= lo - 21 and hi - lo <= 29 and y.std() <= 11
        if pale or steady:
            tint = tones.tint(rgb[draw])
            result[i] = int(tint @ [65536, 256, 1])
    return result


def candidates(q, probe):
    for tier, wall, deck, boxes in fixtures(q):
        tones_by_index = None
        for i, box in boxes.items():
            inner, rim, total, cells, surface = elevations(probe, q, wall, deck, box)
            role = classify(inner, rim, total, tier, box[-1])
            if not role:
                continue
            swatch = 0
            if role == 'raised':
                if tones_by_index is None:
                    tones_by_index = covers(q['key'], wall, deck, boxes)
                swatch = tones_by_index.get(i)
                if not swatch:
                    continue
            row = {k: q[k] for k in ('id', 'key', 'stamp', 'hash', 'direct')}
            entry = q['r'][13]
            row.update(
                index=i,
                wall=wall,
                swatch=swatch,
                role=role,
                base=q['r'][2],
                unit=[entry[0], *entry[1 + i * 5 : 6 + i * 5]],
            )
            row['probes'] = [[int(x), int(z), round(y * 1000), i, role] for (x, z), y in zip(cells, surface)]
            yield row


def score(probes, before, after):
    def read(path):
        with path.open() as handle:
            return {q['id']: q for q in map(json.loads, handle)}

    current, updated = read(before), read(after)
    error = []
    seams = []
    retained = []
    skips = 0
    for id, q in read(probes).items():
        a, b = current[id], updated[id]
        assert a['stamp'] == b['stamp'] == q['stamp'] and a['excluded'] == b['excluded']
        for j, (_, _, height, slot, role) in enumerate(q['probes']):
            if j in a['excluded']:
                skips += 1
                continue
            pair = np.asarray([a['levels'][j], b['levels'][j]], float)
            assert np.all(np.isfinite(pair))
            if role == 'raised':
                retained.append(np.abs(pair[1] - pair[0]))
            else:
                error.append(np.abs(pair - height) * 0.001)
                seams.append(np.abs(pair[:, 0] - pair[:, 2]) * 0.001)
    e = np.asarray(error)
    print('Reserved rays', len(e), 'omitted', skips)
    print('MAE', e.mean(axis=0).round(4))
    print('p90', np.percentile(e, 90, axis=0).round(4))
    print('Worse by >25 cm', (e[:, 1] > e[:, 0] + 0.25).sum(axis=0))
    print('Mean walking vs distant gap', np.mean(seams, axis=0).round(4))
    print('Retained', len(retained), 'max change mm', np.max(retained))
    print('Walking triangles', *[sum(q['faces'][0] for q in rows.values()) for rows in (current, updated)])


def main():
    parser = ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='mode', required=True)
    fit = commands.add_parser('fit')
    fit.add_argument('source', type=Path)
    fit.add_argument('survey', type=Path)
    fit.add_argument('proposals', type=Path)
    test = commands.add_parser('score')
    test.add_argument('probes', type=Path)
    test.add_argument('before', type=Path)
    test.add_argument('after', type=Path)
    args = parser.parse_args()
    if args.mode == 'score':
        return score(args.probes, args.before, args.after)
    probe = sample.readings(args.survey, sample.tiles(args.survey))
    cv2.setNumThreads(1)
    counts = Counter()
    with args.source.open() as source, args.proposals.open('w') as out:
        for q in map(json.loads, source):
            for item in candidates(q, probe):
                counts[item['role']] += 1
                out.write(json.dumps(item, separators=(',', ':')) + '\n')
    print(counts)


if __name__ == '__main__':
    main()
