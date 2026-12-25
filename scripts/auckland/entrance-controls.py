"""Crop residential walking strips in order of the cached 15 cm aerial blocks."""

import argparse
from pathlib import Path
from berm_paths import table, identify
import numpy as np, cv2, json, math
from functools import lru_cache

cv2.setNumThreads(1)


class Cache:
    def __init__(self, folders):
        self.db = {}
        for folder in folders:
            for path in folder.glob('*-*.bin'):
                self.db[path.stem] = path

    @lru_cache(maxsize=16)
    def tile(self, name):
        folder = self.db.get(name + '-0')
        if folder is None:
            return {}
        index = table(folder.parent, name)
        return {k: self.db[key] for k, (a, n) in index.items() if (key := name + '-' + str(a)) in self.db}


def keyAt(p):
    x, z = p
    u = math.floor(x / 480) * 480
    v = math.floor((z + 26400) / 720) * 720 - 26400
    name = identify(u, v)
    i = int((x - u) / 76.8)
    j = int((z - v) / 76.8)
    return name, j * 7 + i, u + 76.8 * i, v + 76.8 * j


def pose(q, kind, code):
    x, z, tx, tz, sign, a, h, m, *g = q[3:]
    if kind == 'lawn':
        # Exclude the verge and the last part under the stair.
        along = np.array([a, h]) / math.hypot(a, h)
        side = np.array([along[1], -along[0]]) * 0.548
        lo, hi = along * 0.98, np.array([a, h]) - along * 0.68
        return np.array([lo - side, lo + side, hi + side, hi - side])
    l = (code >> 3) & 127
    r = code >> 10
    if kind == 'landing':
        y1 = h - 0.157
        y0 = max(m + 0.44, 1.52)
        u0, v0 = a * y0 / h - 0.225 * l, a * y0 / h + 0.225 * r
        u1, v1 = a * y1 / h - 0.225 * l, a * y1 / h + 0.225 * r
    else:
        X, Y, U, V, r = g
        pos = lambda d: X + (U - X) * (Y - d) / (Y - V)
        if kind == 'pad':
            y1 = min(h - 0.157, Y - 0.115)
            y0 = max(m + 0.38, 1.35)
            s = math.copysign(1, pos(y0) - a * y0 / h)
            u0, v0 = a * y0 / h - 0.551 * s, pos(y0) - s * (r - 0.078)
            u1, v1 = a * y1 / h - 0.551 * s, pos(y1) - s * (r - 0.078)
        else:
            y0 = h - 0.05 * l
            b = pos(y0) - math.copysign(r - 0.31, pos(y0) - a)
            h -= 0.746
            span = np.hypot(a - b, h - y0)
            du = (h - y0) * 0.548 / span
            dv = -(a - b) * 0.548 / span
            return np.array([[b + du, y0 + dv], [b - du, y0 - dv], [a - du, h - dv], [a + du, h + dv]])
    return np.array([[u0, y0], [v0, y0], [v1, y1], [u1, y1]])


def project(vertices, q, x, z, step=0.15):
    x0, z0, tx, tz, sign = q[3:8]
    p = vertices @ np.array([[tx, tz], [-sign * tz, sign * tx]]) + np.array([x0 - x, z0 - z])
    return (p / step - 0.5).astype('f')


def check(img, v, q, x, z):
    # Dense coverage test across the slab, inset to avoid edge mixtures.
    u = np.linspace(0.05, 0.95, 17)[:, None]
    t = np.linspace(0.055, 0.945, 23)[:, None, None]
    a = v[0] + (v[1] - v[0]) * u
    b = v[3] + (v[2] - v[3]) * u
    pix = project(a + (b - a) * t, q, x, z)
    raw = cv2.remap(img, pix, None, cv2.INTER_LINEAR)
    b, g, r = raw.astype('f').transpose(2, 0, 1)
    y = 0.46 * g + 0.34 * r + 0.2 * b
    green = ((g - r > 5) & (g - b > 13)) | ((g - r > -1) & (g - b > 21))
    mineral = (y > 84) & (y < 235) & (2 * g - r - b < 22) & (g - b < 19) & (abs(b - r) < 34)
    if np.min(y) < 5:
        return
    return [round(1000 * mineral.mean()), round(1000 * green.mean())]


def controls(source, folders, lawn=False):
    db = Cache(folders)
    for line in source:
        if lawn:
            _, _, q, *_ = json.loads(line)
            k, code = 'lawn', 0
        else:
            _, _, q, k, code = json.loads(line)
        v = pose(q, k, code)
        x, z, tx, tz, sg = q[3:8]
        u, d = v.mean(0)
        name, b, px, pz = keyAt((x + u * tx - sg * d * tz, z + u * tz + sg * d * tx))
        path = db.tile(name).get(b)
        if path is None:
            continue
        img = cv2.imread(str(path))
        s = check(img, v, q, px, pz)
        if s is not None:
            yield [q[0], name, b, *s]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('folders', type=Path, nargs='+', help='cached LINZ 15 cm overview blocks')
    parser.add_argument('--lawn', action='store_true', help='inspect the entrance_lawns.py output')
    args = parser.parse_args()
    with args.source.open() as data:
        rows = sorted(controls(data, args.folders, args.lawn))
    print('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':')) for r in rows) + '\n]')
