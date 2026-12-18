"""Conservative low garden planting from LINZ 2024–25 orthos and 2024 LiDAR.

Run after property_lines.py:
  python3 scripts/auckland/vegetation-shrubs.py /path/to/city [--check]

The one-metre first returns include roofs, vehicles, fences and bins as
well as foliage. Require a compact cluster, visible on both the elevation
and colour surveys with local variation and falling edges. The packed
positions describe small patches of garden, not individual species.

Sampled 7.5 cm LINZ urban windows include BA32_1000_3910, 4312, 4618 and
3909, BB32_1000_1127, independent windows in BA32_1000_3721, 5004, 3622,
BA31_1000_4149, 3919 and BB32_1000_1126. Bare grass near fences and
vehicles and sunlit concrete near shadows can all appear green at 60 cm.
"""
from functools import lru_cache
from pathlib import Path
import argparse
import base64
import math
import struct
import time

import cv2
import numpy as np

from frontage_samples import aerial, heights, sheets
from pack import DEST, read_data
from sample import SPAN, tag

PAD = 8
SIZE = SPAN + 2 * PAD
TARGET = DEST.parent / "src/auckland/vegetation-shrubs-data.js"
PARCEL = [("points", "<i2", (2, 2)), ("kind", "u1"), ("flags", "u1")]


@lru_cache(maxsize=24)
def averaged(path, cols, rows):
    return cv2.resize(aerial(path), (cols, rows), interpolation=cv2.INTER_AREA)


def surfaces(root, key):
    height = np.zeros((SIZE, SIZE), "u1")
    rgb = np.zeros((SIZE, SIZE, 3), "u1")
    for colour in (False, True):
        for file, a, b, w, h in sheets(root, key, colour):
            x, z = a + PAD, b + PAD
            l, r = max(0, x), min(SIZE, x+w)
            u, d = max(0, z), min(SIZE, z+h)
            if l >= r or u >= d:
                continue
            dest = np.s_[u:d, l:r]
            src = np.s_[u-z:d-z, l-x:r-x]
            if colour:
                rgb[dest] = averaged(file, w, h)[src]
            else:
                np.maximum(height[dest], heights(file)[src], out=height[dest])
    return height.astype("f4") ** 2 / 128, rgb


def frontage(key):
    data = read_data(DEST / "parcels" / (tag(key) + ".js"))
    parcel = np.frombuffer(data, dtype=PARCEL)
    lines = parcel["points"].astype("f8") * .05 + PAD - .5
    land = np.zeros((SIZE, SIZE), "u1")

    def mark(parts, value, thickness):
        p = np.rint(parts * 8).astype("i4")
        if len(parts):
            cv2.polylines(land, p, False, value, thickness, cv2.LINE_8, 3)

    # Use a seven-metre strip either side of public frontages. Exclude
    # boundary lines themselves, which usually carry a rail or a screen.
    mark(lines[parcel["kind"] == 1], 1, 15)
    mark(lines, 0, 1)
    return land.astype(bool)


def patches(root, key):
    front = frontage(key)
    if not front.any():
        return
    height, rgb = surfaces(root, key)
    b, g, r = rgb.astype("i2").transpose(2, 0, 1)
    exg = 2*g - r - b
    green = (g > 27) & (g > r*1.028+1) & (g > b+4) & (r > b*.69) & (exg > 14)
    part = (height > .263) & (height < 2.08) & green
    kernel = np.ones((3, 3), "u1")
    tall = cv2.dilate((height > 2.454).astype("u1"), kernel) > 0
    _, labels, stats, _ = cv2.connectedComponentsWithStats(part.astype("u1"), 8)
    ids = np.unique(labels[front & part & ~tall & (g < 121) & (height > .47)])
    if not len(ids):
        return
    ids = ids[(stats[ids, 4] >= 4) & (stats[ids, 4] <= 48) &
              (stats[ids, 2] + stats[ids, 3] <= 16)]
    for q in ids:
        x, z, w, d, count = stats[q].tolist()
        if x < 3 or z < 3 or x+w >= SIZE-3 or z+d >= SIZE-3:
            continue
        roi = np.s_[z-2:z+d+2, x-2:x+w+2]
        use = labels[roi] == q
        # Avoid bodies projecting from a roof or a larger tree, clipped
        # vehicles and thin upright objects on the lot perimeter.
        if tall[roi][use].mean() > .351 or front[roi][use].mean() < .473:
            continue
        values = height[roi][use]
        peak, mean = values.max(), values.mean()
        if peak < .646 or mean < .61 or np.mean(values < 1.857) < .673:
            continue
        if np.std(values) <= .093:
            continue
        channel = g[roi][use]
        mid = np.median(channel)
        if mid >= 115 or np.std(channel) < 5.81:
            continue
        leaf = exg[roi][use].mean()
        if leaf < 19.8 or (channel - r[roi][use]).mean() < 6.4:
            continue
        collar = (cv2.dilate(use.astype("u1"), kernel) > 0) & ~use
        outside = height[roi][collar]
        if np.mean(outside < .378) < .412 or np.mean(outside > .76*peak) > .391:
            continue
        if np.median(g[roi][collar]) - mid < -4.8 or leaf - exg[roi][collar].mean() < 1.72:
            continue

        # Fit a weighted principal axis, with the local estimate of cover
        # retained as a single bit. Disconnected or very linear clusters
        # are discarded even where the colour matches.
        v, u = np.where(use)
        weight = np.clip(values, .38, 1.21) * (1.69 - .006*channel)
        um, vm = np.average(u, weights=weight), np.average(v, weights=weight)
        cx, cz = x+um-1.5-PAD, z+vm-1.5-PAD
        if not (0 <= cx < SPAN and 0 <= cz < SPAN):
            continue
        du, dv = u-um, v-vm
        angle = .5 * math.atan2(2*(du*dv).mean(), (du*du).mean() - (dv*dv).mean())
        co, si = math.cos(angle), math.sin(angle)
        length = np.ptp(du*co + dv*si) + .887
        width = np.ptp(dv*co - du*si) + .862
        if width < 1.5 or count < np.hypot(du, dv).max()*2.22 or length > 7.22:
            continue
        cover = count / (length*width)
        if cover < .531:
            continue
        dense = cover > .777 and mean > .712*peak
        yield cx, cz, angle, length, width, min(1.47, .72*mean+.28*peak), dense


def encode(records):
    buf = bytearray()
    for x, z, angle, length, width, height, dense in records:
        # Five bytes: 30 cm cell, 16 axes, trim height in 6 cm steps,
        # shape in 35 × 50 cm steps and one flag for dense coverage.
        ux, uz = int(x/.3), int(z/.3)
        direction = round(angle*16/math.pi) & 15
        h = min(15, max(0, round((height-.6)/.06)))
        l = min(15, max(0, round((length-1.95)/.35)))
        d = min(7, max(0, round((width-1.5)/.5)))
        buf.extend(struct.pack("<IB", ux | (uz << 12) | (direction << 24) | (h << 28),
                               l | (d << 4) | (int(dense) << 7)))
    return base64.b64encode(buf).decode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--tiles", nargs="+", metavar="I_J")
    opt = parser.parse_args()
    if not (opt.root / "ortho60").is_dir() or not (opt.root / "heights").is_dir():
        parser.error("Prepare the 60 cm photographs and surface returns first")
    if opt.tiles and opt.output == TARGET:
        parser.error("Specify a temporary output for a partial survey")
    keys = [tuple(map(int, p.stem.split("_"))) for p in (DEST / "parcels").glob("*.js")
            if not opt.tiles or p.stem in opt.tiles]
    keys.sort(key=lambda q: (q[0] // 4, q[1] // 6, q[0], q[1]))
    start = time.monotonic()
    pages = {}
    count = 0
    for i, key in enumerate(keys, 1):
        records = list(patches(opt.root, key))
        if records:
            pages[key] = encode(records)
            count += len(records)
        if i % 100 == 0:
            print(i, "/", len(keys), count, "groups", round(time.monotonic()-start, 1), "s", flush=True)
    if not pages:
        parser.error("No measured gardens. Check the survey files")
    text = "// Generated by scripts/auckland/vegetation-shrubs.py\nexport default {\n"
    for key in sorted(pages):
        text += f'  "{tag(key)}":"{pages[key]}",\n'
    text += "}\n"
    print(len(pages), "sheets,", count, "groups,", len(text), "bytes")
    if opt.check:
        if opt.output.read_text() != text:
            raise SystemExit("Low planting measurements changed")
    else:
        opt.output.write_text(text)


if __name__ == "__main__":
    main()
