"""Identify verified obsolete shells without rewriting survey or outlook pages.

Run from the project root with the same local surface cache as sample.py.
  python scripts/auckland/architecture-clearance.py CACHE /tmp/clearance.json
  node scripts/auckland/architecture-clearance.mjs /tmp/clearance.json --write

A road intersection alone cannot disqualify a building. An empty LiDAR
patch alone cannot disqualify one either. The positive-ID check requires a
fallback shell with no colour, heights or title evidence, a near-bare
surface and valid surrounding observations. It must also intersect a
crossing or be an older footprint with confirmed open grass. The
negative-ID check only considers automatically inferred footprints. It
requires a rough domed surface extending beyond the putative wall and
matching vegetation in the orthophoto. All selected sites are reviewed.
"""
from argparse import ArgumentParser
from base64 import b64decode
from gzip import decompress
from hashlib import sha256
import json
import math
from pathlib import Path
import struct

import cv2
import numpy as np
import shapely as geo

from sample import gather

cv2.setNumThreads(1)
PAGES = Path('Auckland-data')
# Uncertain sites retained on visual inspection (canopies, construction,
# shadow or a bright new roof). Never treat these as confirmed removals.
KEEP = {
    -176267069298, -174290141571, 2633827, 3657558, 3657588, 3658272,
    3658288, 3675098, 3675120, 3699488, 3699490, 3711517, 3736141, 3755350,
    3824044, 3843899, 3958904, 3966406, 3975989, 3980083, 3992075, 4010163,
    4046910, 4157760, 4183374, 4231594, 4231596
}
# Independent manually inspected street and terrace omissions in align.py.
# Include their obsolete distant shapes if present in an older AKV2 page.
ALIGNED = {-165261212226: (1, 2), 3657979: (-8, -6),
           3657533: (-7, -6), 3720967: (-7, -6), -32347239: (6, -1)}
# The surveyed row of four trees outside Waitakere Central Library is
# already in vegetation-civic.js. Do not introduce a fifth inferred trunk.
CIVIC = {-155258544382: (-9, 1)}
# Mainline bridge returns that matched rail alignments, heights and
# imagery. The envelope generator checks the corresponding track grades.
decks = json.loads(Path(__file__).with_name('architecture-rail-decks.json').read_text())
existing = json.loads(Path('src/auckland/structures.json').read_text())['omit']
CIVIC.update({int(k): v[:2] for k, v in decks.items() if int(k) not in existing})
# Terrain and aerial checks of the footprint pairs are documented in
# architecture-renewal.mjs. This includes three sheds on the same
# redeveloped plots whose old footprints cover the current drives.
ROWS = {4094863: (9, 5), 3758774: (-6, 3), 3758360: (-6, 3),
        3976869: (7, 3), 3976873: (7, 3), 4053392: (13, 11),
        3823116: (-1, -6), 3823114: (-1, -6), 3823115: (-1, -6),
        3992150: (-4, 3), 3859918: (-1, -16), 3873878: (-6, -24)}
REVIEW = 'df048e3e001fbc367676fd9eb0cdeeaa457c1fa2642435cdec3048d6e6dc1967'

# Acquisition cohorts of visually reviewed bare plots. Source: Toitū Te Whenua
# LINZ NZ Building Outlines, capture_source_to (UTC year) and capture_source_name.
# These are 7.5 cm Auckland Urban 2017 and Rural 2020/2022 outlines, unmodified
# since 2024, older than both the surface observations and the 2024–25 imagery.
# Snapshot the IDs rather than consulting a mutable remote service on each bake.
COHORTS = json.loads(Path(__file__).with_name('architecture-plots.json').read_text())
PLOTS = {ident for year, group in COHORTS.items() if int(year) < 2023 for ident in group}


def interior(shape, points, width):
    mask = np.zeros(shape, np.uint8)
    cv2.fillPoly(mask, [np.int32(np.round(points - .5))], 1)
    return cv2.erode(mask, np.ones((width, width), np.uint8)) > 0


def vacant(record, aerial, surface):
    """Confirm a dated, otherwise unmeasured shell is now open turf.

    Compare only interior samples. Both measurements must independently
    agree and a nearby return above head height must rule out missing data.
    """
    path = np.asarray(record[1]).reshape(-1, 2) * .1
    if record[3:9] not in ([32, 50, 0, 1, 1, 1], [30, 30, 0, 9, 1, 0]) or any(record[9:]):
        return False
    # One long former shelter straddles the northern image boundary.
    # In BA31_1000_2024 and BA31_1000_2124 the only raised returns here
    # are tree crowns at the hedge. Retain those trees and the house
    # west of the hedge. Do not extrapolate the partial image.
    if record[0] == 2690953:
        if record[1:] != [[3074, -136, 3208, -141, 3222, 239, 3088, 244],
                          185, 32, 50, 0, 1, 1, 1]:
            return False
        patch = surface[60:110, 380:410]
        inside = patch[interior(patch.shape, path - [300, -20], 3)]
        return (len(inside) == 460 and np.percentile(inside, 80) < .08
                and np.percentile(inside, 95) > 5 and inside.max() > 9)
    area = cv2.contourArea(path.astype(np.float32))
    if not 37 <= area <= 320 or path.min() < 1 or path.max() > 1199:
        return False
    if aerial.shape[:2] != (2002, 2002):
        return False

    # The 60 cm aerial has a one-texel apron. Erode by 1.2 m so nearby
    # grass cannot be mistaken for a green roof through edge filtering.
    a, b = np.floor(path.min(0) / .6).astype(int) - 1
    c, d = np.ceil(path.max(0) / .6).astype(int) + 1
    patch = aerial[b+1:d+1, a+1:c+1]
    core = interior(patch.shape[:2], path / .6 - [a, b], 5)
    if core.sum() < 24:
        return False
    blue, green, red = patch[core].astype(float).T + 1
    turf = (green > blue * 1.22) & (green > red * .963) & (green > 62) & (green < 204)
    grass = ((green > blue * 1.26) & (green > red * .993) & (green > 77)
             & (green < 186) & (green - blue > 20))
    grey = (abs(green-blue) < 8) & (abs(green-red) < 8)
    if turf.mean() <= .67 or grass.mean() <= .303 or grey.mean() > .065 or green.std() >= 22:
        return False

    # One-metre surface minus ground has an 80 m apron. Permit low grass,
    # changes in grade and survey noise, but no room for even a low shed.
    a, b = np.floor(path.min(0)).astype(int) - 10
    c, d = np.ceil(path.max(0)).astype(int) + 10
    local = surface[b+80:d+80, a+80:c+80]
    heights = local[interior(local.shape, path - [a, b], 3)]
    return (len(heights) >= 14 and np.percentile(heights, 90) <= .41
            and heights.max() < .72 and np.sum(local > 2.3) >= 14)


def objects(file):
    data = decompress(b64decode(file.read_bytes().split(b'"')[3]))
    return json.loads(data[-struct.unpack_from('<I', data, 16)[0]:])


def candidates(rows, omit):
    buildings = []
    for r in rows['b']:
        ident, xy, base, wall, peak, rgb, k, n, form = r[:9]
        if ident in omit or ident in KEEP or any(r[9:]):
            continue
        if ident < -100_000_000_000:
            if k != 1 or not 46 <= peak < 297:
                continue
        elif ident <= 0 or rgb or (k, wall, peak, n, form) not in (
                (1, 32, 50, 1, 1), (9, 30, 30, 1, 0)):
            continue
        path = np.asarray(xy).reshape(-1, 2) * .1
        shape = geo.Polygon(path)
        if not shape.is_valid:
            shape = shape.buffer(0)
        area = int(shape.area)
        if 4 <= area <= (180 if ident < 0 else 79 if k == 9 else 880):
            buildings.append((ident, path, shape, area, k, rgb))
    if not buildings:
        return
    links = [r for r in rows['r'] if r[1] in (1, 2, 3, 4, 5, 6, 7, 11, 12)
             and not r[4] & 6 and len(r[-1]) > 2]
    lines = [geo.LineString(np.reshape(r[-1], (-1, 2)) * .05) for r in links]
    index = geo.STRtree(lines)
    for ident, path, shape, area, k, rgb in buildings:
        red, green, blue = rgb >> 16, rgb >> 8 & 255, rgb & 255
        priority = (0, 0, 0, 0)
        road, length = 0, 0
        for i in index.query(shape, predicate='dwithin', distance=13):
            kind = links[i][1]
            overlap = links[i][2] * .005 - shape.distance(lines[i])
            if overlap < .087:
                continue
            crossing = round(shape.intersection(lines[i]).length, 2)
            rank = (3 if kind <= 7 else 2, overlap, crossing, -kind)
            if rank > priority:
                priority = rank
                road, length = kind, crossing
        if ident < 0:
            if (green > blue * 1.102 and green > red * .877
                    or priority[0] == 3 or length > 1):
                yield ident, path, shape.centroid.coords[0], 0
        elif road in (11, 12):
            if length >= max(3.4, math.sqrt(area) * .5) and (
                    road == 11 or k == 9 or length >= 8):
                yield ident, path, None, road
        elif road and priority[1] > 1.31 and (length > 1.48 or priority[1] > 2.69):
            yield ident, path, None, road


def mask_inside(path, size):
    mask = np.zeros(size, np.uint8)
    cv2.fillPoly(mask, [np.int32(np.round(path - .5))], 1)
    inner = cv2.erode(mask, np.ones((3, 3), np.uint8))
    return mask, inner > 0 if inner.any() else mask > 0


def crown(height, ground, s, core, mask, light, wood, bronze, steel, tex, xy):
    # A tree typically continues over the nominal square edge of an
    # inferred roof. A house stops there and has a much smoother plane.
    y = s[core]
    median = np.median(y)
    ring = (cv2.dilate(mask, np.ones((5, 5), np.uint8)) > 0) & (mask == 0)
    spread = np.mean(((s > median - 1.34) & (height > 1.937))[ring])
    if (spread <= .277 or light >= 178 or tex < 4.07 or
            steel >= .185 or (bronze < .9 and wood < .358)):
        return
    grad_x = cv2.Sobel(s, cv2.CV_32F, 1, 0) * .125
    grad_z = cv2.Sobel(s, cv2.CV_32F, 0, 1) * .125
    laplacian = abs(cv2.Laplacian(s, cv2.CV_32F))[core]
    z, x = np.where(core)
    x, z = x - x.mean(), z - z.mean()
    a = np.stack([np.ones(len(x)), x, z, x*x, z*z, x*z], 1)
    plane = a[:, :3]
    curve = np.linalg.lstsq(a, y, rcond=None)[0]
    dome = min(-curve[3], -curve[4])
    rough = np.std(y - plane @ np.linalg.lstsq(plane, y, rcond=None)[0])
    fall = -np.sum(x * grad_x[core] + z * grad_z[core]) / np.sum(x*x + z*z)
    if (fall <= .018 or np.mean(laplacian < .178) >= .435 or laplacian.mean() <= .506
            or dome <= -.032 or rough <= .238 or bronze <= .328):
        return
    # Reject abrupt vertical steps around most of the perimeter.
    h, w = s.shape
    angles = np.arange(8) * (math.pi / 4)
    rays = np.arange(1, 8)[:, None]
    u = np.rint(w * .5 - .5 + rays * np.cos(angles)).astype(int)
    v = np.rint(h * .5 - .5 + rays * np.sin(angles)).astype(int)
    if np.count_nonzero(np.max(-np.diff(s[v, u], axis=0), axis=0) > 4) > 4:
        return
    # Estimate the stem from a compact elevated crown. Measure the first
    # sustained height drop on each radial profile to avoid joining it to
    # neighbouring structures or a continuous street canopy.
    centre = np.array(xy)
    z, x = np.indices(s.shape, dtype=float)
    x += .5
    z += .5
    threshold = np.percentile(y, 90)
    radius = np.clip(math.sqrt(np.sum(mask) / math.pi) * 1.34, 3.3, 9.6)
    support = (height > 2.0) & (s > median - 1.1)
    weight = support * np.exp(-((x-xy[0])**2 + (z-xy[1])**2)/(radius**2))
    centre += np.clip(np.array([np.average(x, weights=weight),
                                np.average(z, weights=weight)]) - centre, -1.65, 1.65)
    angles = np.arange(48) * (math.pi / 24)
    steps = np.arange(1, 12, .5)[:, None]
    u = np.clip((centre[0] + steps * np.cos(angles)).astype(int), 0, w-1)
    v = np.clip((centre[1] + steps * np.sin(angles)).astype(int), 0, h-1)
    clear = (height[v, u] < 1.8) | (s[v, u] < threshold - 3.1)
    lost = clear[:-1] & clear[1:]
    width = np.where(np.any(lost, axis=0), np.argmax(lost, axis=0)*.5 + 1, radius*1.37)
    radii = [np.median(width[abs(axis(angles)) > .79]) for axis in (np.cos, np.sin)]
    floor = float(ground[int(centre[1]), int(centre[0])])
    return [*centre, np.percentile(y, 99) - floor, *np.clip(radii, 2, 11), floor]

def verify(ident, road, xy, i, j, bounds, path, res, scene, height, ground):
    a, b, c, d = bounds
    if scene.size == 0 or min(a, b) < 0 or max(c, d) > 1200:
        return
    # One-metre cells are centred on half metres. At ties put the exact
    # wall on the outside of the core used for the height check.
    mask, core = mask_inside(path - [a, b] - .001, height.shape)
    if core.sum() < 3 or np.mean(ground[core] > -2.145) < .995:
        return
    if ident > 0 and (np.max(height[core]) > 1.27 or np.sum(height > 2) < 4):
        return
    pixels = path / res - np.round(np.array([a, b]) / res)
    _, interior = mask_inside(pixels, scene.shape[:2])
    if not interior.any():
        return
    blue, green, red = cv2.split(scene.astype('float32') + 1)
    grey = red*.28 + green*.54 + blue*.18
    wood = np.mean(((green > blue*1.211) & (green > red*.929) & (green > 46))[interior])
    steel = np.mean(((abs(red-blue) < 9) & (abs(green-blue) < 7))[interior])
    light = np.median(grey[interior])
    if ident > 0:
        if light < 78:
            return
        if road in (11, 12) and (light > 185 or np.percentile(grey[interior], 92) > 233
                or (road == 12 and steel <= .245 and wood <= .341)):
            return
        return [ident, i, j]
    bronze = np.mean(((green > blue*1.156) & (green > red*.859) & (green > 63))[interior])
    texture = np.mean(abs(grey - cv2.GaussianBlur(grey, (5, 5), .84))[interior])
    size = crown(height, ground, height + ground, core, mask, light, wood,
                 bronze, steel, texture, np.array(xy) - [a, b])
    if size:
        size[0] += i*1200 + a
        size[1] += j*1200 + b
        return [ident, i, j, [round(float(v), 2) for v in size]]


def scan(root):
    omitted = set(json.loads(Path('src/auckland/structures.json').read_text())['omit'])
    omitted.discard(-165261212226)
    omitted.update(CIVIC)
    omitted.update(ROWS)
    pages = [tuple(map(int, f.stem.split('_'))) for f in (PAGES/'sheets').glob('*.js')]
    found = []
    for pos, (i, j) in enumerate(sorted(pages, key=lambda q: (q[0]//4, q[1]//6, *q))):
        if pos % 500 == 0:
            print(f'{pos}/{len(pages)} sheets, {len(found)} matches', flush=True)
        name = f'{i}_{j}.js'
        data = objects(PAGES/'sheets'/name)
        plots = [r for r in data['b'] if r[0] in PLOTS and r[0] not in omitted and r[0] not in KEEP]
        items = list(candidates(data, omitted | PLOTS))
        image = PAGES/'detail'/name
        if not image.is_file():
            image = PAGES/'ortho'/name
        if (not items and not plots) or not image.is_file():
            continue
        aerial = cv2.imdecode(np.frombuffer(b64decode(image.read_bytes().split(b'"')[3]),
                                             np.uint8), cv2.IMREAD_COLOR)
        res = 1200 / (aerial.shape[0]-2)
        terrain, surface, _ = gather(root, (i, j))
        for record in plots:
            if vacant(record, aerial, surface):
                found.append([record[0], i, j])
        if not items:
            continue
        datum = cv2.resize(terrain, surface.shape[::-1])
        for ident, path, xy, road in items:
            a, b = np.floor(path.min(0)-8).astype(int)
            c, d = np.ceil(path.max(0)+8).astype(int)
            if min(a, b) < 0 or max(c, d) > 1200 or (c-a)*(d-b) > 63000:
                continue
            crop = np.s_[b+80:d+80, a+80:c+80]
            photo = aerial[round(b/res)+1:round(d/res)+1,
                           round(a/res)+1:round(c/res)+1]
            q = verify(ident, road, xy, i, j, (a, b, c, d), path, res,
                       photo, surface[crop], datum[crop])
            if q:
                found.append(q)
    return found


def save(rows, path):
    assert any(r[0] == -165261212226 and len(r) == 4 for r in rows)
    for ident, site in {**ALIGNED, **CIVIC, **ROWS}.items():
        if not any(r[0] == ident for r in rows):
            rows.append([ident, *site])
    rows.sort()
    ids = [r[0] for r in rows]
    assert len(set(ids)) == len(ids)
    digest = sha256(json.dumps(ids).encode()).hexdigest()
    print(len(rows), 'omissions including', sum(len(r) == 4 for r in rows), 'trees', digest)
    path.write_text(json.dumps(rows, separators=(',', ':')) + '\n')
    if digest != REVIEW:
        raise SystemExit('Survey selection changed. Review the candidate list before updating its digest.')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    save(scan(args.cache), args.out)
