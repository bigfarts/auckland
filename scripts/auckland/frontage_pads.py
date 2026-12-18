"""Measure the clear length and tone of paving through known crossings.

Run from the project root after frontage_aprons.py:

    python scripts/auckland/frontage_pads.py CITY_CACHE [--check]

The orthophoto colours give evidence for tone, not a material identity.
Reject roof edges, vehicles, long shadows and greenery instead of following
a neutral patch through them. No external road, style or street-name inputs.
"""

from argparse import ArgumentParser
import base64
from pathlib import Path
import re
import struct

import cv2
import numpy as np

from frontage_profiles import pages, parcel, sample, packet, ROOT

TARGET = Path("src/auckland/streetscape-pad-data.js")
SOURCE = TARGET.with_name("streetscape-apron-data.js")


def decode(raw):
    i, cursor = -1, 4
    while cursor < len(raw):
        n = shift = 0
        while True:
            x = raw[cursor]
            cursor += 1
            n |= (x & 127) << shift
            if x < 128:
                break
            shift += 7
        i += n >> 1
        t = raw[cursor]
        cursor += 1
        limits = tuple(raw[cursor:cursor + 2]) if n & 1 else None
        if limits:
            cursor += 2
        yield i, t, limits


def reach(cache, key, centre, axis, normal):
    # Each row crosses a putative vehicle path in seven places. The
    # central five tests establish a continuous mineral strip, the two
    # outer tests help identify an uninterrupted full-width surface.
    widths = np.array([-1.18, -.94, -.47, 0., .47, .94, 1.18])
    ends = np.arange(29) * .625
    spots = (
        centre[:, None, None, :]
        + axis[:, None, None, :] * widths[None, None, :, None]
        + normal[:, None, None, :] * ends[None, :, None, None]
    )
    b, g, r = sample(cache, key, spots, True).transpose(3, 0, 1, 2).astype("i2")
    h = sample(cache, key, spots[:, :, 1:6:2])
    green = (
        ((g - r > 3) & (g - b > 6))
        | ((g - b > 15) & (g - r > -4))
        | ((g - b > 25) & (g - r > -9))
    )
    spread = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    light = .29 * r + .602 * g + .108 * b
    mineral = (~green) & (light > 44) & (light < 230) & (spread < 28)

    def total(band):
        return np.cumsum(np.sum(band, axis=2), axis=1)

    rows = np.arange(1, len(ends) + 1)[None, :]
    core = mineral[:, :, 1:6]
    # Stop at a major obstruction or two consecutive poor cross sections.
    # Keep isolated poor pixels at the run edges from cutting a long strip.
    weak = (core.sum(axis=2) < 3) | (h.max(axis=2) > .74)
    stop = (
        (h.max(axis=2) > 1.38)
        | (core.sum(axis=2) < 2)
        | (green[:, :, 2:5].sum(axis=2) == 3)
    )
    stop[:, 1:] |= weak[:, 1:] & weak[:, :-1]
    valid = (
        (~np.maximum.accumulate(stop, axis=1)) & (~weak)
        & (total(core) >= 4.4 * rows) & (total(green[:, :, 1:6]) < .4 * rows)
        & (total(h < .42) >= 2.62 * rows)
        & (total(mineral[:, :, 2:5]) >= 2.76 * rows)
    )
    n = (valid * rows).max(axis=1)
    out = np.zeros(len(n), "u1")
    full = (total(mineral) >= 6.31 * rows) & (total(green) < .34 * rows)
    for i in np.flatnonzero(n >= 4):
        count = n[i]
        luma = light[i, :count, 1:6][core[i, :count]]
        lo, mid, hi = np.percentile(luma, (14, 50, 86))
        # Shadows and local specular highlights should not turn a pale
        # drive into tarseal. Keep mixed runs unspecified.
        tone = 0
        if hi - lo < 42:
            if mid > 158:
                tone = 1
            elif mid >= 111:
                tone = 2
            elif hi < 108 and lo > 55:
                tone = 3
        out[i] = (count - 1) | (tone << 5) | (int(full[i, count - 1]) << 7)
    return out


def traces(cache, key, packed):
    records = parcel(key)
    original = list(decode(packed))
    if packet(records, original) != packed:
        raise ValueError(f"Stale parcel guides {key}")
    guides = records["points"][[i for i, _, _ in original]] * .05
    axes = guides[:, 1] - guides[:, 0]
    axes /= np.linalg.norm(axes, axis=1)[:, None]
    points = guides[:, 0] + axes * np.array([code & 127 for _, code, _ in original])[:, None] * .25
    normal = axes[:, ::-1] * [-1, 1]
    left, right = (reach(cache, key, points, axes, side) for side in (normal, -normal))
    # In crossing order. Bind both parcel identity and measured station.
    stamp = 2166136261
    for x in packed:
        stamp = ((stamp ^ x) * 16777619) & 0xFFFFFFFF
    return struct.pack("<I", stamp) + np.stack((left, right), axis=1).tobytes()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("--input", type=Path, default=SOURCE)
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not ROOT.is_dir() or not all((args.city / k).is_dir() for k in ("ortho60", "heights")):
        parser.error("Prepare parcel packets, lidar and orthophotos first.")
    cv2.setNumThreads(1)
    source = {
        tuple(map(int, k.split("_"))): base64.b64decode(v)
        for k, v in re.findall(r'"(-?\d+_-?\d+)":"([^"]+)"', args.input.read_text())
    }
    result = {}
    for key in pages():
        if key in source:
            data = traces(args.city, key, source[key])
            result[key] = base64.b64encode(data).decode()
    if not result or len(result) != len(source):
        parser.error("Missing parcel pages or crossings.")
    text = "// Generated by scripts/auckland/frontage_pads.py\nexport default {\n"
    for i, j in sorted(result):
        text += f'  "{i}_{j}":"{result[i,j]}",\n'
    text += "}\n"
    print(len(result), "pages", len(text), "bytes")
    if args.check:
        if args.output.read_text() != text:
            raise SystemExit("Hardstand records changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
