"""Restore driveway surface evidence lost to the original two-bit packing.

Run from the project root after osm.py. LINZ 2024 normalized surface tiles
and 2024–25 urban orthophotos at 60 cm are required for unlabelled drives.

    python scripts/auckland/driveway_finish.py CITY_CACHE [--check]
"""

import argparse
import base64
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
from textwrap import wrap

import cv2
import numpy as np

from common import E, N, SPAN
from frontage_profiles import sample
from frontage_samples import sheets

TARGET = Path(__file__).resolve().parents[2] / Path("src/auckland/streetscape-drive-data.js")


def drives(root):
    with gzip.open(root / "ways.gz", "rb") as stream:
        for row in stream:
            if b'"driveway"' not in row:
                continue
            osm, points, tags = json.loads(row)
            if tags.get("service") != "driveway" or tags.get("highway") != "service":
                continue
            if (tags.get("area") == "yes" or tags.get("layer") == "-2"
                    or tags.get("tunnel", "no") != "no" or tags.get("bridge", "no") != "no"):
                continue
            if len(points) < 2 or points[0] == points[-1]:
                continue
            yield osm, points, tags


def sections(points):
    # Leave at least 4 m at both ends for the public road, shared footpath
    # and garage roof. Uniform station spacing is independent of vertex order.
    path = (np.asarray(points, dtype="f8") - [E, N]) * [1, -1]
    delta = np.diff(path, axis=0)
    lengths = np.linalg.norm(delta, axis=1)
    cumulative = np.r_[0., np.cumsum(lengths)]
    length = cumulative[-1]
    if not 14 <= length <= 154:
        return
    n = min(88, math.ceil((length - 8) / 1.03))
    stations = 4 + (np.arange(n) + .5) * (length - 8) / n
    ix = np.searchsorted(cumulative, stations, side="right") - 1
    tangent = delta[ix] / lengths[ix, None]
    centre = path[ix] + tangent * (stations - cumulative[ix])[:, None]
    key = tuple(np.floor(centre[n // 2] / SPAN).astype("i4"))
    return key, centre - np.array(key) * SPAN, tangent[:, ::-1] * [-1, 1]


def sample_paths(root, ways):
    pages = defaultdict(list)
    for osm, points in ways:
        result = sections(points)
        if result:
            key, centre, normal = result
            pages[key].append((osm, centre, normal))

    widths = np.array([-3.3, -2.1, -1.42, -1.03, -.68, -.34, 0., .34, .68, 1.03, 1.42, 2.1, 3.3])
    lidar_cols = [0, 1, 3, 6, 9, 11, 12]
    for key in sorted(pages, key=lambda p: (p[0] // 4, p[1] // 6, *p)):
        if not any(sheets(root, key, True)):
            continue
        rows = pages[key]
        centre = np.concatenate([a for _, a, _ in rows])
        normal = np.concatenate([b for _, _, b in rows])
        xy = centre[:, None, :] + widths[None, :, None] * normal[:, None, :]
        rgb = sample(root, key, xy, True)
        # Missing lidar outside the flight boundary is unknown, not clear.
        safe = np.zeros(len(centre), dtype=bool)
        for _, x, z, w, h in sheets(root, key, False):
            safe |= np.all(
                (centre >= [x + 3.4, z + 3.4]) & (centre <= [x + w - 3.4, z + h - 3.4]), axis=1
            )
        height = sample(root, key, xy[:, lidar_cols])
        height[~safe] = 99
        yield key, rows, rgb, height


# The first three codes describe brightness on a neutral mineral surface.
# Assign construction types only from explicit surface tags.
PALE, MID, DARK, SEAL, TRACKS, SETTS, GRASS, TURF = range(1, 9)
TAGS = {
    "asphalt": SEAL, "chipseal": SEAL, "bitumen": SEAL,
    "concrete:lanes": TRACKS, "paving_stones": SETTS,
    "cobblestone": SETTS, "sett": SETTS, "grass": GRASS,
}


def samples(bgr, height):
    b, g, r = bgr.transpose(2, 0, 1).astype("i2")
    light = (29 * r + 60 * g + 11 * b + 50) // 100
    chroma = np.maximum(np.maximum(b, g), r) - np.minimum(np.minimum(b, g), r)
    green = (
        ((g - r > 3) & (g - b > 6))
        | ((g - b > 15) & (g - r > -4))
        | ((g - b > 25) & (g - r > -9))
    )
    roof = height[:, 2:5].max(axis=1)
    flat = roof < .322
    near = height[:, 1:6].max(axis=1) < .79
    sky = height.max(axis=1) < 1.43
    shoulder = np.maximum(light[:, :2].max(axis=1), light[:, -2:].max(axis=1)) > 117
    neutral = (~green) & (chroma < 21) & (light > 47) & (light < 229)
    mid = slice(4, 9)
    core = light[:, mid]
    clear = (
        flat & (neutral[:, mid].sum(axis=1) >= 4) & neutral[:, 6]
        & (np.ptp(core, axis=1) < 37)
    )
    # Exclude isolated bright patches, cast shadow and canopy. Look for
    # a sunlit shoulder on the same cross section when considering dark
    # paving. Blue-biased or mixed runs are particularly ambiguous.
    return np.column_stack((
        clear, flat, near, sky, shoulder, green[:, 6],
        np.median(core, axis=1), (b[:, mid] - r[:, mid]).mean(axis=1),
        (b[:, mid] - g[:, mid]).mean(axis=1), roof > 1.38,
    ))


def appearance(rows, osm):
    # Keep interleaved stations aside to validate the proposed drive tone.
    # Roof and obstruction vetoes apply even on those stations.
    if rows[:, 9].mean() > .085 or rows[:, 1].mean() < .77:
        return 0
    fitting = (np.arange(len(rows)) + osm) % 4 != 0
    clear, _, near, sky, shoulder, green, light, cool, tint, _ = rows[fitting].T
    n = len(clear)
    if n < 6 or clear.sum() < max(5, n * .51) or green.mean() >= .09:
        return 0
    cut = n // 3
    if min(clear[:cut].mean(), clear[cut:-cut].mean(), clear[-cut:].mean()) < .29:
        return 0
    if (near * clear).mean() < .41:
        return 0
    ix = clear.astype(bool)
    values = np.sort(light[ix])
    lo, mid, hi = (values[int(q * len(values))] for q in (.16, .5, .85))
    spread = hi - lo
    if cool[ix].mean() >= 7 or tint[ix].mean() >= 3 or spread >= 52:
        return 0
    if lo > 129 and mid >= 157 and hi >= 164:
        return PALE
    if lo > 103 and 123 <= mid < 157 and hi <= 171 and spread < 35:
        if (sky * near * clear).mean() >= .183:
            return MID
    if n >= 8 and lo > 64 and mid <= 122 and hi < 137 and spread < 33:
        if (sky * near * clear).mean() >= .35 and (sky * near * clear * shoulder).mean() >= .245:
            return DARK
    return 0


def packed(rows):
    # Three low bits identify a surface. One sorted stream is cheaper to
    # search in a worker than several sets of overlapping way numbers.
    last = 0
    data = bytearray()
    for osm, kind in sorted(rows.items()):
        if not (osm > last and 1 <= kind <= 8):
            raise ValueError(f"Invalid surface: {osm} {kind}")
        n = ((osm - last - 1) << 3) | (kind - 1)
        while n >= 128:
            data.append((n & 127) | 128)
            n >>= 7
        data.append(n)
        last = osm
    text = "'+\n  '".join(wrap(base64.b64encode(data).decode("ascii"), 108))
    return (
        "// Generated from OpenStreetMap and LINZ survey evidence by driveway_finish.py.\n"
        f"export const count={len(rows)}\n"
        f"export default '{text}'\n"
    )


def build(root):
    explicit, eligible, verify = {}, {}, defaultdict(list)
    for osm, points, tags in drives(root):
        surface = tags.get("surface", "")
        if surface in TAGS:
            explicit[osm] = TAGS[surface]
        if surface in ("", "paved", "concrete:lanes"):
            eligible[osm] = points

    result = explicit.copy()
    measured = 0
    # A single record covers all clipped copies of a way. Do not change
    # widths, assume the direction of travel or perturb shared end nodes.
    for _, page, bgr, height in sample_paths(root, eligible.items()):
        segments = samples(bgr, height)
        start = 0
        for osm, centres, _ in page:
            rows = segments[start:start + len(centres)]
            start += len(centres)
            measured += len(rows)
            if osm in explicit:
                # The concrete tracks are mapped. The infill may be a
                # narrow ribbon of grass, or just unsurfaced aggregate.
                green = (rows[:, 5] * rows[:, 1]).sum()
                if green >= 4 and green >= .24 * len(rows):
                    result[osm] = TURF
                continue
            choice = appearance(rows, osm)
            if not choice:
                continue
            result[osm] = choice
            held = rows[(np.arange(len(rows)) + osm) % 4 == 0]
            visible = held[held[:, 0] > 0, 6]
            if len(visible):
                verify[choice].append(float(np.median(visible)))

    print(measured, "cross sections,", len(explicit), "tagged ways")
    for tone in (PALE, MID, DARK):
        if not verify[tone]:
            raise ValueError(f"Missing held-out survey support for tone {tone}")
        q = np.percentile(verify[tone], [10, 50, 90])
        print("Tone", tone, "checked", len(verify[tone]), "held out p10, median, p90", q)
    print("Total", len(result), "ways", sorted(Counter(result.values()).items()))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not all((args.city / name).exists() for name in ("ways.gz", "ortho60", "heights")):
        parser.error("Prepare OSM extraction, lidar and urban orthophotos first.")
    cv2.setNumThreads(1)
    text = packed(build(args.city))
    print(len(text), "bytes")
    if args.check:
        if text != args.output.read_text():
            raise SystemExit("Driveway observations changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
