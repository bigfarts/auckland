"""Street-facing hedge positions from the 1 m survey and 60 cm orthophotos.

Run python3 scripts/auckland/vegetation-frontage.py /path/to/city [--check]
after property_lines.py. The index uses public geometry only. Recompute it
whenever the order of records in the generated parcel files changes.

Reference windows, LINZ 2024–25 7.5 cm Auckland urban aerial photos:
BA31_1000_3749 and 4149, BA32_1000_2905, 3721 and 4311. Spot checks on
separate windows include BA32_1000_2805, 3622, 4001, 4110, 4312 and 4325,
and BA31_1000_3918. Shadowed fences and isolated crowns are ambiguous.
Require both a green strip and a sustained narrow first-return ridge.
"""

from functools import lru_cache
from pathlib import Path
import argparse
import base64
import struct
import time

import cv2
import numpy as np

from pack import DEST, read_data
from sample import SPAN, catalog, tag

out = DEST.parent / "src/auckland/vegetation-frontage-data.js"
dtype = [("points", "<i2", (2, 2)), ("kind", "u1"), ("flags", "u1")]


@lru_cache(maxsize=4)
def heights(path):
    # The small values we need are entirely within the first byte.
    # Omit restored tall tree and tower peaks.
    with np.load(path) as d:
        return d["surface"]


@lru_cache(maxsize=23)
def aerial(path):
    return cv2.imread(str(path))


def sheets(root, key, colour):
    i, j = key
    seen = set()
    for u in range(i - 1, i + 2):
        for v in range(j - 1, j + 2):
            for src, name, x, z, w, h in catalog(root)[u, v]:
                if (src, name) in seen:
                    continue
                seen.add((src, name))
                if colour and src == "urban":
                    path = root / "ortho60" / (name + ".webp")
                elif not colour and src.startswith("part"):
                    path = root / "heights" / (name + "-" + src[-1] + ".npz")
                else:
                    continue
                if path.exists():
                    yield path, x - SPAN * i, z - SPAN * j, w, h


def samples(root, key, points):
    x, z = np.moveaxis(points.astype("f4"), -1, 0)
    y = np.zeros(x.shape, dtype="u1")
    rgb = np.zeros((*x.shape, 3), dtype="i2")
    xmin, xmax, zmin, zmax = x.min(), x.max(), z.min(), z.max()
    for colour in (False, True):
        for file, a, b, w, h in sheets(root, key, colour):
            if a > xmax or b > zmax or a+w <= xmin or b+h <= zmin:
                continue
            valid = (x >= a) & (z >= b) & (x < a+w) & (z < b+h)
            if not valid.any():
                continue
            page = aerial(file) if colour else heights(file)
            rows, cols = page.shape[:2]
            u = np.floor((x[valid] - a) * cols / w).astype("i4")
            v = np.floor((z[valid] - b) * rows / h).astype("i4")
            values = page[v.clip(0, rows - 1), u.clip(0, cols - 1)]
            if colour:
                rgb[valid] = values[:, ::-1]
            else:
                y[valid] = np.maximum(y[valid], values)
    return y.astype("f4") ** 2 / 128, rgb


def parcels(key):
    data = read_data(DEST / "parcels" / (tag(key) + ".js"))
    rows = np.frombuffer(data, dtype=dtype)
    points = rows["points"].astype("f8") * .05
    length = np.linalg.norm(points[:, 1] - points[:, 0], axis=1)
    # The low two bits are joins. Higher bits are measured fence heights.
    use = (rows["kind"] == 1) & (rows["flags"] < 4) & (length > 5.65)
    return np.where(use)[0], points[use], length[use]


def estimate(root, key):
    ids, lines, length = parcels(key)
    if not len(ids):
        return
    count = np.ceil(length / .531).astype("i4")
    end = np.cumsum(count)
    start = end - count
    owner = np.repeat(np.arange(len(ids)), count)
    factor = (np.arange(len(owner)) - start[owner] + .5) / count[owner]
    axis = lines[:, 1] - lines[:, 0]
    centre = lines[owner, 0] + factor[:, None] * axis[owner]
    normal = axis[:, ::-1] * [-1, 1] / length[:, None]

    # Cross profiles span both sides of the legal boundary. The trimmed
    # crown is commonly set back 0.4–1 m from the surveyed line.
    scan = np.arange(-6, 7) * .443
    xy = centre[:, None] + normal[owner, None] * scan[None, :, None]
    h, rgb = samples(root, key, xy)
    r, g, b = rgb.transpose(2, 0, 1)
    leaf = (g > 34) & (g > r*1.041 + 1) & (g > b+5) & (r > b*.742) & (2*g-b-r > 14)
    crown = leaf & (h > .543) & (h < 2.962)
    peak = (h * crown * (np.abs(scan) <= 1.339)).max(axis=1)
    core = crown & (h > .484*peak[:, None]) & (np.abs(scan) < 1.85)
    occupied = core.sum(axis=1)
    mid = (core * scan[None]).sum(axis=1) / np.maximum(1, occupied)
    edge = scan[None] - mid[:, None]
    low = (h <= .49*peak[:, None]) & (np.abs(edge) > 1.56)
    left = (low & (edge < 0)).sum(axis=1)
    right = (low & (edge > 0)).sum(axis=1)
    both = (left > 0) & (right > 0)
    width = occupied * .443
    ok = ((occupied >= 2) & (occupied <= 6) & (peak > .752) &
          (np.maximum(left, right) >= 2) & (np.abs(mid) <= 1.282))
    # A single missing green sample is allowed under dappled foliage,
    # but preserve every bare break, including short gate approaches.
    possible = (peak > .471) & (occupied >= 1) & (occupied <= 7)
    valid = ok.copy()
    valid[1:-1] |= possible[1:-1] & ok[:-2] & ok[2:] & (owner[:-2] == owner[2:])
    breaks = np.flatnonzero((valid[1:] != valid[:-1]) | (owner[1:] != owner[:-1])) + 1
    a, d = np.r_[0, breaks], np.r_[breaks, len(valid)]
    for k in np.where(valid[a] & (d-a >= 11))[0]:
        i = owner[a[k]]
        step = length[i] / count[i]
        if (d[k] - a[k]) * step < 5.65:
            continue
        good = np.flatnonzero(ok[a[k]:d[k]]) + a[k]
        if len(good) < .815 * (d[k] - a[k]):
            continue
        # A gate in a wall can look green from above. Look for a ridge
        # with depth, a repeatable trim height and a drop either side.
        # Overhanging trees, green roofs and grass behind a narrow fence
        # rarely satisfy all three across the whole segment.
        if both[good].mean() < .18:
            continue
        off = mid[good]
        if np.std(off) > .318 or abs(off.mean()) > 1.08:
            continue
        w = np.median(width[good])
        if not 1.05 <= w <= 2.28:
            continue
        lo, y, hi = np.percentile(peak[good], [13, 50, 87])
        if hi - lo > .475 or y < .93:
            continue
        left = (a[k] - start[i]) * step
        right = (d[k] - start[i]) * step
        yield int(ids[i]), left, right, off.mean(), w, y + .086


def encode(records):
    # Five bytes per continuous strip, keyed by existing parcel ordinal.
    # Width 0.8–2.2 m in decimetre pairs, trim in 5 cm steps. Horizontal
    # range in 40 cm units and signed offset in 15 cm units.
    buf = bytearray()
    for index, a, b, shift, w, y in records:
        offset = round(shift / .15) + 8
        start, end = round(a / .4), round(b / .4)
        depth, height = round((w - .8) / .2), round(y / .05)
        assert 0 <= index < 8192 and 0 <= depth < 8
        assert 0 <= start < end < 128 and 0 <= offset < 16 and 0 < height < 64
        buf.extend(struct.pack("<HHB", index | (depth << 13),
                               start | (end << 7) | ((offset & 3) << 14),
                               height | ((offset >> 2) << 6)))
    return base64.b64encode(buf).decode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=out)
    parser.add_argument("--tile", nargs=2, type=int, metavar=("I", "J"))
    opt = parser.parse_args()
    if not (opt.root / "ortho60").is_dir() or not (opt.root / "heights").is_dir():
        parser.error("Prepare the 60 cm photographs and surface returns first")
    if opt.tile:
        for row in estimate(opt.root, tuple(opt.tile)):
            print(row[0], *(round(float(n), 3) for n in row[1:]))
        return
    files = (DEST / "parcels").glob("*.js")
    keys = [tuple(map(int, file.stem.split("_"))) for file in files]
    keys.sort(key=lambda q: (q[0] // 4, q[1] // 6, q[0], q[1]))
    start = time.monotonic()
    pages = {}
    count, metres = 0, 0.
    for i, key in enumerate(keys, 1):
        records = list(estimate(opt.root, key))
        if records:
            pages[key] = encode(records)
            count += len(records)
            metres += sum(r[2] - r[1] for r in records)
        if i % 100 == 0:
            print(i, "/", len(keys), count, "strips", round(time.monotonic() - start, 1), "s", flush=True)
    if not pages:
        parser.error("No measured hedges found. Check the parcel and DSM paths")
    text = "// Generated by scripts/auckland/vegetation-frontage.py\nexport default {\n"
    for key in sorted(pages):
        text += f'  "{tag(key)}":"{pages[key]}",\n'
    text += "}\n"
    print(len(pages), "sheets,", count, "strips,", round(metres), "m,", len(text), "bytes")
    if opt.check:
        if opt.output.read_text() != text:
            raise SystemExit("Street frontage measurements changed")
    else:
        opt.output.write_text(text)


if __name__ == "__main__":
    main()
