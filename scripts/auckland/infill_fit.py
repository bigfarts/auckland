"""Refit only the eroded, inferred roof cores in archived survey sheets.

    python scripts/auckland/infill_fit.py CITY_CACHE WORK

Registration against previous AKV2 geometry and final source guards are
checked separately in architecture-infill.mjs. Run both at project root.
"""
from pathlib import Path
from collections import Counter
from argparse import ArgumentParser
import base64
import gzip
import json
import math
import struct
import time

import cv2
import numpy as np
import shapely as sh

from frontage_profiles import sample
from vectors import qpath

ROOT = Path("Auckland-data")
Q = 5  # samples per metre for fitting; output coordinates use decimetres
cv2.setNumThreads(1)


def page(folder, key):
    return ROOT / folder / ("%d_%d.js" % tuple(key))


def objects(key):
    source = page("sheets", key).read_bytes()
    d = gzip.decompress(base64.b64decode(source.split(b'"')[3]))
    n = struct.unpack_from("<I", d, 16)[0]
    return json.loads(d[-n:])


def photo(key):
    raw = base64.b64decode(page("detail", key).read_bytes().split(b'"')[3])
    return cv2.imdecode(np.frombuffer(raw, "u1"), 1)


def candidates(row):
    # infill.py emits two sorts of outlines. A rotated rectangle
    # already restores part of the erosion. Untouched mask contours
    # have *every* vertex on a one-metre cell centre.
    return (row[0] < -100_000_000_000 and 10 <= len(row[1]) <= 62
            and all(v % 10 == 5 for v in row[1]) and not any(row[9:])
            and row[6] in (1, 2, 3, 4, 6, 7))


def read(cache, key, rgb, row):
    points = np.asarray(row[1], dtype="f4").reshape(-1, 2) * .1
    lo = np.floor(points.min(axis=0)) - 6
    hi = np.ceil(points.max(axis=0)) + 6
    if (lo < 0).any() or (hi > 1200).any() or np.max(hi-lo) > 81:
        return
    w, h = (hi-lo).astype(int)
    if min(w, h) < 17 or w*h > 3650:
        return
    # The original image and surface samples are both cell centred,
    # but only the 0.6 m ortho page has the one-pixel apron.
    z, x = np.mgrid[:h, :w].astype("f4")
    xyz = np.stack((x, z), axis=2) + lo + .5
    height = sample(cache, key, xyz)
    i, j = (np.floor(lo / .6) + 1).astype(int)
    a, b = (np.ceil(hi / .6) + 1).astype(int)
    image = rgb[j:b, i:a]
    origin = np.array([i-1, j-1], "f4") * .6
    core = np.zeros((h*Q, w*Q), "u1")
    cv2.fillPoly(core, [np.rint((points-lo)*Q-.5).astype("i4")], 1)
    return points, lo, core, height, image, (origin-lo)


def score(patch, row):
    _, lo, core, height, image, offset = patch
    # Use the range of roof tones *inside this same measured patch*.
    # A bright sunny plane and a dark return need not share a swatch.
    z, x = np.mgrid[:image.shape[0], :image.shape[1]].astype("f4")
    xx, zz = (x+.5)*.6 + offset[0], (z+.5)*.6 + offset[1]
    mask = core[np.clip((zz*Q).astype(int), 0, core.shape[0]-1),
                np.clip((xx*Q).astype(int), 0, core.shape[1]-1)] > 0
    if mask.sum() < 85:
        return
    im = image.astype("f4")
    lum = im.mean(axis=2)
    centre = np.median(im[mask], axis=0)
    low, mid, high = np.percentile(lum[mask], [12, 50, 88])
    if mid < 41 or high-low > 104:
        return
    b, g, r = im.transpose(2, 0, 1)
    green = (g > 1.041*r) & (g > 1.164*b) & (g-b > 9)
    if green[mask].mean() > .115:
        return
    # Similar intensity alone cannot turn a lawn, tarmac or the other
    # side of a dark boundary shadow into a roof.
    delta = im - centre
    hue = np.ptp(delta, axis=2)
    intensity = np.maximum(low-lum, lum-high)
    penalty = np.maximum((hue-9)/17, (intensity-10)/24)
    like = np.clip(1-penalty, 0, 1) * (~green)
    if like[mask].mean() < .77:
        return
    z, x = np.mgrid[:core.shape[0], :core.shape[1]].astype("f4")
    x, z = (x+.5)/Q, (z+.5)/Q
    color = cv2.remap(like.astype("f4"), (x-offset[0])/.6-.5, (z-offset[1])/.6-.5, cv2.INTER_LINEAR)
    threshold = min(4.4, max(2.04, row[3]*.058))
    high = (height > threshold).astype("f4")
    on = cv2.remap(high, x-.5, z-.5, cv2.INTER_LINEAR)
    # Calibrate the half-cell halo against neighbouring LINZ eave lines.
    # The normalized surface is a first-return raster. A single raised
    # corner can light a whole 1 m cell crossing the edge of the roof.
    inside = cv2.distanceTransform(np.uint8(on >= .5), cv2.DIST_L2, 5) / Q
    dist = cv2.distanceTransform(1-core, cv2.DIST_L2, 5) / Q
    spectral = np.clip(.63*(inside-.724)+.5, 0, 1)
    evidence = np.minimum(1, .63*spectral + .37*color)
    evidence *= np.clip(3.72-dist, 0, 1)
    evidence = np.maximum(evidence, core*.76).astype("f4")
    return evidence, on, color, dist, green


def orientation(evidence):
    # A fourfold average of normals puts both eaves and both gable ends
    # on a common axis, even when no opposite walls have equal length.
    blurred = cv2.GaussianBlur(evidence, (0, 0), Q*.54)
    a = cv2.Sobel(blurred, cv2.CV_32F, 1, 0)
    b = cv2.Sobel(blurred, cv2.CV_32F, 0, 1)
    power = a*a+b*b
    w = power.sum()
    if w < .1:
        return 0, 0
    s, c = 2*a*b, a*a-b*b
    inv = 1/(power+.0001)
    u, v = ((c*c-s*s)*inv).sum(), (2*c*s*inv).sum()
    return math.atan2(v, u)*.25, math.hypot(v, u)/float(w)


def projections(mask):
    # Cluster real edge support at common abscissae. Use steps between
    # occupied and vacant pixels, not the bounding box of an entire wing.
    grad = np.abs(np.diff(mask.astype("f4"), axis=1)).sum(axis=0)
    k = 2*Q+1
    smooth = cv2.GaussianBlur(grad.reshape(1, -1), (k, 1), Q*.38)[0]
    order = np.argsort(-smooth, kind="stable")
    selected = []
    for t in order:
        if smooth[t] < 1.4 or len(selected) >= 12:
            break
        if any(abs(t-j) < Q*1.46 for j in selected):
            continue
        selected.append(t)
    return np.array(sorted(selected)) + 1 if len(selected) >= 2 else None


def grid(evidence, angle):
    h, w = evidence.shape
    n = int(np.ceil(math.hypot(w, h))) + 8
    rot = cv2.getRotationMatrix2D((w*.5, h*.5), math.degrees(angle), 1)
    rot[:, 2] += [(n-w)*.5, (n-h)*.5]
    base = cv2.warpAffine(evidence, rot, (n, n), flags=cv2.INTER_LINEAR)
    mask = cv2.medianBlur((base > .5).astype("u1"), 5)
    x, z = projections(mask), projections(mask.T)
    if x is None or z is None:
        return
    rects = np.diff(np.diff(cv2.integral(mask)[np.ix_(z, x)],axis=1), axis=0)
    area = np.diff(z)[:, None] * np.diff(x)[None, :]
    filled = rects > area*.55
    common = rects[filled].sum()
    total = area[filled].sum() + mask.sum() - common
    quality = common / max(total, 1)
    if quality < .78:
        return
    # Raster-cell corners in the rotated frame become world vertices.
    cells = np.nonzero(filled)
    i, j = cells
    poly = sh.coverage_union_all(sh.box(x[j]-.5, z[i]-.5, x[j+1]-.5, z[i+1]-.5))
    if poly.geom_type != 'Polygon' or poly.interiors:
        return
    p = np.asarray(poly.simplify(.015).exterior.coords)[:-1]
    a = cv2.invertAffineTransform(rot)
    p = p @ a[:, :2].T + a[:, 2]
    return quality - len(p)*.00147, (p+.5)/Q, quality


def fit(patch, row):
    result = score(patch, row)
    if result is None:
        return
    evidence, on, color, dist, _ = result
    theta, strength = orientation(evidence)
    if strength < .213:
        return
    tests = [q for a in (0, -3, 3, -7, 7) if (q := grid(evidence, theta+math.radians(a))) is not None]
    if not tests:
        return
    _, p, q = max(tests, key=lambda t: t[0])
    points, lo, core, *_ = patch
    if cv2.contourArea(points, oriented=True)*cv2.contourArea(p.astype("f4"), oriented=True) < 0:
        p = p[::-1]
    p = p+lo
    p = np.roll(p, -np.argmin(np.linalg.norm(p-points[0], axis=1)), axis=0)
    polygon = qpath(p)
    stats = assess(points, polygon, lo, core, on, color, dist)
    return polygon, [float(q), strength]+stats


def assess(p, next_ring, lo, core, on, color, dist):
    mask = np.zeros(core.shape, "u1")
    data = np.reshape(next_ring, (-1, 2)) * .1
    cv2.fillPoly(mask, [np.rint((data-lo)*Q-.5).astype("i4")], 1)
    left = np.sum(core & (1-mask))/core.sum()
    increase = (mask.sum()/core.sum())-1
    add = (mask > 0) & (core == 0)
    howfar = np.max(dist[add]) if add.any() else 0
    height = on[add].mean() if add.any() else 0
    like = color[add].mean() if add.any() else 0
    return list(map(float, [left, increase, howfar, height, like]))


def accepted(stats):
    quality, strength, loss, increase, shift, raised, color = stats
    return (quality > .875 and loss < .04 and .10 < increase < 1.18 and
            shift < 4.30 and raised > .916 and color > .603)


def axes(old, new):
    a = np.reshape(old, (-1, 2))*.1
    b = np.reshape(new, (-1, 2))*.1
    before, after = sh.Polygon(a), sh.Polygon(b)
    if not before.is_valid or not after.is_valid or len(new) > max(20, len(old)+4):
        return False
    if before.area < 45 or after.area > 1600:
        return False
    delta = np.roll(b, -1, axis=0)-b
    if np.linalg.norm(delta, axis=1).min() < 1.36 or after.minimum_clearance < 1.27:
        return False
    if before.centroid.distance(after.centroid) > 1.35:
        return False
    if min(after.bounds) < 3 or max(after.bounds) > 1197:
        return False
    return True


def run(cache, work):
    summary, chosen = Counter(), {}
    begin = time.monotonic()
    keys = [tuple(map(int, path.stem.split("_"))) for path in (ROOT/"detail").glob("*.js")]
    # Keep a source height tile in memory for all its local survey pages.
    for i, key in enumerate(sorted(keys, key=lambda x: (x[0]//4, (x[1]+22)//6, x))):
        if not page("sheets", key).exists():
            continue
        rows = [r for r in objects(key)["b"] if candidates(r)]
        if not rows:
            continue
        summary["rows"] += len(rows)
        img = photo(key)
        if img is None or img.shape != (2002, 2002, 3):
            continue
        keep = []
        for r in rows:
            patch = read(cache, key, img, r)
            if not patch:
                continue
            summary["sampled"] += 1
            result = fit(patch, r)
            if result is None:
                continue
            summary["fit"] += 1
            points, stats = result
            if not accepted(stats) or not axes(r[1], points):
                continue
            keep.append([r[0], r[1], points, [round(x, 4) for x in stats]])
            summary["proposed"] += 1
            summary[r[6]] += 1
        if keep:
            chosen["%d_%d" % key] = keep
        if not i % 120:
            print(i, round(time.monotonic()-begin, 2), summary, flush=True)
    print("results", round(time.monotonic()-begin, 2), len(chosen), summary)
    target = work/"proposals.json"
    target.write_text(json.dumps(chosen, separators=(",", ":"))+"\n")
    return chosen


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("work", type=Path)
    opts = parser.parse_args()
    opts.work.mkdir(parents=True, exist_ok=True)
    run(opts.cache, opts.work)
