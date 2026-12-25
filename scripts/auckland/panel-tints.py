"""Discover visible exterior wall colours, then verify previously reviewed records.

Run from a local cache of public processed KartaView frames and Auckland
2024 laser returns. Crops for local review stay in the work
directory. See panel-tints.md for required sources, licence and replay.
"""

from collections import Counter, defaultdict
import argparse
import json
import math
import subprocess
from itertools import combinations
from pathlib import Path
from functools import lru_cache

import laspy
import numpy as np
import cv2
from scipy.spatial import cKDTree

cv2.setNumThreads(1)
SCALE = 22
here = Path(__file__).resolve().parent


@lru_cache(4)
def photo(id):
    for directory in dirs:
        path = directory / f'{id}.jpg'
        if path.is_file():
            image = cv2.imread(str(path), cv2.IMREAD_REDUCED_COLOR_2)
            if image is None or image.shape[1] != 2000:
                raise ValueError(f'Expected a 4000 px processed frame at {path}')
            return image[:, :, ::-1]
    raise FileNotFoundError(f'Processed KartaView photograph {id}')


def project(p, xyz):
    _, x, z, y, theta, t, r, f, k, cy = p
    c, s = math.cos(theta), math.sin(theta)
    a, b = math.cos(t), math.sin(t)
    u, v = math.cos(r), math.sin(r)
    R, D, F = np.array([[c, s, 0], [s * b, -c * b, -a], [s * a, -c * a, b]])
    q = (xyz - [x, z, y]) @ np.stack([R * u - D * v, R * v + D * u, F]).T
    uv = q[..., :2] / np.maximum(q[..., 2:], 0.01)
    return [0.5, cy] + f * uv * (1 + k * (uv**2).sum(-1, keepdims=True)), q[..., 2]


class Wall:
    def __init__(self, home, i):
        self.id, self.i = home['id'], i
        x, z, u, v, h = home['lines'][i]
        self.width = math.hypot(u - x, v - z)
        self.start = np.array([x, z])
        self.along = np.array([u - x, v - z]) / self.width
        self.inward = self.along[::-1] * [1, -1]
        self.mid = self.start + self.along * self.width * 0.5
        self.base = home['y']
        self.top = min(max(h, home['wall']), 7.7)
        self.step = 0.22
        self.cols = np.arange(0.33, self.width - 0.29, self.step)
        self.soil = 0.9

    def positions(self, h, d, u=None):
        if u is None:
            u = self.cols
        U, Y = np.broadcast_arrays(u, h)
        return np.concatenate(
            (self.start + U[..., None] * self.along + d * self.inward, (Y + self.base)[..., None]), -1
        )

    def roof(self, points, tree):
        # Use the first dense roof return as the outer limit. Step in by
        # an approximate overhang and stay below the eave, allowing for
        # gables. Omit columns without local support.
        ii = tree.query_ball_point(self.mid, math.hypot(self.width / 2, 3))
        xyz = points[ii]
        s = (xyz[:, :2] - self.start) @ self.along
        d = (xyz[:, :2] - self.start) @ self.inward
        y = xyz[:, 2] - self.base
        ground = (d < 0) & (d > -2) & (xyz[:, 3] == 2)
        if ground.any():
            self.soil = max(0.78, np.median(y[ground]) + 1.0)
        near = (xyz[:, 3] == 6) & (d > -1.6) & (d < 2.35) & (y >= self.soil + 0.6) & (y <= self.top + 2.4)
        if near.sum() < 8:
            return False
        bounds = []
        for u in self.cols:
            m = near & (abs(s - u) < 0.76)
            if m.sum() >= 4:
                a = float(np.percentile(d[m], 6))
                bounds.append((u, a, float(np.percentile(y[m & (d < a + 0.88)], 48))))
        if len(bounds) < 0.38 * len(self.cols):
            return False
        u, r, h = np.array(bounds).T
        self.inset = round(float(np.clip(np.median(r) + 0.325, -1.1, 1.65)), 2)
        self.limit = np.interp(self.cols, u, h).clip(1.35, self.top + 1) - 0.42
        self.valid = np.min(abs(np.subtract.outer(self.cols, u)), 1) < 0.39
        self.valid &= abs(np.interp(self.cols, u, r) - self.inset) < 1.2
        return self.valid.mean() > 0.39


class Horizon:
    # A vertical ray at each plan sample clears the maximum sightline to all
    # intervening roofs and terrain. Keep the point cloud
    # separate so that the wall's own eave does not act as a foreground roof.
    def __init__(self, xyz, geometry):
        self.unit = 0.24
        self.origin = xyz[:, :2].min(0) - 1
        ij = np.int32((xyz[:, :2] - self.origin) / self.unit)
        shape = (ij.max(0) + 3)[::-1]
        self.h = np.full(shape, -100, 'f4')
        self.solid = self.h.copy()
        for m, canvas in [(xyz[:, 3] == 6, self.solid), (xyz[:, 3] == 2, self.h)]:
            np.maximum.at(canvas, (ij[m, 1], ij[m, 0]), xyz[m, 2])
        # Bridge one-sample holes in the laser coverage.
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
        self.h = cv2.dilate(self.h, kernel)
        self.solid = cv2.dilate(self.solid, kernel)
        for q in sorted(geometry, key=lambda row: row['y'] + row['wall']):
            if len(q['lines']) < 3:
                continue
            xy = np.array(q['lines'])[:, :2]
            pts = np.int32((xy - self.origin) / self.unit)
            for a, b in zip(pts, np.roll(pts, -1, 0)):
                # Use solid plan perimeter heights even where a flight strip is missing.
                cv2.line(self.solid, a, b, float(q['y'] + q['wall'] - 0.1), 1)

    def cutoff(self, wall, p, d):
        xyz = wall.positions(0, d)
        camera = np.array(p[1:3])
        delta = xyz[:, :2] - camera
        length = np.linalg.norm(delta, axis=1)
        distance = -np.dot(camera - wall.start, wall.inward) + d
        r = np.arange(0.19, length.max(), 0.178)[None, :]
        t = r / length[:, None]
        ray = xyz[:, None, :2] - t[..., None] * delta[:, None, :]
        xy = np.int32((ray - self.origin) / self.unit)
        i, j = xy[..., 1].clip(0, self.h.shape[0] - 1), xy[..., 0].clip(0, self.h.shape[1] - 1)
        h = np.maximum(
            np.where(r > 0.44, self.h[i, j], -100), np.where(t * distance > 1.36, self.solid[i, j], -100)
        )
        above = p[3] + (h - p[3] + 0.105) / (1 - t).clip(0.03)
        return np.maximum(wall.soil, np.where(length[:, None] - r > 2.15, above, -100).max(1) - wall.base)

    def quality(self, w, p, aspect):
        delta = np.array(p[1:3]) - w.mid
        dist = np.linalg.norm(delta)
        inc = -delta @ w.inward / dist
        if inc < 0.138 or dist > 74 or dist < 3.6:
            return
        ppm = 4000 * inc * p[7] / dist
        if ppm < 9:
            return
        q = w.positions((w.limit + w.soil) * 0.5, w.inset)
        uv, fwd = project(p, q)
        valid = (
            (fwd > 3.5)
            & (uv[:, 0] >= 0.012)
            & (uv[:, 0] <= 0.988)
            & (uv[:, 1] > 0.01)
            & (uv[:, 1] < aspect - 0.018)
            & w.valid
        )
        if valid.sum() < 4:
            return
        lo = self.cutoff(w, p, w.inset)
        gap = (w.limit - lo).clip(0) * valid
        area = w.step * gap.sum()
        if (gap > 0.42).sum() < 4 or area < 0.67:
            return
        return (
            round(float((area * ppm * inc**0.32) ** 0.5), 2),
            [round(float(x), 2) for x in (area, inc, ppm)],
            np.round(np.where(valid, lo, 25), 2).tolist(),
        )


def lasers(paths):
    # Clip before building the angular masks. A return from another
    # street can still block a sightline across two sections.
    centres = np.array([p[1:4] for group in cameras.values() for p in group.values()])
    tree = cKDTree(centres[:, :2])
    for path in paths:
        cropped = []
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
            for batch in file.chunk_iterator(230000):
                xy = np.stack([np.asarray(batch.x) - 1756000, 5919600 - np.asarray(batch.y)], 1)
                distance, idx = tree.query(xy, distance_upper_bound=84)
                height = np.asarray(batch.z)
                kind = np.asarray(batch.classification)
                near = (distance < 84) & (abs(height - centres[np.minimum(idx, len(centres) - 1), 2]) < 33)
                keep = near & np.isin(kind, [1, 2, 3, 4, 5, 6, 9, 17])
                if keep.any():
                    cropped.append(np.column_stack((xy[keep], height[keep], kind[keep])).astype('f4'))
        if not cropped:
            raise ValueError(f'No local laser coverage on {path}')
        np.save(cache / (path.stem + '.npy'), np.concatenate(cropped))


def scene(s):
    ids = set(id for f in cameras[s] for id in db['frames'][s + ':' + f])
    homes = [db['homes'][str(k)] for k in sorted(ids)]
    x, z = np.array(list(cameras[s].values()))[:, 1:3].T
    points = []
    lo, hi = np.array([x.min(), z.min()]) - 84, np.array([x.max(), z.max()]) + 84
    for file in sorted(cache.glob('*.npy')):
        a = np.load(file, mmap_mode='r')
        if ((a[:, :2] >= lo) & (a[:, :2] <= hi)).all(1).any():
            points.append(a)
    if not points:
        raise ValueError('Missing laser observations for ' + s)
    cloud = np.concatenate(points)
    return homes, cloud


def collect():
    out = []
    for s, frames in cameras.items():
        homes, cloud = scene(s)
        tree = cKDTree(cloud[:, :2])
        view = Horizon(cloud, homes)
        aspect = photo(next(iter(frames.values()))[0]).shape[0] / 2000
        stat = Counter()
        active = set()
        for h in homes:
            if not h['sample']:
                continue
            if not 2.2 <= h['wall'] <= 9:
                continue
            for i, line in enumerate(h['lines']):
                if not 2.16 < math.hypot(line[2] - line[0], line[3] - line[1]) < 42:
                    continue
                w = Wall(h, i)
                if not w.roof(cloud, tree):
                    continue
                views = []
                for f, p in frames.items():
                    v = view.quality(w, p, aspect)
                    if v:
                        views.append([v[0], int(f), *v[1], v[2]])
                if len(views) < 2:
                    continue
                views = sorted(views, reverse=True)[:5]
                stat['2+'] += 1
                if len(views) >= 3:
                    stat['3+'] += 1
                    active.add(w.id)
                limit = np.round(np.where(w.valid, w.limit, 0), 2).tolist()
                out.append([s, w.id, w.i, w.inset, limit, views])
        print('coverage', s, len(cloud), len(homes), stat, len(active), flush=True)
    return out


def leaf_depth(p, leaf):
    uv, depth = project(p, leaf)
    # A canopy mask in source coordinates. Small branches may
    # obstruct a low wall while people can still see beneath trees.
    grid = 690
    mask = np.full((530, grid), 100, 'f4')
    valid = (depth >= 1.3) & (uv[:, 0] >= 0) & (uv[:, 0] < 1) & (uv[:, 1] > 0) & (uv[:, 1] < 0.768)
    uv = np.int32(uv[valid] * grid)
    depth = depth[valid]
    for r0, r1 in [(1, 7), (7, 14), (14, 21), (21, 32), (32, 47), (47, 80)]:
        sel = (depth >= r0) & (depth < r1)
        if not sel.any():
            continue
        rad = round(grid * p[7] * 0.158 / (r0 * 0.41 + r1 * 0.59))
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (rad * 2 + 1, rad * 2 + 1))
        leaf = np.full_like(mask, 100)
        np.minimum.at(leaf, (uv[sel, 1], uv[sel, 0]), depth[sel])
        np.minimum(mask, cv2.erode(leaf, kernel), out=mask)
    return mask, grid


def extracts(picks):
    cameras_by_frame = defaultdict(list)
    for idx, (s, k, i, d, h, views) in enumerate(picks):
        for j, v in enumerate(views[:5]):
            cameras_by_frame[s, v[1]].append((idx, j))
    for s, frames in cameras.items():
        homes, cloud = scene(s)
        m = np.isin(cloud[:, 3], [3, 4, 5])
        plants = cloud[m, :3]
        tree = cKDTree(plants[:, :2])
        for f, p in frames.items():
            todo = cameras_by_frame[s, int(f)]
            if not todo:
                continue
            image = photo(p[0])
            leaf = plants[tree.query_ball_point(p[1:3], 85)]
            mask, grid = leaf_depth(p, leaf)
            for idx, j in todo:
                _, k, i, d, hi, views = picks[idx]
                w = Wall(db['homes'][str(k)], i)
                y0 = max(hi) + 0.24
                u, y = np.meshgrid(
                    np.arange(-1.04, w.width + 1.04, 1 / SCALE), np.arange(y0, 0.42, -1 / SCALE)
                )
                uv, depth = project(p, w.positions(y, d, u))
                rgb = cv2.remap(image, (uv * image.shape[1]).astype('f4'), None, cv2.INTER_LINEAR)
                z = cv2.remap(mask, (uv * grid).astype('f4'), None, cv2.INTER_NEAREST)
                alpha = np.uint8((z > depth - 0.5) & (depth >= 3.5)) * 255
                crop = np.dstack([rgb, alpha])
                if not cv2.imwrite(
                    str(out / f'{idx}_{j}.png'), cv2.cvtColor(crop, cv2.COLOR_RGBA2BGRA), [16, 1]
                ):
                    raise OSError('Failed to cache rectified photograph')
        print(s, flush=True)


class Trial:
    def __init__(self, n, row):
        self.n = n
        self.s, self.k, self.i, self.d0, hi, self.views = row
        self.home = db['homes'][str(self.k)]
        w = self.w = Wall(self.home, self.i)
        self.width = w.width
        self.y0 = max(hi) + 0.24
        self.origin = np.array([-1.04, self.y0])
        self.src = []
        ppu = SCALE
        self.u, self.y = np.meshgrid(
            np.arange(-1.04, w.width + 1.04, 1 / ppu), np.arange(self.y0, 0.42, -1 / ppu)
        )
        self.top = np.interp(self.u, w.cols, hi)
        for j, (score, f, area, inc, ppm, lo) in enumerate(self.views[:5]):
            p = cameras[self.s][str(f)]
            arr = cv2.cvtColor(cv2.imread(str(out / f'{n}_{j}.png'), -1), cv2.COLOR_BGRA2RGBA)
            watch = arr[:, :, 3] == 255
            offset = np.array(p[1:3]) - w.start
            dist = -offset @ w.inward
            ctr = np.array([offset @ w.along, p[3] - w.base])
            # Keep mask coordinates in world units. The small safety
            # margin deliberately excludes the eaves and wall junctions.
            base = (
                (self.y > np.interp(self.u, w.cols, lo))
                & (self.u > 0.365)
                & (self.u < w.width - 0.365)
                & (self.y < self.top)
            )
            mask = base & watch
            self.src.append((arr[:, :, :3], dist, ctr, mask, base))

    def align(self, j, d):
        # Perspective is already removed at d0. A parallel shift takes
        # the same points along camera rays, an affine scale on this grid.
        arr, dist, ctr, mask, base = self.src[j]
        scale = (dist + self.d0) / (dist + d)
        x, y = (ctr - self.origin) * (1 - scale) * [SCALE, -SCALE]
        matrix = np.float32([[scale, 0, x], [0, scale, y]])
        img = cv2.warpAffine(arr, matrix, arr.shape[1::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        return img

    def pairs(self):
        a = []
        for i, j in combinations(range(len(self.src)), 2):
            f, g = self.views[i], self.views[j]
            overlap = (self.src[i][3] & self.src[j][3]).sum() / SCALE**2
            all_ = (self.src[i][4] & self.src[j][4]).sum() / SCALE**2
            strength = math.sqrt(f[4] * g[4]) * math.sqrt(f[3] * g[3]) ** 0.41
            score = (overlap + 0.08 * all_) * strength**0.85
            a.append((float(score), i, j, round(float(overlap), 2), round(float(all_), 2)))
        return sorted(a, reverse=True)

    def rank(self):
        best = None
        for score, i, j, overlap, total in self.pairs():
            pair = self.src[i][3] & self.src[j][3]
            choices = [
                (float((pair & self.src[k][3]).sum() / SCALE**2), k)
                for k in range(len(self.src))
                if k != i and k != j
            ] or [(0, -1)]
            v, k = max(choices)
            value = score * (0.45 + 0.55 * min(1, v / (0.15 + overlap * 0.4)))
            if not best or value > best[0]:
                best = (float(value), i, j, k, overlap, v)
        return best

    def fit(self, i, j):
        # Peak correlation of rectified contrast across a depth sweep.
        mask = self.src[i][3] & self.src[j][3]
        mask = cv2.erode(mask.astype('u1'), np.ones((4, 4), 'u1')) > 0
        if mask.sum() < 100:
            return self.d0, 0.0, 0.0

        def pattern(k, d):
            im = self.align(k, d)
            gray = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype('f4')
            gray = cv2.GaussianBlur(gray, (3, 3), 0.76)
            x = cv2.Sobel(gray, -1, 1, 0)
            y = cv2.Sobel(gray, -1, 0, 1)
            den = np.sqrt(x * x + y * y + 38 * 38)
            return np.stack((x / den, y / den), -1)[mask]

        def score(d):
            a, b = pattern(i, d), pattern(j, d)
            return float(2 * (a * b).sum() / ((a * a + b * b).sum() + 0.13 * len(b)))

        depths = np.round(np.arange(max(self.d0 - 1.28, -1.65), min(self.d0 + 1.28, 2.27), 0.075), 3)
        raw = np.array([score(d) for d in depths])
        v = raw - 0.035 * (depths - self.d0) ** 2
        k = v.argmax()
        gap = v[k] - v[abs(depths - depths[k]) > 0.45].max()
        return (
            (float(depths[k]) if raw[k] > 0.14 and gap > 0.035 else self.d0),
            round(float(raw[k]), 3),
            round(float(gap), 3),
        )


def fields(im):
    r, g, b = im.astype('f4').transpose(2, 0, 1)
    y = (r + 2 * g + b) * 0.25
    leaves = (2 * g > r + b + 11) & (g >= r - 2)
    sky = (b > 1.18 * r + 5) & (b > g + 4)
    bad = (y < 22) | (y > 247) | leaves | sky

    def avg(t):
        return cv2.blur(t, (5, 5))

    mean = avg(y)
    sigma = np.sqrt(np.maximum(0, avg(y * y) - mean * mean))
    ok = (avg(bad.astype('f4')) < 0.065) & (sigma < 3.7 + mean * 0.093)
    return ok, avg(im.astype('f4'))


def rgb(values):
    return (np.rint(values).astype(int)).tolist()


def match(q, i, j, d):
    a, b = q.align(i, d), q.align(j, d)
    A = fields(a)
    B = fields(b)
    both = q.src[i][3] & q.src[j][3]
    m = q.src[i][4] & q.src[j][4]
    m &= q.src[i][3] | q.src[j][3]
    m = cv2.erode(m.astype('u1'), np.ones((3, 3), 'u1')).astype(bool)
    c0, c1 = A[1], B[1]
    mean = (c0 + c1) * 0.5
    error = abs(c0 - c1).max(2)
    ok = A[0] & B[0] & m & (error < 9 + 0.069 * mean.mean(2))
    if ok.sum() < 26:
        return
    # Neighbourhood of the dominant diffuse colour.
    v = mean[ok]
    Y = v.mean(1)
    w = np.where(both[ok], 1, 0.28) * np.sqrt(Y / 96).clip(0.69, 1.4) / (1 + (error[ok] / 13) ** 2)
    spread = np.column_stack([Y * 0.61, v[:, 0] - v[:, 1], v[:, 1] - v[:, 2]])
    cells = np.round(spread / [5, 3, 3]).astype(int)
    values, inverse = np.unique(cells, axis=0, return_inverse=True)
    density = np.bincount(inverse.reshape(-1), weights=w)
    tree = cKDTree(values * np.array([1 / 1.45, 0.48, 0.48]))
    nearby = tree.query_ball_tree(tree, 2.37)
    scores = np.array([density[k].sum() for k in nearby])
    key = scores.argmax()
    active = np.isin(inverse.reshape(-1), nearby[key])
    body = np.median(v[active], axis=0)
    active = np.abs(v - body).max(1) < 12.8
    if active.sum() < 22:
        return
    good = ok.copy()
    good[ok] = active
    px = cv2.distanceTransform(good.astype('u1'), cv2.DIST_L2, 3)
    # Do not take a colour from a single small spot.
    area = round(float(active.sum() / SCALE**2), 3)
    frac = round(float(active.sum() / len(active)), 3)
    agree = round(float(both[good].mean()), 3)
    strength = (px**0.8) * (1.0 + both * 1.45) * np.exp(-error / 26)
    iy, ix = np.unravel_index(strength.argmax(), strength.shape)
    if np.max(np.hypot(q.u[good] - q.u[iy, ix], q.y[good] - q.y[iy, ix])) <= 0.58:
        return
    return good, area, frac, agree


def median_test(q, i, j, mask, d):
    a, b = q.align(i, d), q.align(j, d)
    pa, pb = a[mask], b[mask]
    raw = np.median([pa, pb], axis=1)
    body = np.median(raw, axis=0)
    # Choose the third photo only by pose, expected resolution and
    # depth masks. Its RGB never enters the plane or material estimate.
    candidates = []
    for k, (score, f, area, inc, ppm, lo) in enumerate(q.views[:5]):
        if k in [i, j] or any(abs(f - q.views[v][1]) > 7 for v in (i, j)):
            continue
        visible = mask & q.src[k][4]
        clear = mask & q.src[k][3]
        merit = (visible.sum() * 0.09 + clear.sum()) * ppm**0.5
        if visible.sum() >= 36:
            candidates.append((merit, k))
    if not candidates:
        return
    _, t = max(candidates)
    hold = q.align(t, d)
    valid = mask & q.src[t][4]
    clear = mask & q.src[t][3]
    if clear.sum() > max(48, 0.2 * valid.sum()):
        valid = clear
    colors = hold[valid]
    med = np.median(colors, axis=0)
    points = (abs(colors.astype('f4') - body).max(1) < 19).mean()
    return (
        [
            float(s)
            for s in [abs(raw[1] - raw[0]).max(), abs(med - body).mean(), points, valid.sum() / SCALE**2]
        ],
        int(t),
        [rgb(r) for r in raw] + [rgb(med)],
    )


def white(q, lights):
    # A route-level lighting control depends on the oriented wall,
    # never on how pale the wall we are trying to measure happens to be.
    turn = math.degrees(math.atan2(q.w.along[1], q.w.along[0])) % 360
    for lo, hi, setting in lights[q.s]:
        if lo <= turn < hi:
            return setting


def channels(colour):
    return np.array([colour >> k & 255 for k in (16, 8, 0)])


def inspect(q, lights, work):
    _, i, j, *_ = q.rank()
    d, corr, gap = q.fit(i, j)
    if corr < 0.105 or abs(d) > 1.65:
        return
    found = match(q, i, j, d)
    if not found:
        return
    mask, area, dominance, overlap = found
    if area < 0.23 or dominance < 0.33 or (overlap < 0.3 and corr < 0.45):
        return
    result = median_test(q, i, j, mask, d)
    if not result:
        return
    (change, err, fraction, support), t, data = result
    if change >= 14:
        return
    index = [q.views[v][1] for v in (i, j, t)]
    if len({cameras[q.s][str(v)][0] for v in index}) != 3:
        return
    prior = q.home['prior'][q.i]
    stamp = q.home['sample'][1]
    known = q.home['known'].get(str(q.i))
    reference = white(q, lights)
    body = None
    if reference:
        gain = [233, 232, 226] / np.array(reference)
        body = rgb(np.clip(np.mean(data[:2], axis=0) * gain, 16, 242))
    record = [q.s, q.k, q.i, stamp, *index, prior]
    passed = err <= 13 and fraction >= 0.52 and support > 0.125 and body is not None
    # These extracts let a reviewer identify mixed storeys, signs, fences,
    # vehicles and pre-construction photos. They must stay out of the bundle.
    views = []
    for v in (i, j, t):
        img = q.align(v, d)
        contours, _ = cv2.findContours(mask.astype('u1'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(img, contours, -1, (255, 63, 61), 1)
        views.append(img)
    key = f'{q.s}_{q.k}_{q.i}'
    image = np.vstack(views)[:, :, ::-1]
    if not cv2.imwrite(str(work / (key + '.jpg')), image, [1, 94]):
        raise OSError(key)
    return dict(
        record=record,
        known=known,
        depth=d,
        corr=corr,
        gap=gap,
        area=area,
        dominance=dominance,
        visibility=overlap,
        change=change,
        held_error=err,
        agreement=fraction,
        held_area=support,
        medians=data,
        white=reference,
        tone=body,
        accepted=passed,
    )


def encode(q, row):
    r, g, b = row['tone']
    edge = q.home['lines'][q.i]
    return [*q.home['sample'], *[round(x * 10) for x in edge[:4]], (r << 16) | (g << 8) | b]


def table(rows):
    return (
        '// Generated by scripts/auckland/panel-tints.py. See panel-tints.md.\n'
        '// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See public/credits.txt.\n'
        'export const panelTints=[\n'
        + ',\n'.join('  ' + json.dumps(r, separators=(',', ':')) for r in rows)
        + '\n]\n'
    )


def report(label, errors):
    if not errors:
        return
    values = np.abs(errors).mean(2)
    print(
        label,
        len(values),
        'MAE',
        values.mean(0).round(2),
        'median',
        np.median(values, 0).round(2),
        'improved',
        int(np.sum(values[:, 1] < values[:, 0])),
    )


def evaluate(picks, config, lights, work, commitments):
    wanted = {tuple(r) for r in config['reviewed']}
    diagnostics = []
    proposals = {}
    controls = []
    by_gain = {gain: [] for gain in (1, 0.85, 1.15)}
    for n, site in enumerate(picks):
        if len(site[-1]) < 3:
            continue
        q = Trial(n, site)
        row = inspect(q, lights, work)
        if row is None:
            continue
        diagnostics.append(row)
        if not row['accepted']:
            continue
        key = tuple(row['record'])
        estimates = np.array([channels(key[-1]), row['tone']])
        if row['known'] is not None:
            controls.append(estimates - channels(row['known']))
        elif key in wanted:
            if key in proposals:
                raise ValueError(f'Duplicate match for {key}')
            proposals[key] = encode(q, row)
            audit = np.array(row['medians'][2]) * [233, 232, 226] / row['white']
            for factor, delta in by_gain.items():
                delta.append(estimates - np.clip(audit * factor, 16, 242))
    (work / 'review.json').write_text(json.dumps(diagnostics, indent=1))
    print(
        'Candidates with photo checks', len(diagnostics), 'passing', sum(r['accepted'] for r in diagnostics)
    )
    report('Previously measured walls', controls)
    for gain, delta in by_gain.items():
        report(f'Reviewed, held gain {gain}', delta)
    if not commitments:
        return
    missing = wanted - proposals.keys()
    if missing:
        raise ValueError(f'Missing, changed or superseded review {missing}')
    if not wanted:
        raise ValueError('No reviewed cases')
    if len(set(q[1] for q in wanted)) != len(config['reviewed']):
        raise ValueError('Only one additional elevation per home')
    if np.any(np.abs(by_gain[1]).mean(2)[:, 1] >= np.abs(by_gain[1]).mean(2)[:, 0]):
        raise ValueError('Held-out frame contradicts an approved change')
    return table(proposals[tuple(r)] for r in config['reviewed'])


def main():
    global dirs, cameras, db, cache, out
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--photos', nargs='+', required=True, type=Path)
    cli.add_argument('--laser', nargs='+', required=True, type=Path)
    cli.add_argument('--work', required=True, type=Path)
    cli.add_argument('--controls', type=Path, default=here / 'panel-tints.json')
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = cli.parse_args()
    config = json.loads(args.controls.read_text())
    sources = json.loads((here / 'street-cladding.json').read_text())['sequences']
    dirs = args.photos
    light = {}
    cameras = {}
    for s, site in config['cameras'].items():
        shared = {str(i): sources[s]['frames'][str(i)] for i in site['shared']}
        if shared.keys() & site['extra'].keys():
            raise ValueError('Repeated frame')
        cameras[s] = {**shared, **site['extra']}
        light[s] = []
        for start, end, control in site['light']:
            whitepoint = sources[s]['white'][control] if isinstance(control, str) else control
            if len(whitepoint) != 3 or min(whitepoint) < 48 or max(whitepoint) > 254:
                raise ValueError('Invalid neutral for ' + s)
            light[s].append((start, end, whitepoint))
    work = args.work
    cache = work / 'laser'
    out = work / 'views'
    cache.mkdir(parents=True, exist_ok=True)
    out.mkdir(exist_ok=True)
    if any(cache.glob('*.npy')):
        raise ValueError('Use a new work directory')
    poses = work / 'calibrations.json'
    poses.write_text(json.dumps(cameras))
    world = work / 'world.json'
    subprocess.run(
        ['node', '--v8-pool-size=1', str(here / 'panel-views.mjs'), str(poses), str(world)], check=True
    )
    db = json.loads(world.read_text())
    tiles = []
    for tile in config['tiles']:
        files = [directory / f'{tile}.laz' for directory in args.laser]
        path = next((f for f in files if f.is_file()), None)
        if path is None:
            raise FileNotFoundError(f'Expected {tile}.laz in a laser source directory')
        tiles.append(path)
    lasers(tiles)
    picks = collect()
    (work / 'visibility.json').write_text(json.dumps(picks))
    extracts(picks)
    photo.cache_clear()
    result = evaluate(picks, config, light, work, args.check or args.write)
    release = here.parents[1] / 'src/auckland/architecture-panel-tints-data.js'
    if args.write:
        release.write_text(result)
    if args.check and release.read_text() != result:
        raise ValueError('Published tints differ from measurement')


if __name__ == '__main__':
    main()
