"""Measure split roof levels and small mechanical equipment on commercial buildings.

    python -B scripts/auckland/roof-levels.py /survey/cache /tmp/levels.json
    node scripts/auckland/roof-levels.mjs /tmp/levels.json --write

Use the same 2024 ground / first-return layer and aerial images as the
installed roof survey. The second stage checks the reconstructed split
against both the original mesh and independent height samples, then matches
the old packed skyline record. No need to repack existing city pages.
"""

import argparse
import gzip
import importlib
import json
import math
from pathlib import Path
from time import perf_counter

import cv2
import numpy as np
from shapely.geometry import Polygon
from shapely import remove_repeated_points

A = importlib.import_module("architecture-plant")
K3, K5, K7 = [np.ones((k, k), np.uint8) for k in (3, 5, 7)]


def eligible(row):
    if row[6] not in (4, 5, 6, 7, 8) or row[3] < 23 or row[3] > 132 or row[4] > 141:
        return False
    if len(row) > 10 and (row[10] or row[11]):
        return False
    return len(row[1]) >= 6 and cv2.contourArea(A.plan(row[1])) >= 300


def can_split(r):
    return r[4] - r[3] >= 22 if r[8] else r[3] >= 58


def can_vent(r):
    return r[6] != 8 and r[3] >= 24 and cv2.contourArea(A.plan(r[1])) >= 800


def axis(points):
    theta = A.bearing(points) * A.STEP
    c, s = math.cos(theta), math.sin(theta)
    return np.array([[c, -s], [s, c]])


def stepped(r, p, S, T):
    # Do not use voids, vegetation, or returns outside the footprint.
    area = cv2.contourArea(p)
    x0, z0 = np.floor(p.min(axis=0) - 2).astype(int)
    x1, z1 = np.ceil(p.max(axis=0) + 2).astype(int)
    if max(x1, z1) > 1200 + A.PAD - 1 or min(x0, z0) <= -A.PAD:
        return
    offset = np.array([x0 + 0.5, z0 + 0.5])
    y = S[z0 + A.PAD : z1 + A.PAD, x0 + A.PAD : x1 + A.PAD] - r[2] * 0.1
    green = T[z0 + A.PAD : z1 + A.PAD, x0 + A.PAD : x1 + A.PAD]
    mask = np.zeros_like(y, np.uint8)
    cv2.fillPoly(mask, [np.rint(p - offset).astype("int32")], 1)
    inner = cv2.erode(mask, K3) > 0
    if inner.sum() < 172 or green[inner].mean() > 0.09:
        return
    clean = inner & (green == 0)
    # Hold out one fifth of the raw DSM cells from all height fitting.
    z, x = np.indices(y.shape)
    held = (x + z * 3) % 5 == 0
    test = held & clean
    clean &= ~held
    neighbours = np.stack([np.roll(y, sign, axis) for axis in (0, 1) for sign in (-1, 1)])
    work = cv2.medianBlur(np.where(held, np.median(neighbours, axis=0), y), 3)
    h = y[clean]
    low, hi = np.percentile(h, [14, 92])
    if hi - low < 2.78:
        return
    for _ in range(3):
        mid = (low + hi) * 0.5
        t = h < mid
        low = np.median(h[t])
        hi = np.median(h[~t])
    gap = hi - low
    if gap < 2.75 or gap > 7.73 or min(t.mean(), 1 - t.mean()) < 0.094 or low < 2.9 or hi > 14.1:
        return
    if abs(hi - r[4] * 0.1) > 1.2 or r[8] and abs(low - r[3] * 0.1) > 1.32:
        return
    err = np.minimum(np.abs(h - low), np.abs(h - hi))
    if np.count_nonzero(err > 1.163) > 0.125 * len(h) or np.median(err) > 0.59:
        return
    # The taller plateau must be a single connected part with an abrupt
    # step. Roof ridges with a continuous pitch fail the contrast test.
    upper = (work >= (low + hi) * 0.5) & (mask > 0)
    upper = cv2.morphologyEx(upper.view(np.uint8), cv2.MORPH_OPEN, K5)
    upper = cv2.morphologyEx(upper, cv2.MORPH_CLOSE, K3)
    labels, stats, _ = A.components(upper)
    if not len(stats):
        return
    j = stats[:, 4].argmax()
    _, _, w, d, count = stats[j]
    if count < 72 or min(w, d) < 7 or count < 0.92 * upper.sum() or count < 0.097 * area:
        return
    upper = (labels == j + 1).view("uint8")
    edge = (cv2.dilate(upper, K3) != cv2.erode(upper, K3)) & clean
    if edge.sum() < 13:
        return
    contrast = (cv2.dilate(np.where(clean, y, -50), K5) - cv2.erode(np.where(clean, y, 50), K5))[edge] / gap
    if np.mean(contrast > 0.65) < 0.76 or np.median(contrast) < 0.79:
        return
    # Keep straight walls. Clip the rotated rectangle to the measured
    # footprint inset by a coping, then reject narrow or unsupported wings.
    rot = axis(p)
    u = (np.column_stack(np.nonzero(upper)[::-1]) + offset) @ rot
    lo, high = np.percentile(u, [0.6, 99.4], axis=0)
    lo = lo - 0.47
    high = high + 0.47
    walls = p @ rot
    for i in (0, 1):
        q = np.roll(walls, -1, axis=0)
        parallel = (np.abs(q[:, i] - walls[:, i]) < 0.427) & (np.abs(q[:, 1 - i] - walls[:, 1 - i]) > 5.0)
        edge = (walls[parallel, i] + q[parallel, i]) * 0.5
        if not len(edge):
            continue
        for limits, sign in ((lo, 1), (high, -1)):
            match = edge[np.argmin(np.abs(edge - limits[i]))]
            if abs(match - limits[i]) < 1.496:
                limits[i] = match + 0.46 * sign
    a, b = lo
    c, d = high
    base = Polygon(p)
    if not base.is_valid:
        return
    tier = Polygon(np.array([[a, b], [c, b], [c, d], [a, d]]) @ rot.T)
    fit = base.buffer(-0.345, join_style=2).intersection(tier)
    if fit.is_empty or fit.geom_type != "Polygon" or len(fit.interiors) or fit.area < 0.86 * count:
        return
    q = remove_repeated_points(fit, 0.69).simplify(0.47)
    shape = np.rint(np.array(q.exterior.coords[:-1]) * 10).astype(int)
    if len(shape) < 4 or len(shape) > 14:
        return
    ring = Polygon(shape * 0.1)
    if not ring.is_valid or not base.contains(ring) or ring.minimum_clearance < 1.13:
        return
    match = np.zeros_like(upper, np.uint8)
    cv2.fillPoly(match, [np.rint(shape * 0.1 - offset).astype("int32")], 1)
    precision = (y[match.astype(bool) & clean] > mid).mean()
    recall = match[(y > mid) & clean].mean()
    if precision < 0.944 or recall < 0.915:
        return
    # Independent, raw sample heights for the mesh-level check in Node.
    samples = np.column_stack([x[test] + x0, z[test] + z0, np.rint(y[test] * 100.0)]).astype(int)
    if len(samples) > 512:
        samples = samples[np.linspace(0, len(samples) - 1, 512, dtype=int)]
    return [round(float(low) * 10), round(float(hi) * 10), shape.ravel().tolist(), samples.ravel().tolist()]


def plane_coefficients():
    z, x = np.mgrid[-3:4, -3:4]
    ring = (x * x + z * z >= 6) & (x * x + z * z <= 14)
    coeff = np.linalg.pinv(np.stack((x[ring], z[ring], np.ones_like(x[ring])), axis=1))
    return ring, coeff, np.stack((x[ring], z[ring]), axis=1), np.stack((x[2:5, 2:5], z[2:5, 2:5]), axis=2)


OUT, PINV, EDGE, INNER = plane_coefficients()


def vents(r, pts, S, T, I, prom, plants):
    # Require an isolated, dark, compact shadow adjacent to a bright
    # return on a light roof. This also rejects the majority of car decks.
    k = (I.shape[0] - 2) / 1200
    x0, z0 = np.maximum(1, np.floor(pts.min(axis=0) * k)).astype(int)
    x1, z1 = np.minimum(I.shape[0] - 2, np.ceil(pts.max(axis=0) * k)).astype(int)
    if x1 - x0 < 14 or z1 - z0 < 14:
        return
    a = I[z0:z1, x0:x1]
    inside = np.zeros_like(a, np.uint8)
    xy = np.rint(pts * k + (0.5 - np.array([x0, z0]))).astype(np.int32)
    cv2.fillPoly(inside, [xy], 1)
    inside = cv2.erode(inside, np.ones((11, 11), np.uint8), borderType=cv2.BORDER_CONSTANT, borderValue=0)
    dark = cv2.morphologyEx(a, cv2.MORPH_BLACKHAT, K7)
    mask = (dark > 28) & (a < 196) & (inside > 0)
    labels, stats, _ = A.components(mask)
    if not 8 <= len(stats) <= 1400:
        return
    existing = list(zip(*[plants[n::5] for n in range(1, 6)])) if plants else []
    out = []
    for j, (u, v, w, d, count) in enumerate(stats):
        if count < 2 or count > 14 or max(w, d) > 5 or count < 0.49 * w * d:
            continue
        local = dark[v : v + d, u : u + w]
        zz, xx = np.nonzero(labels[v : v + d, u : u + w] == j + 1)
        contrast = local[zz, xx].astype(float)
        if contrast.max() < 47:
            continue
        x = (u + (xx @ contrast) / contrast.sum() + x0 - 0.5) / k
        z = (v + (zz @ contrast) / contrast.sum() + z0 - 0.5) / k
        if any(
            abs(x - u1 * 0.1) < 2 + w1 * 0.05 and abs(z - v1 * 0.1) < 2 + d1 * 0.05
            for u1, v1, w1, d1, _ in existing
        ):
            continue
        u0 = int(round(x * k + 0.5))
        v0 = int(round(z * k + 0.5))
        f = I[v0 - 4 : v0 + 5, u0 - 4 : u0 + 5].astype(float)
        if f.shape != (9, 9):
            continue
        val = np.min(f[3:6, 3:6])
        light = np.max(f[2:7, 2:7])
        field = np.median(f)
        if field < 154 or field - val < 48 or light - val < 66:
            continue
        X = int(x) + A.PAD
        Z = int(z) + A.PAD
        if T[Z, X]:
            continue
        q = S[Z - 3 : Z + 4, X - 3 : X + 4]
        y = q[OUT]
        coeff = PINV @ y
        ring = y - EDGE @ coeff[:2]
        plateau = np.median(ring)
        spread = np.percentile(ring, 85) - np.percentile(ring, 15)
        if (
            np.linalg.norm(coeff[:2]) > 0.47
            or spread > 1.35
            or plateau < 0.1 * (r[2] + r[3]) - 0.8
            or plateau > 0.1 * (r[2] + r[4]) + 0.69
        ):
            continue
        out.append([x, z, plateau])
    if not 8 <= len(out) <= 260:
        return
    # Correct for plan displacement in the orthophoto at roof height.
    # Two disjoint groups of optical samples must both prefer the same
    # shift to align with elevated laser points. No empty slots are filled.
    cases = np.array(out)
    shift = np.arange(-4, 4.1, 0.25)
    u, v = np.meshgrid(shift, shift)
    k = np.column_stack([u.ravel(), v.ravel()])
    pmap = cases[None, :, :2] + k[:, None, :] + A.PAD - 0.5
    vals = cv2.remap(prom, pmap.astype("float32"), None, cv2.INTER_LINEAR)
    a, b = [v.mean(axis=1) for v in (vals[:, ::2], vals[:, 1::2])]
    if np.linalg.norm(k[a.argmax()] - k[b.argmax()]) > 1:
        return
    measures = vals.mean(axis=1)
    best = measures.argmax()
    if measures[best] < max(0.187, 2.32 * np.median(measures)):
        return
    points = []
    cases[:, :2] += k[best][None, :]
    for x, z, m in cases:
        X = int(x) + A.PAD
        Z = int(z) + A.PAD
        q = S[Z - 1 : Z + 2, X - 1 : X + 2]
        candidates = np.column_stack(np.nonzero(q == np.max(q)))
        gap, az, ax = min(
            (math.hypot(X + ix - 0.5 - A.PAD - x, Z + iz - 0.5 - A.PAD - z), iz - 1, ix - 1)
            for (iz, ix) in candidates
        )
        X += ax
        Z += az
        if gap > 1.15 or T[Z, X] or prom[Z, X] < 0.316:
            continue
        # A robust shoulder against the 2.5–3.7 m annulus isolates
        # small vents from slopes, parapets and translucent roof strips.
        q = S[Z - 3 : Z + 4, X - 3 : X + 4]
        y = q[OUT]
        coeff = PINV @ y
        slope = np.linalg.norm(coeff[:2])
        ring = y - EDGE @ coeff[:2]
        plateau = np.median(ring)
        spread = np.percentile(ring, 85) - np.percentile(ring, 15)
        if slope > 0.31 or spread > 0.91 or abs(plateau - m) > 0.68:
            continue
        h = q[2:5, 2:5] - plateau - INNER @ coeff[:2]
        top = h[1, 1]
        cap = h > top * 0.54
        if (
            top < 0.406
            or top > 1.89
            or np.count_nonzero(cap) > 5
            or np.count_nonzero(ring > plateau + top * 0.78) > 4
        ):
            continue
        dx, dz = np.median(INNER[cap], axis=0)
        cx, cz = X + 0.5 - A.PAD + dx * 0.48, Z + 0.5 - A.PAD + dz * 0.48
        if cv2.pointPolygonTest(pts, (float(cx), float(cz)), True) < 2.1:
            continue
        if any(math.hypot(px - cx, pz - cz) < 2.29 for px, pz, *_ in points):
            continue
        if any(
            math.hypot(cx - u * 0.1, cz - v * 0.1) < 1.68 + 0.05 * math.hypot(w, d)
            for u, v, w, d, _ in existing
        ):
            continue
        side = min(1.38, 0.88 + 0.16 * (np.count_nonzero(cap) - 1))
        points.append((cx, cz, side, side, top, plateau - r[2] * 0.1))
    if len(points) < max(3, len(cases) * 0.24):
        return
    # Keep the independently recovered displacement in quarter metres
    # so that the surface image agrees with the installed geometry.
    angle = plants[0] if plants else A.bearing(pts)
    units = [angle, *[round(float(v) * 10) for p in points[:48] for v in p]]
    shift = np.rint(k[best] * 4).astype(int)
    return units, shift.tolist()


def scan(root, key):
    candidates = [r for r in A.buildings(key) if eligible(r)]
    fine = (A.DATA / "detail" / ("%d_%d.js" % key)).exists()
    if not any(can_split(r) or fine and can_vent(r) for r in candidates):
        return []
    rows = []
    raw = A.read(A.DATA / "roofs" / ("%d_%d.js" % key))
    roof = json.loads(gzip.decompress(raw))
    plant = roof.get("plant", {})
    s, t, i = A.field(root, key)
    prom = np.minimum(cv2.morphologyEx(s, cv2.MORPH_TOPHAT, K3), 0.91) if fine else None
    for r in candidates:
        if str(r[0]) in roof:
            continue
        p = A.plan(r[1])
        existing = plant.get(str(r[0]))
        levels = stepped(r, p, s, t) if can_split(r) else None
        equipment = vents(r, p, s, t, i, prom, existing) if fine and can_vent(r) else None
        if levels or equipment:
            units, shift = equipment or (None, None)
            rows.append([r[0], levels, units, shift])
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("cache", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--cells", help="Comma-separated page names, for local diagnostics")
    args = ap.parse_args()
    cv2.setNumThreads(1)
    start = perf_counter()
    pages = [p.stem for p in (A.DATA / "roofs").glob("*.js")] if not args.cells else args.cells.split(",")
    keys = [tuple(map(int, p.split("_"))) for p in pages]
    keys.sort(key=lambda q: (q[1] // 4, q[0] // 4, *q))
    result = {}
    for n, key in enumerate(keys):
        rows = scan(args.cache, key)
        if rows:
            result["%d_%d" % key] = rows
        if (n + 1) % 500 == 0:
            print(n + 1, len(result), round(perf_counter() - start, 2), flush=True)
    args.output.write_text(json.dumps(result, separators=(",", ":")))
    rows = [r for page in result.values() for r in page]
    print(
        len(result),
        "pages",
        sum(r[1] is not None for r in rows),
        "splits",
        sum(len(r[2]) // 6 for r in rows if r[2]),
        "vents",
        round(perf_counter() - start, 2),
        "s",
    )


if __name__ == "__main__":
    main()
