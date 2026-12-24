"""Measured screens and open garden edges away from registered parcel guides."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
import base64
import json
import struct
import time

import cv2
import laspy
import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.spatial import cKDTree

from frontage_edges import DISTRICT, passages, profiles, OPEN, PANEL, PLANTS
from sample import extents

TARGET = DISTRICT / "streetscape-axis-data.js"
EVIDENCE = Path(__file__).with_name("frontage-evidence.json")


def raster_profiles(axes, root):
    known = defaultdict(list)
    for q in axes:
        key = q[1] // 1200, q[2] // 1200
        known[key].append(q)

    t = time.monotonic()
    records = {}
    for i, name in enumerate(json.loads((Path(__file__).with_name("street-surveys.json")).read_text())):
        path = root / "dsm" / (name + ".tiff")
        x, z, w, h = extents(name)
        with rasterio.open(path) as dsm, rasterio.open(root / "dem" / path.name) as dem:
            for j in range(z // 1200, (z + h) // 1200):
                for k in range(x // 1200, (x + w) // 1200):
                    key = k, j
                    candidates = known.get(key)
                    if not candidates:
                        continue
                    lines = []
                    for q in candidates:
                        _, u, v, _, a, c, tx, tz, l, r, *_ = q
                        lines.append([[a + tx * d - u, c + tz * d - v] for d in (l, r)])
                    rec = {"points": np.rint(np.array(lines) * 20).astype("i2")}
                    frame = Window(k * 1200 - x, j * 1200 - z, 1200, 1200)
                    surface = dsm.read(1, window=frame)
                    if not np.any(surface > -9998):
                        continue
                    ground = dem.read(1, window=frame)
                    for idx, l, a, b in passages(key, rec, ground, surface, np.ones(len(lines), bool)):
                        entries = profiles(l, a, b)
                        if entries:
                            records[candidates[idx][0]] = entries
        if i % 10 == 0:
            print(i, len(records), round(time.monotonic() - t, 1), flush=True)
    return records


def laser_points(tile, rows):
    """Classified returns in centimetres along and across each house frontage."""
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as src:
        x = round(src.header.x_min - 1756000)
        z = round(5919600 - src.header.y_max)
        mask = np.zeros((720, 480), "u1")
        axes = []
        for q in rows:
            _, _, _, _, a, c, tx, tz, left, right, *_ = q
            u, v = a - x, c - z
            p = np.array([[u + tx * t, v + tz * t] for t in (left, right)])
            if np.all(p.min(0) > 4) and np.all(p.max(0) < [476, 716]):
                cv2.line(mask, *np.rint(p).astype("i4"), 1, 8)
                axes.append(q)
        if not axes:
            return
        chunks = []
        for chunk in src.chunk_iterator(350000):
            u = np.asarray(chunk.x) - 1756000
            v = 5919600 - np.asarray(chunk.y)
            cls = np.asarray(chunk.classification)
            keep = mask[(v - z).astype("i4").clip(0, 719), (u - x).astype("i4").clip(0, 479)] != 0
            keep &= ~np.asarray(chunk.withheld, dtype=bool) & (cls >= 1) & (cls <= 6)
            if keep.any():
                chunks.append(
                    np.stack([u[keep], v[keep], np.asarray(chunk.z)[keep], cls[keep]], axis=1)
                )
        if not chunks:
            return
    cloud = np.vstack(chunks)
    ground = cloud[cloud[:, 3] == 2]
    if len(ground) < 3:
        return
    raised = cloud[cloud[:, 3] != 2]
    sites = cKDTree(raised[:, :2])
    earth = cKDTree(ground[:, :2])
    for q in axes:
        _, _, _, _, a, c, tx, tz, left, right, *_ = q
        pts = raised[sites.query_ball_point([a, c], 13)]
        along = (pts[:, 0] - a) * tx + (pts[:, 1] - c) * tz
        across = (pts[:, 1] - c) * tx - (pts[:, 0] - a) * tz
        use = (along > left) & (along < right) & (abs(across) < 0.92)
        o = pts[use]

        d, k = earth.query(o[:, :2], 3)
        h = o[:, 2] - np.median(ground[k, 2], axis=1)
        valid = (d[:, 1] < 1.44) & (h > 0.32) & (h < 2.7)

        yield q, np.rint(
            np.stack([along[use][valid], across[use][valid], h[valid]], axis=1) * 100
        ).astype("i4")


def crest(points):
    """Use four fifths of the cloud to fit a vertical edge. Reserve the rest to check its top and face."""
    if len(points) < 30:
        return
    t, v, h = points.T
    hold = (17 * t + 23 * v + 29 * h) % 5 == 0
    sample = ~hold & (abs(v) < 61) & (h > 36) & (h < 230)
    if sample.sum() < 25:
        return
    hist = np.bincount((v[sample] + 62) // 5, minlength=25)
    peak = np.argmax(np.convolve(hist, [0.6, 1, 1, 1, 0.6], "same")) * 5 - 60
    if abs(peak) > 34:
        return
    good = sample & (abs(v - peak) <= 16)
    if good.sum() < 23:
        return
    lo = round(np.median(v[good]))
    fit = sample & (abs(v - lo) <= 14)
    if fit.sum() < 20:
        return
    cells = t // 100
    top = round(np.percentile(h[fit], 81))
    if not 71 <= top <= 227:
        return
    face = (h < top - 27) & (h > 36)
    near = (h > top - 24) & (h < top + 19)
    good = fit & near
    if good.sum() < 9:
        return
    groups = np.split(
        np.flatnonzero(good)[np.argsort(t[good])], 1 + np.flatnonzero(np.diff(np.sort(t[good])) > 128)
    )
    for group in sorted(groups, key=lambda ids: -len(ids)):
        if len(group) < 10:
            continue
        a, b = min(t[group]), max(t[group])
        if b - a < 460:
            continue
        span = (b - a) * 0.01
        window = (t >= a) & (t <= b) & (abs(v - lo) <= 16)
        shelf = window & ~hold & near
        lower = window & ~hold & face
        if len(np.unique(cells[shelf])) < 0.77 * span or len(np.unique(cells[lower])) < 0.43 * span:
            continue
        if np.sum(window & ~hold & (h > top + 25)) > 0.18 * shelf.sum():
            continue
        witness = window & hold
        if len(np.unique(cells[witness & near])) < max(2, 0.29 * span) or np.sum(witness & face) < 2:
            continue
        band = window & near
        if np.std(v[band]) > 9.25 or np.std(h[band]) > 12.4:
            continue
        return round(a * 0.08), round(b * 0.08), round((np.percentile(h[band], 73) - 10) / 4), lo


def stamp(q):
    # Match the surveyed object, road and exact position and bearing.
    value = 2166136261
    for number in [q[0], q[3], *(round(x * 1e4) for x in q[4:8])]:
        value = ((value ^ number) * 16777619) & 0xFFFFFFFF
    return value


def entry(q, entries):
    if not entries:
        return
    if entries[0][0] == OPEN:
        return (0, 0, 1)
    if any(band[0] == PLANTS for band in entries):
        return
    # With no property guide a one-metre pixel can miss the alignment.
    # Use only long bands. Leave uncertain short gates and soft planting
    # to the existing path and vegetation solvers.
    kind, a, b, *extra = max(entries, key=lambda row: row[2] - row[1])
    if kind == PANEL and len(entries) != 1:
        return
    if (b - a) / 8 < max(5.25 if kind == PANEL else 4.75, (q[9] - q[8]) * 0.27):
        return
    start = 128 + round(q[8] * 8)
    return (start + a, start + b, extra[0] if extra else 0)


def publish(axes, candidates, observations, target, check):
    ids = set()
    pages = defaultdict(dict)
    for q in axes:
        key = q[1] // 1200, q[2] // 1200
        sig = stamp(q)
        if (key, sig) in ids:
            raise ValueError("Ambiguous frontage")
        ids.add((key, sig))
        code = entry(q, candidates.get(q[0]))
        if code:
            pages[key][sig] = code
    witnesses = json.loads(EVIDENCE.read_text())
    matched = Counter()
    for q, band in observations:
        a, b, h, d = band
        key = q[1] // 1200, q[2] // 1200
        # A street image may clarify the finish. Its age and viewpoint
        # cannot substitute for a supported span in the newer survey.
        for i, w in enumerate(witnesses):
            if q[3] != w["way"]:
                continue
            u, v = w["point"][0] - q[4], w["point"][1] - q[5]
            along = u * q[6] + v * q[7]
            offset = v * q[6] - u * q[7]
            if a + 4 < 8 * along < b - 4 and abs(offset - d * 0.01) < 0.47:
                if w["finish"] != "pale vertical palings":
                    raise ValueError(w)
                a, b = b, a
                matched[i] += 1
        pages[key][stamp(q)] = (128 + a, 128 + b, h)
    if any(matched[i] != 1 for i in range(len(witnesses))):
        raise ValueError("Unmatched or ambiguous photograph")
    parts = ["// Generated by scripts/auckland/frontage_axes.py", "export default {"]
    counts = Counter()
    for key, p in sorted(pages.items()):
        raw = bytearray()
        for sig, (a, b, h) in sorted(p.items()):
            raw.extend(struct.pack("<IBBB", sig, a, b, h))
            counts["open" if h == 1 else "gap" if not h else "panels"] += 1
        parts.append('  "%d_%d":"%s",' % (*key, base64.b64encode(raw).decode()))
    text = "\n".join(parts + ["}", ""])
    print(
        len(pages),
        "pages",
        sum(counts.values()),
        "fronts",
        dict(counts),
        len(observations),
        "laser",
        len(text),
        "bytes",
    )
    if check:
        if text != target.read_text():
            raise ValueError("House axis survey changed")
    else:
        target.write_text(text)


def control(axes, candidates, tiles):
    occupied = defaultdict(list)
    for tile in tiles:
        for q, points in laser_points(tile, axes):
            code = entry(q, candidates.get(q[0]))
            if code is None:
                continue
            left, right, h = code
            a, b = q[8:10] if h == 1 else ((left - 128) / 8, (right - 128) / 8)
            n = max(1, round(b - a))
            t, v, z = points.T
            on = (t >= a * 100) & (t < b * 100) & (abs(v) < 64) & (z > 48) & (z < 261)
            bins = np.floor((t[on] * 0.01 - a) * n / (b - a)).astype(int)
            occupied["panels" if h > 1 else "gaps"].append(len(np.unique(bins)) / n)
    for kind, values in occupied.items():
        score = sum((v > 0.6 if kind == "panels" else v < 0.4) for v in values)
        print(kind, score, "of", len(values), "supported")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("axes", type=Path, help="frontage-axes.mjs output")
    parser.add_argument("survey", type=Path)
    parser.add_argument("points", nargs="+", type=Path)
    parser.add_argument("--control", nargs="+", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=TARGET)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    with args.axes.open() as f:
        axes = [json.loads(line) for line in f]
    candidates = raster_profiles(axes, args.survey)
    observations = []
    for tile in args.points:
        for q, cloud in laser_points(tile, axes):
            band = crest(cloud)
            if band:
                observations.append((q, band))
    publish(axes, candidates, observations, args.output, args.check)
    if args.control:
        control(axes, candidates, args.control)


if __name__ == "__main__":
    main()
