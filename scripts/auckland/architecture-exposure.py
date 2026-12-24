"""Recover observable tile courses and wide ribs on independently verified plans.

Use LINZ Auckland 2024–25 RGB imagery, 2024 LiDAR, the elevation and
range caches and published plans. No network or per-building exceptions.
See architecture-exposure.md for the acquisition manifest and limitations.
"""

from pathlib import Path
from collections import Counter, defaultdict
from functools import lru_cache
from importlib import import_module
import argparse
import json

import cv2
import numpy as np
import shapely as sh
from scipy.fft import rfft2
from numpy.lib.stride_tricks import sliding_window_view

overview = import_module("architecture-overview")
courses = overview.courses
survey = overview.survey
native = overview.native
MANIFEST = Path(__file__).with_suffix(".json")
SHEETS = Path("Auckland-data/sheets")
cv2.setNumThreads(1)


def inputs():
    data = json.loads(MANIFEST.read_bytes())
    existing = {(k, 13 * r + c) for k, c, r in courses.blocks()}
    for batch in ["native", "paired", "reserve"]:
        for key, ids in data[batch].items():
            if ids != sorted(set(ids)) or any(i < 0 or i >= 247 or (key, i) in existing for i in ids):
                raise ValueError((batch, key))
            existing.update((key, i) for i in ids)
    blocks = defaultdict(list)
    for more in [overview.MANIFEST, MANIFEST.with_name("architecture-density.json")]:
        for key, ids in json.loads(more.read_bytes()).items():
            blocks[key].extend(ids)
    for key, ids in data["extra"].items():
        blocks[key].extend(ids)
    data["overview"] = {k: sorted(v) for k, v in sorted(blocks.items())}
    return data


@lru_cache(maxsize=2)
def window(side):
    w = np.hanning(side).astype("f")
    return w[:, None] * w[None, :]


# Columns 0..6 are location, height, laser slopes and plane error.
# 7..9 are local RGB, 10..13 high-pass RMS, peak, passband ratio
# and phase. 14..15 are image cycles per pixel, 16 is the 3 x 3
# peak energy fraction. 17 becomes the physical repeat in unfold().
def analyse(img, u, v, planes, side=32):
    half = side // 2
    g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype("f")
    hp = g - cv2.GaussianBlur(g, (0, 0), 0.75)
    patch = sliding_window_view(hp, (side, side))[v - half, u - half] * window(side)
    sp = rfft2(patch, (48, 48))
    power = sp.real**2 + sp.imag**2
    rms = patch.std((1, 2))
    energy = power.sum((1, 2))
    power[:, ~overview.take] = 0
    band = power.sum((1, 2))
    strongest = np.argmax(power.reshape(len(planes), -1), axis=1)
    y, x = np.divmod(strongest, 25)
    n = np.arange(len(u))
    amp = power[n, y, x] / np.maximum(1, band)
    ratio = band / np.maximum(1, energy)
    ok = (amp > 0.010) & (rms > 0.203) & (ratio > 0.25)
    k = n[ok]
    out = np.zeros((len(planes), 18))
    out[:, :7] = planes
    if not len(k):
        return out
    x, y = x[k], y[k]
    out[k, 7:10] = cv2.boxFilter(img, -1, (10, 10))[v[k], u[k]]
    out[k, 10] = rms[k]
    out[k, 11] = amp[k]
    out[k, 12] = ratio[k]
    out[k, 13] = np.angle(sp[k, y, x]) + 2 * np.pi * (half - 0.5) / 48 * (x + y)

    def neighbours(a, b):
        mirror = (a < 0) | (a > 24)
        return np.log(
            np.maximum(0.0001, power[k, np.where(mirror, -b, b) % 48, np.where(mirror, -a, a) % 48])
        )

    # Sub-bin log-power interpolation distinguishes a spectral line
    # from more than one possible period in the same 48-point bin.
    m = neighbours(x, y)
    total = np.zeros_like(m)
    for off, (a, b) in enumerate(((1, 0), (0, 1))):
        l = neighbours(x - a, y - b)
        r = neighbours(x + a, y + b)
        delta = np.clip(0.5 * (r - l) / np.maximum(2 * m - r - l, 0.001), -0.5, 0.5)
        out[k, 14 + off] = (x if a else y) + delta
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            total += np.exp(neighbours(x + a, y + b))
    out[k, 16] = total / np.maximum(1, band[k])
    xy = out[k, 14:16] / 48
    # Center of even windows lies on the pixel boundary. Apply lattice
    # shifts at half pixel positions before choosing a signed gradient.
    shift = np.floor(xy + 0.5)
    wave = xy - shift
    out[k, 13] -= np.pi * shift.sum(1)
    out[k, 14:16] = wave
    gradient = planes[k, 3:5] / planes[k, 5, None]
    dx, dz = gradient.T
    slope = np.hypot(1, planes[k, 5])
    best = np.zeros(len(k))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            tx = wave[:, 0] + a
            tz = wave[:, 1] + b
            f = np.hypot(tx, tz)
            near = (f >= 0.15 * slope / 0.441) & (f <= 0.15 * slope / 0.23)
            support = near & (np.abs(tx * dz - tz * dx) < 0.242 * f)
            best += support
    out[k, 17] = best
    return out


def groups(path, key, samples):
    ok = samples[:, 17] > 0
    if ok.sum() < 8:
        return
    points = sh.points(samples[:, :2])
    tree = sh.STRtree(points)
    origin = 1200 * np.array(list(map(int, key.split("_"))))
    for r in survey.rows(path, key).values():
        if not r[5] or r[6] not in (1, 2, 3, 4, 5, 6, 7, 8) or len(r[1]) < 6 or not r[8] or any(r[10:12]):
            continue
        ring = np.asarray(r[1]).reshape(-1, 2) * 0.1
        span = np.ptp(ring, axis=0)
        if span.max() > 67 or span.prod() < 65:
            continue
        x, z = ring.min(axis=0) + origin
        ids = tree.query(sh.box(x, z, x + span[0], z + span[1]))
        if ok[ids].sum() < 8:
            continue
        p = survey.shape(key, r)
        if not p.is_valid or p.area < 65:
            continue
        ids = np.sort(ids)
        a = samples[ids[sh.contains(p.buffer(-0.97), points[ids])]]
        if np.count_nonzero(a[:, 17]) >= 8:
            yield r, p, a


def stream(root, source, manifest, path=SHEETS):
    stats = Counter()

    @lru_cache(maxsize=100)
    def extract(name, k):
        stats["blocks"] += 1
        h = courses.field(root, *overview.centre(name, k), span=90)
        loc = overview.probes(h, name, k)
        if not loc:
            return
        a = analyse(source.image(name, k), *loc)
        stats["probes"] += len(a)
        return a

    ordered = list(overview.pages(manifest, path))
    print(len(ordered), "pages", flush=True)
    for h, (key, group) in enumerate(ordered):
        if h % 20 == 0:
            print(h, stats, flush=True)
        chunks = [a for name, k in group if (a := extract(name, k)) is not None]
        if not chunks:
            continue
        for r, p, samples in groups(path, key, np.vstack(chunks)):
            stats["candidates"] += 1
            stats["proposed"] += len(samples)
            # Quantise stored local coordinates at millimetre precision.
            samples[:, :2] = samples[:, :2].round(3)
            samples[:, 2:] = samples[:, 2:].astype(np.float32)
            yield key, r, p, samples
    print(stats, flush=True)


def unfold(a, minimum=10):
    # Find an observed dominant repeat along the laser gradient.
    # Record its true frequency and phase on the continuous plane.
    ok = (a[:, 17] > 0) & (a[:, 10] >= 0.25) & (a[:, 11] > 0.012) & (a[:, 12] > 0.30) & (a[:, 16] > 0.085)
    ok &= np.max(np.abs(a[:, 14:16]), axis=1) < 0.482
    q = a[ok]
    if len(q) < minimum:
        return
    wave = q[:, 14:16]
    gradient = q[:, 3:5] / q[:, 5, None]
    slope = np.hypot(1, q[:, 5])
    target = np.zeros_like(wave)
    phase = q[:, 13].copy()
    counts = np.zeros(len(q))
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            trial = wave + [i, j]
            f = np.linalg.norm(trial, axis=1)
            cos = (trial * gradient).sum(1) / f
            plausible = (np.abs(cos) > 0.985) & (0.15 * slope > f * 0.255) & (0.15 * slope < f * 0.415)
            target[plausible] = trial[plausible]
            phase[plausible] = q[plausible, 13] + np.pi * (i + j)
            counts += plausible
    raw = np.count_nonzero((counts > 0) & (q[:, 11] > 0.025) & (q[:, 16] > 0.16))
    unique = counts == 1
    if unique.sum() < minimum:
        return
    q = q[unique].copy()
    q[:, 14:16] = target[unique]
    q[:, 13] = phase[unique]
    s = np.zeros((len(q), 22))
    s[:, 20:22] = q[:, 14:16] * 0.5
    s[:, 11] = np.linalg.norm(s[:, 20:22], axis=1)
    s[:, 5] = q[:, 5]
    # Reject projected ambiguity with another tile or a transverse sheet.
    good = ~overview.replicas(s).any(1)
    if good.sum() < minimum:
        return
    q = q[good]
    mag = s[good, 11] * 2
    q[:, 17] = 0.15 * np.hypot(1, q[:, 5]) / mag
    return q, raw


def coherence(q):
    # On a single physically continuous facet, check agreement of
    # the measured phase *between* local windows, not only their period.
    g = q[:, 3:5] / q[:, 5, None]
    seen = np.zeros(len(q), bool)
    for i in np.argsort(-q[:, 16]):
        if seen[i]:
            continue
        nearby = g @ g[i] > 0.985
        plane = (q[:, :2] - q[i, :2]) @ q[i, 3:5] + q[i, 2]
        mask = nearby & (np.abs(plane - q[:, 2]) <= 0.34)
        seen |= mask
        if mask.sum() < 5:
            continue
        a = q[mask]
        xz = a[:, :2] - q[i, :2]
        if np.linalg.norm(np.ptp(xz, axis=0)) < 3.3:
            continue
        flip = np.sign(a[:, 14:16] @ g[i])
        f = np.median(a[:, 14:16] * flip[:, None], axis=0)
        phase = a[:, 13] * flip - (2 * np.pi / 0.15) * (xz @ f)
        score = abs(np.exp(1j * phase).mean())
        if score > 0.81:
            return round(float(score), 4)
    return 0


def metrics(q):
    a = q[:, 14:16]
    return np.median(q[:, 17]), np.angle(np.exp(4j * np.arctan2(a[:, 1], a[:, 0])).mean()) * 0.25


def ends(p, q, distance):
    q = q[sh.distance(sh.points(q[:, :2]), p.boundary) >= 1.72]
    if len(q) < 4:
        return
    axis = int(np.argmax(np.ptp(q[:, :2], axis=0)))
    idx = np.argsort(q[:, axis], kind="stable")
    k = len(idx) // 2
    left, right = q[idx[:k]], q[idx[::-1][:k]]
    n = int(np.count_nonzero(right[:, axis] - left[:, axis] >= distance))
    if n >= 2:
        return left[:n], right[:n]


def contrast(pair):
    left, right = pair
    a, u = metrics(left)
    b, v = metrics(right)
    angle = float(native.alignment(u, v))
    error = float(abs(a - b) * 2 / (a + b))
    return [round(error, 5), round(angle, 4), min(len(left), len(right))]


def predict(p, a):
    # Diagnostics only. Choose whole ends by geometry before filtering
    # spectral samples. Both sides estimate their period independently.
    pair = ends(p, a, 5.7)
    if not pair:
        return
    estimates = [unfold(end, minimum=2) for end in pair]
    if not all(estimates):
        return
    estimates = [i[0] for i in estimates]
    for q in estimates:
        period, theta = metrics(q)
        if np.ptp(np.quantile(q[:, 17], [0.1, 0.9])) > 0.15 * period:
            return
        if np.median(native.alignment(np.arctan2(q[:, 15], q[:, 14]), theta)) > 4:
            return
    error, angle, _ = contrast(estimates)
    return ["tile", "tile", angle, error]


def shorter(source, a):
    # On shorter pitches repeat the measurement at both ends using
    # 3.6 m windows. The blur support adds 3 pixels on each side.
    # 4.65 m between centres leaves a one-pixel gap between supports.
    groups = defaultdict(list)
    for row in a:
        x, z = row[:2]
        key, left, top = survey.tile(x, z)
        i = int((x - left) // 76.8)
        j = int((z - top) // 76.8)
        groups[key, i + 7 * j].append(row)
    out = []
    for (key, k), rows in groups.items():
        q = np.array(rows)
        uv = np.rint((q[:, :2] - overview.centre(key, k)) / 0.15).astype(int)
        assert np.all((uv >= 16) & (uv <= 496))
        out.append(analyse(source.image(key, k), *uv.T, q[:, :7], side=24))
    fitted = unfold(np.vstack(out), minimum=2)
    if fitted:
        return fitted[0]


def verify(p, q, source):
    pair = ends(p, q, 5.7)
    if pair:
        audit = contrast(pair)
        if audit[0] <= 0.102 and audit[1] <= 3.5:
            return audit, 32
        return
    pair = ends(p, q, 4.65)
    if not pair or source is None:
        return
    left, right = (shorter(source, a) for a in pair)
    if left is None or right is None:
        return
    period, theta = metrics(q)
    for a in [left, right]:
        f, direction = metrics(a)
        if abs(f - period) > 0.06 * period or native.alignment(direction, theta) > 3:
            return
    audit = contrast((left, right))
    if audit[0] <= 0.08 and audit[1] <= 3:
        return audit, 24


def accept(r, p, a, counts, source=None):
    def miss(k):
        counts[k] += 1

    found = unfold(a)
    if not found:
        return miss("weak")
    q, raw = found
    if len(q) < max(10, 0.14 * len(a), 0.86 * raw):
        return miss("fraction")
    if r[4] - r[3] < 3 or abs(np.median(q[:, 2]) - 0.1 * r[2] - 0.05 * (r[3] + r[4])) > 2.3:
        return miss("height")
    period, theta = metrics(q)
    angle = np.arctan2(q[:, 15], q[:, 14])
    good = (np.abs(q[:, 17] - period) < 0.07 * period) & (native.alignment(angle, theta) < 3.25)
    if good.sum() < max(10, 0.14 * len(a), 0.67 * len(q), 0.865 * raw):
        return miss("agreement")
    q = q[good]
    if np.median(q[:, 10]) < 0.30 or np.median(q[:, 16]) < 0.134 or np.median(q[:, 12]) < 0.35:
        return miss("power")
    period, theta = metrics(q)
    if not 0.26 < period < 0.41:
        return miss("spacing")
    edge = np.diff(np.asarray(p.exterior.coords), axis=0)
    dist = np.linalg.norm(edge, axis=1)
    delta = native.alignment(np.arctan2(edge[:, 1], edge[:, 0]), theta)
    if dist[delta <= 5].sum() < dist.sum() * 0.6:
        return miss("outline")
    rgb = np.median(q[:, 7:10], axis=0)
    change = np.max(abs(rgb - survey.split(r[5])))
    spread = np.ptp(np.quantile(q[:, 7:10], [0.1, 0.9], axis=0), axis=0).max()
    if change > 35 or spread > 64 or rgb[1] > max(1.122 * rgb[0], 1.224 * rgb[2]):
        return miss("colour")
    score = coherence(q)
    if not score:
        return miss("phase")
    check = verify(p, q, source)
    if not check:
        return miss("ends")
    independent, side = check
    audit = [
        len(a),
        len(q),
        *independent,
        predict(p, a),
        round(float(change), 2),
        score,
        side,
        int(round(rgb @ [0.299, 0.587, 0.114])),
    ]
    probes = np.column_stack((q[:, :2], np.arctan2(q[:, 15], q[:, 14]))).round(5).tolist()
    counts["pass"] += 1
    return [r, "tile", round(float(period) * 1000), None, None, audit, probes]


def collect(fine, samples, source):
    known = {row[0][0] for rows in fine.values() for row in rows}
    stats = Counter()
    for key, r, p, a in samples:
        if r[0] in known:
            continue
        result = accept(r, p, a, stats, source)
        if result:
            fine.setdefault(key, []).append(result)
            known.add(r[0])
    print(stats, flush=True)
    return fine


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    args = parser.parse_args()
    data = inputs()
    fine = courses.generate(courses.extract(args.survey, courses.Source(args.sources), data["native"]))
    source = overview.Source(args.sources)
    rows = collect(fine, stream(args.survey, source, data["overview"]), source)
    args.out.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
