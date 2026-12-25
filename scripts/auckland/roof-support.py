"""Recover level upper decks below existing elevated equipment."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json
import math

import numpy as np
import shapely as sh

plant = import_module('roof-plant-check')
sample = plant.sample
plate = import_module('roof-plates')


def levels(q):
    r = q['r']
    if q['plates'] or q['blocked'] or q['covers']:
        return
    tiers = [[r[3], r[1]], *r[10]]
    polys = [plate.polygon(p) for _, p in tiers]
    if not all(p.is_valid for p in polys):
        return
    for tier, wall, raw, _ in plant.fixtures(q):
        if wall < 100 or not tier:
            continue
        plan = polys[tier].intersection(polys[0])
        if plan.area < max(125, 0.9 * raw.area):
            continue
        other = max(
            (tiers[k][0] for k, p in enumerate(polys) if k != tier and p.intersection(plan).area > 1),
            default=0,
        )
        if other > wall - 45:
            continue
        boxes = []
        for i, box in enumerate(plant.tones.boxes(r[13])):
            rect = plant.rectangle(*box)
            if rect.intersects(plan):
                boxes.append((rect, box[-1], i))
        if not boxes or not all(plan.contains(p) and h >= 0.65 for p, h, i in boxes):
            continue
        if any(a.intersects(b) for a, _, i in boxes for b, _, j in boxes if i < j):
            continue
        yield tier, wall, other, plan, boxes


def readings(q, probe, wall, plan, boxes):
    a, b, c, d = plan.bounds
    cells = np.mgrid[math.floor(a) : math.ceil(c) + 1, math.floor(b) : math.ceil(d) + 1].reshape(2, -1).T
    xy = cells[sh.contains_xy(plan.buffer(-0.88), *(cells + 0.5).T)]
    if len(xy) < 80:
        return
    heights = np.asarray(probe(q['key'], xy), float)[:, 2] * 0.001
    ok = np.isfinite(heights)
    if ok.mean() < 0.86:
        return
    xz = xy[ok]
    top = heights[ok]
    train = plate.training(xz, q['id'])
    y = top - (q['r'][2] + wall) * 0.1
    points = xz + 0.5
    free = train.copy()
    for box, _, _ in boxes:
        free &= ~sh.contains_xy(box.buffer(0.73), *points.T)
    if free.sum() < 65:
        return
    mode = np.median(y[free])
    plane = abs(y - mode) < 0.55
    fixed = plane & free
    if plane[free].mean() < 0.74:
        return
    edge = free & ~sh.contains_xy(plan.buffer(-2.94), *points.T)
    if edge.sum() < 12 or plane[edge].mean() < 0.6:
        return
    elevation = round(float(np.median(y[fixed])) * 10) * 0.1
    local = points[fixed]
    slope = np.linalg.lstsq(local - local.mean(axis=0), y[fixed] - elevation, rcond=None)[0]
    if np.linalg.norm(slope) > 0.018 or elevation > -0.8 or elevation < -6:
        return
    old = np.zeros(len(y))
    new = np.full(len(y), elevation)
    sizes = []
    for box, h, i in boxes:
        core = train & sh.contains_xy(box.buffer(-0.66), *points.T)
        if core.sum() < 8:
            return
        readings = y[core] - elevation
        rise = round(float(np.median(readings)) * 10) * 0.1
        aligned = abs(readings - rise) < 0.48
        if aligned.mean() < 0.67 or not 0.74 <= rise <= 7.6 or abs(rise - h) > 1.96:
            return
        if abs(rise - h) > 0.35:
            if core.sum() < 15 or aligned.mean() < 0.83:
                return
            sizes.append([i, round(rise * 10)])
        else:
            rise = h
        hit = sh.contains_xy(box, *points.T)
        old[hit] = h
        new[hit] += rise
    # Only the direct (unpacked) renderer can accept new plan vertices.
    # Check residual raised rectangles clear of the registered equipment,
    # independently of adjusting the supporting deck.
    more = []
    excess = y - elevation
    band = excess[free & (excess > 1.32) & (excess < 4.12)]
    if q['direct'] and len(band) >= 20:
        angle = q['r'][13][0]
        known = [(rect, h) for rect, h, _ in boxes]
        fits = plate.interiors(plan, points[train], excess[train], angle, known, np.median(band))
        for rectInfo, (rect, h) in zip(fits, plate.boxes([angle, *sum(fits, [])])):
            see = sh.contains_xy(rect, *points.T)
            delta = excess[train & see]
            if len(delta) < 20 or np.mean(abs(delta - h) < 0.65) < 0.67 or np.median(delta) < 1.65:
                continue
            new[see] += h
            more.append(rectInfo)
    before = np.mean(abs(y - old)[train])
    after = np.mean(abs(y - new)[train])
    if before - after < 0.64 or after > min(0.9, before * 0.46):
        return
    probes = [
        [int(x), int(z), round(v * 1000), 0, 'raised' if h > 0 else 'deck']
        for (x, z), v, h in zip(xz[~train], top[~train], old[~train])
    ]
    return wall + round(elevation * 10), sizes, [q['r'][13][0], *sum(more, [])] if more else [], probes


def refine_box(deck, points, y, rotation, prior, height, primary):
    # The metre raster may join several thin units over intervening
    # pipes. Search its neighbourhood again on a 20 cm grid. Missing
    # cells have little weight. Measured drops split the rectangle.
    local = sh.contains_xy(prior.buffer(3.3 if primary else 1.4), *points.T)
    xy, z = points[local], y[local]
    if len(xy) < 34:
        return
    uv = xy @ rotation
    origin = np.floor(uv.min(0) * 5) * 0.2
    cell = np.floor((uv - origin) * 5).astype(int)
    shape = np.max(cell, axis=0)[::-1] + 1
    centres = (np.indices(shape).reshape(2, -1).T[:, ::-1] + 0.5) * 0.2 + origin
    reliable = abs(z - height) < 0.48
    field = np.full(shape, -0.014)
    np.add.at(field, tuple(cell[:, ::-1].T), np.where(reliable, 1, -2))
    safe = sh.contains_xy(deck.buffer(-0.44), *(centres @ rotation.T).T)
    field[~safe.reshape(shape)] = -1000
    for _ in range(1 if primary else 3):
        result = plate.maximum(field, 9)
        if not result:
            return
        a, b, c, d = result
        field[max(0, b - 2) : d + 2, max(0, a - 2) : c + 2] = -1000
        centre = (origin + np.array([a + c, b + d]) * 0.1) @ rotation.T
        dim = np.rint(np.r_[centre, (c - a) * 0.2, (d - b) * 0.2] * 10).astype(int)
        rect = plate.rectangle(*(dim * 0.1), rotation)
        covered = rect.intersection(prior).area
        if covered < 0.55 * rect.area or (primary and covered < 0.55 * prior.area):
            continue
        if not deck.buffer(-0.25).covers(rect):
            continue
        core = sh.contains_xy(rect, *xy.T)
        good = core & reliable
        if good.sum() < max(34, rect.area * 4, 0.88 * core.sum()):
            continue
        M = np.c_[(xy - dim[:2] * 0.1) @ rotation, np.ones(len(z))]
        keep = good
        for _ in range(3):
            fit = np.linalg.lstsq(M[keep], z[keep], rcond=None)[0]
            keep = good & (abs(z - M @ fit) <= 0.12)
        grade = np.linalg.norm(fit[:2])
        if grade > 0.10 or keep.sum() < good.sum() * 0.8:
            continue
        if not primary or grade < 0.012 or abs(fit[:2]) @ dim[2:] < 0.7:
            fit[:2] = 0
            fit[2] = np.median(z[good])
        fit = np.rint(fit * [1000, 1000, 10]).astype(int)
        surface = M @ (fit * [0.001, 0.001, 0.1])
        if np.percentile(abs(z - surface)[core], 90) > 0.21:
            continue
        yield [*map(int, dim), int(fit[2])], list(map(int, fit[:2]))


def check_cloud(q, deck, seat, sizes, extra, path):
    import laspy

    p = laspy.read(path)
    xx, zz = np.array(q['key'].split('_'), int) * 1200
    take = (np.asarray(p.classification) == 6) & (np.asarray(p.return_number) == 1)
    xy = np.stack([np.asarray(p.x)[take] - 1756000 - xx, 5919600 - np.asarray(p.y)[take] - zz], axis=1)
    y = np.asarray(p.z)[take] - (q['r'][2] + seat) * 0.1
    inside = sh.contains_xy(deck, *xy.T) & (y >= -0.4)
    train = inside & plate.training(np.floor(xy).astype(int), q['id'])
    if not train.any():
        return
    original = q['r'][13]
    angle = original[0]

    def refine(rect, height, primary):
        return refine_box(deck, xy[train], y[train], plate.axes(angle), rect, height, primary)

    additions = [shape for rect, h in plate.boxes(extra) for shape, _ in refine(rect, h, False)]
    group = original.copy()
    changes = []
    before = list(plate.boxes(original))
    for i, rise in sizes:
        found = list(refine(before[i][0], rise * 0.1, True))
        if len(found) != 1:
            return
        shape, grade = found[0]
        group[1 + 5 * i : 6 + 5 * i] = shape
        changes.append([i, shape[4], *shape[:4], 0, *grade])
    group.extend(sum(additions, []))
    bounds = [b for b, _ in plate.boxes(group)]
    if any(b.distance(o) < 0.2 for j, b in enumerate(bounds) for o in bounds[:j]):
        return
    # Use the same registered, interior-only photo test as the exposed
    # plates. Colour only relocated roofs, leaving smaller units neutral.
    tones = plant.tones
    page = plant.aerial(q['key'])
    if page:
        rgb, g = page
        units = list(tones.boxes(group))
        wall = seat * 0.1
        shift, peak, gap, edge, support = tones.register(
            g, 0.6, np.array(deck.exterior.coords[:-1]), wall, units
        )
        if min(peak, edge) >= 14 and gap >= 1.05 and support >= 8:
            for change in changes:
                c, half, axes, h = units[change[0]]
                photo = tones.sample(rgb, 0.6, c + shift * (1 + h / wall), axes, half)
                fit = tones.profile(photo, half)
                if fit and len(fit) == 1:
                    change[6] = int(fit[0][1] @ [65536, 256, 1])
                    colour, depth, _, reserved = photo
                    held = colour[reserved & (depth >= 0.95)]
                    if len(held):
                        print(q['id'], 'photo', fit[0][1], len(held), 'reserved', tones.tint(held))
    # Reserve the same square metres as the raster test, including
    # first returns on narrow services and edges within those metres.
    check = inside & ~train & sh.contains_xy(deck.buffer(-0.88), *xy.T)
    datum = (q['r'][2] + seat) * 0.1
    probes = [
        [x - 0.5, z - 0.5, round((v + datum) * 1000), 0, 'cloud'] for (x, z), v in zip(xy[check], y[check])
    ]
    return changes, [angle, *sum(additions, [])] if additions else [], probes


def score(probes, before, after):
    def read(path):
        with path.open() as f:
            return {row['id']: row for row in map(json.loads, f)}

    a, b = read(before), read(after)
    values = []
    skipped = 0
    for id, q in read(probes).items():
        assert q['stamp'] == a[id]['stamp'] == b[id]['stamp']
        assert a[id]['excluded'] == b[id]['excluded']
        rows = []
        for i, (_, _, y, *_) in enumerate(q['probes']):
            if i in a[id]['excluded']:
                skipped += 1
                continue
            measured = np.array([r[id]['levels'][i] for r in [a, b]], float)
            assert np.isfinite(measured).all()
            rows.append((measured - y) * 0.001)
        print(id, len(rows), np.mean(np.abs(rows), axis=0).round(3).tolist())
        values.extend(rows)
    y = np.array(values)
    error = np.abs(y)
    print('reserved', len(y), 'excluded', skipped)
    print('MAE', error.mean(axis=0).round(4))
    print('p90', np.percentile(error, 90, axis=0).round(4))
    print('mean walking vs skyline', np.abs(y[:, :, 0] - y[:, :, 2]).mean(axis=0).round(4))
    changes = error[:, 1] - error[:, 0]
    print('better and worse >25 cm', (changes < -0.25).sum(axis=0), (changes > 0.25).sum(axis=0))


def main():
    parser = ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='mode', required=True)
    fit = commands.add_parser('fit')
    fit.add_argument('source', type=Path)
    fit.add_argument('survey', type=Path)
    fit.add_argument('dest', type=Path)
    fit.add_argument('--cloud', type=Path, required=True)
    fit.add_argument('--cloud-rays', type=Path)
    test = commands.add_parser('score')
    test.add_argument('probes', type=Path)
    test.add_argument('before', type=Path)
    test.add_argument('after', type=Path)
    args = parser.parse_args()
    if args.mode == 'score':
        return score(args.probes, args.before, args.after)
    probe = sample.readings(args.survey, sample.tiles(args.survey))
    raw = []
    with args.source.open() as stream, args.dest.open('w') as out:
        for q in map(json.loads, stream):
            fits = []
            cloud = []
            for tier, wall, other, plan, boxes in levels(q):
                result = readings(q, probe, wall, plan, boxes)
                if result is None:
                    continue
                seat, sizes, more, probes = result
                if seat < other + 31:
                    continue
                if more:
                    checked = check_cloud(q, plan, seat, sizes, more, args.cloud)
                    if not checked:
                        continue
                    sizes, more, cloud = checked
                row = {k: q[k] for k in ('id', 'key', 'stamp', 'hash', 'direct')}
                row.update(tier=tier, seat=seat, sizes=sizes, more=more, probes=probes, interior=len(probes))
                fits.append(row)
            if len(fits) == 1:
                print(
                    q['id'], fits[0]['tier'], fits[0]['seat'], q['direct'], fits[0]['sizes'], fits[0]['more']
                )
                out.write(json.dumps(fits[0], separators=(',', ':')) + '\n')
                if cloud:
                    raw.append(dict(fits[0], probes=cloud, interior=len(cloud)))
    if args.cloud_rays:
        args.cloud_rays.write_text(''.join(json.dumps(row, separators=(',', ':')) + '\n' for row in raw))


if __name__ == '__main__':
    main()
