"""Measure repeatable front-boundary profiles within existing parcel guides.

Run from the app root, after property_lines.py and streetscape-caps.py.

    python scripts/auckland/frontage_profiles.py CITY_CACHE [--check]

Use the 2024 LINZ Auckland 1 m normalized surface, 2024–25 urban
orthophotos resampled to 60 cm and public NZ Primary Parcels. No owner,
address or area-name attributes are used. An elevation is evidence for a
screen, not a measurement of its construction. Materials are inferred.
"""

from argparse import ArgumentParser
import base64
from collections import Counter
import gzip
import re
from pathlib import Path
import struct
import time

import cv2
import numpy as np

from frontage_samples import aerial, heights as height_tile, sheets

PARCEL = np.dtype([("points", "<i2", (2, 2)), ("kind", "u1"), ("flags", "u1")])
ROOT = Path("Auckland-data/parcels")
TARGET = Path("src/auckland/streetscape-profile-data.js")
OPEN = 1


def pages():
    keys = [tuple(map(int, p.stem.split("_"))) for p in ROOT.glob("*.js")]
    return sorted(keys, key=lambda q: (q[0] // 4, q[1] // 6, *q))


def parcel(key):
    path = ROOT / ("%d_%d.js" % key)
    data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    return np.frombuffer(data, dtype=PARCEL)


def observed_caps():
    # Keep the older, stricter pale-coping survey. It references the
    # same immutable guide records. Only matching signatures take precedence.
    text = (TARGET.parent / "streetscape-lot-caps.js").read_text()
    return {
        tuple(map(int, key.split("_"))): {
            i: stamp for i, stamp, _ in struct.iter_unpack("<HBB", base64.b64decode(raw))
        }
        for key, raw in re.findall(r'"(-?\d+_-?\d+)":"([^"]+)"', text)
    }


def sample(cache, key, points, colour=False):
    # Chords near a 1,200 m join may cross into the adjacent survey
    # tile. Work in metres, relative to the parcel page, throughout.
    flat = points.reshape(-1, 2)
    result = np.zeros((len(flat), 3) if colour else len(flat), "u1")
    lo, hi = flat.min(axis=0), flat.max(axis=0)
    for file, x, z, w, h in sheets(cache, key, colour):
        if hi[0] < x or hi[1] < z or lo[0] >= x + w or lo[1] >= z + h:
            continue
        ids = np.flatnonzero(
            (flat[:, 0] >= x) & (flat[:, 0] < x + w) & (flat[:, 1] >= z) & (flat[:, 1] < z + h)
        )
        if not len(ids):
            continue
        xx, zz = ((flat[ids] - [x, z]) / (0.6 if colour else 1)).astype("i4").T
        source = aerial(file) if colour else height_tile(file)
        # A float just inside a far edge can round up by one ulp on
        # subtracting the tile origin. Never wrap into another row.
        xx = np.minimum(xx, source.shape[1] - 1)
        zz = np.minimum(zz, source.shape[0] - 1)
        if colour:
            result[ids] = source[zz, xx]
        else:
            result[ids] = np.maximum(result[ids], source[zz, xx])
    if colour:
        return result.reshape((*points.shape[:-1], 3))
    return result.reshape(points.shape[:-1]).astype("f4") ** 2 / 128


def gaps(stations, length, bare, hard, narrow):
    # Remove a panel only over a broad, survey-clear passage with a
    # continuous mineral strip. Street, foot and driveway cuts still
    # apply independently at render time. Ignore ambiguous short runs.
    changes = np.diff(np.r_[False, bare, False].astype("i1"))
    for a, b in zip(np.flatnonzero(changes == 1), np.flatnonzero(changes == -1)):
        width = (b - a) * length / stations
        if not 2.32 <= width <= 6.92 or hard[a:b].mean() < 0.60:
            continue
        # A clear run must have a shoulder, not an unbounded hole in
        # a laser strip. A second side can be a surveyed parcel end.
        prior, after = narrow[max(0, a - 5) : a].sum(), narrow[b : b + 5].sum()
        if (a > 2 and prior < 2) or (b < stations - 2 and after < 2) or prior + after < 3:
            continue
        return round(8 * a * length / stations), round(8 * b * length / stations)


def estimates(cache, key, records, known):
    # Work on independent street-facing guides. Do not extend a single
    # measurement to all linked chords around a street corner. Existing
    # high screens and all explicitly mapped barriers take precedence.
    guides = records["points"] * 0.05
    length = np.linalg.norm(guides[:, 1] - guides[:, 0], axis=1)
    ids = np.flatnonzero(
        (records["kind"] == 1) & (records["flags"] == 0) & (length >= 6.4) & (length <= 30)
    )
    if not len(ids):
        return
    lines, length = guides[ids], length[ids]
    n = np.ceil(length / 0.53).astype("i4")
    start = np.cumsum(n) - n
    owner = np.repeat(np.arange(len(n)), n)
    along = np.arange(len(owner)) - start[owner]
    t = (along + 0.5) / n[owner]
    delta = lines[:, 1] - lines[:, 0]
    points = lines[owner, 0] + delta[owner] * t[:, None]
    span = (delta[:, ::-1] * [-1, 1] / length[:, None])[owner]
    offsets = np.array([-1.95, -1.32, -0.64, -0.32, 0, 0.32, 0.64, 1.32, 1.95])
    heights = sample(cache, key, points[:, None, :] + span[:, None, :] * offsets[None, :, None])
    mid = heights[:, 3:6].max(axis=1)
    top = heights[:, 2:7].max(axis=1)
    side = np.maximum(heights[:, 0], heights[:, -1])
    flank = np.minimum(heights[:, 0], heights[:, -1])

    def rate(values):
        return np.bincount(owner, weights=values) / n

    # Recover the most common crest over the chord, favouring returns
    # falling away on both flanks. Distinct surveys can see a hole where
    # a foreground tree or a parked car hides part of the property line.
    sharp = (top - flank > 0.34) & (top - side > 0.22)
    ridge = (top >= 0.45) & (top <= 2.38) & (mid >= top - 0.19)
    index = np.rint((top * 128) ** 0.5).astype("i4").clip(0, 18)
    hist = np.bincount(
        owner * 19 + index, weights=ridge * (1.0 + sharp), minlength=len(n) * 19
    ).reshape(-1, 19)
    score = hist.copy()
    score[:, 1:] += hist[:, :-1] * 0.75
    score[:, :-1] += hist[:, 1:] * 0.75
    narrow = (np.abs(score.argmax(axis=1)[owner] - index) <= 1) & ridge
    good = rate(narrow)
    average = rate(top * narrow) / np.maximum(0.001, good)
    rough = rate(narrow * np.abs(top - average[owner])) / np.maximum(0.001, good)
    stable = (
        (good > 0.34)
        & (good > 0.393 * rate(top < 2.7))
        & (good > 0.609 * rate(ridge))
        & (rate(narrow & (top - flank > 0.47)) > 0.21)
        & (rate(narrow & sharp) > 0.13)
        & (average > 0.56)
        & (rough < 0.169)
    )
    # Fence crowns are often too thin to appear on a 1 m grid. Low
    # relief alone is insufficient to decide a garden is open.
    inner = (along > 1) & (along < n[owner] - 2)
    flat = (
        (rate(top < 0.18) > 0.78)
        & (rate((side < 0.39) & (top < 0.22)) > 0.53)
        & (rate((mid > 0.26) & inner) < 0.069)
        & (rate(mid >= 0.55) < 0.146)
    )
    select = stable | flat
    if not select.any():
        return
    mask = select[owner]
    offset = np.array([-1.84, -1.13, -0.57, 0, 0.57, 1.13, 1.84])
    strips = points[mask, None, :] + span[mask, None, :] * offset[None, :, None]
    rgb = sample(cache, key, strips, True)
    b, g, r = rgb.transpose(2, 0, 1).astype("i2")
    light = 0.29 * r + 0.602 * g + 0.108 * b
    shade = light[:, 2:5].min(axis=1)
    contrast = (light[:, 1] + light[:, 5]) * 0.5 - shade
    change = np.max(np.abs(np.diff(light[:, 1:6], axis=1)), axis=1)
    green = (g - r > 3) & (g - b > 6)
    # Avoid a dark, nearly continuous gate shadow which can be much
    # wider than the thin gate itself in the gridded elevation model.
    hard = (
        (green.sum(axis=1) <= 1)
        & (light[:, 3] > 66)
        & (shade > 42)
        & (contrast < 27)
        & (change < 48)
    )
    bare = (top < 0.23) & (side < 0.47)
    cursor = 0
    for i in np.flatnonzero(select):
        stations = n[i]
        band = slice(cursor, cursor + stations)
        cursor += stations
        if ids[i] in known:
            x, z, u, v = records["points"][ids[i]].ravel().tolist()
            if (x + 13 * z + 3 * u + 29 * v) & 255 == known[ids[i]]:
                continue
        if np.mean(shade[band] > 25) < 0.81:
            continue
        if flat[i]:
            unbroken = (change[band] < 23) & (contrast[band] < 17) & (shade[band] > 48)
            if np.mean(unbroken) > 0.70 and np.mean(contrast[band] > 18) < 0.23:
                yield int(ids[i]), OPEN, None
            continue
        if np.mean(green[band, 3]) >= 0.64:
            continue
        # The encoded DSM subtracts 16 cm. Narrow measured tops lose
        # another ~14 cm against the point cloud. Subtract the 13 cm
        # garden datum when converting the median correction to geometry.
        height = min(2.20, average[i] + 0.17)
        code = round(height / 0.04)
        axis = light[band, 3]
        valley = np.minimum(light[band, 1], light[band, 5])
        if np.mean((axis > 140) & (axis > valley + 15)) > 0.45:
            code |= 64
        elif np.mean((r[band, 3] - g[band, 3] > 8) & (r[band, 3] - b[band, 3] > 13)) > 0.39:
            code |= 128
        elif np.mean((axis < 99) & (axis < valley - 11)) > 0.47:
            code |= 192
        cut = slice(start[i], start[i] + stations)
        opening = gaps(stations, length[i], bare[cut], hard[band], narrow[cut])
        yield int(ids[i]), code, opening


def packet(data, suggestions):
    # Hash the exact ten source bytes of every referenced chord. If a
    # regenerated parcel packet reorders any of them, ignore this page.
    items = bytearray()
    check = 2166136261
    prior = -1
    for i, code, opening in suggestions:
        for x in data[i].tobytes():
            check = ((check ^ x) * 16777619) & 0xFFFFFFFF
        gap = (i - prior) * 2 + int(bool(opening))
        prior = i
        while gap > 127:
            items.append((gap & 127) | 128)
            gap >>= 7
        items.extend((gap, code))
        if opening:
            items.extend(opening)
    return struct.pack("<I", check) + items


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not ROOT.is_dir() or not all((args.city / k).is_dir() for k in ("ortho60", "heights")):
        parser.error("Prepare parcel packets, lidar and orthophotos first.")
    cv2.setNumThreads(1)
    results = {}
    totals = Counter()
    start = time.monotonic()
    caps = observed_caps()
    keys = pages()
    for i, key in enumerate(keys, 1):
        records = parcel(key)
        hints = list(estimates(args.city, key, records, caps.get(key, {})))
        if hints:
            page = packet(records, hints)
            results[key] = base64.b64encode(page).decode()
            for _, code, gap in hints:
                totals["open" if code == OPEN else "screen"] += 1
                if gap:
                    totals["opening"] += 1
        if i % 200 == 0:
            print(
                i,
                "/",
                len(keys),
                "pages",
                dict(totals),
                round(time.monotonic() - start, 1),
                "s",
                flush=True,
            )
    if not results:
        parser.error("No matched profiles.")
    text = "// Generated by scripts/auckland/frontage_profiles.py\nexport default {\n"
    for i, j in sorted(results):
        text += f'  "{i}_{j}":"{results[i,j]}",\n'
    text += "}\n"
    print(len(results), "active pages", dict(totals), len(text), "bytes")
    if args.check:
        if args.output.read_text() != text:
            raise SystemExit("Frontage records changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
