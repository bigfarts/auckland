"""Find driveways with an unobstructed, apparently paved apron and roof behind it.
Use the same interleaved 60 cm RGB and full 1 m surface and ground grids as
replacement_sites.py. Each sample is a location, not an independent pixel.
"""

from pathlib import Path
from replacement_sites import tiles, photo
import rasterio as rio
from collections import Counter
import json, math, time
import numpy as np
from argparse import ArgumentParser
import shapely as sh

D = np.array([0.47, 0.98, 1.49, 2.0, 2.51, 3.02, 3.53, 4.04, 4.55, 5.06, 5.57])
T = np.arange(-9, 10) * 0.443
INNER = np.array([-0.65, -1.21, -1.77, -2.33, -2.89, -3.45, -4.01, -4.57, -5.13, -5.69, -6.25])


def field(rows, old=False, roof=False):
    start = []
    axis = []
    along = []
    for q in rows:
        if old and q['old']:
            x, z, nx, nz = q['old'][:4]
            dx, dz = nx, nz
        else:
            x, z, nx, nz = q['gx'], q['gz'], q['nx'], q['nz']
            dx, dz = q['dx'], q['dz']
        start.append([x, z])
        axis.append([nz, -nx])
        along.append([nx, nz] if roof else [dx, dz])
    v = INNER if roof else D
    return (
        np.array(start)[:, None, None, :]
        + np.array(axis)[:, None, None, :] * T[None, None, :, None]
        + np.array(along)[:, None, None, :] * v[None, :, None, None]
    )


def collect(rows, rgb, ground, surface, offset):
    points = np.stack([field(rows), field(rows, old=True), field(rows, roof=True)])
    a, b = (points - offset).transpose(4, 0, 1, 2, 3)
    safe = np.all((a >= 0) & (b >= 0) & (a < 1200) & (b < 1200), axis=(0, 2, 3))
    a = np.clip(a, 0, 1199.999)
    b = np.clip(b, 0, 1199.999)
    z, x = np.floor(b).astype(int), np.floor(a).astype(int)
    l = int(1756000 + offset[0] - ground.bounds.left)
    t = int(ground.bounds.top - 5919600 + offset[1])
    win = rio.windows.Window(l + x.min(), t + z.min(), np.ptp(x) + 1, np.ptp(z) + 1)
    dem = ground.read(1, window=win)[z - z.min(), x - x.min()]
    top = surface.read(1, window=win)[z - z.min(), x - x.min()]
    cols = rgb[np.floor(b / 0.6).astype(int) + 1, np.floor(a / 0.6).astype(int) + 1]
    use = safe & np.all((dem > -50) & (top > -50), axis=(0, 2, 3))
    return dict(h=(top - dem)[:, use], g=dem[:, use], rgb=cols[:, use], row=np.where(use)[0])


def study(work, survey):
    source = json.loads((work / 'wall-matches.json').read_text())
    grid = tiles(survey)
    cache = work / 'chips'
    cache.mkdir(exist_ok=True)
    stats = Counter()
    start = time.time()
    tile = None
    for key, rows in sorted(source.items(), key=lambda p: grid.get(p[0], '')):
        if key not in grid:
            continue
        if tile != grid[key]:
            if tile:
                ground.close()
                surface.close()
            tile = grid[key]
            ground = rio.open(survey / 'dem' / tile)
            surface = rio.open(survey / 'dsm' / tile)
        image = photo(key)
        if image is None:
            continue
        offset = np.array([int(i) * 1200 for i in key.split('_')])
        s = collect(rows, image, ground, surface, offset)
        stats['all'] += len(rows)
        stats['pages'] += 1
        if not len(s['row']):
            continue
        np.savez(cache / (key + '.npz'), **s)
        for i in s['row']:
            q = rows[i]
            stats['shed' if q['role'] == 9 else 'existing' if q['old'] else 'missing'] += 1
    print(round(time.time() - start, 2), stats)


def assess(q, h, g, rgb):
    """Station and width estimates are supported by several sources.
    A clear centre strip alone cannot justify a double opening.
    An existing bay keeps its position if its own approach is credible.
    """
    x, z, nx, nz = q['gx'], q['gz'], q['nx'], q['nz']
    roof = h[2]
    axial = np.abs(T) < 0.94
    wide = np.abs(T) < 2.26
    inside = roof[1:9, axial] > 2.09
    if inside.mean() < 0.927 or inside.mean(0).min() < 0.75:
        return 'roof'
    # The LiDAR roof must stop near the selected wall. The raster is
    # coarse enough for a one-cell overhang or small alignment error.
    edge1 = float((roof[0, axial] > 1.86).mean())
    edge2 = float((h[0, 2, axial] > 1.60).mean())
    if edge1 < 0.57 or edge2 > 0.21:
        return 'setback'
    # A raised roof immediately above a clear ground approach.
    if (h[0, 3:9, axial] > 0.78).mean() > 0.12:
        return 'high'
    if np.ptp(g[0, 2:9][:, axial], axis=0).max() > 1.079:
        return 'slope'
    red, green, blue = rgb.astype(float).transpose(3, 0, 1, 2)
    Y = 0.2 * red + 0.66 * green + 0.14 * blue
    planted = (
        ((green - red > 3) & (green - blue > 5))
        | ((green - blue > 14) & (green - red > -4))
        | ((green - blue > 24) & (green - red > -9))
    )
    light = (Y > 76) & (Y < 231) & (np.ptp(rgb, axis=-1) < 29) & ~planted
    shade = (
        (Y >= 41)
        & (Y <= 76)
        & (red - green < 4)
        & (red - green > -21)
        & (blue - green >= -2)
        & (blue - green < 20)
        & ~planted
    )
    stone = light | shade
    low = (h < 0.407) & (h > -0.499)
    hard = stone & low
    setA = np.s_[0, 2:10]
    core = lambda r: r[setA][:, axial]
    support = core(hard)
    if support.mean() < 0.79 or support.mean(0).min() < 0.58 or support.mean(1).min() < 0.31:
        return 'soft'
    if core(low).mean() < 0.885 or core(planted).mean() > 0.075 or core(light).mean() < 0.17:
        return 'weak'
    if np.ptp(g[0, 2:4][:, axial]) > 0.55:
        return 'bank'
    room = q['w'] - 2 * abs(q['t']) - 0.48
    if room < 2.48:
        return 'room'
    roll = hard[0, 2:9].mean(0)
    shoulder = roll[(np.abs(T) > 1.43) & wide]
    broad = (
        shoulder.min() > 0.636
        and hard[0, 2:8][:, wide].mean() > 0.834
        and low[0, 2:8][:, wide].mean() > 0.91
        and planted[0, 2:8][:, wide].mean() < 0.032
        and (roof[1:9, wide] > 2.09).mean() > 0.94
        and room > 4.486
    )
    leaves = planted[0, 2:9] | (h[0, 2:9] > 0.79)
    edge = []
    for sign in (-1, 1):
        barriers = (T * sign >= 1.67) & (T * sign <= 2.78)
        edge.append(float(leaves[:, barriers].mean()))
    narrow = min(edge) > 0.345 and np.mean(edge) > 0.535
    high = np.percentile(roof[1:9, axial], 18) > 4.48
    pitched = (
        q['roof'] in [1, 2]
        and q['rise'] >= 9
        and np.ptp(roof[1:9, axial]) > 0.783
        and np.percentile(roof[1:9, axial], 12) > 2.53
        and np.percentile(roof[1:9, axial], 95) > 3.49
    )
    if not q['old']:
        if not high and not (pitched and (broad or max(edge) > 0.59)):
            return 'shelter'
        if q['era'] in [1, 2] or q['period'] in ('bungalow', 'villa') and not high:
            return 'period'
        if q['drive'] > 1:
            return 'side lane'
    old = q['old']
    if old:
        shift = math.hypot(x - old[0], z - old[1])
        previous = hard[1, 2:10][:, axial].mean()
        former = old[4]
    else:
        shift = previous = former = 0
    room = min(
        room, 2 * (abs(q['t'] - q['door'][5]) - 0.94) if q['door'] and q['index'] == q['face'] else 5.24
    )
    if room < 2.49:
        return 'door'
    double = broad and room > 4.475
    width = round(min(4.89 if double else 2.64, room), 2)
    if old:
        if shift < 0.71:
            if double and former < 3.2:
                change = 'wider'
            elif narrow and former > 4.18:
                change = 'narrower'
            else:
                return 'aligned'
        elif previous > 0.52 or support.mean() - previous < 0.313:
            return 'competing'
        else:
            change = 'relocated'
    else:
        change = 'new'
    p = sh.Polygon(
        np.array(q['ring']).reshape(-1, 2) * 0.1 + np.array([int(a) * 1200 for a in q['key'].split('_')])
    )
    body = sh.Polygon(
        [
            (x - nx * v + nz * u, z - nz * v - nx * u)
            for u, v in [(-width * 0.5, 0.08), (width * 0.5, 0.08), (width * 0.5, 4.86), (-width * 0.5, 4.86)]
        ]
    )
    if not p.is_valid or not p.buffer(0.055).contains(body):
        return 'back'

    pitch = 'mass' if high else 'tilted' if pitched else 'low'
    q.update(
        returns=[edge1, edge2],
        width=width,
        change=change,
        inferred=pitch,
        edge=[round(v, 3) for v in edge],
        double=bool(double),
        narrow=bool(narrow),
        shift=round(shift, 3),
        support=round(float(support.mean()), 3),
        earlier=round(float(previous), 3),
        roofSupport=round(float(inside.mean()), 3),
        bright=round(float(core(light).mean()), 3),
    )
    return q


def work(path):
    source = json.loads((path / 'wall-matches.json').read_text())
    cache = path / 'chips'
    accepted = []
    stats = Counter()
    for key, records in source.items():
        file = cache / (key + '.npz')
        if not file.exists():
            continue
        s = np.load(file)
        H, G, C = s['h'], s['g'], s['rgb']
        for k, i in enumerate(s['row']):
            q = records[i]
            hit = assess(q, H[:, k], G[:, k], C[:, k])
            if isinstance(hit, str):
                stats[hit] += 1
            else:
                accepted.append(hit)
    print(stats)
    print('accepted', len(accepted), 'pages', len(set(q['key'] for q in accepted)))
    print(Counter((q['change'], q['inferred'], q['role']) for q in accepted))
    print('period', Counter(q['period'] for q in accepted), 'drive', Counter(q['drive'] for q in accepted))
    print(
        'same wall',
        sum(q['index'] == q['face'] for q in accepted),
        'double',
        sum(q['double'] for q in accepted),
    )
    json.dump(accepted, open(path / 'proposed.json', 'w'))


if __name__ == '__main__':
    p = ArgumentParser()
    p.add_argument('work', type=Path)
    p.add_argument('survey', type=Path)
    args = p.parse_args()
    study(args.work, args.survey)
    work(args.work)
