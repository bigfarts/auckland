"""Verify mapped open swimming basins against colour and 2024 surface.

Run from the project root. Uses the same terrain cache and angle scale
as sample.py. No list of schools or specially selected coordinates.
"""

from pathlib import Path
from collections import defaultdict
from argparse import ArgumentParser
import base64, gzip, json, math, struct
import numpy as np
import cv2
import shapely as sh
from sample import layer, catalog

cv2.setNumThreads(1)
data = Path('Auckland-data')


def mapped(root):
    groups = defaultdict(list)
    for line in gzip.open(root / 'ways.gz', 'rb'):
        if b'"swimming_pool"' not in line:
            continue
        way, path, tags = json.loads(line)
        if tags.get('leisure') != 'swimming_pool' or len(path) < 4 or path[0] != path[-1]:
            continue
        if any(tags.get(k, 'no') != 'no' for k in ('building', 'covered', 'indoor')):
            continue
        p = sh.Polygon([(x - 1756000, 5919600 - y) for x, y in path])
        if not p.is_valid or not 48 <= p.area < 860:
            continue
        x, z = p.centroid.coords[0]
        groups[(math.floor(x / 1200), math.floor(z / 1200))].append((way, p))
    return groups


def blob(path):
    return base64.b64decode(path.read_bytes().split(b'"')[3])


def read(key):
    path = data / 'sheets' / ('%s_%s.js' % key)
    if not path.exists():
        return
    d = gzip.decompress(blob(path))
    n = struct.unpack_from('<I', d, 16)[0]
    return json.loads(d[-n:])


def aerial(key):
    for kind, res in [('detail', 0.6), ('ortho', 1.2)]:
        f = data / kind / ('%s_%s.js' % key)
        if f.is_file():
            a = cv2.imdecode(np.frombuffer(blob(f), 'uint8'), 1)
            if a is not None:
                return a[:, :, ::-1], res
    return None, None


def mask(p, shrink):
    inside = p.buffer(-shrink)
    if inside.is_empty:
        return None, None
    i, j, a, b = inside.bounds
    x, z = np.meshgrid(
        np.arange(math.floor(i), math.ceil(a)) + 0.5, np.arange(math.floor(j), math.ceil(b)) + 0.5
    )
    use = sh.contains_xy(inside, x, z)
    if use.sum() < 17:
        return None, None
    return x[use], z[use]


def heights(root, key, p, shrink=0.37):
    X, Z = mask(p, shrink)
    if X is None:
        return
    X, Z = np.floor(X).astype(int), np.floor(Z).astype(int)
    h = np.full(len(X), -1, dtype=np.float32)
    for src, name, x, z, w, d in catalog(root)[key]:
        if not src.startswith('part'):
            continue
        active = (X >= x) & (Z >= z) & (X < x + w) & (Z < z + d)
        if not np.any(active):
            continue
        patch = layer(root / 'heights' / (name + '-' + src[-1] + '.npz'))
        if patch is None:
            continue
        _, dem, top, *_ = patch
        col = X[active] - x
        row = Z[active] - z
        samples = np.where(dem[row // 2, col // 2] != -32768, top[row, col].astype(np.int16), -1)
        h[active] = np.maximum(h[active], samples)
    if np.any(h < 0):
        return
    return h * h / 128


def colour(a, res, key, p):
    i, j = key
    X, Z = mask(p, 0.58)
    if X is None:
        return
    col = ((X - 1200 * i) / res).astype(int) + 1
    row = ((Z - 1200 * j) / res).astype(int) + 1
    if min(col.min(), row.min()) < 0 or max(col.max(), row.max()) >= a.shape[0]:
        return
    rgb = a[row, col].astype(float)
    r, g, b = rgb.T
    blue = (b - r > 17) & (g - r > 3) & (b >= 0.904 * g) & (g > 54)
    return np.median(rgb, 0), blue.mean()


def polygon(key, line):
    return sh.Polygon(np.array(key) * 1200 + np.array(line).reshape(-1, 2) * 0.1)


def stamp(ring):
    h = 2166136261
    for v in ring:
        h = ((h ^ (v & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
    return h


def verify(root, key, ways):
    rows = read(key)
    if not rows:
        return
    areas = []
    for k, area in enumerate(rows['a']):
        if area[0] != 12 or len(area[2]) < 6:
            continue
        p = polygon(key, area[2])
        if p.is_valid:
            areas.append((k, area[2], p))
    if not areas:
        return
    sites = sh.STRtree([p for _, _, p in areas])
    archive = []
    for r in rows['b']:
        if len(r[1]) < 6:
            continue
        p = polygon(key, r[1])
        if p.is_valid and len(sites.query(p)):
            archive.append((r, p))
    image, res = aerial(key)
    if image is None:
        return
    for way, source in ways:
        for n in sites.query(source):
            index, ring, p = areas[n]
            overlap = p.intersection(source).area
            if overlap < 0.945 * max(source.area, p.area):
                continue
            c = colour(image, res, key, p)
            if c is None:
                continue
            rgb, ratio = c
            h = heights(root, key, p)
            if h is None:
                continue
            conflicts = []
            for r, q in archive:
                if not p.intersects(q):
                    continue
                area = p.intersection(q).area
                if area < min(0.77, 0.016 * p.area):
                    continue
                hq = heights(root, key, q)
                if hq is None:
                    conflicts.append([r[0], 0, 0, r[3:9], 0, [0, 0]])
                    continue
                conflicts.append(
                    [
                        r[0],
                        round(area / q.area, 3),
                        round(area / p.area, 3),
                        r[3:9],
                        round(float(np.mean(hq < 1.3)), 3),
                        list(map(int, np.rint(np.percentile(hq, [50, 92]) * 10))),
                    ]
                )
            yield [
                way,
                index,
                stamp(ring),
                round(p.area, 1),
                list(map(int, rgb)),
                round(float(ratio), 3),
                round(float(np.mean(h < 1.3)), 3),
                list(map(int, np.rint(np.percentile(h, [50, 92]) * 10))),
                conflicts,
            ]


def collect(root):
    groups = mapped(root)
    print(
        'source regions', len(groups), 'mapped pools', sum(len(p) for p in groups.values()), flush=True
    )
    audit = {}
    for key in sorted(groups, key=lambda k: (k[0] // 4, k[1] // 6, k)):
        hits = list(verify(root, key, groups[key]))
        if hits:
            audit['%s_%s' % key] = hits
    return audit


def main():
    parser = ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('work', type=Path)
    args = parser.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    audit = collect(args.cache)
    (args.work / 'pool-audit.json').write_text(json.dumps(audit, separators=(',', ':')) + '\n')
    print('matched', sum(len(v) for v in audit.values()))


if __name__ == '__main__':
    main()
