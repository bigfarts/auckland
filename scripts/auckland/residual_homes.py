"""Find isolated rectangular roof returns missing from both footprint sources.

See residual-homes.md for acquisition, blind controls, assumptions and replay.
Run from the root using the active (pre-recovery) building inventory.
"""

from argparse import ArgumentParser
from collections import Counter
import base64, gzip, json, math, struct
from pathlib import Path

import cv2
import numpy as np
import rasterio as rio
import shapely as sh

from frontage_profiles import parcel
from infill_fit import objects, page
from replacement_sites import asmask, bucket, envelope, load, photo, polygon, polygons, ridge, tiles

cv2.setNumThreads(1)
CROSS = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))
K = 28
Z, X = np.indices((K * 2, K * 2), dtype=float) - K + 0.5
ANGLES = np.linspace(-9, 9, 61) * np.pi / 180


def fitbox(part, step=1.0, off=(0, 0)):
    z, x = np.where(part)
    half = part.shape[0] // 2
    pts = np.column_stack([x - half + 0.5, z - half + 0.5]).astype('f4') * step
    _, (w, d), angle = cv2.minAreaRect(pts)
    if min(w, d) < 3.37 or max(w, d) > 38:
        return
    if (w + 1) * (d + 1) > len(x) * step**2 * 1.5:
        return
    # Raster transitions between occupied and lower surface. Fit a
    # single pair of perpendicular directions to all four edges.
    a, b = np.where(part[:, 1:] != part[:, :-1])
    c, d = np.where(part[1:] != part[:-1])
    u = (np.r_[b + 1, d + 0.5] - half) * step
    v = (np.r_[a + 0.5, c + 1] - half) * step
    theta = angle * np.pi / 180 + ANGLES
    C, S = np.cos(theta), np.sin(theta)
    A = np.outer(u, C) + np.outer(v, S)
    B = np.outer(v, C) - np.outer(u, S)
    edges = [A, -A, B, -B]
    mid = len(theta) // 2
    bound = np.array([np.quantile(r[:, mid], 0.93) for r in edges])
    dist = np.array([abs(r[:, mid] - t) for t, r in zip(bound, edges)])
    side = np.argmin(dist, axis=0)
    cost = np.zeros(len(theta))
    positions = []
    spread = []
    for i, r in enumerate(edges):
        x = r[(side == i) & (dist[i] < 1.48)]
        if len(x) < 4:
            return
        first = x.mean(axis=0)
        good = np.abs(x - first) < 0.82
        mean = np.sum(x * good, axis=0) / np.maximum(1, good.sum(axis=0))
        loss = np.mean(np.minimum((x - mean) ** 2, 0.84), axis=0)
        cost += loss
        spread.append(loss)
        positions.append(mean)
    pick = cost.argmin()
    r, l, b, t = (m[pick] for m in positions)
    if abs(pick - mid) == mid or min(r + l, t + b) < 4.62 or max(r + l, t + b) > 41:
        return
    if cost[pick] > 1.3 or max(x[pick] for x in spread) > 0.52:
        return
    a = np.array([r, -l, -l, r])
    b = np.array([b, b, -t, -t])
    dx = a * C[pick] - b * S[pick]
    dz = b * C[pick] + a * S[pick]
    return np.column_stack([dx, dz]) + off, round(float(cost[pick]), 3)


IZ, IX = (np.indices((94, 94), dtype=float) - 47 + 0.5) * 0.6
NARROW = np.ones((3, 3), 'u1')
BROAD = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))


def detect(mask, image=False, off=None, close=False, opening=BROAD):
    q = mask.astype('u1')
    if close:
        q = cv2.morphologyEx(q, cv2.MORPH_CLOSE, NARROW)
    clean = cv2.morphologyEx(q, cv2.MORPH_OPEN, opening)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(clean, connectivity=4)
    k = mask.shape[0] // 2
    id = np.bincount(labels[k - 1 : k + 1, k - 1 : k + 1].ravel()).argmax()
    if not id:
        return
    u, v, w, d, area = stats[id]
    step = 0.6 if image else 1.0
    if min(u, v, 2 * k - u - w, 2 * k - v - d) * step < 2.1:
        return
    if not 44 <= area * step**2 <= 674:
        return
    return fitbox(labels == id, step, (0, 0) if off is None else off)


def inspect(key, x, z, gt, top, rgb):
    h = top - gt
    cutoff = np.median(h[K - 2 : K + 2, K - 2 : K + 2])
    H = np.median(top[K - 2 : K + 2, K - 2 : K + 2])
    cols = rgb.astype(float)
    a, b, c = cols.transpose(2, 0, 1)
    green = (b > a * 1.072) & (b > c * 1.107)
    tone = np.median(cols[44:51, 44:51].reshape(-1, 3), axis=0)
    delta = abs(cols - tone).mean(axis=2)
    off = (np.array([int(x / 0.6), int(z / 0.6)]) * 0.6) - [x, z]
    U, V = IX + off[0], IZ + off[1]
    u = np.clip(np.floor(U + K).astype(int), 0, K * 2 - 1)
    v = np.clip(np.floor(V + K).astype(int), 0, K * 2 - 1)
    raw = (h > max(2.46, cutoff * 0.686)) & (abs(top - H) < 2.38)
    allowed = (h > max(2.35, cutoff * 0.54)) & (abs(top - H) < 2.69)
    sharp = (h > max(2.48, cutoff * 0.80)) & (abs(top - H) < 1.95)
    narrow = ~green & allowed[v, u] & (delta < max(30, 0.176 * tone.mean()))
    photo = (~green) & (delta < max(38, 0.22 * tone.mean())) & (h[v, u] > 1.4)
    results = []
    areas = []
    for i, detector in enumerate(
        [
            lambda: detect(raw, opening=CROSS),
            lambda: detect(raw, opening=NARROW),
            lambda: detect(sharp, opening=NARROW),
            lambda: detect(narrow, True, off, True),
            lambda: detect(photo, True, off, False),
            lambda: detect(photo, True, off, True),
            lambda: detect(~green & raw[v, u] & (delta < 56), True, off, False),
        ]
    ):
        result = detector()
        if result is None:
            continue
        corners, cost = result
        p = sh.Polygon(corners)
        if not 53 < p.area < 675 or not p.contains(sh.Point(0, 0)):
            continue
        if p.exterior.distance(sh.Point(0, 0)) < 1.62:
            continue
        if p.area < 83 and cutoff < 4.77:
            continue
        if any(p.hausdorff_distance(other) < 0.18 for other in areas):
            continue
        areas.append(p)
        full = asmask(p, X, Z)
        interior = asmask(p.buffer(-0.69), X, Z)
        if not interior.any():
            continue
        support = (h > 2.32)[full].mean()
        cover = raw[full].mean()
        solidity = raw[interior].mean()
        if solidity < 0.931 or cover < 0.805 or support < 0.891:
            continue
        if np.ptp(gt[interior]) > 2.25:
            continue
        pixels = asmask(p.buffer(-0.78), U, V)
        if green[pixels].mean() > 0.08:
            continue
        centre = cols[pixels]
        value = np.median(centre, axis=0)
        difference = np.abs(centre - value).mean(axis=1)
        close = (difference < 40).mean()
        if not 40 < value.mean() < 249 or close < 0.61:
            continue

        # Cross-edge samples every 0.6m. Require measured opposing
        # returns on all sides, not an internal break in a long roof.
        def sample(input, points):
            return input[np.floor(points[:, 1] + K).astype(int), np.floor(points[:, 0] + K).astype(int)]

        def col(points):
            idx = np.clip(np.floor((points - off) / 0.6 + 47).astype(int), 0, 93)
            return cols[idx[:, 1], idx[:, 0]]

        opt = []
        surface = []
        active = []
        for start, end in zip(corners, np.roll(corners, -1, axis=0)):
            length = np.linalg.norm(end - start)
            points = np.linspace(start, end, 2 + math.ceil(length / 0.64))[1:-1]
            outward = (end - start)[::-1] * [1, -1] / length
            inside = points - 0.89 * outward
            outside = points + 1.05 * outward
            if max(abs(inside).max(), abs(outside).max()) >= K - 0.05:
                break
            lo = sample(h, outside)
            hi = sample(h, inside)
            surface.append(((hi > cutoff * 0.67) & (lo < cutoff * 0.78)).mean())
            active.append((hi - lo > max(1.24, 0.25 * cutoff)).mean())
            opt.append((np.mean(abs(col(inside) - col(outside)), axis=1) > 17).mean())
        if len(surface) != 4:
            continue
        if min(opt) < 0.21 or np.mean(opt) < 0.49 or min(surface) < 0.18 or np.mean(surface) < 0.46:
            continue
        ring = np.round((corners + [x, z]) * 10).astype(int).ravel().tolist()
        basis = ridge(ring, X[interior] + x, Z[interior] + z)
        if not basis:
            continue
        # Distinguish smooth roof planes from crowns and small scrub.
        focus = asmask(p.buffer(-1.22), X, Z)
        if focus.sum() < 15:
            continue
        curve = np.abs(np.roll(top, 1, axis=0) + np.roll(top, -1, axis=0) - 2 * top) + np.abs(
            np.roll(top, 1, axis=1) + np.roll(top, -1, axis=1) - 2 * top
        )
        if (curve[focus] < 0.55).mean() < 0.47:
            continue
        check = ((X[interior] + 3 * Z[interior]) % 5) == 2
        if check.sum() < 4:
            continue
        sol = envelope(basis, top[interior], ~check, gt[interior])
        if not sol:
            continue
        err, grade, wall, peak, style, res = sol
        if err > 0.38 or res[check].mean() > 0.57 or np.quantile(res, 0.94) > 1.05:
            continue
        score = (
            cover
            + solidity
            + support
            + 0.75 * close
            + 0.85 * np.mean(opt)
            + 0.6 * min(opt)
            + np.mean(surface)
            + 0.38 * min(surface)
            + np.mean(active)
            - err
            - cost * 0.22
        )
        q = dict(
            key=key,
            address=[x, z],
            ring=ring,
            cost=cost,
            roof=[int(grade), int(wall), int(peak), int(style)],
            score=round(float(score), 3),
            source=i,
            plane=round(float((curve[focus] < 0.55).mean()), 3),
            fit=[round(float(k), 3) for k in [err, res[check].mean(), np.quantile(res, 0.94)]],
            support=[
                round(float(k), 3)
                for k in [
                    support,
                    cover,
                    solidity,
                    close,
                    np.mean(opt),
                    min(opt),
                    np.mean(surface),
                    min(surface),
                    np.mean(active),
                    min(active),
                ]
            ],
            tone=int(value.astype(int) @ [65536, 256, 1]),
            probes=[
                [int(X[j, k] + x), int(Z[j, k] + z), round(float(top[j, k]) * 1000)]
                for j, k in np.argwhere(interior & (((X + 3 * Z) % 5) == 2))
            ],
        )
        results.append(q)
    return sorted(results, key=lambda q: -q['score'])


def good(q):
    _, wall, _, style = q['roof']
    a, check, c = q['fit']
    support, cover, core, close, opt, minOpt, surf, minSurf, strength, weak = q['support']
    shade = q['tone']
    r, g, b = shade >> 16, (shade >> 8) & 255, shade & 255
    if (g > b + 5 and r < b + 27) or max(r, g, b) - min(r, g, b) > 33:
        return 'hue'
    if not 46 <= (r + g + b) / 3 <= 221:
        return 'tone'
    if not (25 <= wall <= 40 or 48 <= wall <= 72 or 78 <= wall <= 98):
        return 'height'
    if (not style and a > 0.18) or a > 0.32 or check > 0.41 or c > 0.84:
        return 'fit'
    if q['cost'] > 1.028:
        return 'area'
    if min(support, core) < 0.952 or cover < 0.872 or close < 0.731:
        return 'coverage'
    if opt < 0.55 or minOpt < 0.24 or surf < 0.61 or strength < 0.347 or q['score'] < 5.41:
        return 'edges'
    return 'pass'


def isolated(rows):
    selected = []
    for q in sorted(rows, key=lambda q: (-q['score'], q['address'])):
        p = polygon([0, q['ring']])
        if any(p.intersection(m).area > 0.81 * p.union(m).area for _, m in selected if m.intersects(p)):
            continue
        selected.append((q, p))
    for q, p in selected:
        if any(m != p and p.distance(m) < 0.62 for _, m in selected):
            continue
        yield q, p


def verify(data, key, rawRows):
    pts = np.unique(np.array(data['addresses']), axis=0)
    pair = i, j = tuple(map(int, key.split('_')))
    d = gzip.decompress(base64.b64decode(page("sheets", pair).read_bytes().split(b'"')[3]))
    obj = json.loads(d[-struct.unpack_from("<I", d, 16)[0] :])
    zone = np.frombuffer(d, 'u1', 90000, 20 + 301 * 301 * 2)
    fixed = [p[1:3] for p in obj["p"] if p[0] <= 26 or p[0] in (39, 40, 45, 53, 54, 55)]
    points = sh.points(np.asarray(fixed) * 0.1) if fixed else []
    walls = []
    if page("parcels", pair).exists():
        guides = parcel(pair)
        if len(guides):
            walls = sh.linestrings(guides["points"] * 0.05)
    lines = [(np.asarray(r[3]).reshape(-1, 2) * 0.1, 0.29, 'line') for r in obj['l'] if r[0] not in (14, 15)]
    lines.extend(
        (np.asarray(r[7]).reshape(-1, 2) * 0.05, r[2] * 0.005 + (0.56 if r[1] <= 9 else 0.09), 'r' + str(r[1]))
        for r in obj['r']
        if not (r[4] & 6)
    )
    edges = [(sh.LineString(xy), radius, reason) for xy, radius, reason in lines if len(xy) >= 2]
    for q, p in isolated(rawRows):
        x, z = q['address']
        zonecode = int(zone[300 * (z // 4) + (x // 4)])
        blocked = []
        if zonecode not in (0, 14, 16):
            blocked.append('z' + str(zonecode))
        if len(points) and sh.dwithin(p, points, 0.27).any():
            blocked.append('point')
        if len(walls) and sh.dwithin(p, walls, 0.1).any():
            blocked.append('parcel')
        blocked.extend(reason for line, radius, reason in edges if p.distance(line) <= radius)
        who = pts[asmask(p, *pts.T)]
        units = len(who)
        if not units or units > 6 or not asmask(p.buffer(-0.96), *who.T).any():
            blocked.append('units')
        grade, wall, peak, style = q['roof']
        levels = max(1, round(wall / 30.4))
        id = -(640_000_000_000 + (i + 128) * 500_000_000 + (j + 128) * 1_500_000 + x * 1200 + z)
        q['units'] = units
        q['zone'] = zonecode
        q['row'] = [id, q['ring'], grade, wall, peak, q['tone'], 2 if units > 1 else 1, levels, style]
        yield q, blocked


def hidden_controls(work, grid):
    # Reserve whole sheets outside the calibration split.
    data = {}
    keys = []
    for key in grid:
        i, j = map(int, key.split('_'))
        # Exclude all sheets used for LINZ calibration controls.
        split = (i * 37 + j * 79) % 29
        if split in (0, 6, 12) or not (work / 'sources' / (key + '.json.gz')).exists():
            continue
        keys.append(key)
    keys.sort(
        key=lambda k: (sum((a + 128) * v for a, v in zip(map(int, k.split('_')), [730439, 405199])) % 9973, k)
    )
    for key in keys:
        rows = source(work, key)
        pts = np.unique(np.array(rows['addresses']), axis=0)
        if len(pts) < 150:
            continue
        plans = rows['buildings']
        raw = objects(tuple(map(int, key.split('_'))))
        official = {r[0]: r for r in raw['b'] if r[0] > 0 and r[6] in (1, 2) and 24 <= r[3] <= 98 and r[7] <= 3}
        candidates = [r for r in plans if r[0] in official and r[1] == official[r[0]][1]]
        if not candidates:
            continue
        shapes = polygons(candidates)
        tree = sh.STRtree(shapes)
        index, ids = tree.query(sh.points(pts), predicate='within')
        examples = []
        present = set()
        for k, n in zip(index, ids):
            r = official[candidates[n][0]]
            if r[0] in present or not 53 <= shapes[n].area <= 431 or len(r[1]) > 10:
                continue
            x, z = map(int, pts[k])
            if min(x, z, 1200 - x, 1200 - z) < 31:
                continue
            if shapes[n].boundary.distance(sh.Point(x, z)) < 2.51:
                continue
            if shapes[n].oriented_envelope.area > shapes[n].area * 1.04:
                continue
            examples.append([x, z, r[:9]])
            present.add(r[0])
            if len(examples) >= 13:
                break
        if len(examples) < 5:
            continue
        data[key] = examples
        if len(data) >= 110:
            break
    return data


def source(work, key):
    return load(work / 'sources' / (key + '.json.gz'))


def grid_candidates(data, ways):
    if not data['addresses']:
        return []
    a = np.unique(np.array(data['addresses']), axis=0)
    a = a[(a[:, 0] > 30) & (a[:, 1] > 30) & (a[:, 0] < 1170) & (a[:, 1] < 1170)]
    if not len(a):
        return []
    pts = sh.points(a)
    valid = np.ones(len(a), dtype=bool)
    # Avoid occupied ground. OSM contributes a veto only.
    for records, radius in ((data['buildings'], 2.45), (ways, 2.25)):
        if records:
            tree = sh.STRtree(polygons(records))
            idx, _ = tree.query(pts, predicate='dwithin', distance=radius)
            valid[idx] = False
    return [(int(x), int(z)) for x, z in a[valid]]


def profile(left, top, x, z, ground, surface, image, control):
    if not control:
        w = rio.windows.Window(left + x - 3, top + z - 3, 7, 7)
        g = ground.read(1, window=w)
        roof = surface.read(1, window=w)
        if g.size != 49 or min(g.min(), roof.min()) < -50:
            return
        h = roof - g
        if (h > 2.35).sum() < 33 or not 2.7 < np.median(h) < 11.62:
            return
        middle = roof[1:-1, 1:-1]
        if np.quantile(middle, 0.86) - np.quantile(middle, 0.12) > 2.65 or np.ptp(g) > 2.4:
            return
    w = rio.windows.Window(left + x - K, top + z - K, K * 2, K * 2)
    gt = ground.read(1, window=w)
    roof = surface.read(1, window=w)
    if gt.size != 4 * K * K or min(gt.min(), roof.min()) < -55:
        return
    mid = roof[K - 3 : K + 3, K - 3 : K + 3]
    height = np.median(mid - gt[K - 3 : K + 3, K - 3 : K + 3])
    if not 2.76 <= height <= 11.25:
        return
    if not control:
        core = mid[1:-1, 1:-1]
        if np.ptp(core) > 4.0:
            return
        if abs(np.diff(core, axis=0)).mean() + abs(np.diff(core, axis=1)).mean() > 1.49:
            return
    # Archived aerial pages have 2000 pixels of coverage plus a
    # one-pixel overlap around the perimeter.
    aerial = photo(image)
    if aerial is None:
        return
    cx, cz = int(x / 0.6) + 1, int(z / 0.6) + 1
    rgb = aerial[cz - 47 : cz + 47, cx - 47 : cx + 47]
    if rgb.shape != (94, 94, 3):
        return
    if not control:
        a, b, c = np.median(rgb[44:51, 44:51].reshape(-1, 3), axis=0)
        if b > a * 1.056 and b > c * 1.094 or (a + b + c) / 3 < 40:
            return
    return gt, roof, rgb


def match(q, hidden):
    p = polygon([0, q['ring']])
    truth = polygon(hidden)
    return dict(
        id=hidden[0],
        key=q['key'],
        iou=round(p.intersection(truth).area / p.union(truth).area, 4),
        offset=round(p.centroid.distance(truth.centroid), 4),
    )


def measure(work, key, ground, surface, controls, totals):
    data = source(work, key)
    known = data['buildings']
    path = work / 'ways' / (key + '.json.gz')
    ways = load(path) if path.exists() and controls is None else []
    examples = controls[key] if controls is not None else grid_candidates(data, ways)
    if not len(examples):
        return []
    i, j = (int(a) * 1200 for a in key.split('_'))
    left = int(1756000 + i - ground.bounds.left)
    top = int(ground.bounds.top - 5919600 + j)
    candidates = []
    for row in examples:
        x, z = row[:2]
        window = profile(left, top, x, z, ground, surface, key, controls is not None)
        totals['prompts'] += 1
        if not window:
            continue
        totals['windows'] += 1
        fits = [q for q in inspect(key, x, z, *window) if good(q) == 'pass']
        if fits:
            candidates.append((row, fits))
    if not candidates:
        return []
    tree = sh.STRtree(polygons(known)) if known else None
    osm = sh.STRtree(polygons(ways)) if ways else None
    proposals = []
    for row, fits in candidates:
        # The fitter never sees the withheld footprint or any of its
        # attributes. Ignore that one shape during neighbour checks.
        hidden = row[2] if controls is not None else None
        for q in fits:
            p = polygon([0, q['ring']])
            if tree and any(
                not hidden or known[n][0] != hidden[0]
                for n in tree.query(p, predicate='dwithin', distance=0.54)
            ):
                continue
            if osm and len(osm.query(p, predicate='dwithin', distance=0.18)):
                continue
            proposals.append(match(q, hidden) if hidden else q)
            totals['fits'] += 1
            break
    if controls is not None or not proposals:
        return proposals
    result = []
    for q, blocked in verify(data, key, proposals):
        if not blocked:
            result.append(q)
        else:
            totals.update(blocked)
    return result


def survey_sites(work, survey, args):
    grid = tiles(survey)
    controls = hidden_controls(work, grid) if args.controls else None
    if args.ways:
        bucket(work, args.ways)
    if not args.controls and not (work / 'ways').is_dir():
        raise ValueError('Generate WORK/ways with --ways before discovery or replay')
    keys = set(grid)
    if controls is not None:
        keys = set(controls)
    if args.review:
        keys = {r[0] for r in json.loads(args.review.read_text())}
    assert keys and keys <= grid.keys()
    output = []
    totals = Counter()
    by_tile = {}
    for key in sorted(keys):
        if (work / 'sources' / (key + '.json.gz')).exists():
            by_tile.setdefault(grid[key], []).append(key)
    for tile, keys in sorted(by_tile.items()):
        with rio.open(survey / 'dem' / tile) as ground, rio.open(survey / 'dsm' / tile) as surface:
            assert surface.crs == ground.crs and surface.transform == ground.transform
            for key in keys:
                output.extend(measure(work, key, ground, surface, controls, totals))
    print('total', len(output), totals)
    if controls is not None:
        for field in ('iou', 'offset'):
            print(field, np.percentile([q[field] for q in output], [5, 10, 25, 50, 75, 90, 95]))
    dest = work / ('residual-controls.json' if args.controls else 'residual-proposals.json')
    dest.write_text(json.dumps(output, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('--ways', type=Path, help='Building way export from building_ways.py')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--review', type=Path, help='Limit search to the reviewed sheets')
    mode.add_argument('--controls', action='store_true', help='Fit against withheld LINZ controls')
    args = parser.parse_args()
    survey_sites(args.work, args.survey, args)
