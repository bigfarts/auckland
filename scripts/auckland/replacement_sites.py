"""Survey potential archived versus current footprint conflicts."""

from pathlib import Path
from collections import Counter, defaultdict
from functools import lru_cache
import json, gzip, math, io, base64
import rasterio as rio
from PIL import Image
import numpy as np
import shapely as sh
from argparse import ArgumentParser


def save(path, obj):
    with gzip.open(path, 'wt', compresslevel=2) as out:
        json.dump(obj, out, separators=(',', ':'))


def load(path):
    with gzip.open(path) as f:
        return json.load(f)


TYPES = {
    'house',
    'houses',
    'residential',
    'terrace',
    'bungalow',
    'semidetached_house',
    'apartments',
    'detached',
    'flats',
    'townhouse',
    'yes',
}


def bucket(work, ways):
    seen = Counter()
    sheets = defaultdict(list)
    for line in gzip.open(ways):
        fid, ring, tags = json.loads(line)
        k = tags.get('building')
        seen[k] += 1
        if (
            k not in TYPES
            or 'building:part' in tags
            or 'name' in tags
            or tags.get('construction')
            or tags.get('amenity')
        ):
            continue
        if len(ring) < 5 or len(ring) > 58 or ring[-1] != ring[0]:
            continue
        p = [(round((x - 1756000) * 10), round((5919600 - z) * 10)) for x, z in ring[:-1]]
        x, z = zip(*p)
        lo, hi, t, b = min(x), max(x), min(z), max(z)
        # Keep separate closed surveys clear of the tile boundary.
        i, j = lo // 12000, t // 12000
        if min(lo - i * 12000, t - j * 12000, (i + 1) * 12000 - hi, (j + 1) * 12000 - b) < 110:
            continue
        if max(hi - lo, b - t) > 640 or min(hi - lo, b - t) < 36:
            continue
        path = [v for u, w in p for v in (u - i * 12000, w - j * 12000)]
        focus = [k, tags.get('building:levels', ''), tags.get('roof:shape', '')]
        sheets[f'{i}_{j}'].append([fid, path, *focus])
    out = work / 'ways'
    out.mkdir(exist_ok=True)
    for key, rows in sheets.items():
        save(out / (key + '.json.gz'), rows)
    print(
        'source', sum(seen.values()), 'kept', sum(map(len, sheets.values())), seen.most_common(15), flush=True
    )


def polygons(rows):
    index = np.repeat(np.arange(len(rows)), [len(r[1]) // 2 for r in rows])
    coords = np.asarray([v for r in rows for v in r[1]], dtype='float64').reshape(-1, 2) * 0.1
    return sh.polygons(sh.linearrings(coords, indices=index))


def candidates(key, work):
    source = work / 'sources' / (key + '.json.gz')
    if not source.exists():
        return
    data = load(source)
    previous = data['buildings']
    if not previous:
        return
    protected = {-r[0] for r in previous if r[0] < 0}
    ways = [r for r in load(work / 'ways' / (key + '.json.gz')) if r[0] not in protected]
    if not ways:
        return
    old = polygons(previous)
    fresh = polygons(ways)
    sizes = sh.area(fresh)
    choices = np.where(sh.is_valid(fresh) & (sizes > 38) & (sizes < 715))[0]
    if not len(choices):
        return
    index = sh.STRtree(old)
    left, right = index.query(fresh[choices], predicate='intersects')
    # A mapped way in a gap needs its own interior survey address, a
    # separate building outline and extra clearance all the way around.
    merged = sh.STRtree(fresh)
    if data['addresses']:
        addresses = sh.STRtree(sh.points(data['addresses']))
        for i in sorted(set(choices) - set(choices[left])):
            if not 54 < sizes[i] < 468:
                continue
            poly = fresh[i]
            num = len(addresses.query(poly, predicate='intersects'))
            if not num:
                continue
            if any(
                p != i and fresh[p].is_valid and poly.intersection(fresh[p]).area > 0.45
                for p in merged.query(poly)
            ):
                continue
            if len(index.query(poly.buffer(0.78), predicate='intersects')):
                continue
            yield {
                'key': key,
                'old': [],
                'new': [ways[i]],
                'addr': num,
                'delta': [0, round(float(poly.area), 2), 0],
            }
    if not len(left):
        return
    left = choices[left]
    valid = sh.is_valid(old)
    active = left[np.logical_not(valid[right])]
    blocked = set(active)
    left, right = left[valid[right]], right[valid[right]]
    areas = sh.area(old)
    overlap = sh.area(sh.intersection(fresh[left], old[right]))
    touching = defaultdict(set)
    reverse = defaultdict(set)
    for i, j, a in zip(left, right, overlap):
        if a < 0.12:
            continue
        touching[i].add(j)
        reverse[j].add(i)
        if a > 0.82 * sizes[i] and a > 0.82 * areas[j] or len(previous[j]) != 10:
            blocked.add(i)
    # Connected components allow one older polygon to be replaced by
    # many homes, or several obsolete shapes to become one mapped roof.
    # If any member is protected the entire site stays untouched.
    used = set()
    if not touching:
        return
    for seed in sorted(touching):
        if seed in used:
            continue
        targets = {seed}
        stack = [seed]
        oldset = set()
        while stack:
            x = stack.pop()
            for y in touching[x]:
                oldset.add(y)
                for k in reverse[y]:
                    if k not in targets:
                        targets.add(k)
                        stack.append(k)
        used.update(targets)
        if blocked.intersection(targets) or max(len(targets), len(oldset)) > 9:
            continue
        a, b = sorted(targets), sorted(oldset)
        if min(areas[b]) < 18 or max(areas[b]) > 730:
            continue
        current = sh.union_all(old[b])
        proposal = sh.union_all(fresh[a])
        if proposal.area < sum(sizes[a]) - 0.37:
            continue
        common = proposal.intersection(current).area
        new = proposal.area - common
        lost = current.area - common
        if common < max(13, 0.17 * proposal.area) or common < 0.13 * current.area:
            continue
        if new + lost < max(19, common * 0.25):
            continue
        if min(new, lost) < 3 and max(new, lost) < 0.29 * common:
            continue
        if proposal.area < 40 or not proposal.is_valid or proposal.area > 1350:
            continue
        if any(
            p not in targets and fresh[p].is_valid and proposal.intersection(fresh[p]).area > 0.45
            for p in merged.query(proposal)
        ):
            continue
        near = [int(j) for j in index.query(proposal.buffer(0.2), predicate='intersects') if j not in oldset]
        if near:
            continue
        minx, minz, maxx, maxz = proposal.bounds
        if max(maxx - minx, maxz - minz) > 82:
            continue
        if min(minx, minz, 1200 - maxx, 1200 - maxz) < 11:
            continue
        addr = sum(
            1
            for x, z in data['addresses']
            if minx - 2 < x < maxx + 2 and minz - 2 < z < maxz + 2 and proposal.distance(sh.Point(x, z)) < 1.8
        )
        if not addr and any(ways[i][2] == 'yes' for i in a):
            continue
        yield {
            'key': key,
            'old': [previous[i] for i in b],
            'new': [ways[i] for i in a],
            'addr': addr,
            'delta': [round(n, 2) for n in (common, new, lost)],
        }


def tiles(source):
    by_key = {}
    for path in sorted((source / 'dem').glob('*.tiff')):
        dsm = source / 'dsm' / path.name
        if not dsm.exists():
            continue
        with rio.open(path) as src:
            assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
            x, z = int(src.bounds.left) - 1756000, 5919600 - int(src.bounds.top)
            for i in range(x // 1200, x // 1200 + src.width // 1200):
                for j in range(z // 1200, z // 1200 + src.height // 1200):
                    by_key[f'{i}_{j}'] = path.name
    return by_key


@lru_cache(1)
def photo(key):
    file = Path('Auckland-data/detail') / (key + '.js')
    if not file.exists():
        return
    image = np.asarray(Image.open(io.BytesIO(base64.b64decode(file.read_bytes().split(b'"')[3]))))
    if image.shape == (2002, 2002, 3):
        return image


def paired_grid(row, datasets):
    """Sample registered 2024 DSM and DEM, older DSM and RGB in a 24 m square."""
    key, r, l, u = row
    x0, z0 = [int(q) * 1200 for q in key.split('_')]
    i, j = datasets[0].index(l + x0 + 1756000 + 0.5, 5919600 - z0 - u - 0.5)
    if min(i, j) < 0 or i + 24 > datasets[0].height or j + 24 > datasets[0].width:
        raise ValueError(row)
    bands = [s.read(1, window=rio.windows.Window(j, i, 24, 24), out_dtype='float32') for s in datasets]
    if len(bands) == 2:
        raise ValueError('Missing historical survey at ' + key)
    if len(bands) == 4:
        one, two = bands[-2:]
        bands[2] = np.where((one < -40) | (one > 820) | ~np.isfinite(one), two, one)
    s = np.stack(bands[:3]) - r[2] / 10
    s[~np.isfinite(s) | (s < -26) | (s > 80)] = -30
    grid = np.round(s * 100).astype(np.int16)
    rgb = photo(key) if min(l, u) >= 1 and max(l, u) < 1176 else None
    g = np.arange(24) + 0.5
    if rgb is not None:
        colors = rgb[
            1 + np.floor((u + g[:, None]) / 0.6).astype(int), 1 + np.floor((l + g) / 0.6).astype(int)
        ]
        grid = np.concatenate([grid, colors.transpose(2, 0, 1)], axis=0)
    else:
        grid = np.concatenate([grid, np.zeros_like(grid)])
    return grid


def polygon(r):
    return sh.Polygon(np.array(r[1]).reshape(-1, 2) * 0.1)


def asmask(poly, x, z):
    sh.prepare(poly)
    return sh.contains_xy(poly, x, z)


@lru_cache(1)
def sheet(path):
    return json.load(gzip.open(path))


# Use the same weighted longest wall, winding and hip, gable and
# single-slope bases as the renderer in roofs.js. All units are metres.
def ridge(r, x, z):
    p = np.array(r).reshape(-1, 2) * 0.1
    q = np.roll(p, 1, axis=0)
    if np.sum(q[:, 0] * p[:, 1] - q[:, 1] * p[:, 0]) > 0:
        p = p[::-1]
    vec = np.roll(p, -1, axis=0) - p
    length = np.linalg.norm(vec, axis=1)
    if min(length) < 0.25:
        return
    units = vec / length[:, None]
    longest = 0
    for i, w in enumerate(length):
        if w < 0.91 * longest:
            continue
        total = np.sum(length[np.abs(units @ units[i]) > 0.989]) * 0.12 + w
        if total > longest:
            longest = total
            c, s = units[i]
    a, b = p @ np.array([c, s]), p @ np.array([-s, c])
    u = x * c + z * s
    v = z * c - x * s
    if np.ptp(a) < np.ptp(b):
        a, b, u, v = b, -a, v, -u
    if np.ptp(b) < 3.25:
        return
    hip = np.minimum(u - a.min(), a.max() - u) * 2 / np.ptp(b)
    mono = (v - b.min()) / np.ptp(b)
    gable = np.minimum(mono, 1 - mono) * 2
    return [np.zeros_like(u), np.minimum(hip, gable), gable, mono]


def envelope(inputs, heights, train, ground):
    ref = heights[train]
    if len(ref) < 18:
        return
    base = round(np.median(ground[train]) * 10)
    best = None
    for style, rho in enumerate(inputs):
        if not style:
            wall = round(float(np.median(ref)) * 10) - base
            peak = wall
        else:
            f = rho[train]
            n = len(ref)
            use = np.ones(n, dtype=bool)
            for _ in range(3):
                a = f[use]
                b = ref[use]
                am = a.mean()
                bm = b.mean()
                h = np.sum((a - am) * (b - bm)) / max(0.001, np.sum((a - am) ** 2))
                b0 = bm - am * h
                err = abs(ref - b0 - h * f)
                use = err <= max(0.24, np.quantile(err, 0.85))
            wall = round(b0 * 10) - base
            peak = round((b0 + h) * 10) - base
            if peak - wall < 5 or peak - wall > 42:
                continue
        if wall < 24 or wall > 99 or peak > 125:
            continue
        err = abs(heights - (base + wall + (peak - wall) * rho) * 0.1)
        loss = np.minimum(err[train], 1.1).mean() + 0.035 * bool(style)
        if best is None or loss < best[0]:
            best = (loss, base, wall, peak, style, err)
    return best


def analyse(q, dem, dsm, work, *, edge_test=None):
    key = q['key']
    page = sheet(work / 'sources' / (key + '.json.gz'))
    px, pz = (int(k) * 1200 for k in key.split('_'))
    old = sh.union_all([polygon(r) for r in q['old']])
    forms = [polygon(r) for r in q['new']]
    new = sh.union_all(forms)
    all_ = old.union(new)
    l, t, u, v = all_.bounds
    if min(l, t, 1200 - u, 1200 - v) < 6:
        return "boundary"
    for k, width, flags, p in page['roads']:
        a, b = p[::2], p[1::2]
        if len(a) < 2:
            continue
        if max(a) * 0.05 < l - 5 or min(a) * 0.05 > u + 5 or max(b) * 0.05 < t - 5 or min(b) * 0.05 > v + 5:
            continue
        line = sh.LineString(np.asarray(p).reshape(-1, 2) * 0.05)
        distance = new.distance(line)
        if k <= 8 and distance < width * 0.005 - 0.14:
            return 'road'
        if k in (9, 21) and distance < 0.26:
            return 'drive'
        if k in (10, 11, 12, 13, 14, 17) and distance < 0.13 and not flags & 8:
            if new.buffer(-0.23).intersection(line).length > 1.1:
                return 'walk'
    x, z = math.floor(l) - 4, math.floor(t) - 4
    w, h = math.ceil(u) - x + 4, math.ceil(v) - z + 4
    j, k = dem.index(1756000 + px + x + 0.5, 5919600 - pz - z - 0.5)
    window = rio.windows.Window(k, j, w, h)
    ground = dem.read(1, window=window, masked=True).filled(np.nan)
    top = dsm.read(1, window=window, masked=True).filled(np.nan)
    if (
        top.shape != (h, w)
        or ground.shape != (h, w)
        or not (np.isfinite(top).all() and np.isfinite(ground).all())
        or np.min(top) < -80
        or np.min(ground) < -80
    ):
        return 'data'
    dz, dx = np.indices(top.shape)
    X, Z = dx + x + 0.5, dz + z + 0.5
    # Exclude every fifth cell from the coefficient fit. This check set
    # contributes to site selection and is not a blind validation set.
    control = (dx + 3 * dz) % 5 == 1
    # First use the 2.31 m survey mask to weed out vegetation and
    # low objects. Require the gain to survive a second 2.15 m threshold.
    core = asmask(new.buffer(-0.56), X, Z)
    prior = asmask(old, X, Z)
    inside = asmask(new, X, Z)
    roof = (top - ground) > 2.31
    if not core.any():
        return 'empty'
    if q['old']:
        gained = core & ~asmask(old.buffer(0.32), X, Z)
        lost = asmask(old.buffer(-0.56), X, Z) & ~asmask(new.buffer(0.32), X, Z)
        surround = asmask(new.buffer(1.85), X, Z) & ~asmask(new.buffer(0.68), X, Z)
        frac = lambda mask, value: round(float(value[mask].mean()), 3)
        if frac(core, roof) <= 0.92 or frac(inside, roof) <= 0.76 or frac(surround, ~roof) <= 0.37:
            return 'mask'
        if not 2.65 < round(float(np.median((top - ground)[core])), 2) < 11.8:
            return 'height'
        if gained.sum() >= 5 and frac(gained, roof) <= 0.67:
            return 'gain'
        if lost.sum() >= 5 and frac(lost, ~roof) <= 0.61:
            return 'loss'
        for sample, minimum, ratio in ((control, 3, 1.45), (~control, 12, 1.7)):
            changed = sample & (prior ^ inside)
            a = (changed & (roof != prior)).sum()
            b = (changed & (roof != inside)).sum()
            if a < max(minimum, ratio * b):
                return 'support'
    else:
        # Unanchored additions have no pre-existing footprint to compare.
        # Tighten the surface support and require a clear ground collar.
        ring = asmask(new.buffer(2.10), X, Z) & ~asmask(new.buffer(0.88), X, Z)
        if ((top - ground)[core] > 2.34).mean() < 0.988 or ((top - ground)[inside] > 2.34).mean() < 0.92:
            return 'roof'
        # A separate survey of closely spaced, detached homes requires
        # a measured drop on every side in lieu of a wide open collar.
        collar = ((top - ground)[ring] < 2.34).mean()
        if collar < 0.67 and edge_test is None:
            return 'halo'
        if edge_test is not None and not (0.46 <= collar < 0.67):
            return 'halo'
        if not 2.75 < np.median((top - ground)[core]) < 10.6 or np.ptp(ground[core]) > 1.72:
            return 'floor'
    image = photo(key)
    if image is None:
        return 'imagery'
    v0, u0 = int(z / 0.6), int(x / 0.6)
    i, j = np.mgrid[v0 : int((z + h) / 0.6) + 2, u0 : int((x + w) / 0.6) + 2]
    rgb = image[i, j].astype(float)
    green = (rgb[:, :, 1] > rgb[:, :, 0] * 1.08) & (rgb[:, :, 1] > rgb[:, :, 2] * 1.14)
    U, V = (j - 0.5) * 0.6, (i - 0.5) * 0.6
    addresses = np.asarray(
        [p for p in page['addresses'] if l - 2 < p[0] < u + 2 and t - 2 < p[1] < v + 2]
    ).reshape(-1, 2)
    if not len(addresses) and not all(r[2] != 'yes' for r in q['new']):
        return 'residential'
    ring = asmask(new.buffer(2.19), X, Z) & ~asmask(new.buffer(1.02), X, Z)
    use = (top - ground) > 2.15
    changed = inside ^ prior
    fit = changed & ~control
    test = changed & control
    scores = [int((mask & (prediction != use)).sum()) for mask in [fit, test] for prediction in [prior, inside]]
    a, b, c, d = scores
    if a < max(12, b * 2.45) or c < max(3, d * 1.6) or a + c < max(21, (b + d) * 2.66):
        return 'score'
    if np.mean(~use[ring]) < 0.46:
        return 'halo'
    checks = []
    shapes = []
    probes = []
    for incoming, poly in zip(q['new'], forms):
        fid = -incoming[0]
        _, path, k, tag, shape = incoming
        point = poly.buffer(-0.56)
        outer = asmask(poly, X, Z)
        mask = asmask(point, X, Z)
        if outer.sum() < 36 or mask.sum() < 24:
            return 'size'
        if use[mask].mean() < 0.97 or use[outer].mean() < 0.836:
            return 'full'
        if np.ptp(ground[mask]) > 2.45:
            return 'slope'
        core = asmask(poly.buffer(-0.84), X, Z) & use
        train = ~control[core]
        if train.sum() < 18 or (~train).sum() < 4:
            return 'training'
        basis = ridge(path, X[core], Z[core])
        if not basis:
            return 'narrow'
        solution = envelope(basis, top[core], train, ground[core])
        if not solution:
            return 'fit'
        loss, base, wall, peak, style, error = solution
        if loss > 0.34 or error[~train].mean() > 0.54 or np.quantile(error, 0.88) > 0.83:
            return 'noise'
        if np.quantile(ground[mask], 0.95) > (base + wall - 17) * 0.1:
            return 'grade'
        levels = max(1, round(wall / 30.4))
        if tag and tag.isdecimal() and int(tag) != levels:
            if not 1 <= int(tag) <= 3 or not 23 <= wall / int(tag) <= 37:
                return 'storeys'
            levels = int(tag)
        pixels = asmask(poly.buffer(-0.82), U, V)
        if pixels.sum() < 57 or green[pixels].mean() > 0.042:
            return 'green'
        tones = rgb[pixels]
        value = np.median(tones, axis=0).astype(int)
        mid = float(np.median(np.abs(tones - value)))
        closeness = float((np.mean(np.abs(tones - value), axis=1) < 37).mean())
        if not 45 <= value.mean() <= 241 or mid > 24 or closeness < 0.687:
            return 'tone'
        code = int(value @ [65536, 256, 1])
        units = int(asmask(poly, addresses[:, 0], addresses[:, 1]).sum())
        if k == 'yes' and (not units and len(forms) == 1 or not units and levels == 1):
            return 'no home'
        if k == 'yes' and levels == 1 and poly.area < 68:
            return 'small'
        if levels == 3 and wall < 74:
            return 'low'
        if levels == 1 and wall > 41:
            return 'tall'
        if k == 'apartments' or k == 'flats' or (levels == 3 and units >= 3):
            kind = 3
        elif k in ('terrace', 'houses', 'semidetached_house') or units >= 2:
            kind = 2
        else:
            kind = 1
        row = [fid, path, int(base), int(wall), int(peak), code, kind, levels, style]
        checks.append(
            [
                int(mask.sum()),
                round(float(use[mask].mean()) * 1000),
                round(closeness * 1000),
                int((~train).sum()),
                round(float(error[~train].sum()) * 1000),
                units,
            ]
        )
        shapes.append(row)
        # Retain sparse samples of the spatial check set for ray tests
        # against both the walking triangles and the packed panorama.
        held = np.where(~train)[0]
        idx = held[np.linspace(0, len(held) - 1, min(5, len(held)), dtype=int)]
        probes.append([[int(X[core][i]), int(Z[core][i]), round(float(top[core][i]) * 1000)] for i in idx])
    if len(shapes) > 1:
        if sum(q[-1] for q in checks) < len(shapes) // 2:
            return 'address'
        for n, f in enumerate(shapes):
            for j, other in enumerate(shapes[n + 1 :], n + 1):
                gap = forms[n].distance(forms[j])
                if gap < 0.72 and not (gap < 0.018 and forms[n].intersection(forms[j]).length > 2.6):
                    return 'gap'
                if gap < 0.72 and abs(f[2] - other[2]) > 3:
                    return 'offset'
    for prev in q['old']:
        held = asmask(polygon(prev).buffer(-0.35), X, Z) & ~asmask(new.buffer(0.41), X, Z)
        if held.sum() >= 6 and use[held].mean() > 0.21:
            return 'lost'
    newPix = asmask(new.buffer(-0.64), U, V)
    oldPix = asmask(old.buffer(-0.64), U, V)
    overlap = newPix & oldPix
    if q["old"] and overlap.sum() < 9:
        return 'optical'
    gain = newPix & ~asmask(old.buffer(0.39), U, V)
    if gain.sum() >= 12 and green[gain].mean() > 0.063:
        return 'green gain'
    # Check optical edge contrast on the exterior of the candidate row.
    # Ignore internal party walls and sharply curved return corners.
    hits = 0
    possible = 0
    for p in forms:
        ring = np.array(p.exterior.coords)
        if not p.exterior.is_ccw:
            ring = ring[::-1]
        for a, b in zip(ring, ring[1:]):
            length = np.linalg.norm(b - a)
            if length < 1.1:
                continue
            normal = (b - a)[::-1] * [1, -1] / length
            dots = np.linspace(a, b, 2 + math.ceil(length / 0.68))[1:-1]
            outer = dots + normal * 1.06
            inner = dots - normal * 0.94
            valid = asmask(p, inner[:, 0], inner[:, 1]) & ~asmask(new, outer[:, 0], outer[:, 1])

            def colours(pts):
                pix = np.floor(pts / 0.6).astype(int) + 1
                return image[pix[:, 1], pix[:, 0]].astype(float)

            delta = np.mean(np.abs(colours(inner) - colours(outer)), axis=1)
            hits += int(np.count_nonzero(valid & (delta > 17)))
            possible += int(valid.sum())
    if possible < 14 or hits < possible * 0.47:
        return 'edge'
    if not q['old'] and (possible < 22 or hits < possible * 0.59):
        return 'edge'
    if edge_test is not None:
        assert not q['old'] and len(forms) == 1
        if not edge_test(q, new, top, ground, x, z, image, collar):
            return 'paired'
    q.update(probes=probes, heights=checks, scores=scores, rows=shapes, edge=[hits, possible])
    return None


def scan(work, source, review):
    grid = tiles(source)
    selected = None
    if review:
        with review.open() as file:
            selected = {q[2][0] for q in json.load(file)}
    rows = []
    for path in sorted((work / 'ways').glob('*.json.gz')):
        key = path.name.split('.')[0]
        if key not in grid:
            continue
        for q in candidates(key, work):
            if selected is None or q['new'][0][0] in selected:
                rows.append(q)
    # Repeated IDs, including across sheet edges, must never acquire
    # multiple owners or supersede a different surviving building.
    ids = Counter()
    for path in (work / 'sources').glob('*.json.gz'):
        ids.update(r[0] for r in load(path)['buildings'])
    rows.sort(key=lambda q: (grid[q['key']], q['key']))
    counts = Counter()
    proposals = []
    extra = []
    tile = None
    for q in rows:
        if any(ids[r[0]] != 1 for r in q['old']) or any(-r[0] in ids for r in q['new']):
            counts['duplicate'] += 1
            continue
        name = grid[q['key']]
        if name != tile:
            if tile:
                dem.close()
                dsm.close()
            dem = rio.open(source / 'dem' / name)
            dsm = rio.open(source / 'dsm' / name)
            tile = name
            assert dem.transform == dsm.transform and dem.crs == dsm.crs
        reason = analyse(q, dem, dsm, work)
        if reason:
            counts[reason] += 1
        elif q['old']:
            proposals.append(q)
        else:
            extra.append(q)
    if tile:
        dem.close()
        dsm.close()
    print('screened', len(rows), 'replacements', len(proposals), 'additions', len(extra), counts)
    if selected:
        assert {q['new'][0][0] for q in proposals + extra} == selected, 'Review changed'
    # Unrelated new homes must not intersect another accepted group.
    approved = defaultdict(list)
    for q in proposals + extra:
        poly = sh.union_all([polygon(r) for r in q['new']])
        if not q['old']:
            assert all(poly.distance(other) > 0.72 for other in approved[q['key']])
        approved[q['key']].append(poly)
    for name, items in [('proposals', proposals), ('open-proposals', extra)]:
        with (work / (name + '.json')).open('w') as file:
            json.dump(items, file)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('work', type=Path)
    cli.add_argument('survey', type=Path)
    cli.add_argument('ways', type=Path)
    cli.add_argument('--review', type=Path, help='Recheck only the cited way groups')
    args = cli.parse_args()
    if not (args.work / 'ways').exists():
        bucket(args.work, args.ways)
    scan(args.work, args.survey, args.review)
