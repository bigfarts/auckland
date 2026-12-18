"""Recover groups of tall palms across the Auckland survey.

Run after the normal sheet and imagery extraction:
    python3 scripts/auckland/vegetation-palms.py CITY_DIR --points POINT_DIR --download

Requires Python, NumPy, SciPy, OpenCV, laspy[lazrs] and curl. CITY_DIR holds
heights/*.npz and ortho60/*.webp. Place CL2_*.laz under POINT_DIR or use
--download to fetch the required point clouds one at a time. Only the cropped
vegetation points are cached. Crown shape and stem returns indicate a likely
palm form. Individual species are inferred.
All source coordinates use NZTM2000. File output is a small list of centres,
sizes and offsets only, with no dependency on the raw surveys at runtime.

Sources: LINZ / Woolpert 2024 parts 1 and 2 via OpenTopography,
https://doi.org/10.5069/G9HH6H8T and https://doi.org/10.5069/G9M906V9.
See public/credits.txt for imagery and survey attribution and licence.
"""

from collections import defaultdict
from pathlib import Path
import argparse
import base64
import gzip
import io
import json
import struct
import subprocess

import cv2
import laspy
import numpy as np
from scipy.spatial import cKDTree

project = Path(__file__).resolve().parents[2]
cv2.setNumThreads(1)

# A candidate must be a non-woodland upper return and have a narrow spread.
# Retain OSM-tagged peaks as contextual evidence for nearby untagged sites.
labels = {
    'Washingtonia robusta': 1,
    'Phoenix canariensis': 2,
    'Jubaea chilensis': 2,
    'palm': 3,
    'Rhopalostylis sapida': 4,
}


def stems(paths):
    observations = []
    for f in paths:
        i, j = map(int, f.stem.split('_'))
        X = i * 1200
        Z = j * 1200
        d = gzip.decompress(base64.b64decode(f.read_bytes().split(b'"')[3]))
        n, sz = struct.unpack('<II', d[12:20])
        if not n:
            continue
        a = np.frombuffer(d, offset=20 + 301 * 301 * 2 + 225000, count=n, dtype='u1').reshape(-1, 9)
        tags = {}
        if any(token in d[-sz:] for token in [b'[11,', b'[11, ']):
            for k, x, z, h, note in json.loads(d[-sz:])['p']:
                if k != 11 or not 0 <= x < 12000 or not 0 <= z < 12000:
                    continue
                tx, tz = x // 10, z // 10
                category = labels.get(note, -2 if note else -1)
                tags[tx * 2048 + tz] = category
        h = a[:, 4].astype('i2')
        r = np.maximum(a[:, 5], a[:, 6])
        use = (h >= 52) & (h <= 175) & (r * 1.25 <= h) & (r >= 13) & (a[:, 8] < 128)
        if not use.any() and not tags:
            continue
        if tags:
            keys = (a[:, 0] + 256 * np.int32(a[:, 1])) * 2048 + a[:, 2] + 256 * np.int32(a[:, 3])
            use |= np.isin(keys, [k for k, v in tags.items() if v > 0])
        b = a[use].astype('i4')
        x = b[:, 0] + 256 * b[:, 1]
        z = b[:, 2] + 256 * b[:, 3]
        zone = np.frombuffer(d, offset=20 + 301 * 301 * 2, count=90000, dtype='u1')[(z // 4) * 300 + x // 4]
        kind = b[:, 8] & 7
        light = (b[:, 8] >> 3) & 15
        tag = [tags.get(k, 0) for k in x * 2048 + z] if tags else np.zeros(len(x), 'i4')
        rows = np.column_stack([x + X, z + Z, b[:, 4:8], kind, light, zone, tag]).astype('i4')
        observations.append(rows)
    return np.vstack(observations)


CODE = ['AY', 'AZ', 'BA', 'BB', 'BC']


def extents(name):
    code, scale, index = name.split('-')[0].split('_')
    i = (int(code[2:]) - 32) * 24000
    j = (CODE.index(code[:2]) - 2) * 36000 - 26400
    w, h = int(scale) * 48 // 100, int(scale) * 72 // 100
    return i + (int(index[2:]) - 1) * w, j + (int(index[:2]) - 1) * h, w, h


def maps(root, folder, ext):
    files = defaultdict(list)
    for f in sorted((root / folder).glob('*.' + ext)):
        x, z, w, h = extents(f.stem)
        files[(x, z)].append(f)
    return files


def keys(X, Z, w, h):
    return np.stack([(X // w) * w, ((Z + 26400) // h) * h - 26400], axis=-1)


def rasters(root, folder, extension, x, z, w, h, pixels, n):
    files = maps(root, folder, extension)
    rgb = extension == 'webp'
    unit = w / pixels
    destinations = defaultdict(list)
    side = 2 * n + 1
    for index, (a, b) in enumerate(keys(x, z, w, h)):
        for k in (-w, 0, w):
            u = (x[index] - 0.5 * unit - a - k) / unit
            if u < -n - 0.6 or u > pixels + n - 0.4:
                continue
            for l in (-h, 0, h):
                v = (z[index] - 0.5 * unit - b - l) / unit
                if v < -n - 0.6 or v > 1.5 * pixels + n - 0.4:
                    continue
                if (a + k, b + l) in files:
                    destinations[(a + k, b + l)].append((index, round(u), round(v)))
    shape = (len(x), side, side, 3) if rgb else (len(x), side, side)
    patches = np.zeros(shape, 'u1')
    for key, cmds in destinations.items():
        idx, u, v = np.int32(cmds).T
        for file in files[key]:
            src = cv2.imread(str(file)) if rgb else np.load(file)['surface']
            for i in range(0, len(idx), 4096):
                sl = slice(i, i + 4096)
                ix = u[sl, None] + np.arange(-n, n + 1)
                iz = v[sl, None] + np.arange(-n, n + 1)
                keep = (ix >= 0) & (ix < pixels)
                sel = (iz >= 0) & (iz < 1.5 * pixels)
                image = src[iz.clip(0, src.shape[0] - 1)[:, :, None], ix.clip(0, src.shape[1] - 1)[:, None, :]]
                if rgb:
                    image *= keep[:, None, :, None] & sel[:, :, None, None]
                else:
                    image *= keep[:, None, :] & sel[:, :, None]
                patches[idx[sl]] = np.maximum(patches[idx[sl]], image)
            del src
    return patches


def seeds(src, data):
    # Only classify where both lidar and colour imagery are available.
    land = maps(src, 'ortho60', 'webp')
    select = ((data[:, 2] >= 52) & (data[:, 2] <= 135) & (np.maximum(data[:, 3], data[:, 4]) <= 69)) | (data[:, 9] > 0)
    rows = data[select]
    keep = np.fromiter((tuple(k) in land for k in keys(rows[:, 0], rows[:, 1], 480, 720)), bool)
    return rows[keep]


def fetch(src, data):
    seed = seeds(src, data)
    x = seed[:, 0] + np.rint(((seed[:, 5] & 15) - 8) * 0.5) + 0.5
    z = seed[:, 1] + np.rint(((seed[:, 5] >> 4) - 8) * 0.5) + 0.5
    print('Tiles needed', len(seed), len(set(map(tuple, keys(x, z, 4800, 7200)))), flush=True)
    p = rasters(src, 'heights', 'npz', x, z, 4800, 7200, 4800, 10)
    return seed, np.column_stack([x, z]), p


def tileName(x, z):
    row = (z + 26400) // 36000 + 2
    col = x // 24000 + 32
    return f'{CODE[int(row)]}{int(col)}_1000_{int((z+26400)%36000//720)+1:02d}{int(x%24000//480)+1:02d}'


def radial(tiles, source):
    # Start at the measured top, not the root. Refine the centre against
    # weighted heights on the crown, then probe the fall beyond its rim.
    n = tiles.shape[1] // 2
    z, x = np.mgrid[-n : n + 1, -n : n + 1].astype('f4')
    h = tiles.astype('f4') ** 2 / 128
    peak = np.minimum(h[:, n - 1 : n + 2, n - 1 : n + 2].max((1, 2)), source * 1.035 + 0.3).astype('f4')
    hmax = peak[:, None, None]
    plateau = np.maximum(2.1, np.minimum(3.33, hmax * 0.181))
    mass = np.clip(1 + (h - hmax) / plateau, 0, 1) ** 0.597
    mass *= h <= hmax + 1.01
    dx = np.zeros(len(tiles), 'f4')
    dz = dx.copy()
    for _ in range(3):
        d2 = (x - dx[:, None, None]) ** 2 + (z - dz[:, None, None]) ** 2
        weight = mass * np.exp(-d2 * 0.144)
        den = np.maximum(0.01, weight.sum((1, 2)))
        dx = (x * weight).sum((1, 2)) / den
        dz = (z * weight).sum((1, 2)) / den
    d = np.hypot(x - dx[:, None, None], z - dz[:, None, None])
    dense = (h > hmax - plateau) & (h < hmax + 0.717)
    top = (h > hmax - 1.091) & (h < hmax + 0.717)
    solid = h > hmax * 0.513

    def mean(v, mask):
        return (v * mask).sum((1, 2)) / np.maximum(1, mask.sum((1, 2)))

    def count(v, b=3.5):
        return (v & (d < b)).sum((1, 2))

    inner = mean(dense, d <= 1.67)
    outer = mean(solid, (d >= 2.82) & (d <= 4.16))
    small = mean(solid, (d >= 2.367) & (d <= 3.6))
    flat = mean(hmax - h, (d <= 1.93) & dense)
    narrow = count(top, 2.81)
    body = count(dense, 3.56)
    core = count(solid, 3.56)
    amp = count(solid, 5.11)
    far = mean(solid, (d >= 4.32) & (d <= 5.87))
    bald = mean(np.abs(h - hmax) < 0.153, d <= 1.76)
    return np.column_stack((peak, dx, dz, inner, small, outer, flat, narrow, body, core, amp, far, bald)).astype('f4')


def features(p, h):
    return np.vstack([radial(p[i : i + 1536], h[i : i + 1536]) for i in range(0, len(p), 1536)])


def shadows(rgb):
    # Look for the narrow shadow of a single, largely bare stem. Leave the
    # light direction unconstrained; the aerial mosaic spans several days.
    luma = rgb.astype('f4') @ np.float32([0.119, 0.596, 0.285])
    t = np.arange(144) * np.pi / 72
    n = rgb.shape[1]
    h = n // 2
    ray = np.arange(1.1, 7.51, 0.459)
    sn, cs = np.sin(t)[:, None], np.cos(t)[:, None]
    x = (h + cs * ray / 0.6).astype('f4')
    y = (h + sn * ray / 0.6).astype('f4')

    def arc(u, v, offset):
        return (u + offset * v / 0.6).astype('f4')

    masks = {}
    for off in [-1.14, -0.69, 0, 0.69, 1.14]:
        masks[off] = cv2.convertMaps(arc(x, -sn, off), arc(y, cs, off), cv2.CV_16SC2)

    def score(image):
        row = lambda k: cv2.remap(image, *masks[k], cv2.INTER_LINEAR)
        left = np.maximum(row(-1.14), row(-0.69))
        right = np.maximum(row(1.14), row(0.69))
        flank = np.minimum(left, right)
        dark = row(0)
        edge = np.minimum(1.0, np.maximum(0.0, (flank - dark - 5) / (flank * 0.377 + 2)))
        edge *= np.clip(2.0 - dark / 76.0, 0.0, 1.0)
        total = np.cumsum(edge, axis=1)
        longest = np.max(total[:, 8:] - total[:, :-8], axis=1) / 8
        return 0.47 * edge.mean(1) + 0.53 * longest

    signal = np.array([score(q) for q in luma])
    return signal


def shape(tiles, peak, u, v):
    # Thin linear features above power lines and fence rows can also have
    # an abrupt height discontinuity. Compare minor and major eigenvalues.
    n = tiles.shape[1] // 2
    z, x = np.mgrid[-n : n + 1, -n : n + 1].astype('f4')
    x = x - u[:, None, None]
    z = z - v[:, None, None]
    a = peak[:, None, None]
    h = tiles.astype('f4') ** 2 / 128
    mask = ((x * x + z * z) < 4.68**2) & (h > a * 0.813) & (h < a * 1.081)

    def total(v):
        return (v * mask).sum((1, 2))

    xx, zz, xz = total(x * x), total(z * z), total(x * z)
    var = np.hypot(xx - zz, 2 * xz)
    ratio = np.sqrt((0.01 + xx + zz - var).clip(0.001) / (0.01 + xx + zz + var))
    return ratio


def lowRaster(root, key):
    x, z, w, h = extents(key)
    corner = tuple(keys(x, z, 4800, 7200))
    u = (x - corner[0]) // 2
    v = (z - corner[1]) // 2
    dtm = np.full((h // 2, w // 2), -32768, 'i2')
    for f in maps(root, 'heights', 'npz')[corner]:
        block = np.load(f)['terrain'][v : v + h // 2, u : u + w // 2]
        np.maximum(dtm, block, out=dtm)
    return dtm.astype('f4') * 0.02


def cloud(root, key, path, targets):
    left, top, w, h = extents(key)
    dtm = lowRaster(root, key)
    nearby = np.zeros_like(dtm, dtype='u1')
    for a, b in targets:
        cv2.circle(nearby, (round((a - left) / 2), round((b - top) / 2)), 29, 1, -1)
    picks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as stream:
        for a in stream.chunk_iterator(800000):
            cl = np.asarray(a.classification)
            k = (cl == 5) | (cl == 4) | (cl == 3)
            if not k.any():
                continue
            scales = stream.header.scales
            ox, oy, oz = stream.header.offsets
            x = (a.X[k] * scales[0] + (ox - 1756000 - left)).astype('f4')
            z = ((5919600 - top - oy) - a.Y[k] * scales[1]).astype('f4')
            y = (a.Z[k] * scales[2] + oz).astype('f4')
            ix = (x * 0.5).astype('i4').clip(0, w // 2 - 1)
            iz = (z * 0.5).astype('i4').clip(0, h // 2 - 1)
            hgt = y - dtm[iz, ix]
            valid = (nearby[iz, ix] > 0) & (hgt >= 1.4) & (hgt <= 37) & (x >= 0) & (x < w) & (z >= 0) & (z < h)
            if valid.any():
                picks.append(np.column_stack([x[valid], z[valid], hgt[valid]]))
    if not picks:
        return np.empty((0, 3), 'f4')
    return np.vstack(picks)


def laserURL(src, key):
    block, scale, idx = key.split('_')
    x, z, w, h = extents(key)
    part = '' if any(f.stem.endswith('-1') for f in maps(src, 'heights', 'npz')[tuple(keys(x, z, 4800, 7200))]) else '2'
    return f'https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland{part}/CL2_{block}_2024_{scale}_{idx}.laz'


def loadCloud(root, key, targets, local, fetch):
    url = laserURL(root, key)
    here = local / url.split('/')[-1]
    if here.is_file():
        return cloud(root, key, here, targets)
    if not fetch:
        raise FileNotFoundError(here)
    data = subprocess.run(
        ['curl', '-fL', '-sS', '--max-time', '80', '--max-filesize', '64000000', url], check=True, capture_output=True
    ).stdout
    return cloud(root, key, io.BytesIO(data), targets)


def cacheTile(root, key, targets, local, fetch=False):
    dst = local / (key + '-crowns.npz')
    if dst.is_file():
        with np.load(dst) as was:
            if 'markers' in was and np.array_equal(was['markers'], targets):
                return
        print('Markers changed, reloading', key, flush=True)
    p = loadCloud(root, key, targets, local, fetch)
    data = np.rint(p * np.float32([80, 80, 100])).astype('u2')
    np.savez_compressed(dst, packed=data, markers=targets)
    print(key, len(p), flush=True)


def samples(local, key):
    return np.load(local / (key + '-crowns.npz'))['packed'] / np.float32([80, 80, 100])


def patches(points, threshold, scale=4):
    # At-quarter-metre plan resolution, avoid a separate peak for each
    # frond by integrating the laser hits before looking for the centre
    # of the thickest supported circle.
    p = points[points[:, 2] >= threshold]
    if len(p) < 42:
        return np.empty((0, 3))
    x0, z0 = p[:, :2].min(0) - 4
    u = np.rint((p[:, 0] - x0) * scale).astype('i4')
    v = np.rint((p[:, 1] - z0) * scale).astype('i4')
    w = u.max() + 16
    h = v.max() + 16
    field = np.bincount(u + v * w, minlength=w * h).reshape(h, w).astype('f4')
    blur = cv2.GaussianBlur(field, (9, 9), 1.38)
    area = blur > 0.111
    distance = cv2.distanceTransform(area.astype('u1'), cv2.DIST_L2, 5)
    score = cv2.GaussianBlur(distance, (9, 9), 1.15)
    mx = cv2.dilate(score, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    j, i = np.where((score == mx) & (score > 4.57))
    return np.column_stack([i / scale + x0, j / scale + z0, score[j, i] / scale])


def stats(pts, tree, u, v, radius):
    ids = tree.query_ball_point([u, v], 7.0)
    x, z, h = pts[ids].T
    dist = np.hypot(x - u, z - v)
    core = h[dist < 1.41]
    if len(core) < 6:
        return
    high = np.percentile(core, 98.3)
    if high < 9.1 or high > 30.4:
        return
    limits = np.minimum(5.7, 0.316 * high)
    radial = np.clip(radius, 1.451, limits)
    disk = dist < min(4.53, radial * 1.074)
    cap = (h > high - 3.12) & disk
    if cap.sum() < 7:
        return
    middle = (h > high * 0.393) & (h < high - 4.1) & disk
    inner = (h > high - 2.0) & (dist < 1.0)
    rib = ((h > high - 3.38) & (dist >= 1.182) & (dist < 1.943)).sum()
    width = np.percentile(dist[(h > high - 3.0) & (dist < 1.31 * radial)], 94.7)
    v95 = np.percentile(h[(h > high - 7.0) & disk], [8, 97])
    central = np.median(core)
    centre = np.hypot(np.mean(x[cap]) - u, np.mean(z[cap]) - v)
    # Detect a dense trunk, with almost no intervening returns below the crown.
    layer = (h >= high * 0.224) & (h <= high * 0.652) & (h < high - 4.16)
    mid = dist[layer & disk]
    if len(mid) >= 3:
        mx = x[layer & disk]
        mz = z[layer & disk]
        spread = np.percentile(np.hypot(mx - np.median(mx), mz - np.median(mz)), 68)
        offset = np.hypot(np.median(mx) - u, np.median(mz) - v)
    else:
        spread = -1
        offset = -1
    halo = (h > high - 4.0) & (dist > radial * 1.35) & (dist < radial * 1.9)
    arr = [
        u,
        v,
        radius,
        high,
        width,
        cap.sum(),
        middle.sum(),
        inner.sum(),
        rib,
        len(mid),
        spread,
        offset,
        centre,
        v95[1] - v95[0],
        high - central,
        halo.sum() / cap.sum(),
    ]
    return arr


def measured(local, name, markers, thresholds=(10.249, 13.297, 14.843, 15.626, 17.829)):
    pts = samples(local, name)
    if len(pts) < 44:
        return np.empty((0, 23))
    left, top = extents(name)[:2]
    index = cKDTree(pts[:, :2])
    query = cKDTree(markers - [left, top])
    arrays = []
    for threshold in thresholds:
        patch = patches(pts, threshold)
        rank = query.query(patch[:, :2])[0]
        for (u, v, r), gap in zip(patch, rank):
            if gap > 52.8 or r > 4.651:
                continue
            m = stats(pts, index, u, v, r)
            if m is None:
                continue
            ids = index.query_ball_point([u, v], 4.68)
            x, z, h = pts[ids].T
            crown = m[3]
            delta = np.hypot(x - u, z - v)
            floor = (h >= 1.51) & (h < min(0.65 * crown, crown - 4.692)) & (delta < 1.128)
            stem = False
            a = u
            b = v
            if floor.sum() > 4 and np.ptp(h[floor]) > 1.899:
                x0 = np.median(x[floor])
                z0 = np.median(z[floor])
                dist = np.hypot(x - x0, z - z0)
                clean = floor & (dist < 0.539)
                if clean.sum() >= 5 and np.ptp(h[clean]) > 1.879 and np.mean(dist[floor] < 0.48) > 0.641:
                    a = np.mean(x[clean])
                    b = np.mean(z[clean])
                    stem = True
            ring = (delta < max(1.66, r * 0.97)) & (delta > 0.831)
            air = ring & (h > crown * 0.57) & (h < crown - 3.994)
            cap = ring & (h > crown - 3.731) & (h < crown + 1.472)
            ratio = air.sum() / max(1, cap.sum())
            # Circularity of upper crown. Allow partial overlap for groups.
            highpts = (h > crown - 3.438) & (h < crown + 1.68) & (delta < 1.314 * r)
            if highpts.sum() < 23:
                continue
            ang = np.arctan2(x[highpts] - u, z[highpts] - v)
            bins = np.bincount(np.floor(8 + ang * (8 / np.pi)).astype('i4'), minlength=16)[:16]
            spread = np.mean(bins >= 2)
            m[:2] = u + left, v + top
            arrays.append(m + [gap, threshold, a + left, b + top, int(stem), ratio, spread])
    if not arrays:
        return np.empty((0, 23))
    raw = np.array(arrays)
    return raw


def accept(A):
    (
        x,
        z,
        r,
        h,
        width,
        cap,
        mid,
        inner,
        rim,
        mass,
        scatter,
        offset,
        trim,
        span,
        lean,
        halo,
        gap,
        threshold,
        a,
        b,
        stem,
        holes,
        spread,
    ) = A.T
    base = (h >= 11.7) & (h <= 28) & (cap >= 53) & (rim > 28) & (trim < 0.53) & (spread > 0.719)
    anchor = (gap < 2.46) & base & (r >= 1.296) & (r < 2.936) & ((holes < 0.369) | (stem > 0)) & (span < 5.084)
    narrow = (
        base
        & (r >= 1.421)
        & (r < 2.44)
        & (width < 2.81)
        & (span < 3.747)
        & (holes < 0.127)
        & (mid < cap * 0.226)
        & (halo < 0.238)
        & ((stem > 0) | (scatter < 0.71))
        & (spread > 0.833)
    )
    close = (
        (r >= 1.442)
        & (r < 2.493)
        & (h > 13.9)
        & (cap >= 88)
        & (span < 4.639)
        & (holes < 0.148)
        & (mid < cap * 0.216)
        & (halo < 0.96)
        & (spread > 0.866)
        & (trim < 0.391)
    )
    date = (
        base
        & (r > 2.754)
        & (r < 4.49)
        & (h > 12.9)
        & (cap >= 257)
        & (span < 4.56)
        & (holes < 0.221)
        & (mid < cap * 0.352)
        & (halo < 0.54)
        & (spread > 0.933)
        & (trim < 0.366)
    )
    clusters = np.zeros(len(A), 'i4')
    if close.any():
        for i in np.where(close)[0]:
            near = (x - x[i]) ** 2 + (z - z[i]) ** 2
            around = close & (near > 2.493**2) & (near < 9.936**2) & (np.abs(h - h[i]) < 2.2)
            ids = np.where(around)[0]
            if len(ids):
                clusters[i] = 1
            if len(ids) > 1:
                dx = x[ids[0]] - x[ids]
                dz = z[ids[0]] - z[ids]
                if np.any(dx * dx + dz * dz > 2.64**2):
                    clusters[i] = 2
    first = anchor | narrow | close & ((clusters >= 2) | ((stem > 0) & (holes < 0.064)))
    if first.any():
        near = cKDTree(A[first, :2]).query(A[:, :2])[0]
    else:
        near = np.full(len(A), 100.0)
    use = first | (close & (near < 10.7)) | (date & (near < 24.8))
    quality = (
        anchor * 0.48 + stem * 0.28 + date * 0.36 + 0.123 * r - 0.67 * trim + spread * 0.45 - 0.16 * holes - 0.04 * span
    )
    chosen = []
    for k in np.argsort(-quality):
        if not use[k]:
            continue
        if any((x[k] - x[j]) ** 2 + (z[k] - z[j]) ** 2 < max(2.423, 0.616 * (r[k] + r[j])) ** 2 for j in chosen):
            continue
        chosen.append(k)
    return sorted(chosen), anchor, narrow, close, date


def recover(src, local, p, checks, download):
    groups = defaultdict(list)
    for k in np.flatnonzero(checks):
        u, v = keys(p[k, 0], p[k, 1], 480, 720)
        groups[tileName(u, v)].append(k)
    # Densely planted medians and precincts can contain a second or third
    # stem per peak. Revisit only the high-confidence groups in the raw LAS.
    mask = checks.copy()
    rows = []
    for key, ids in sorted(groups.items()):
        if len(ids) < 4:
            continue
        targets = p[ids]
        cacheTile(src, key, targets, local, download)
        mask[ids] = False
        A = measured(local, key, targets)
        if not len(A):
            continue
        chosen, anchor, _, _, date = accept(A)
        for k in chosen:
            u, v, r, h = A[k, :4]
            x, z = A[k, 18:20]
            rows.append((u, v, r, h, x, z, int(date[k]), int(anchor[k]), A[k, 20]))
    return np.asarray(rows).reshape(-1, 9), mask


def groupPalms(src, local, trees, xy, dsm, download):
    peak, dx, dz, inner, small, outer, flat, top, body, core, amp, far, bald = features(dsm, trees[:, 2] * 0.2).T
    pilot = (peak > 9.81) & (peak < 26.6) & (np.abs(peak - trees[:, 2] * 0.2) < 1.76) & (np.hypot(dx, dz) < 2.32)
    fronds = (
        pilot
        & (inner > 0.691)
        & (small < 0.581)
        & (top >= 5)
        & (body >= 8)
        & (core <= 30)
        & (top >= 0.259 * core)
        & (flat < 1.261)
        & (flat > 0.039)
        & (far < 0.43)
        & (amp < 43)
        & (bald < 0.93)
    )
    alone = (
        fronds
        & (top >= 7)
        & (inner > 0.919)
        & (outer < 0.154)
        & (far < 0.119)
        & (flat < 1.074)
        & (top > 0.287 * core)
        & (body > 0.61 * core)
        & (core >= 11)
        & (core < 25)
    )
    p = xy + np.column_stack([dx, dz])

    def links(mask, limit=36):
        idx = np.where(mask)[0]
        i, j = cKDTree(p[idx]).query_pairs(limit, output_type='ndarray').T
        a, b = idx[i], idx[j]
        length = np.linalg.norm(p[a] - p[b], axis=1)
        valid = (np.abs(peak[a] - peak[b]) < np.minimum(peak[a], peak[b]) * 0.157 + 1.17) & (length > 4.0)
        return a[valid], b[valid], length[valid]

    def neighbours(a, b, condition):
        return np.bincount(np.r_[a[condition], b[condition]], minlength=len(trees))

    # Keep wide, flat tops with an abrupt drop on all sides. Reject elliptical
    # roofs, hedges and conifers. Require neighbours with a similar peak.
    plausible = np.flatnonzero(fronds)
    ratio = np.zeros(len(trees), 'f4')
    ratio[plausible] = shape(dsm[plausible], peak[plausible], dx[plausible], dz[plausible])
    rounded = fronds & (ratio > 0.619) & (small < 0.398) & (core >= 10) & (body >= 9) & (peak >= 13.62)
    clear = (
        rounded & (inner > 0.839) & (top >= 6) & (flat < 1.09) & (outer < 0.254) & (far < 0.197) & (body > 0.573 * core)
    )
    a1, b1, _ = links(clear, 41)
    conn = np.abs(peak[a1] - peak[b1]) < 2.932
    order = neighbours(a1, b1, conn)
    ix = np.flatnonzero(order)
    rgb = rasters(src, 'ortho60', 'webp', p[ix, 0], p[ix, 1], 480, 720, 800, 14)
    # A thin shadow under adjacent shafts should point the same way at
    # the same time of day. Direction is allowed to vary across tiles.
    signal = shadows(rgb)
    clock = np.zeros((len(trees), 144), 'f4')
    clock[ix] = np.maximum.reduce([np.roll(signal, k, axis=1) for k in range(-3, 4)])
    support = neighbours(a1, b1, conn & (np.max(np.minimum(clock[a1], clock[b1]), axis=1) > 0.267))
    checks = (order >= 1) & ((support >= 1) | (order >= 2) | (alone & (peak > 16.2))) & (trees[:, 9] == 0)
    rows, mask = recover(src, local, p, checks, download)
    print(len(rows), 'eligible laser crowns', flush=True)
    Y, X = np.mgrid[-14:15, -14:15]
    D = np.hypot(X, Y) * 0.6

    # Palm in ortho can project a few metres from the laser crown. Audit
    # solar traces and reject dense canopy and continuous linear objects.
    def sample(v):
        a = np.zeros(len(trees))
        a[ix] = v
        return a

    B, G, R = np.moveaxis(rgb.astype('f4'), 3, 0)
    green = (G > 0.921 * R) & (G > B * 1.125) & (G > 37)
    leaf = (G >= R * 1.016) & (G > B * 1.25) & (G > 45)
    sky = sample(np.mean(green[:, D > 4.81], axis=1))
    grass = sample(np.mean(leaf[:, D > 4.13], axis=1))
    cover = sample(np.mean(green[:, D < 3.81], axis=1))
    neighbouring = dsm > np.sqrt((trees[:, 2] * 0.2 * 0.351)[:, None, None] * 128)
    Y, X = np.mgrid[-10:11, -10:11]
    ambient = np.mean(neighbouring[:, np.hypot(X, Y) > 5.7], axis=1)

    near = cKDTree(rows[:, :2]).query(p)[0]
    strong = (
        mask
        & (grass < 0.456)
        & (sky < 0.776)
        & (ambient < 0.391)
        & (cover < 0.934)
        & ((support >= 1) | (order >= 2) | (near < 16.6))
        & (near > 3.25)
    )
    valid = strong & ((neighbours(a1, b1, conn & strong[a1] & strong[b1]) > 0) | (near < 16.6))
    ids = np.where(valid)[0]

    return assemble(rows, ids, p, trees, core, peak)


def assemble(rows, ids, p, trees, core, peak):
    # Crown centre, radius, height, root, date, evidence (1 DSM, 2 LAS, 3 LAS stem)
    measured = rows[:, :8].copy()
    measured[:, 2] = np.where(measured[:, 6], measured[:, 2] * 1.083, np.clip(0.719 * measured[:, 2] + 0.69, 1.81, 2.76))
    measured[:, 7] = 2 + rows[:, 8]
    radius = np.clip(np.sqrt(core[ids] / np.pi) * 0.971, 1.76, 2.71)
    additional = np.column_stack(
        [p[ids], radius, peak[ids], trees[ids, :2] + 0.5, np.zeros(len(ids)), np.ones(len(ids))]
    )
    return np.vstack([measured, additional])


def match(sheets, palms):
    result = []
    tiles = {}
    for i, a in enumerate(palms):
        u, v, r, h, x, z, kind, source = a
        for key in {(int((u + dx) // 1200), int((v + dz) // 1200)) for dx in (-7, 7) for dz in (-7, 7)}:
            tiles.setdefault(key, []).append(i)
    for (i, j), indices in tiles.items():
        file = sheets / f'{i}_{j}.js'
        if not file.exists():
            continue
        d = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
        n, sz = struct.unpack('<II', d[12:20])
        if not n:
            continue
        b = np.frombuffer(d, offset=20 + 301 * 301 * 2 + 225000, count=n, dtype='u1').reshape(-1, 9).astype('i4')
        x = b[:, 0] + 256 * b[:, 1] + i * 1200 + 0.5
        z = b[:, 2] + 256 * b[:, 3] + j * 1200 + 0.5
        u = x + ((b[:, 7] & 15) - 8) * 0.5
        v = z + ((b[:, 7] >> 4) - 8) * 0.5
        keys = {
            ((i * 1200 + tx // 10), (j * 1200 + tz // 10)): note
            for k, tx, tz, dh, note in json.loads(d[-sz:])['p']
            if k == 11 and note
        }
        h = b[:, 4] * 0.2
        for l in indices:
            pu, pv, r, ph, px, pz, kind, source = palms[l]
            pc = np.hypot(pu - u, pv - v)
            rc = np.hypot(px - x, pz - z)
            near = (rc < 4.36) | (pc < 4.26)
            for k in np.where(near)[0]:
                result.append(
                    [
                        l,
                        x[k],
                        z[k],
                        h[k],
                        pc[k],
                        rc[k],
                        (b[k, 8] >> 3) & 15,
                        b[k, 8] & 7,
                        keys.get((np.floor(x[k]), np.floor(z[k])), ''),
                    ]
                )
    return result


def pack(palms, matches):
    groups = defaultdict(list)
    for row in matches:
        groups[row[0]].append(row)
    ignored = set()
    for i, a in enumerate(palms):
        u, v, r, h, x, z, kind, source = a
        if source == 2:
            coords = palms[:, :2]
            dist = np.hypot(coords[:, 0] - u, coords[:, 1] - v)
            same = (dist > 2) & (dist < 11.866) & (np.abs(palms[:, 3] - h) < 3.9)
            if not same.any() and not any(m[3] >= h * 0.679 and min(m[4:6]) <= 2.522 for m in groups[i]):
                ignored.add(i)
        if any(m[-1] and min(m[4:6]) < 2.742 for m in groups[i]):
            ignored.add(i)
    used = []
    peaks = set()
    for i, a in enumerate(palms):
        if i in ignored:
            continue
        u, v, r, h, x, z, kind, source = a
        light = []
        for j, rx, rz, rh, dc, db, intensity, typ, note in groups[i]:
            if note or rh < h * 0.681 or rh > h * 1.263:
                continue
            if dc < 2.37 or db < 2.23 or dc < 2.93 and abs(rh - h) < 1.62:
                peaks.add((int(np.floor(rx)), int(np.floor(rz)), round(rh * 5)))
                light.append(int(intensity))
        tokens = [
            round(x * 100),
            round(z * 100),
            round(h * 10),
            round(r * 100),
            round((u - x) * 100),
            round((v - z) * 100),
            int(kind),
            int(source),
            round(np.mean(light)) if light else 11,
        ]
        used.append(tokens)
    return sorted(used), sorted(peaks)


def lines(rows):
    return ',\n'.join('  [' + ','.join(map(str, row)) + ']' for row in rows)


def dump(out, palms, matches):
    samples, peaks = pack(palms, matches)
    with out.open('w') as file:
        file.write('// Generated by scripts/auckland/vegetation-palms.py from LINZ elevations,\n')
        file.write('// orthoimagery and classified cloud returns. See public/credits.txt.\n')
        file.write('// X and Z centimetres, height decimetres, radius and lean centimetres,\n')
        file.write('// date palm flag, source (1 surface, 2 laser crown, 3 laser stem), light.\n')
        file.write('export const palmSites=[\n' + lines(samples) + '\n]\n\n')
        file.write('// Raw 1 m canopy peaks replaced by these measurements. The height guard\n')
        file.write('// (in 20 cm steps) keeps unrelated returns from being hidden on updates.\n')
        file.write('export const superseded=[\n' + lines(peaks) + '\n]\n')
    return samples, peaks


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source', type=Path)
    ap.add_argument('--points', type=Path, required=True)
    ap.add_argument('--download', action='store_true', help='Fetch missing LAZ files. Only cropped points are retained.')
    ap.add_argument('--sheets', type=Path, default=project / 'Auckland-data' / 'sheets')
    ap.add_argument('--output', type=Path, default=project / 'src' / 'auckland' / 'vegetation-palm-survey.js')
    opt = ap.parse_args()
    opt.points.mkdir(parents=True, exist_ok=True)
    if not all(f.is_dir() for f in [opt.source / 'heights', opt.source / 'ortho60', opt.sheets]):
        ap.error('Missing source imagery, heights or unpacked sheets')
    data = stems(sorted(opt.sheets.glob('*.js')))
    trees, xy, dsm = fetch(opt.source, data)
    palms = groupPalms(opt.source, opt.points, trees, xy, dsm, opt.download)
    matches = match(opt.sheets, palms)
    samples, peaks = dump(opt.output, palms, matches)
    print(len(samples), 'palms superseding', len(peaks), 'canopy maxima')
    print('Sites by source', np.bincount(np.array(samples)[:, 7])[1:].tolist())


if __name__ == '__main__':
    main()
