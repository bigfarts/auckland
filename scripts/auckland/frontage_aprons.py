"""Find mineral strips crossing residential parcel fronts.

Run after frontage_profiles.py, in the same environment and source pack.

    python scripts/auckland/frontage_aprons.py CITY_CACHE [--check]

Independent of OSM access lines and estimated door positions. Output a single
measured location on a parcel guide, not a new road or parcel boundary.
"""
from argparse import ArgumentParser
import base64
from pathlib import Path

import cv2
import numpy as np

from frontage_profiles import pages, parcel, sample, packet, ROOT

TARGET = Path("src/auckland/streetscape-apron-data.js")


def green_end(bgr):
    # A continuing strip of vegetation can defeat a long inferred side
    # drive, even when its first few metres do cross hard-surfaced ground.
    b, g, r = bgr.transpose(3, 0, 1, 2).astype("i2")
    grass = (
        ((g - r > 3) & (g - b > 6))
        | ((g - b > 15) & (g - r > -4))
        | ((g - b > 25) & (g - r > -9))
    )
    lawn = grass.sum(axis=2)
    support = (lawn[:, :-2] + lawn[:, 1:-1] + lawn[:, 2:]) >= 6
    stop = 3.3 + np.argmax(support, axis=1) * .64
    return np.where(support.any(axis=1), np.round(stop * 8).astype("i4"), 255)


def openings(cache, key, records):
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

    # Sample the entire approach in both directions. A narrow paved line
    # parallel to a garden wall is often the public footpath instead.
    offsets = np.array([-3.36, -2.84, -2.20, -1.60, -.96, -.41, 0, .41, .96, 1.60, 2.20, 2.84, 3.36])
    strips = points[:, None, :] + span[:, None, :] * offsets[None, :, None]
    rgb = sample(cache, key, strips, True)
    b, g, r = rgb.transpose(2, 0, 1).astype("i2")
    light = .29 * r + .602 * g + .108 * b
    chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    green = (
        ((g - r > 3) & (g - b > 6))
        | ((g - b > 15) & (g - r > -4))
        | ((g - b > 25) & (g - r > -9))
    )
    mineral = (~green) & (light > 47) & (light < 226) & (chroma < 28)
    h = sample(cache, key, strips[:, 1:12:2])
    flat = (h[:, 1:5].max(axis=1) < .293) & (h.max(axis=1) < .775)
    continuous = (
        (mineral.sum(axis=1) >= 10)
        & (mineral[:, 3:10].sum(axis=1) >= 6)
        & (mineral[:, :7].sum(axis=1) >= 5)
        & (mineral[:, 6:].sum(axis=1) >= 5)
        & (light[:, 6] > 66) & (light[:, 3:10].min(axis=1) > 39)
        & (np.abs(np.diff(light[:, 2:11], axis=1)).max(axis=1) < 59)
        & (green[:, 3:10].sum(axis=1) <= 1)
    )
    good = flat & continuous
    shoulder = (green.sum(axis=1) >= 3) | (h[:, 1:5].max(axis=1) > .47)
    entry = np.flatnonzero(good & ((along == 0) | (~np.roll(good, 1))))
    end = 1 + np.flatnonzero(good & ((along + 1 == n[owner]) | (~np.roll(good, -1))))
    candidates = {}
    for lo, hi in zip(entry, end):
        i = owner[lo]
        width = (hi - lo) * length[i] / n[i]
        if width < 2.04 or width > 6.22:
            continue
        a, b = start[i], start[i] + n[i]
        left = shoulder[max(a, lo - 4):lo].sum()
        right = shoulder[hi:min(b, hi + 4)].sum()
        if left + right < 3 or (lo - a >= 3 and not left) or (b - hi >= 3 and not right):
            continue
        centre = ((lo + hi) * .5 - a) * length[i] / n[i]
        candidates.setdefault(i, []).append((centre, width))

    # At most one uninterrupted crossing per independent frontage.
    valid = []
    for i, bands in candidates.items():
        # Multiple approaches, narrow slivers and very wide shared aprons
        # do not determine which side of a house has a vehicle entrance.
        if len(bands) != 1:
            continue
        centre, width = bands[0]
        if 2.48 <= width <= 5.54:
            valid.append((i, int(round(centre * 4)), width >= 3.0))
    if not valid:
        return
    ix = np.array([i for i, _, _ in valid])
    axis = delta[ix] / length[ix, None]
    normal = axis[:, ::-1] * [-1, 1]
    strip = lines[ix, 0] + axis * np.array([t for _, t, _ in valid])[:, None] * .25
    offset = np.array([-.722, 0, .722])
    spots = strip[:, None, None, :] + axis[:, None, None, :] * offset[None, None, :, None]
    run = normal[:, None, None, :] * (3.3 + np.arange(19) * .64)[None, :, None, None]
    # The street may be to either side of the numbered guide endpoints.
    plus = green_end(sample(cache, key, spots + run, True))
    minus = green_end(sample(cache, key, spots - run, True))
    for (i, t, broad), a, b in zip(valid, plus, minus):
        limit = (int(a), int(b)) if a < 255 or b < 255 else None
        # Quarter metres from endpoint A and a width confidence bit.
        yield int(ids[i]), t | (128 if broad else 0), limit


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
    total = broad = 0
    for key in pages():
        records = parcel(key)
        hints = list(openings(args.city, key, records))
        if hints:
            page = packet(records, hints)
            results[key] = base64.b64encode(page).decode()
            total += len(hints)
            broad += sum(int(code > 127) for _, code, _ in hints)
    if not results:
        parser.error("No matching driveway crossings.")
    text = "// Generated by scripts/auckland/frontage_aprons.py\nexport default {\n"
    for i, j in sorted(results):
        text += f'  "{i}_{j}":"{results[i,j]}",\n'
    text += "}\n"
    print(len(results), "pages", total, "single strips", broad, "wide", len(text), "bytes")
    if args.check:
        if args.output.read_text() != text:
            raise SystemExit("Apron records changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
