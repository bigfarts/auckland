"""Compare possible private lane connections to 2024 surface heights and aerial tones.

See service-courts.md. Use fresh raw.json from scan-lane-aprons.mjs.
"""

import math, json
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import rasterio as rio
import numpy as np
from replacement_sites import tiles, photo


def features(front, ground, surface, offset, rgb, u, v):
    x, z, nx, nz, w = front
    U = x - offset[0] + u * nz + v * nx
    V = z - offset[1] - u * nx + v * nz
    left, top = offset
    cols = (np.floor(U) + left - ground.bounds.left + 1756000).astype(int)
    rows = (np.floor(V) + top + ground.bounds.top - 5919600).astype(int)
    x0, z0 = cols.min(), rows.min()
    win = rio.windows.Window(int(x0), int(z0), int(cols.max() - x0 + 1), int(rows.max() - z0 + 1))
    if (
        x0 < 0
        or z0 < 0
        or cols.max() >= ground.width
        or rows.max() >= ground.height
        or U.min() <= 0.1
        or V.min() <= 0.1
        or U.max() >= 1199.9
        or V.max() >= 1199.9
    ):
        return
    g = ground.read(1, window=win)[rows - z0, cols - x0]
    h = surface.read(1, window=win)[rows - z0, cols - x0] - g
    Z = np.floor(V / 0.6).astype(int) + 1
    X = np.floor(U / 0.6).astype(int) + 1
    c = rgb[Z, X].astype(int)
    a, b, d = c.transpose(2, 0, 1)
    return g, h, a, b, d


def project(front, lane, t):
    x, z, nx, nz, w = front
    fid, kind, half, a, b, c, d, _, length, flags, stamp, r = lane
    if flags & 86 or not flags & 128 or length < 3.5 or not 2 <= r <= 12.8:
        return
    tx = (c - a) / length
    tz = (d - b) / length
    dot = nx * tx + nz * tz
    if abs(dot) > 0.245:
        return
    cross = nx * tz - nz * tx
    # Project the whole width along the facing wall normal.
    central = ((a - x) * tz - (b - z) * tx) / cross
    gap = central - half / abs(cross)
    if gap < 0:
        return
    depth = gap - t * (nz * tz + nx * tx) / cross
    station = (x + t * nz - a) * tx + (z - t * nx - b) * tz + depth * dot
    return depth, station


def window(record, lane, ground, surface, offset, rgb):
    front = record[3]
    width = front[-1]
    if width < 2.55 or width > 23:
        return
    m = math.ceil(width / 0.42)
    side = np.linspace(-width * 0.5 + 0.32, width * 0.5 - 0.32, m)
    projection = project(front, lane, side)
    if projection is None:
        return
    depth, station = projection
    field = (depth >= 2.42) & (depth <= 12.48) & (station >= 0.067) & (station <= lane[8] - 0.067)
    if field.sum() < 4:
        return
    # Exclude the eave, use the whole width, sample beyond the
    # modelled road edge to confirm a continuous join.
    n = math.ceil(np.median(depth[field]) / 0.43) + 2
    v = np.linspace(1.68, depth + 0.19, n)
    t = np.broadcast_to(side, v.shape)
    measured = features(front, ground, surface, offset, rgb, t, v)
    if measured is None:
        return
    g, h, r, a, b = measured
    valid = (g > -40) & (h > -1.2)
    low = (h < 0.365) & (h > -0.4)
    y = (r + a + b) / 3
    green = ((a - r > 3) & (a - b > 5)) | ((a - b > 14) & (a - r > -4)) | ((a - b > 24) & (a - r > -9))
    light = (y > 79) & (y < 229) & (np.maximum.reduce([r, a, b]) - np.minimum.reduce([r, a, b]) < 25) & ~green
    shade = (y >= 42) & (y <= 79) & (r - a < 4) & (r - a > -20) & (b - a >= -2) & (b - a < 21) & ~green
    hard = light | shade
    # Short grassy channels and beds immediately next to the house
    # distinguish a narrow path from a continuous concrete court.
    ok = field & valid.all(0) & (low.mean(0) > 0.72) & (green.mean(0) < 0.24) & (hard.mean(0) > 0.60)
    fill = ok.copy()
    fill[1:-1] |= ok[2:] & ok[:-2] & field[1:-1] & valid.all(0)[1:-1] & (low.mean(0)[1:-1] > 0.64)
    return dict(
        side=side,
        depth=depth,
        station=station,
        g=g,
        valid=valid,
        low=low,
        y=y,
        green=green,
        light=light,
        hard=hard,
        ok=fill,
    )


def route(front, lane, q, opening, drive):
    if q is None:
        return
    t, w, y = opening
    x, z, nx, nz, width = front
    side = q['side']
    ok = q['ok']
    begin = np.abs(side - t).argmin()
    if not ok[begin]:
        return
    lo = hi = begin
    while lo > 0 and ok[lo - 1]:
        lo -= 1
    while hi + 1 < len(side) and ok[hi + 1]:
        hi += 1
    extent = side[hi] - side[lo] + 0.35
    if extent < (w - 0.12 if drive else 0.98):
        return
    base = w * 0.5 + 0.109 if drive else 0.532
    if min(t - side[lo], side[hi] - t) < base - 0.38:
        return
    # Widen only along a continuous low strip with visible paving.
    spans = []
    if drive and extent > base * 2 + 0.65 and extent < 15:
        spans.append((side[lo] - 0.09, side[hi] + 0.09))
    spans.append((t - base, t + base))
    for left, right in spans:
        if min(width * 0.5 + left, width * 0.5 - right) < -0.005:
            continue
        center = round(float(left + right) * 50)
        radius = round(float(right - left) * 50)
        left = (center - radius) * 0.01
        right = (center + radius) * 0.01
        idx = (side > left - 0.016) & (side < right + 0.016)
        if idx.sum() < (5 if drive else 3):
            continue
        limits = project(front, lane, np.array([left, right]))
        depth, station = limits
        if depth.min() < (2.43 if drive else 2.81) or depth.max() > 12.45:
            continue
        if station.min() < 0.182 or station.max() > lane[8] - 0.182:
            continue
        if np.ptp(depth) > min(1.19, lane[2] * 1.08):
            continue
        take = lambda label: q[label][:, idx]
        signal = take('hard')
        low = take('low')
        green = take('green')
        light = take('light')
        g = take('g')
        if not take('valid').all():
            continue
        if low.mean() < 0.89 or low.mean(0).min() < 0.53 or np.min(low.mean(1)[2:]) < 0.65:
            continue
        if signal.mean() < 0.81 or signal.mean(0).min() < 0.48 or np.min(signal.mean(1)) < 0.45:
            continue
        if green.mean() > 0.051 or green.mean(0).max() > 0.37:
            continue
        # A roof shadow can cover most of a narrow shared forecourt.
        # Demand exceptional continuity and a brighter lip at the lane.
        if light.mean() < 0.39 and (light[-2:].mean() < 0.51 or signal.mean() < 0.935):
            continue
        if light.mean() < 0.12:
            continue
        if (
            np.ptp(g, axis=0).max() > depth.min() * 0.172 + 0.17
            or np.ptp(g, axis=1).max() > (right - left) * 0.142 + 0.28
        ):
            continue
        reach = math.ceil(float(depth.max()) * 100 + 24)
        measured = np.median(take('y')[light])
        shade = 1 if measured >= 128 else 2 if measured >= 99 else 3
        qc = [
            round(float(v) * 1000)
            for v in (low.mean(), signal.mean(), green.mean(), light.mean(), light[-2:].mean())
        ]
        return dict(
            center=center,
            half=radius,
            length=reach,
            tone=shade,
            qc=qc,
            way=lane[0],
            stamp=lane[10],
            kind=1 if drive else 2,
        )


def measure(record, ground, surface, offset, rgb):
    fid, role, stamp, front, bay, door, g, p, original, grade = record
    if g is None and p is None:
        return
    routes = []
    q = window(record, g, ground, surface, offset, rgb) if g else None
    car = route(front, g, q, bay, True) if bay and g else None
    if car:
        routes.append(car)
    if p and door:
        t = door[0]
        near = g and g[:7] == p[:7]
        if car and abs(car['center'] * 0.01 - t) < car['half'] * 0.01 - 0.49 and near:
            car['kind'] = 3
        elif not car or abs(car['center'] * 0.01 - t) > car['half'] * 0.01 + 0.63:
            walk = route(
                front, p, q if near else window(record, p, ground, surface, offset, rgb), door, False
            )
            if walk:
                routes.append(walk)
    if routes:
        return routes


def run(work, survey):
    rows = json.loads((work / 'raw.json').read_text())
    grid = tiles(survey)
    result = {}
    stats = Counter()
    tile = None
    for key, group in sorted(rows.items(), key=lambda p: grid.get(p[0], '')):
        if key not in grid:
            continue
        rgb = None
        for record in group:
            front = record[3]
            if not any(lane and project(front, lane, 0) is not None for lane in record[6:8]):
                continue
            stats['project'] += 1
            if rgb is None:
                if tile != grid[key]:
                    if tile:
                        ground.close()
                        surface.close()
                    tile = grid[key]
                    ground = rio.open(survey / 'dem' / tile)
                    surface = rio.open(survey / 'dsm' / tile)
                rgb = photo(key)
                if rgb is None:
                    break
                offset = np.array([int(i) * 1200 for i in key.split('_')])
            plans = measure(record, ground, surface, offset, rgb)
            if not plans:
                continue
            result.setdefault(key, []).append([record, plans])
            for p in plans:
                stats['g' if p['kind'] == 1 else 'w' if p['kind'] == 2 else 'both'] += 1
                stats['r' + str(record[1])] += 1
                if p['half'] > 300:
                    stats['broad'] += 1
    print('pages', len(result), stats)
    (work / 'lane-proposals.json').write_text(json.dumps(result, separators=(',', ':')))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('survey', type=Path)
    args = parser.parse_args()
    run(args.work, args.survey)
