"""Additional high-confidence roof repeats. Run from the application root.

Use the local 7.5 cm Auckland 2024 LINZ imagery 121752, the 1 m DSM, and the
same outlines, georeferencing, 60 cm ortho and calibration as architecture-
appearance.py. No downloads. See architecture-native.md for provenance.
"""
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import argparse
import json
import math

import numpy as np
import shapely as sh

survey = import_module("architecture-appearance")
MANIFEST = Path(__file__).with_name("architecture-native-blocks.json")


class Cached(survey.Native):
    """Read old TIFF range files or full local TIFFs without mutating them."""

    def __init__(self, paths):
        self.folders = []
        self.images = {}
        for p in paths:
            if p.is_dir():
                self.folders.append(p)
                files = sorted(p.glob("??3?_1000_????.tif*"))
            else:
                files = [p]
            for path in files:
                with survey.tifffile.TiffFile(path) as source:
                    page = source.pages[0]
                    _, _, _, e, n, _ = page.tags[33922].value
                    scale = page.tags[33550].value
                x, z = e - 1756000, 5919600 - n
                key = survey.tile(x + 1, z + 1)[0]
                if scale[:2] != (0.075, 0.075) or math.dist((x, z), survey.corner(key)) > 0.001:
                    raise ValueError(f"Unexpected native grid in {path}")
                self.images[key] = path

    def read(self, key, i, n):
        for root in self.folders:
            p = root / f"{key}-{i}-{n}.bin"
            if p.is_file():
                q = p.read_bytes()
                if len(q) != n:
                    raise ValueError(f"Incomplete tile {p}")
                return q
        if key in self.images:
            with self.images[key].open("rb") as f:
                f.seek(i)
                q = f.read(n)
            if len(q) == n:
                return q
        raise FileNotFoundError(f"Missing {key}-{i}-{n}.bin or complete {key}.tiff")


def blocks():
    existing = {tuple(k) for k in survey.NATIVE_BLOCKS}
    for key, indices in json.loads(MANIFEST.read_bytes()).items():
        for k in range(247) if indices == "*" else indices:
            block = (key, k % 13, k // 13)
            if block in existing or not 0 <= k < 247:
                raise ValueError(block)
            yield block


def extract(root, source):
    # Work in DSM order so only one 4.8 x 7.2 km elevation map is hot.
    def order(block):
        x, z = survey.corner(*block)
        return survey.tile(x + 19, z + 19, 10)[0], block

    chunks = []
    for k in sorted(blocks(), key=order):
        # Same 64x64 Hann window and pitch bands. Use a half-stride to
        # sample narrow hips. Adjacent detections are not independent.
        q = list(survey.texture(root, source, k, step=13, min_inband=0.35))
        if q:
            chunks.append(np.asarray(q))
    return np.vstack(chunks)


def candidates(directory, samples):
    # Include the adjoining sheet at a seam. A footprint is filed by
    # its plan centre, whereas detections lie on either side of it.
    points = sh.points(samples[:, :2])
    tree = sh.STRtree(points)
    pages = set()
    for dx in (-80, 80):
        for dz in (-80, 80):
            ij = np.floor((samples[:, :2] + [dx, dz]) / survey.STEP).astype(int)
            pages.update(map(tuple, np.unique(ij, axis=0)))
    for i, j in sorted(pages):
        key = f"{i}_{j}"
        if not (directory / f"{key}.js").exists():
            continue
        for r in survey.rows(directory, key).values():
            if not r[5] or r[6] not in (1, 2, 3, 4, 5, 6, 7, 8) or len(r[1]) < 6:
                continue
            if any(r[10:12]):
                continue
            ring = np.asarray(r[1]).reshape(-1, 2) * 0.1
            spans = np.ptp(ring, axis=0)
            if max(spans) > 104 or spans.prod() < 65:
                continue
            x, z = ring.min(axis=0) + np.array([i, j]) * survey.STEP
            ids = tree.query(sh.box(x, z, x + spans[0], z + spans[1]))
            if len(ids) < 8:
                continue
            p = survey.shape(key, r)
            if not p.is_valid or p.area < 65:
                continue
            ids = np.sort(ids)
            near = samples[ids[sh.contains(p.buffer(-0.97), points[ids])]]
            if len(near) >= 8:
                yield key, r, p, near


def angle(q):
    return np.arctan2(q[:, 21], q[:, 20])


def alignment(a, b):
    # Orthogonal planes on the same hip are compatible. Use four times
    # the angle for this comparison only, not for a flat rib direction.
    return np.abs(np.angle(np.exp(4j * (a - b)))) * (45 / np.pi)


def agreement(a, name):
    peak = 0.075 / a[:, 11]
    if name == "tile":
        peak *= np.hypot(1, a[:, 5])
    return float(np.median(peak)), float(np.angle(np.exp(4j * angle(a)).mean()) * 0.25)


def independent(p, q, name):
    # Select opposite ends *by location*, then compare orientation and
    # repeat. 64 pixels + the high-pass filter halo are less than 5.7 m.
    # Overlapping windows inside one end contribute only one estimate.
    interior = sh.distance(sh.points(q[:, :2]), p.boundary) >= 1.72
    a = q[interior]
    if len(a) < 4:
        return
    axis = int(np.argmax(np.ptp(a[:, :2], axis=0)))
    order = np.argsort(a[:, axis], kind="stable")
    pairs = len(a) // 2
    left, right = a[order[:pairs]], a[order[::-1][:pairs]]
    n = int(np.sum(right[:, axis] - left[:, axis] >= 5.7))
    if n < 2:
        return
    u, du = agreement(left[:n], name)
    v, dv = agreement(right[:n], name)
    delta = float(alignment(du, dv))
    error = abs(u - v) / ((u + v) * 0.5)
    if delta > 3.5 or error > (0.102 if name == "tile" else 0.047):
        return
    return [round(error, 5), round(delta, 4), n]


def alias_fraction(q, name):
    # At 75 mm per pixel the existing 61-ribs-in-4.65 m iron profile
    # is unresolved. Its frequency can fold by a whole cycle in either
    # image axis and appear in the passband. Reject when a reciprocal
    # lattice translation recovers that narrow transverse profile.
    wave = q[:, 20:22]
    period = 4.65 / 61
    folded = np.zeros(len(q), dtype=bool)
    for x, z in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1)):
        trial = wave + [x, z]
        mag = np.linalg.norm(trial, axis=1)
        # Tile course frequencies are along the gradient, sheet
        # frequencies across it. Tolerate 7 degrees and two FFT bins.
        cosine = np.abs((trial * wave).sum(axis=1) / (mag * q[:, 11]))
        direction = cosine < 0.122 if name == "tile" else cosine > 0.9925
        folded |= direction & (np.abs(mag - 0.075 / period) < 2 / 96)
    return float(folded.mean())


def select(r, p, a):
    hits = survey.qualifying(a)
    if len(hits) != 1:
        return
    choice = survey.native_choice(a, hits)
    if not choice or not choice.get("spacing"):
        return
    name = choice["cover"]
    q = hits[name]
    if len(q) < max(10, 0.14 * len(a)):
        return
    if name == "tile" and (r[8] == 0 or r[4] - r[3] < 3):
        return
    # Do not trust a spectral peak on the ground inside a stale outline.
    if abs(np.median(q[:, 2]) - 0.1 * r[2] - 0.05 * (r[3] + r[4])) > 2.3:
        return
    period, theta = agreement(q, name)
    if np.median(q[:, 10]) < 0.30 or alias_fraction(q, name) > 0.32:
        return
    # The well-populated sheet band in this sample spans 183..211 mm.
    # Isolated wider peaks are ambiguous with finer unresolved profiles.
    if name == "iron" and not 0.18 <= period <= 0.215:
        return
    aim = alignment(theta, angle(q))
    if np.quantile(aim, 0.9) > 3.0:
        return
    # A coherent cluster can hide a second orientation/cover. Include
    # detections rejected by the dominant cluster when checking purity.
    tile, iron = survey.evidence(a)
    mask = tile if name == "tile" else iron
    aligned = np.sum(alignment(theta, angle(a[mask])) <= 6)
    if aligned < 0.86 * np.sum(tile | iron):
        return
    # Aliasing, striped shadows, uncertain fitted footprints and oblique
    # wings are common. Require an independent plan-axis match.
    edges = np.diff(np.asarray(p.exterior.coords), axis=0)
    length = np.linalg.norm(edges, axis=1)
    difference = alignment(np.arctan2(edges[:, 1], edges[:, 0]), theta)
    if length[difference <= 6].sum() < length.sum() * 0.6:
        return
    evidence = independent(p, q, name)
    if not evidence:
        return
    flat = survey.sheet_axis(q) if name == "iron" else None
    if r[8] == 0 and flat is None:
        return
    spacing = round(period * 1000)
    return name, spacing, (None if flat is None else round(flat * 10000)), evidence, q


def colour(root, p, r, hits):
    # A native-chip median can represent a single shaded slope. Also
    # require the whole-roof inset, deep core and native medians to agree.
    estimate = survey.roof_sample(root, p)
    if not estimate:
        return
    rgb, fraction, spread, _ = estimate
    change = max(abs(np.asarray(rgb) - survey.split(r[5])))
    mismatch = max(abs(np.asarray(rgb) - np.median(hits[:, 7:10], axis=0)))
    if fraction >= 0.78 and spread < 64 and mismatch <= 13 and 8 <= change <= 35:
        return survey.pack(rgb)


def predict(a):
    # Blind, one-end-only estimate. There is no class, period or axis
    # supplied by the other end or by the final roof measurement.
    groups = []
    for name, mask in zip(("tile", "iron"), survey.evidence(a)):
        if mask.sum() < 2:
            continue
        q = a[mask]
        theta = angle(q)
        best = 0
        for at, f in zip(theta, q[:, 11]):
            same = (np.abs(q[:, 11] - f) <= 0.022) & (alignment(theta, at) < 6)
            if same.sum() > best:
                best = int(same.sum())
                chosen = same
        if best >= max(2, len(a) * 0.08):
            groups.append((best, name, *agreement(q[chosen], name)))
    groups.sort(reverse=True)
    if len(groups) == 1 or (len(groups) == 2 and groups[0][0] >= 2 * groups[1][0]):
        return groups[0][1:]


def blind(p, a):
    # Diagnostics only. Split before any spectral selection by the longest
    # support axis, leaving a 5.7 m no-sample zone between the two ends.
    points = a[sh.distance(sh.points(a[:, :2]), p.boundary) >= 1.72]
    if len(points) < 8:
        return
    axis = int(np.argmax(np.ptp(points[:, :2], axis=0)))
    t = points[:, axis]
    middle = (t.min() + t.max()) * 0.5
    left, right = points[t <= middle - 2.85], points[t >= middle + 2.85]
    if min(len(left), len(right)) < 3:
        return
    u, v = predict(left), predict(right)
    if u and v:
        error = abs(u[1] - v[1]) / ((u[1] + v[1]) * 0.5)
        return [u[0], v[0], round(float(alignment(u[2], v[2])), 4), round(error, 5)]


def generate(root, directory, samples):
    agreement = Counter()
    result = defaultdict(list)
    for key, r, p, a in candidates(directory, samples):
        validation = blind(p, a)
        if validation:
            agreement[tuple(validation[:2])] += 1
        selected = select(r, p, a)
        if not selected:
            continue
        cover, spacing, axis, evidence, q = selected
        tone = colour(root, p, r, q)
        audit = [len(a), len(q), *evidence, validation]
        # Pass individual phase directions to the offline mesh verifier.
        # Quarter turns are not equivalent when testing the actual face.
        # These observations are never published to the runtime.
        probes = np.column_stack((q[:, :2], angle(q))).round(5).tolist()
        result[key].append([r, cover, spacing, axis, tone, audit, probes])
    print("Both ends identified before quality gates:", agreement)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    args = parser.parse_args()
    samples = extract(args.city, Cached(args.sources))
    rows = generate(args.city, Path("Auckland-data/sheets"), samples)
    args.out.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
    print(len(samples), "windows,", len(rows), "sheets,",
          Counter(row[1] for group in rows.values() for row in group))
