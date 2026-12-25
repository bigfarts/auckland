"""Estimate flat detached garage roofs from the 2024 Auckland LiDAR grids.
Retain the surveyed footprint and base. See flat-sheds.md.
"""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
import math, json, gzip, base64, struct
import numpy as np
import rasterio as rio
import shapely as sh
from replacement_sites import tiles, polygon, photo


def steep(r):
    # Detached angular footprints only. Skip measured profiles and retain
    # the previous selection for rectangular gables.
    original = len(r[1]) == 8 and r[8] == 2
    return (
        8 <= len(r[1]) <= 28
        and r[8] in (2, 3)
        and r[4] - r[3] >= (13 if r[8] == 2 else 9)
        and (original or r[0] > 0)
    )


def assess(r, key, g, t, replay):
    _, ring, base, h, peak, colour, kind, levels, style = r[:9]
    if (
        kind != 9
        or levels != 1
        or not steep(r)
        or h < 20
        or h > 36
        or peak > 61
    ):
        return 'other'
    p = polygon(r)
    rectangular = len(ring) == 8
    extended = style == 3 or not rectangular
    if not p.is_valid or not 11 < p.area < 127:
        return 'shape'
    if p.area / p.minimum_rotated_rectangle.area < (0.933 if rectangular else 0.62):
        return 'shape'
    a, b, c, d = p.bounds
    if min(a, b, 1200 - c, 1200 - d) < 1:
        return 'edge'
    xy = np.array(ring).reshape(-1, 2) * 0.1
    spans = np.linalg.norm(xy - np.roll(xy, -1, axis=0), axis=1)
    if min(spans) < (2.51 if rectangular else 0.29) or not 4.16 <= max(spans) <= 18.3:
        return 'short'
    if not rectangular:
        # Exclude tank-like footprints, including polygonal circles.
        if 4 * np.pi * p.area / p.length**2 > 0.82:
            return 'round'
        box = np.asarray(p.minimum_rotated_rectangle.exterior.coords)
        if np.min(np.linalg.norm(np.diff(box, axis=0), axis=1)) < 2.51:
            return 'narrow'
    x, z = np.meshgrid(
        np.arange(math.floor(a), math.ceil(c)) + 0.5, np.arange(math.floor(b), math.ceil(d)) + 0.5
    )
    mask = sh.contains_xy(p.buffer(-0.29), x, z)
    x, z = x[mask], z[mask]
    group = (x.astype(int) * 3 + z.astype(int)) % 5
    if extended:
        # Reserve group 4 for reporting only, never for selection.
        hold = group == 4
        if hold.sum() < 2:
            return 'small'
        u, v = x[hold].astype(int), z[hold].astype(int)
        x, z, group = x[~hold], z[~hold], group[~hold]
    check = group == 0
    if check.sum() < 2 or (~check).sum() < 7:
        return 'small'
    i, j = [int(a) for a in key.split('_')]
    left = int(1756000 + i * 1200 - g.bounds.left)
    top = int(g.bounds.top - 5919600 + j * 1200)
    col = x.astype(int) + left
    row = z.astype(int) + top
    window = rio.windows.Window(col.min(), row.min(), np.ptp(col) + 1, np.ptp(row) + 1)
    ground = g.read(1, window=window)[row - row.min(), col - col.min()]
    surface = t.read(1, window=window)[row - row.min(), col - col.min()]
    if min(surface.min(), ground.min()) < -12:
        return 'gap'
    height = surface - ground
    y = surface - base * 0.1
    train = ~check
    if np.percentile(height[train], 10) < 1.956 or np.percentile(height[train], 90) > 3.972:
        return 'tall'
    lo, med, hi = np.percentile(y[train], [15, 50, 85])
    if lo < 2.085 or hi > 3.94 or hi - lo > 0.44:
        return 'varied'
    plane = np.column_stack((x - x.mean(), z - z.mean(), np.ones_like(x)))
    vector = np.linalg.lstsq(plane[train], y[train], rcond=None)[0]
    if np.hypot(*vector[:2]) > 0.084:
        return 'slope'
    level = int(np.rint(med * 10))
    if level < h or level - h > 8 or not 23 <= level <= 36 or level > peak - 8:
        return 'range'
    residual = np.abs(y - level * 0.1)
    if np.percentile(residual[train], 85) > 0.264 or np.mean(residual[train]) > 0.188:
        return 'scatter'
    if extended and residual.max() > 0.30:
        return 'outlier'
    shade = photo(key)
    if shade is None:
        return 'image gap'
    red, green, blue = (
        shade[np.floor(z / 0.6).astype(int) + 1, np.floor(x / 0.6).astype(int) + 1, :].astype(float).T
    )
    trees = ((green > red + 5) & (green > blue + 8)) | ((green > red - 2) & (green > blue + 24))
    if trees.mean() > 0.067 or np.percentile(green, 84) - np.percentile(green, 16) > 61:
        return 'vegetation'
    if extended and np.median(green) < 74:
        return 'obscured'
    # The controls participate in final verification, never coefficient fitting.
    samples = [
        [int(u), int(v), round(float(w) * 1000)] for u, v, w in zip(x[check], z[check], surface[check])
    ]
    result = dict(
        id=r[0],
        key=key,
        r=r[:9],
        level=level,
        probes=samples,
        n=int(train.sum()),
        tilt=round(float(np.hypot(*vector[:2])) * 1000),
        residual=round(float(np.mean(residual[train])) * 1000),
    )

    if extended and replay:
        # Only open the unused samples for a frozen review list.
        window = rio.windows.Window(u.min() + left, v.min() + top, np.ptp(u) + 1, np.ptp(v) + 1)
        values = t.read(1, window=window)[v - v.min(), u - u.min()]
        if not np.isfinite(values).all() or values.min() < -12:
            raise ValueError(f'Incomplete comparison for {key} {r[0]}')
        result['held'] = [
            [int(col), int(row), round(float(y) * 1000)] for col, row, y in zip(u, v, values)
        ]
    return result


def source(key):
    path = Path('Auckland-data/sheets') / (key + '.js')
    if not path.exists():
        return
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    count = struct.unpack_from('<I', raw, 16)[0]
    return json.loads(raw[-count:])


def run(work, survey, discover):
    grid = tiles(survey)
    review = Path(__file__).with_name('flat-shed-references.json')
    selected = defaultdict(set)
    if not discover:
        for key, id, *_ in json.loads(review.read_text()):
            selected[key].add(id)
    out = []
    stats = Counter()
    tile = None
    for key in sorted(grid if discover else selected, key=lambda k: (grid.get(k, ''), k)):
        if key not in grid:
            continue
        data = source(key)
        if not data:
            continue
        rows = [
            r
            for r in data['b']
            if len(r) == 9
            and r[6] == 9
            and r[7] == 1
            and steep(r)
            and (discover or r[0] in selected[key])
        ]
        if not rows:
            continue
        if tile != grid[key]:
            if tile:
                g.close()
                t.close()
            tile = grid[key]
            g = rio.open(survey / 'dem' / tile)
            t = rio.open(survey / 'dsm' / tile)
        addresses = sh.STRtree([sh.Point(v[0], v[1]) for v in data.get('d', [])])
        for row in rows:
            if len(addresses.query(polygon(row).buffer(0.73), predicate='intersects')):
                stats['address'] += 1
                continue
            q = assess(row, key, g, t, not discover)
            if isinstance(q, str):
                stats[q] += 1
            else:
                out.append(q)
    if tile:
        g.close()
        t.close()
    out.sort(key=lambda r: (r['key'], r['id']))
    if not discover:
        assert sum(map(len, selected.values())) == len(out), 'Stale plan or changed raster'
    (work / 'flat-fits.json').write_text(json.dumps(out))
    print(stats, 'fits', len(out))


if __name__ == '__main__':
    p = ArgumentParser()
    p.add_argument('work', type=Path)
    p.add_argument('survey', type=Path)
    p.add_argument('--discover', action='store_true')
    args = p.parse_args()
    run(args.work, args.survey, args.discover)
