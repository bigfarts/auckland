"""Separate two verified levels within a raster-derived roof enclosure."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import cv2
import laspy
import numpy as np
import shapely as sh

plate = import_module('roof-plates')
plant = import_module('roof-plant-check')
tones = plant.tones


def levels(y):
    # Require two distinct, well-populated, narrow height modes.
    grid = np.arange(1.4, 7.60, 0.05)
    hits = (abs(y[None, :] - grid[:, None]) < 0.11).sum(1)
    peaks = []
    while hits.max() >= 65:
        a = grid[hits.argmax()]
        peaks.append(np.median(y[abs(y - a) < 0.19]))
        hits[abs(grid - a) < 0.48] = 0
    if len(peaks) == 2 and min(peaks) >= 1.5 and np.ptp(peaks) >= 1.35:
        return sorted(peaks, reverse=True)


def pair(deck, xy, y, bearing, heights):
    # Fit both rectangles on a common bearing on a 20 cm lattice.
    # Penalize fitting the high lid across the lower service roof.
    rotation = plate.axes(bearing)
    uv = xy @ rotation
    origin = np.floor(uv.min(0) / 0.2) * 0.2
    cells = np.floor((uv - origin) / 0.2).astype(int)
    shape = np.max(cells, 0)[::-1] + 1
    points = (np.indices(shape).reshape(2, -1).T[:, ::-1] + 0.5) * 0.2 + origin
    safe = sh.contains_xy(deck.buffer(-0.52), *(points @ rotation.T).T).reshape(shape)
    prediction = np.zeros(len(y))
    volumes = [bearing]
    boxes = []
    for height in heights:
        field = np.full(shape, -0.012)
        err = abs(y - height)
        np.add.at(field, tuple(cells[:, ::-1].T), np.where(err < 0.27, 1.0, np.where(err < 0.7, 0.2, -1.6)))
        field[~safe] = -2000
        area = plate.maximum(field, 11)
        if not area:
            return
        a, b, c, d = area
        safe[b:d, a:c] = False
        centre = (origin + np.array([a + c, b + d]) * 0.1) @ rotation.T
        dim = np.rint(np.r_[centre, (c - a) * 0.2, (d - b) * 0.2] * 10).astype(int)
        rect = plate.rectangle(*(dim * 0.1), rotation)
        hit = sh.contains_xy(rect, *xy.T)
        if (
            hit.sum() < max(70, rect.area * 4)
            or np.mean(err[hit] < 0.26) < 0.8
            or not deck.buffer(-0.26).contains(rect)
        ):
            return
        rise = round(height * 10)
        prediction[hit] = rise * 0.1
        volumes.extend([*map(int, dim), rise])
        boxes.append(rect)
    if boxes[0].intersects(boxes[1]) or boxes[0].distance(boxes[1]) > 0.5:
        return
    return np.mean(abs(prediction - y)), volumes


def fit(deck, xy, y, prior):
    heights = levels(y)
    if not heights:
        return
    old = np.zeros(len(y))
    for rect, h in plate.boxes(prior):
        old[sh.contains_xy(rect, *xy.T)] = h
    baseline = np.mean(abs(y - old))

    # Prefer the bearing of the original deck in near ties.
    def search(centre, radius, step):
        best = None
        for t in range(centre - radius, centre + radius + 1, step):
            candidate = pair(deck, xy, y, t, heights)
            if candidate:
                error, group = candidate
                score = error + 0.0008 * abs(t - prior[0])
                if best is None or score < best[0]:
                    best = (score, error, group)
        return best

    broad = search(prior[0], 180, 4)
    if not broad:
        return
    _, error, group = search(broad[2][0], 4, 1)
    if baseline - error >= 0.20 and error < baseline * 0.78:
        return group


def paint(q, wall, prior, group, record):
    # Carry an existing tone across a division only where both
    # the plan intersection and a fresh photo registration support it.
    original = list(plate.boxes(prior))
    image = plant.aerial(q['key'])
    if not image:
        return
    rgb, gradient = image
    units = list(tones.boxes(group))
    ring = np.asarray(q['r'][1]).reshape(-1, 2) * 0.1
    delta, peak, gap, edge, support = tones.register(gradient, 0.6, ring, wall * 0.1, units)
    if min(peak, edge) < 14 or gap < 1.05 or support < 8:
        return
    result = [tones.digest(wall, group)]
    for centre, half, axes, rise in units:
        target = plant.rectangle(centre, half, axes, rise)
        overlap = [target.intersection(rect).area / target.area for rect, _ in original]
        tone = record[1 + np.argmax(overlap)]
        if max(overlap) < 0.65 or not tone:
            result.append(0)
            continue
        photo = tones.sample(rgb, 0.6, centre + delta * (1 + rise / (wall * 0.1)), axes, half)
        if not photo:
            return
        pixels, depth, _, reserved = photo
        sample = pixels[(~reserved) & (depth >= 0.65)]
        source = np.array([tone >> 16, (tone >> 8) & 255, tone & 255])
        if len(sample) < 9 or np.max(abs(tones.tint(sample) - source)) > 10:
            return
        result.append(tone)
    if set(record[1:]) - {0} <= set(result[1:]):
        return result


def split(q, xyz, entry, paints):
    r = q['r']
    stamp, layers = entry
    if q['hash'] != stamp:
        raise ValueError(q['id'])
    if len(layers) != 1 or r[10] or r[11] or any(r[12:]) or len(paints) != 1:
        return
    _, wall, old = layers[0]
    tones_before = paints[0]
    if len(old) not in (6, 11) or any(isinstance(v, list) for v in tones_before):
        return
    if tones_before[0] != tones.digest(wall, old):
        raise ValueError('Stale tone')
    deck = plate.polygon(r[1])
    region = sh.union_all([b for b, h in plate.boxes(old)]).buffer(3)
    shape = deck.intersection(region).buffer(-0.15)
    offset = np.array(q['key'].split('_'), int) * 1200
    low, high = np.array(shape.bounds).reshape(2, 2) + offset
    # A search margin can cross the edge of a source sheet. Check
    # actual geometry, allowing at most 1% of the old housing to lie
    # outside the survey and no part of its replacement.
    bounds = sh.box(*(xyz[:, :2].min(0) - offset), *(xyz[:, :2].max(0) - offset))
    if any(box.difference(bounds).area > 0.01 * box.area for box, _ in plate.boxes(old)):
        return
    pts = xyz[((xyz[:, :2] >= low) & (xyz[:, :2] < high)).all(1)]
    xy = pts[:, :2] - offset
    y = pts[:, 2] - (r[2] + wall) * 0.1
    keep = sh.contains_xy(shape, *xy.T) & (y > -0.62) & (y < 8)
    if keep.sum() < 180:
        return
    xy, y = xy[keep], y[keep]
    train = plate.training(np.floor(xy).astype(int), q['id'])
    group = fit(deck, xy[train], y[train], old)
    if not group or any(not bounds.covers(box) for box, _ in plate.boxes(group)):
        return
    colours = paint(q, wall, old, group, tones_before)
    if not colours:
        return
    layers[0][2] = group
    paints[0] = colours
    probes = [
        [x - 0.5, z - 0.5, round((h + (r[2] + wall) * 0.1) * 1000), 0, 'paired']
        for (x, z), h in zip(xy[~train], y[~train])
    ]
    return dict(key=q['key'], id=q['id'], stamp=q['stamp'], interior=len(probes), probes=probes)


def save(path, header, table):
    rows = [f'  "{key}":' + json.dumps(v, separators=(',', ':')) for key, v in table.items()]
    path.write_text(header + '={\n' + ',\n'.join(rows) + '\n}\n')


def main():
    parser = ArgumentParser(description=__doc__)
    for name in ['source', 'plates', 'tones', 'dest', 'cloud']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    plans, raw = args.plates.read_text().split('=')
    colours, pigments = args.tones.read_text().split('=')
    rows = json.loads(raw)
    paintrows = json.loads(pigments)
    with args.source.open() as f:
        sources = [q for q in map(json.loads, f) if str(q['id']) in rows]
    p = laspy.read(args.cloud, laz_backend=laspy.LazBackend.Lazrs)
    keep = (np.asarray(p.classification) == 6) & (np.asarray(p.number_of_returns) == 1)
    xyz = np.column_stack(
        [np.asarray(p.x)[keep] - 1756000, 5919600 - np.asarray(p.y)[keep], np.asarray(p.z)[keep]]
    )
    xyz = np.rint(xyz * 1000) * 0.001
    with (args.dest / 'paired.jsonl').open('w') as out:
        for q in sources:
            key = str(q['id'])
            result = split(q, xyz, rows[key], paintrows.get(key, []))
            if result:
                print(key, rows[key], paintrows[key])
                out.write(json.dumps(result, separators=(',', ':')) + '\n')
    save(args.dest / 'plates.js', plans, rows)
    save(args.dest / 'tones.js', colours, paintrows)


if __name__ == '__main__':
    main()
