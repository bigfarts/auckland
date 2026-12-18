"""Refine roof directions and translations against independent observations.

plan-alignment.json contains reviewed search windows. Each row is
[sheet i, sheet j, feature id, original ring, seed] in local decimetres.
A two-element seed is the translation suggested by matching the mapped
ring with the 1 m height raster and 60 cm roof colours separately.
A four-corner seed is the joint fit of those two fields to four edges
of an originally inferred rectangle. Shared walls, ambiguous construction
and suspected groups of roofs were excluded during review.

The fit below uses the 7.5 cm LINZ Auckland 2024-25 orthophotos (121752,
LINZ and Auckland Council CC BY 4.0), the archived surface data and
OpenStreetMap outlines. A seed never directly replaces a ring. The
highest-resolution evidence, surface changes in both directions and
clearances to neighbours, vegetation, roads and parcel guides must pass.
Offline by default. Pass --download-bytes N to fill missing TIFF blocks.

Use the pre-alignment viewer (154771c4) for BASE, and its survey data.

    python scripts/auckland/plan-alignment.py CITY_CACHE NATIVE_CACHE WORK
    node BASE/scripts/auckland/roof-shape-infill.mjs WORK/clear.json > WORK/rows.jsonl
    c++ -std=c++17 -O3 -fPIC -shared scripts/auckland/architecture-roofs.cpp -o WORK/planes.so
    python scripts/auckland/roof-shape-infill.py CITY_CACHE WORK/planes.so WORK/rows.jsonl WORK/planes.json
    node scripts/auckland/architecture-infill.mjs --baseline=BASE --work=WORK --align=1 --refits=WORK/planes.json

Review WORK/architecture-alignment-data.js before copying into src/auckland.
"""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import json
import math

import cv2
import numpy as np
import shapely as sh

import infill_clearance as safe
import infill_fit as fit
from vectors import qpath

api = import_module("architecture-appearance")


def chips(k, r, off):
    p = np.array(r[1]).reshape(-1, 2) * 0.1 + np.array(k) * 1200
    a, b = np.minimum(p, p + off).min(axis=0) - 1.8
    c, d = np.maximum(p, p + off).max(axis=0) + 1.8
    for name, left, top in sorted({api.tile(x, z) for x in [a, c] for z in [b, d]}):
        for col in range(max(0, math.floor((a - left) / 38.4)), min(13, math.ceil((c - left) / 38.4))):
            for row in range(max(0, math.floor((b - top) / 38.4)), min(19, math.ceil((d - top) / 38.4))):
                yield name, col, row


def raw(source, k, r, off):
    p = np.array(r[1]).reshape(-1, 2) * 0.1 + np.array(k) * 1200
    a, b = np.minimum(p, p + off).min(axis=0) - 1.8
    c, d = np.maximum(p, p + off).max(axis=0) + 1.8
    left, top = math.floor(a / 0.075), math.floor(b / 0.075)
    img = np.zeros((math.ceil(d / 0.075) - top, math.ceil(c / 0.075) - left, 3), "u1")
    for name, i, j in chips(k, r, off):
        rgb = source.chip(name, i, j)
        px, pz = api.corner(name, i, j)
        x, z = round(px / 0.075) - left, round(pz / 0.075) - top
        w, h = min(512, 6400 - i * 512, img.shape[1] - x), min(512, 9600 - j * 512, img.shape[0] - z)
        u, v = max(-x, 0), max(-z, 0)
        img[z + v : z + h, x + u : x + w] = rgb[v:h, u:w]
    return img, p / 0.075 - [left + 0.5, top + 0.5]


def optical(img, p, proposal):
    # Directly test native straight-edge evidence in a 2.4m neighbourhood
    # of the centre suggested by the two lower-resolution sources.
    img = img.astype("f4")
    grad = cv2.GaussianBlur(img, (5, 5), 0.86)
    dx = cv2.Sobel(grad, cv2.CV_32F, 1, 0, ksize=3) * 0.125
    dy = cv2.Sobel(grad, cv2.CV_32F, 0, 1, ksize=3) * 0.125
    h, w = img.shape[:2]
    coords = []
    for a, b in zip(p, np.roll(p, -1, axis=0)):
        l = np.linalg.norm(a - b) * 0.075
        if l < 2.18:
            continue
        along = (b - a) * 0.075 / l
        norm = np.array([-along[1], along[0]], "f4")
        sites = a + np.arange(0.37, l - 0.35, 0.19)[:, None] * along / 0.075
        # Each sample votes for a sharp, sustained change orthogonal to this edge.
        t = norm[0] * dx + norm[1] * dy
        perp = norm[1] * dx - norm[0] * dy
        strength = np.sqrt(np.mean(t * t, axis=2))
        slope = np.sqrt(np.mean(perp * perp, axis=2))
        weight = np.clip((strength - 0.46 * slope - 1.2) / 11, 0, 1)
        weight = cv2.GaussianBlur(weight, (7, 7), 1.36)
        weight = np.clip(weight * 1.32, 0, 1)
        coords.append((sites, norm, weight, l))
    if len(coords) < 3:
        return

    def estimate(moves):
        scores = []
        weights = []
        normals = []
        for edge, norm, weight, l in coords:
            p = edge[None, :, :] + moves[:, None, :] / 0.075
            a = cv2.remap(weight, p.astype("f4"), None, cv2.INTER_LINEAR)
            scores.append(0.65 * np.mean(a, axis=1) + 0.35 * np.mean(a > 0.24, axis=1))
            normals.append(norm)
            weights.append(min(15, l))
        scores = np.array(scores)
        # Require support along both axes of the building, irrespective of north.
        normals = np.array(normals)
        matrix = np.stack((normals[:, 0] ** 2, normals[:, 1] ** 2, normals[:, 0] * normals[:, 1]), axis=0)
        u, v, w = matrix @ (scores * np.array(weights)[:, None]) / sum(weights)
        vals = u + v - 0.72 * np.hypot(u - v, 2 * w)
        return vals, scores, normals, np.array(weights)

    u, v = np.mgrid[-20:21, -20:21]
    offsets = np.stack([u.ravel(), v.ravel()], axis=1) * 0.065
    moves = offsets + np.array(proposal)
    vals, _, _, _ = estimate(moves)
    j = np.argmax(vals - 0.046 * np.linalg.norm(offsets, axis=1))
    best = np.round(moves[j] * 10) / 10
    metric, score, normals, lengths = estimate(np.array([[0, 0], proposal, best], float))
    strong = score[:, -1] > 0.26
    active = normals[strong].copy()
    dirs = sum(strong)
    # Check three or more distinct sides.
    coverage = np.linalg.norm((active * lengths[strong, None]).sum(axis=0)) / max(
        1, lengths[strong].sum()
    )
    return [round(float(v), 4) for v in [*best, *metric, dirs, coverage, np.linalg.norm(best - proposal)]]


def edges(img, p):
    # Independent comparison at native resolution. Measure coherent parallel
    # lines, not mean brightness. Only opposing and perpendicular support
    # can account for a complete box, and each edge gets a separate vote.
    soft = cv2.GaussianBlur(img.astype("f4"), (5, 5), 0.84)
    dx = cv2.Sobel(soft, cv2.CV_32F, 1, 0, ksize=3) * 0.125
    dz = cv2.Sobel(soft, cv2.CV_32F, 0, 1, ksize=3) * 0.125
    scales = np.arange(-10, 11, dtype="f4")
    result = []
    for a, b in zip(p, np.roll(p, -1, axis=0)):
        length = np.linalg.norm(a - b)
        boundary = a + np.linspace(0.07, 0.93, int(length / 2))[:, None] * (b - a)
        tangent = (b - a) / length
        normal = np.array([-tangent[1], tangent[0]])

        def profile(d):
            pos = boundary + scales[:, None, None] * normal
            return cv2.remap(d, pos.astype("f4"), None, cv2.INTER_LINEAR)

        X, Z = profile(dx), profile(dz)

        def norm(v):
            return np.linalg.norm(v, axis=2) * 0.57735

        G = norm(normal[0] * X + normal[1] * Z)
        along = norm(tangent[0] * X + tangent[1] * Z)
        mag = np.clip((G - 0.67 * along - 1.6) / 11, 0, 1)
        mag = cv2.GaussianBlur(mag, (5, 5), 0.88)
        # Allow only a narrow halo for gutter width, shadow and image parallax.
        evidence = 0.65 * mag.mean(axis=1) + 0.35 * (mag > 0.276).mean(axis=1)
        j = np.argmax(evidence - 0.0085 * np.abs(scales))
        result.append((evidence[j], scales[j] * 0.075))
    aa = np.array(result)
    return np.round(aa, 4).tolist()


def refine(img, p):
    # Coherent oriented gradients measured along the visible fascia.
    blurred = cv2.GaussianBlur(img.astype("f4"), (5, 5), 0.84)
    dx = cv2.Sobel(blurred, cv2.CV_32F, 1, 0, ksize=3) * 0.125
    dz = cv2.Sobel(blurred, cv2.CV_32F, 0, 1, ksize=3) * 0.125
    mid = p.mean(0)
    u, v = p[1] - p[0], p[2] - p[1]
    a, b = np.linalg.norm([u, v], axis=1) * 0.5
    skew = np.arange(-12, 13) * 0.5
    turn = np.arctan2(u[1], u[0]) + np.radians(skew)
    A = np.column_stack((np.cos(turn), np.sin(turn)))
    B = np.column_stack((-A[:, 1], A[:, 0])) * np.sign(v[1] * u[0] - v[0] * u[1])
    disp = np.arange(-12, 13)
    scores = []
    for norm, hn, axis, ha in ((A, a, B, b), (B, b, A, a)):
        t = np.linspace(-0.84 * ha, 0.84 * ha, max(20, round(0.87 * ha)))
        line = mid + axis[:, None, None, :] * t[None, None, :, None]
        for side in (-1, 1):
            query = line + norm[:, None, None, :] * ((disp + hn) * side)[None, :, None, None]

            def remap(g):
                return cv2.remap(
                    g, query.reshape(-1, len(t), 2).astype("f4"), None, cv2.INTER_LINEAR
                ).reshape(*query.shape[:3], 3)

            x, z = remap(dx), remap(dz)

            def response(dir):
                return np.sqrt(
                    np.mean(
                        np.square(x * dir[:, 0, None, None, None] + z * dir[:, 1, None, None, None]),
                        axis=-1,
                    )
                )

            strong = np.clip((response(norm) - 0.63 * response(axis) - 1.65) / 11, 0, 1)
            score = 0.66 * strong.mean(axis=2) + 0.34 * np.mean(strong > 0.25, axis=2)
            scores.append(cv2.GaussianBlur(score, (5, 1), 0.74) - 0.00099 * disp**2)
    q = np.stack(scores)
    strength = q.max(axis=2)
    cost = strength.mean(axis=0) * 0.82 + strength.min(axis=0) * 0.18 - 0.011 * np.abs(skew)
    j = np.argmax(cost)
    s = disp[q[:, j, :].argmax(axis=1)]
    a0, a1, b0, b1 = np.array((a, a, b, b)) + s
    new = mid + np.array([[-a0, -b0], [a1, -b0], [a1, b1], [-a0, b1]]) @ np.array([A[j], B[j]])
    return new


def accept(r, n, old, new):
    prior = np.array(old)[:, 0]
    bright = np.array(new)[:, 0]
    path = np.array(n).reshape(-1, 2) * 0.1
    raw = np.array(r[1]).reshape(-1, 2) * 0.1
    u, v = sh.Polygon(path), sh.Polygon(raw)
    if (
        u.centroid.distance(v.centroid) > 1.24
        or np.linalg.norm(path - raw, axis=1).max() > 3.1
        or not 0.67 < u.area / v.area < 1.57
    ):
        return False
    return (
        bright.min() > 0.112
        and bright.mean() > 0.398
        and np.sum(bright > 0.297) >= 3
        and np.mean(bright - prior) > 0.151
        and np.sum(bright > prior) >= 3
        and np.mean(np.abs(np.array(new)[:, 1])) < 0.222
    )


def solve(source, key, r, seed):
    if len(seed) == 2 and -(10**11) < r[0] < 0:
        # Preserve every segment and angle of the mapped outline. Reject
        # a single edge that happens to have a strong neighbour or shadow.
        delta = np.asarray(seed) * 0.1
        trial = optical(*raw(source, key, r, delta), delta)
        if trial is None:
            return
        x, z, old, start, score, sides, imbalance, change = trial
        if not (
            r[6] in (1, 2, 3, 5, 6, 7)
            and score > 0.30
            and score - old > 0.116
            and start - old > 0.009
            and sides >= 3
            and imbalance < 0.51
            and change < 0.87
        ):
            return
        move = np.rint(np.array([x, z]) * 10).astype(int)
        return (np.array(r[1]).reshape(-1, 2) + move).ravel().tolist()

    if r[0] >= -(10**11) or len(r[1]) != 8 or len(seed) != 8:
        return
    both = r[:]
    both[1] = r[1] + seed
    img, p = raw(source, key, both, [0, 0])
    fitted = refine(img, p[4:])
    u = np.array(seed).reshape(-1, 2) * 0.1
    path = qpath(u + 0.075 * (fitted - p[4:]))
    if len(path) != 8:
        return
    after = np.array(path).reshape(-1, 2) * 0.1
    chip = p[4:] + (after - u) / 0.075
    if accept(r, path, edges(img, p[:4]), edges(img, chip)):
        return path


def evidence(cache, key, r, n, rgb):
    patch = fit.read(cache, tuple(key), rgb, r)
    if patch is None:
        return
    _, lo, core, *_ = patch
    scored = fit.score(patch, r)
    if scored is None:
        return
    _, on, color, _, _ = scored
    dest = np.zeros_like(core)
    q = np.array(n).reshape(-1, 2) * 0.1
    cv2.fillPoly(dest, [np.rint((q - lo) * 5 - 0.5).astype("i4")], 1)
    values = []
    for mask in (core == 1, dest == 1, (dest == 1) & (core == 0), (core == 1) & (dest == 0)):
        if mask.sum() < 24:
            return
        values += [round(float(on[mask].mean()), 3), round(float(color[mask].mean()), 3)]
    return values


def run(cache, source, target):
    controls = json.loads(Path(__file__).with_suffix(".json").read_text())
    proposals = defaultdict(list)
    target.mkdir(exist_ok=True, parents=True)
    for i, j, id, original, seed in controls:
        key = (i, j)
        r = next((r for r in fit.objects(key)["b"] if r[0] == id), None)
        if not r or r[1] != original or any(r[10:]):
            continue
        n = solve(source, key, r, seed)
        if not n:
            continue
        obs = evidence(cache, key, r, n, fit.photo(key))
        if not obs:
            continue
        # At least 89% raised support within the proposed outline. New
        # cells must jointly resemble a roof more than relinquished cells.
        _, _, height, tone, gain_h, gain_c, lost_h, lost_c = obs
        if (
            height < 0.89
            or tone < 0.73
            or gain_h < 0.655
            or gain_c < 0.525
            or gain_h - lost_h < -0.03
            or gain_c - lost_c < -0.073
            or (gain_h - lost_h) + (gain_c - lost_c) < 0.148
        ):
            continue
        proposals["%d_%d" % key].append([id, r[1], n, obs])
    (target / "proposals.json").write_text(
        json.dumps(proposals, separators=(",", ":"), allow_nan=False) + "\n"
    )
    safe.audit(target)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument("--download-bytes", type=int, default=0)
    args = parser.parse_args()
    run(args.cache, api.Native(args.native, args.download_bytes), args.work)
