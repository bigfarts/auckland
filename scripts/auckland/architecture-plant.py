"""Recover penetrations and roof plant from the source survey.

    python -B scripts/auckland/architecture-plant.py /path/to/survey/cache --cell=-1,2
    python -B scripts/auckland/architecture-plant.py /path/to/survey/cache

Run after architecture-roofs.py and the aerial page export. Preserve every
roof plane. The optional 'plant' key in the same compressed page holds a
quarter-degree plan angle followed by [x, z, width, depth, rise] groups in
decimetres. Rise=0 denotes a translucent roof sheet detected optically.
Positive rises are measured relative to the local roof, so the installation
can also follow a fitted or newly surveyed pitch.
"""
import argparse
import base64
import gzip
import json
import math
from pathlib import Path
import struct
import time

import cv2
import numpy as np
from common import pack, store, tag, SPAN
from sample import layer, catalog


DATA = Path(__file__).resolve().parents[2] / 'Auckland-data'
PAD = 80
STEP = math.pi / 720
PUBLIC = (3, 4, 5, 6, 7, 8, 10)
# Avoid interpreting the edges of the larger car park roofs as air handling.
OPEN = (4679111, 4679331)
SQUARE = np.ones((3, 3), np.uint8)
CORE = np.ones((5, 5), np.uint8)
CONTEXT = np.ones((13, 13), np.uint8)


def read(path):
    return base64.b64decode(path.read_bytes().split(b'"')[3])


def buildings(key):
    raw = gzip.decompress(read(DATA / 'sheets' / (tag(key) + '.js')))
    count = struct.unpack_from('<I', raw, 16)[0]
    return json.loads(raw[-count:])['b']


def plan(ring):
    return np.asarray(ring, np.float32).reshape(-1, 2) * .1


def bearing(points):
    d = np.diff(points, axis=0, append=points[:1])
    direction = np.arctan2(d[:, 1], d[:, 0])
    weights = np.hypot(d[:, 0], d[:, 1]) ** 1.35
    a = np.angle(np.sum(weights * np.exp(4j * direction))) * .25
    return round(float(a) / STEP)


def components(mask):
    n, labels, stats, centre = cv2.connectedComponentsWithStats(mask.view(np.uint8))
    return labels, stats[1:], centre[1:]


def field(root, key):
    # Read only the lidar windows that overlap the page and its apron.
    # This is sample.gather's ground+surface construction. The orthophoto
    # can be shared with the display pass instead of decoding the raw
    # colour tiles a second time.
    i, j = key
    x, z, size = i * SPAN - PAD, j * SPAN - PAD, SPAN + 2*PAD
    index = catalog(root)
    sources = {p for u in range(i-1, i+2) for v in range(j-1, j+2)
               for p in index[u, v] if p[0].startswith('part')}
    heights = np.zeros((size, size), np.float32)
    terrain = np.zeros((size//2, size//2), np.float32)
    for typ, name, left, top, width, depth in sorted(sources):
        a, b = max(left, x), max(top, z)
        m, n = min(left+width, x+size), min(top+depth, z+size)
        if m <= a or n <= b:
            continue
        data = layer(root / 'heights' / (name + '-' + typ[-1] + '.npz'))
        if data is None:
            raise FileNotFoundError(name)
        _, dem, dsm, ty, tx, tv = data
        u, v = a-left, b-top
        q, r = m-left, n-top
        base = dem[v//2:r//2, u//2:q//2]
        patch = terrain[(b-z)//2:(n-z)//2, (a-x)//2:(m-x)//2]
        np.copyto(patch, base, where=base != -32768, casting='unsafe')
        h = dsm[v:r, u:q].astype(np.float32)**2 / 128
        if len(tx):
            mask = (tx >= u) & (tx < q) & (ty >= v) & (ty < r)
            h[ty[mask]-v, tx[mask]-u] = tv[mask]*.1
        target = heights[b-z:n-z, a-x:m-x]
        np.maximum(target, h, out=target)
    terrain *= .02
    surface = heights + cv2.resize(terrain, heights.shape[::-1])
    filename = tag(key) + '.js'
    path = DATA / 'detail' / filename
    if not path.exists():
        path = DATA / 'ortho' / filename
    raw = cv2.imdecode(np.frombuffer(read(path), np.uint8), cv2.IMREAD_COLOR)
    image = cv2.cvtColor(raw, cv2.COLOR_BGR2GRAY)
    b, g, r = cv2.split(cv2.resize(raw[1:-1, 1:-1], (SPAN, SPAN)))
    green = ((g > r*1.094) & (g > b*1.171)).view(np.uint8)
    tree = cv2.copyMakeBorder(green, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT)
    tree |= (heights < 1.83).view(np.uint8)
    return surface, tree, image


def install(root, key, rows):
    valid = [r for r in rows if (r[6] in PUBLIC or r[6] in (1, 2)) and r[3] >= 23 and len(r[1]) >= 6]
    if not valid:
        return {}
    surface, tree, aerial = field(root, key)
    result = domestic(valid, surface, tree)
    for r in valid:
        if r[6] not in PUBLIC or r[6] == 10 or r[0] in OPEN:
            continue
        points = plan(r[1])
        area = cv2.contourArea(points)
        if area < 114 or area > 270000:
            continue
        items = nonresidential(r, points, surface, tree, aerial, area)
        if items:
            result[r[0]] = items
    return result


def domestic(rows, surface, tree):
    # Isolated returns standing above the roof on *both* axes. A straight
    # ridge tends to have a very low or zero prominence on one of them.
    owner = np.zeros_like(surface, np.int32)
    for k, r in enumerate(rows):
        if r[6] not in (1, 2) or not r[8] or r[3] >= 124:
            continue
        path = np.rint(plan(r[1]) + PAD - .5).astype(np.int32)
        cv2.fillPoly(owner, [path], k + 1)
    result = {}
    if not np.any(owner):
        return result
    owner_f = owner.astype(np.float32)
    interior = (cv2.erode(owner_f, CORE) == cv2.dilate(owner_f, CORE))
    present = (owner > 0) & interior & (tree == 0)
    # Avoid mixing an exterior tree peak into the centre of a thin wing.
    floor = cv2.morphologyEx(surface, cv2.MORPH_OPEN, SQUARE)
    gap = surface - floor
    val = present & (gap > .61) & (gap < 3.46)
    if not np.any(val):
        return result
    local = cv2.dilate(gap, CORE)
    yy, xx = np.nonzero(val & (gap == local))
    candidates = {}
    for y, x in zip(yy, xx):
        if min(x, y) < 3 or y >= surface.shape[0] - 3 or x >= surface.shape[1] - 3:
            continue
        k = owner[y, x] - 1
        r = rows[k]
        patch = surface[y-2:y+3, x-2:x+3]
        center = patch[2, 2]
        height = center - r[2] * .1
        if not r[3] * .1 + .71 < height < r[4] * .1 + 2.64:
            continue
        # Require a local summit with an independent shoulder on every side.
        ring = np.concatenate([patch[0], patch[-1], patch[1:-1, 0], patch[1:-1, -1]])
        shoulder = np.partition(ring, 13)[13]
        rise = float(center - shoulder)
        if rise < .56 or rise > 2.77 or shoulder - np.min(ring) > 3.08:
            continue
        cap = patch[1:4, 1:4]
        strong = cap > shoulder + .36
        count = np.count_nonzero(strong)
        if count > 5:
            continue
        # Retain one strong candidate per small dwelling. A roof aerial or
        # narrow flue can legitimately occupy only one metre cell.
        val = min(rise, 1.69) + .12 * min(3, count)
        if k in candidates and val <= candidates[k][0]:
            continue
        dz, dx = np.nonzero(strong)
        u = round((float(x) - PAD + dx.mean() - .5) * 10)
        v = round((float(y) - PAD + dz.mean() - .5) * 10)
        h = round(min(2.33, rise + .26) * 10)
        candidates[k] = val, u, v, h
    for k, (_, u, v, h) in candidates.items():
        r = rows[k]
        result[r[0]] = [bearing(plan(r[1])), u, v, 9, 7, h]
    return result


def daylight(image, usable, skip, scale):
    # Translucent panels have high local contrast across the run, but are
    # often flush with the iron and invisible in the elevation scan. A
    # single bright patch can be glare. Require a repeating row of lights.
    if min(image.shape) < 12:
        return []
    if scale > 1:
        valid = image.shape[::-1]
        usable = cv2.resize(usable.view(np.uint8), valid, interpolation=cv2.INTER_NEAREST) > 0
        skip = cv2.resize(skip.view(np.uint8), valid, interpolation=cv2.INTER_NEAREST) > 0
    n = 6*scale + 1
    q = image.astype(np.float32)
    gx = q - cv2.morphologyEx(q, cv2.MORPH_OPEN, np.ones((1, n), np.uint8))
    gz = q - cv2.morphologyEx(q, cv2.MORPH_OPEN, np.ones((n, 1), np.uint8))
    mask = (np.maximum(gx, gz) >= 28) & (q > 164) & usable & ~skip
    _, stats, centres = components(mask)
    candidates = []
    for (x, z, w, d, area), (cx, cz) in zip(stats, centres):
        if min(w, d) > 3*scale or max(w, d) > 23*scale or area < scale*scale*1.25 or area < w*d*.54:
            continue
        if not np.all(usable[z:z+d, x:x+w]) or np.any(skip[z:z+d, x:x+w]):
            continue
        if scale > 1 and min(w, d) == 1:
            continue
        candidates.append((cx/scale, cz/scale, w/scale, d/scale))
    if not 3 <= len(candidates) <= 1100:
        return []
    p = np.array(candidates, np.float32)
    # Common extents, setbacks and row pitch are more reliable than a
    # brightness threshold on their own. Do not extend a row beyond the
    # actual supported panels.
    take = set()
    for i, (x, z, w, d) in enumerate(p):
        q = np.abs(p - p[i])
        nearby = (q[:, 2] <= 1.6) & (q[:, 3] <= 1.6)
        for a, b in [(0, 1), (1, 0)]:
            along = np.nonzero(nearby & (q[:, b] < 1.06) & (q[:, a] >= 2.69) & (q[:, a] < 15))[0]
            if along.size < 2:
                continue
            for k in along:
                pitch = q[k, a]
                good = np.abs(q[along, a] - pitch) < .96
                if np.count_nonzero(good) > 1:
                    take.add(i)
                    take.update(along[good])
                    break
    return [(*candidates[i], 0) for i in sorted(take)]


def nonresidential(r, points, surface, tree, aerial, area):
    # Consider rectangular, elevated returns in the orientation of this
    # building. Sampling in that frame resolves runs of adjacent cabinets.
    theta = bearing(points)
    c, s = math.cos(theta*STEP), math.sin(theta*STEP)
    axes = np.array([[c, -s], [s, c]])
    local = points @ axes
    origin = np.floor(np.min(local, axis=0)) - 4
    size = np.ceil(np.max(local, axis=0) - origin).astype(int) + 5
    width, depth = map(int, size)
    if max(size) > 1300 or min(size) < 12 or width*depth > 600000:
        return None
    xy = lambda p: np.rint(p @ axes - origin).astype(np.int32)
    source = origin @ axes.T
    def scan(im, scale=1, offset=PAD-.5, mode=cv2.INTER_LINEAR):
        t = np.column_stack([axes * scale, source * scale + offset])
        return cv2.warpAffine(im, t, (width, depth), flags=mode | cv2.WARP_INVERSE_MAP)
    y = scan(surface) - r[2] * .1
    tier = np.full_like(y, r[3]*.1)
    mask = np.zeros(y.shape, np.uint8)
    cv2.fillPoly(mask, [xy(points)], 1)
    if len(r) > 10:
        for hole in r[11]:
            cv2.fillPoly(mask, [xy(plan(hole))], 0)
        for h, ring in r[10]:
            cv2.fillPoly(tier, [xy(plan(ring))], h*.1)
    inside = (cv2.erode(mask, CORE) != 0) & (scan(tree, mode=cv2.INTER_NEAREST) == 0)
    inside &= cv2.erode(tier, CORE) == cv2.dilate(tier, CORE)
    if not np.any(inside):
        return None
    # Opening suppresses objects narrower than the context but preserves
    # the broad pitch. Check the shoulder against the measured perimeter
    # separately so the ridges of a pitched roof are not counted as plant.
    base = cv2.morphologyEx(y, cv2.MORPH_OPEN, CONTEXT)
    relief = y - base
    delta = cv2.morphologyEx(y, cv2.MORPH_TOPHAT, CORE)
    valid = inside & (relief > .69) & (y > tier - 2.6)
    labels, stats, _ = components(valid)
    # Rooftop parking stalls produce many 1–2 m high clusters on a broad,
    # dark, level deck. Screen for car-sized peaks locally so the equipment
    # on a higher wing of the same building remains available.
    apron = None
    if area > 3200 and len(stats) > 5 and r[6] in (3, 4, 5, 7):
        rate = (aerial.shape[0]-2)/SPAN
        apron = scan(aerial, rate, .5)
    found = []
    skip = np.zeros_like(inside)
    for k, (x, z, w, d, count) in enumerate(stats):
        if min(w, d) < 2 or max(w, d) > 28 or count < 4 or count < .493*w*d:
            continue
        region = np.s_[z:z+d, x:x+w]
        if not np.all(inside[region]):
            continue
        edge = y[z-2:z+d+2, x-2:x+w+2]
        points = y[region][labels[region] == k + 1]
        rim = np.concatenate([edge[0], edge[-1], edge[1:-1, 0], edge[1:-1, -1]])
        median = np.partition(rim, len(rim)//2)[len(rim)//2]
        high = np.partition(points, count*2//3)[count*2//3]
        rise = float(high - median)
        if min(w, d) > 10 or max(w, d) > 24 or rise < .79 or rise > 5.14:
            continue
        if r[8] and high <= r[4]*.1 + .17 and count > 17:
            continue
        if max(w, d) > 9 and rise < 1.18:
            continue
        cross = min(high - np.median(edge[[0, -1]]), high - np.median(edge[:, [0, -1]]))
        if cross < .48 or np.mean(rim > high - .42) > .35:
            continue
        if max(w, d) > min(w, d) * 5.5 and np.mean(delta[region]) < .721:
            continue
        if np.percentile(points, 90) - np.percentile(points, 20) > max(1.47, rise*.76):
            continue
        if apron is not None and count < 36 and rise < 2.35 and max(w, d) <= 8:
            surround = apron[z-2:z+d+2, x-2:x+w+2]
            surround = np.concatenate([surround[0], surround[-1],
                                       surround[1:-1, 0], surround[1:-1, -1]])
            if np.max(rim) - np.min(rim) < 3.14 and 12 < surround.mean() < 149:
                continue
        dx = float(w) - (.28 if count >= w*d*.8 else .63)
        dz = float(d) - (.28 if count >= w*d*.8 else .63)
        found.append((x+(w-1)*.5, z+(d-1)*.5, dx, dz, rise))
        skip[z-1:z+d+1, x-1:x+w+1] = True
    if r[6] in (4, 5, 6, 7) and area > 245:
        rate = (aerial.shape[0]-2)/SPAN
        scale = 2 if rate > 1 else 1
        t = np.column_stack([axes*rate/scale, source*rate + .5])
        image = cv2.warpAffine(aerial, t, (width*scale, depth*scale),
                               flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        found.extend(daylight(image, inside, skip, scale))
    if not found:
        return None
    out = [theta]
    for u, v, w, d, h in found[:192]:
        x, z = (np.array([u, v]) + origin) @ axes.T
        out.extend((round(x*10), round(z*10), round(w*10), round(d*10), round(h*10)))
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--out', type=Path, default=DATA / 'roofs')
    parser.add_argument('--cell', type=lambda s: tuple(map(int, s.split(','))), action='append')
    parser.add_argument('--dry', action='store_true')
    args = parser.parse_args()
    if args.out.resolve() == (DATA / 'sheets').resolve():
        parser.error('Keep roof data separate from the original sheets.')
    keys = args.cell or [tuple(map(int, p.stem.split('_'))) for p in (DATA / 'sheets').glob('*.js')]
    keys.sort(key=lambda k: (((k[0] // 4) * 4 + 2) ** 2 + (((k[1] + 22) // 6) * 6 - 19) ** 2,
                             k[1], k[0]))
    started = time.monotonic()
    houses = plant = glazing = records = size = 0
    cv2.setNumThreads(1)
    for i, key in enumerate(keys, 1):
        name = tag(key) + '.js'
        path = DATA / 'roofs' / name
        current = json.loads(gzip.decompress(read(path)))
        current.pop('plant', None)
        rows = buildings(key)
        items = install(args.root, key, rows)
        if items:
            current['plant'] = items
            types = {r[0]: r[6] for r in rows}
            for fid, a in items.items():
                if types[fid] in (1, 2):
                    houses += 1
                    continue
                records += 1
                for rise in a[5::5]:
                    if rise:
                        plant += 1
                    else:
                        glazing += 1
        payload = base64.b64encode(gzip.compress(pack(current), compresslevel=7, mtime=0))
        raw = b'globalThis.loadAuckland("' + tag(key).encode() + b'","' + payload + b'");\n'
        size += len(raw) - path.stat().st_size
        if not args.dry:
            store(raw, args.out / name)
        if i <= 5 or i % 100 == 0 or i == len(keys):
            print(f'{i}/{len(keys)} in {time.monotonic()-started:.2f}s, {houses:,} house peaks, '
                  f'{plant:,} plant and {glazing:,} skylights on {records:,} commercial roofs, '
                  f'{size/1e6:.3f} MB growth', flush=True)


if __name__ == '__main__':
    main()
