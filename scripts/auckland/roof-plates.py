"""Recover horizontal roof plates and their raised internal volumes."""

from collections import Counter
import json
from pathlib import Path
from argparse import ArgumentParser
import numpy as np
import shapely as sh

LIMIT = 6
GRID = 0.70
STEP = np.pi / 720


# Keep one lattice of 1 m cells unseen for all height and footprint estimates.
def training(xz, key):
    return (xz[:, 0] % 2 != (key & 1)) | (xz[:, 1] % 2 != ((key >> 1) & 1))


def polygon(path):
    return sh.Polygon(np.asarray(path, dtype=float).reshape(-1, 2) * 0.1)


def rectangle(x, z, w, d, rotation):
    delta = np.array([[-w, -d], [-w, d], [w, d], [w, -d]]) * 0.5
    return sh.Polygon([x, z] + delta @ rotation.T)


def axes(angle):
    c, s = np.cos(angle * STEP), np.sin(angle * STEP)
    return np.array([[c, -s], [s, c]])


def bearing(path):
    edges = np.diff(np.asarray(path).reshape(-1, 2), axis=0, append=[path[:2]])
    theta = np.arctan2(edges[:, 1], edges[:, 0])
    return round(np.angle(np.sum(np.linalg.norm(edges, axis=1) ** 1.45 * np.exp(4j * theta))) / (4 * STEP))


def boxes(units):
    if units:
        for j in range(1, len(units), 5):
            x, z, w, d, h = np.array(units[j : j + 5]) * 0.1
            yield rectangle(x, z, w, d, axes(units[0])), h


def maximum(grid, span):
    """Maximum-sum rectangle on a gridded roof, minimum width on both axes."""
    h, w = grid.shape
    if min(h, w) < span:
        return
    if h > w:
        found = maximum(grid.T, span)
        if found is not None:
            a, b, c, d = found
            return b, a, d, c
        return
    prefix = np.pad(grid, ((1, 0), (0, 0))).cumsum(axis=0)
    score, best = 4.7, None
    for i in range(h - span + 1):
        strip = prefix[i + span :] - prefix[i]
        sums = np.pad(strip, ((0, 0), (1, 0))).cumsum(axis=1)
        gain = sums[:, span:] - np.minimum.accumulate(sums[:, :-span], axis=1)
        row, col = np.unravel_index(gain.argmax(), gain.shape)
        if gain[row, col] <= score:
            continue
        start = sums[row, : col + 1].argmin()
        score, best = gain[row, col], (start, i, col + span, i + span + row)
    return best


def interiors(plate, xy, y, angle, existing, old):
    # Estimate only raised internal masses. A fitted enclosure needs
    # clear edges and clearance from all pre-existing fixtures. The
    # grid scores training returns with an asymmetric penalty for
    # covering a lower surface. No sampled occupancy is synthesized.
    rotation = axes(angle)
    uv = xy @ rotation
    uv -= (origin := uv.min(axis=0) - GRID * 0.5)
    target = y > max(1.02, old * 0.52)
    if target.sum() < 6:
        return []
    low = np.floor(np.min(uv[target], axis=0) / GRID).astype(int)
    high = np.floor(np.max(uv[target], axis=0) / GRID).astype(int) + 1
    width, depth = high - low
    if min(width, depth) < 4 or max(width, depth) > 190:
        return []
    origin += low * GRID
    uu, vv = np.meshgrid(np.arange(width), np.arange(depth))
    cells = (np.column_stack([uu.ravel(), vv.ravel()]) + 0.5) * GRID + origin
    x, z = (cells @ rotation.T).T
    margin = plate.buffer(-0.83)
    for box, _ in existing:
        margin = margin.difference(box.buffer(0.57))
    safe = sh.contains_xy(margin, x, z).reshape((depth, width))
    points = np.floor(uv / GRID).astype(int) - low
    keep = ((points >= 0) & (points < [width, depth])).all(axis=1)
    sample = np.where(target, 1.25, np.where(y > 0.62, -0.81, -3.6))
    grid = np.full((depth, width), -0.069)
    np.add.at(grid, tuple(points[keep, ::-1].T), sample[keep])
    grid[~safe] = -500
    result = []
    for _ in range(LIMIT * 2):
        rect = maximum(grid, 4)
        if rect is None or len(result) >= LIMIT:
            break
        a, b, c, d = rect
        grid[b:d, a:c] = -500
        centre = (origin + np.array([a + c, b + d]) * (0.5 * GRID)) @ rotation.T
        choice = np.rint(np.r_[centre, (c - a) * GRID - 0.12, (d - b) * GRID - 0.12] * 10).astype(int)
        box = rectangle(*(choice * 0.1), rotation)
        if box.area < 8.7 or not plate.buffer(-0.23).covers(box):
            continue
        if any(box.distance(q) < 0.15 for q, _ in existing):
            continue
        seen = sh.contains_xy(box, *xy.T)
        if seen.sum() < 6 or target[seen].mean() < 0.79:
            continue
        top = np.median(y[seen])
        if not 1.12 < top < 7.76 or abs(old - top) > 2.23:
            continue
        if np.mean(abs(y[seen] - top) < 0.75) < 0.56:
            continue
        result.append([*map(int, choice), round(float(top * 10))])
    return result


def projection(plate, xy, y, base, path, registered, support):
    mask = sh.contains_xy(plate.buffer(-0.96), *xy.T)
    if mask.sum() < 65:
        return 'sparse'
    active = xy[mask]
    height = y[mask]
    # A stable lower mode must recur across the whole layer. A thin
    # line of low samples could be an adjacent deck or a courtyard.
    hist, _ = np.histogram(height, bins=320, range=(base - 9, base + 7))
    counts = np.convolve(hist, np.ones(11), mode='same')
    centre = base - 9 + 0.05 * (counts.argmax() + 0.5)
    if counts.max() < len(height) * 0.345:
        return 'mode'
    deck = np.median(height[abs(height - centre) < 0.48])
    common = abs(height - deck) < 0.49
    if common.mean() < 0.48 or np.mean(height < deck - 0.91) > 0.105:
        return 'weak'
    deck = round(float(np.median(height[common])) * 10) / 10
    delta = base - deck
    if not 1.08 <= delta < 6.22 or deck < max(support + 2.78, 13.9):
        return 'range'
    # A pitched plate, a lower wing or a whole tall side is not an
    # isolated raised core. Require broad contact at the outer rim too.
    local = active[common]
    slope, _, _, _ = np.linalg.lstsq(local - local.mean(axis=0), height[common] - deck, rcond=None)
    if np.linalg.norm(slope) > 0.029:
        return 'pitch'
    rim = ~sh.contains_xy(plate.buffer(-2.7), *active.T)
    if rim.sum() < 14 or np.mean(abs(height[rim] - deck) < 0.65) < 0.44:
        return 'edge'
    angle = bearing(path)
    oriented = active @ axes(angle)
    for axis in oriented.T:
        for side in [-1, 1]:
            band = axis * side >= np.percentile(axis * side, 77)
            if np.mean(abs(height[band] - deck) < 0.69) < 0.325:
                return 'wing'
    plant = []
    for box, rise in registered:
        if not box.intersects(plate):
            continue
        if not plate.buffer(-0.01).covers(box):
            return 'mixed fitting'
        plant.append((box, rise))
    added = interiors(plate, xy, y - deck, angle, plant, delta)
    new = [angle, *sum(added, [])]
    updated = list(boxes(new))
    relief = [*updated, *plant]
    if not relief or abs(max(rise for _, rise in relief) - delta) > 1.73:
        return 'no raised core'
    highest = height > deck + max(1.1, delta * 0.6)
    if highest.sum() < 6 or highest.mean() > 0.396:
        return 'inconclusive'
    predicted = np.full(len(height), deck)
    for box, rise in relief:
        inside = sh.contains_xy(box, *active.T)
        if rise and inside.sum() >= 6 and np.mean(abs(height[inside] - deck - rise) < 0.92) < 0.41:
            return 'conflicting fitting'
        predicted[inside] = np.maximum(predicted[inside], deck + rise)
    hit = predicted[highest] > deck + delta * 0.42
    if hit.mean() < 0.43:
        return 'partial'
    old = np.mean(np.abs(height - base))
    error = np.mean(np.abs(height - predicted))
    if error > min(1.3, old * 0.61) or old - error < 0.72:
        return 'residual'
    stats = {
        'n': len(height),
        'support': round(float(common.mean()), 3),
        'core': round(float(hit.mean()), 3),
        'mae': round(float(error), 3),
        'old': round(float(old), 3),
        'gain': round(float(old - error), 3),
    }
    return round(deck * 10), new, stats


def fit(q, samples):
    r = q['r']
    levels = r[10] if len(r) > 10 else []
    holes = r[11] if len(r) > 11 else []
    fixtures = r[13] if len(r) > 13 else []
    old = [r[3] * 0.1] + [h * 0.1 for h, _ in levels]
    rings = [r[1]] + [p for h, p in levels]
    shapes = list(map(polygon, rings))
    if holes:
        shapes[0] = shapes[0].difference(sh.union_all([polygon(path) for path in holes]))
    result = []
    rejects = []
    for k, layer in enumerate(shapes):
        base = old[k]
        if base < 18 or (k == 0 and levels):
            continue
        p = layer.intersection(shapes[0])
        if p.area < 120 or p.area < 0.94 * layer.area:
            continue
        neighbours = [
            polygon(path).difference(sh.union_all([polygon(h) for h in holes]))
            for path, *holes in q['neighbours']
            if len(path) >= 6 and polygon(path).is_valid
        ]
        if neighbours and p.intersection(sh.union_all(neighbours)).area > 0.05 * p.area:
            rejects.append('overlap')
            continue
        support = 0
        skip = False
        for i, b in enumerate(shapes):
            if i == k or p.intersection(b).area < 1:
                continue
            if old[i] >= base - 0.1:
                skip = True
                break
            support = max(support, old[i])
        if skip:
            continue
        selected = training(samples[:, :2].astype(int), q['id']) & np.isfinite(samples[:, 2])
        xy = samples[selected, :2] + 0.5
        y = samples[selected, 2] * 0.001 - r[2] * 0.1
        inside = sh.contains_xy(p, *xy.T)
        answer = projection(p, xy[inside], y[inside], base, rings[k], list(boxes(fixtures)), support)
        if isinstance(answer, str):
            rejects.append(answer)
        else:
            result.append((k, *answer))
    return result, rejects


def build(source, survey, out, probes):
    import math
    from importlib import import_module

    sample = import_module('mesh-sample')
    measure = sample.readings(survey, sample.tiles(survey))
    reasons = Counter()
    accepted = {}
    count = 0
    with source.open() as sites, probes.open('w') as measurements:
        for q in map(json.loads, sites):
            r = q['r']
            poly = polygon(r[1])
            all_polys = [poly] + [polygon(path) for _, path in r[10]] + [polygon(path) for path in r[11]]
            if any(not p.is_valid for p in all_polys):
                reasons['invalid'] += 1
                continue
            if r[11]:
                poly = poly.difference(sh.union_all([polygon(path) for path in r[11]]))
            a, b, c, d = poly.bounds
            if (c - a) * (d - b) > 100000 or poly.area < 120:
                reasons['size'] += 1
                continue
            x, z = np.meshgrid(np.arange(math.floor(a), math.ceil(c)), np.arange(math.floor(b), math.ceil(d)))
            mask = sh.contains_xy(poly, x + 0.5, z + 0.5)
            cells = measure(q['key'], np.column_stack((x[mask], z[mask])))
            data = np.array(cells, dtype=float).reshape(-1, 4)
            if not cells or np.isfinite(data[:, 2]).mean() < 0.9:
                reasons['coverage'] += 1
                continue
            decisions, rejected = fit(q, data)
            reasons.update(rejected)
            if not decisions:
                continue
            changes = [list(result[:3]) for result in decisions]
            count += len(changes)
            accepted[q['id']] = [q['hash'], changes]
            score = dict(
                key=q['key'],
                id=q['id'],
                stamp=q['stamp'],
                interior=len(cells),
                probes=cells,
                layers=[k for k, *_ in changes],
                training=[row[3] for row in decisions],
            )
            measurements.write(json.dumps(score, separators=(',', ':')) + '\n')
    lines = [
        f"  {json.dumps(str(fid))}:" + json.dumps(accepted[fid], separators=(',', ':'))
        for fid in sorted(accepted)
    ]
    out.write_text(
        '// Auckland 2024 LiDAR. See scripts/auckland/roof-plates.md.\n'
        '// Packed plan stamp and [tier, wall dm, angle and enclosures].\n'
        'export const plateSites={\n' + ',\n'.join(lines) + '\n}\n'
    )
    print(len(accepted), 'plans', count, 'plates', out.stat().st_size, 'bytes')
    print(reasons)


def compare(source, probes, before, after):
    def rows(path):
        with path.open() as f:
            yield from map(json.loads, f)

    by_plan = {q['id']: q for q in rows(source)}
    all_samples = []
    old_faces = new_faces = count = equipment = lower = 0
    by_site = Counter()
    for q, a, b in zip(rows(probes), rows(before), rows(after), strict=True):
        assert a['id'] == b['id'] == q['id'] and a['stamp'] == b['stamp'] == q['stamp']
        assert a['excluded'] == b['excluded'] and not a['crowd'] and not b['crowd']
        src = by_plan[q['id']]
        r = src['r']
        sample = np.asarray(q['probes'], float)
        old = np.asarray(a['levels'], float) * 0.001
        new = np.asarray(b['levels'], float) * 0.001
        keep = np.ones(len(new), bool)
        keep[b['excluded']] = False
        assert not (np.isfinite(old) & ~np.isfinite(new) & keep[:, None]).any(), q['id']
        xy = sample[:, :2] + 0.5
        parts = [polygon(r[10][t - 1][1] if t else r[1]) for t in q['layers']]
        changed = sh.union_all(parts)
        valid = keep & np.isfinite(sample[:, 2]) & np.isfinite(old).all(axis=1) & np.isfinite(new).all(axis=1)
        is_training = training(sample[:, :2].astype(int), q['id'])
        core = valid & sh.contains_xy(changed.buffer(-0.96), *xy.T)
        assert core.any(), q['id']
        elevation = sample[:, 2] * 0.001
        all_samples.append(np.column_stack((is_training, core, elevation, old, new))[valid])
        unseen = core & ~is_training
        if unseen.any():
            gain = (
                np.abs(old[unseen] - elevation[unseen, None]) - np.abs(new[unseen] - elevation[unseen, None])
            ).mean(axis=0)
            if np.all(gain > 0):
                by_site['improved'] += 1
            else:
                print('Review site', q['id'], gain)
                by_site['review'] += 1
        old_faces += a['faces'][0]
        new_faces += b['faces'][0]
        count += len(parts)
        lower += 0 in q['layers']
        equipment += bool(r[13] if len(r) > 13 else [])
    data = np.concatenate(all_samples)
    print('Plates, lower, with plant', count, lower, equipment, 'plans', by_site)
    print('Walking triangles', old_faces, new_faces)
    for group, keep in [
        ('fit', (data[:, 0] == 1) & (data[:, 1] == 1)),
        ('reserved', (data[:, 0] == 0) & (data[:, 1] == 1)),
        ('whole plan reserved', data[:, 0] == 0),
    ]:
        old, new = data[keep, 3:6], data[keep, 6:]
        a, b = abs(old - data[keep, 2, None]), abs(new - data[keep, 2, None])
        print(group, len(old), 'MAE', a.mean(0).round(3), b.mean(0).round(3))
        print('p90', np.quantile(a, 0.9, axis=0).round(3), np.quantile(b, 0.9, axis=0).round(3))
        print(
            'jump', np.mean(abs(old[:, 0] - old[:, 2])).round(3), np.mean(abs(new[:, 0] - new[:, 2])).round(3)
        )
        print('better and worse >25cm', (a - b > 0.25).sum(0), (b - a > 0.25).sum(0))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    jobs = parser.add_subparsers(dest='command', required=True)
    for name, args in [
        ('fit', ['source', 'survey', 'out', 'probes']),
        ('score', ['source', 'probes', 'before', 'after']),
    ]:
        task = jobs.add_parser(name)
        for field in args:
            task.add_argument(field, type=Path)
    options = vars(parser.parse_args())
    command = options.pop('command')
    if command == 'fit':
        build(**options)
    else:
        compare(**options)
