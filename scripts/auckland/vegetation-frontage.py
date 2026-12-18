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

from pathlib import Path
import argparse
import base64
import struct
import time

import numpy as np

from pack import DEST, read_data
from sample import tag
from frontage_samples import aerial, heights, sheets

out = DEST.parent / "src/auckland/vegetation-frontage-data.js"
dtype = [("points", "<i2", (2, 2)), ("kind", "u1"), ("flags", "u1")]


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
    use = (rows["kind"] == 1) & (length > 5.65)
    return np.where(use)[0], points[use], length[use], (rows["flags"][use] >> 2)*.04


def estimate(root, key):
    ids, lines, length, screen = parcels(key)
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
    layout = owner, length/count, start
    # A continuous leafy return may extend a shorter, tightly clipped
    # hedge. Keep the clipped fit unless the longer row covers it, and
    # never bridge the gap between two separate recorded hedges.
    records = list(trimmed(ids, layout, scan, h, rgb, screen))
    first = len(records)
    for row in planted(ids, layout, scan, h, rgb, screen):
        parcel, a, b, _, _, y, _ = row
        overlap = [i for i, (k, p, q, *_) in enumerate(records)
                   if k == parcel and p < b+.4 and a < q+.4]
        if not overlap:
            records.append(row)
        elif len(overlap) == 1 and overlap[0] < first:
            i = overlap[0]
            _, p, q, _, _, old, _ = records[i]
            if a <= p and b >= q and b-a > q-p+1.33 and abs(old-y) < .45:
                records[i] = row
    yield from records


def runs(layout, ok, possible):
    # Allow one sample in shadow between valid stations. A bare gap
    # still separates two strips, including a short gate approach.
    owner, steps, starts = layout
    valid = ok.copy()
    valid[1:-1] |= possible[1:-1] & ok[:-2] & ok[2:] & (owner[:-2] == owner[2:])
    breaks = np.flatnonzero((valid[1:] != valid[:-1]) | (owner[1:] != owner[:-1])) + 1
    a, d = np.r_[0, breaks], np.r_[breaks, len(valid)]
    for k in np.where(valid[a] & (d-a >= 11))[0]:
        i = owner[a[k]]
        if (d[k] - a[k]) * steps[i] < 5.65:
            continue
        good = np.flatnonzero(ok[a[k]:d[k]]) + a[k]
        if len(good) >= .815 * (d[k] - a[k]):
            yield i, (a[k]-starts[i])*steps[i], (d[k]-starts[i])*steps[i], good


def trimmed(ids, layout, scan, h, rgb, screen):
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
    possible = (peak > .471) & (occupied >= 1) & (occupied <= 7)
    for i, left, right, good in runs(layout, ok, possible):
        if screen[i]:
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
        yield int(ids[i]), left, right, off.mean(), w, y + .086, False


def planted(ids, layout, scan, h, rgb, screen):
    # Continuity of a raised and green strip is stronger evidence than
    # either a narrow LiDAR ridge or a coloured boundary on its own.
    r, g, b = rgb.transpose(2, 0, 1)
    leaf = (g > 29) & (g > r*1.023+1) & (g > b+4) & (r > b*.7) & (2*g-b-r > 13)
    green = leaf & (h > .53) & (h < 3.36)
    peak = (h * green * (np.abs(scan) <= 1.48)).max(axis=1)
    body = green & (h > .48*peak[:, None]) & (np.abs(scan) < 2.071)
    occupied = body.sum(axis=1)
    mid = (body * scan[None]).sum(axis=1) / np.maximum(1, occupied)
    edge = scan[None] - mid[:, None]
    low = (h <= .53*peak[:, None]) & (np.abs(edge) > 1.17)
    left = (low & (edge < 0)).sum(axis=1)
    right = (low & (edge > 0)).sum(axis=1)
    both = (left > 0) & (right > 0)
    width = occupied * .443
    tall = ((h >= 3.72) & (np.abs(scan) < .937)).any(axis=1)
    ok = ((occupied >= 2) & (occupied <= 7) & (peak > .758) &
          (np.maximum(left, right) >= 1) & (np.abs(mid) <= 1.48) & ~tall)
    possible = (peak > .687) & (occupied >= 1) & (occupied <= 8) & ~tall
    for i, left, right, good in runs(layout, ok, possible):
        # A broad or uneven top may be a group of shrubs. Exclude
        # tall overhangs and require a distinct fall on both flanks.
        coverage = both[good].mean()
        if coverage < .15:
            continue
        off = mid[good]
        if np.std(off) > .397 or abs(off.mean()) > 1.19:
            continue
        w = np.median(width[good])
        if not 1.164 <= w <= 2.68:
            continue
        lo, y, hi = np.percentile(peak[good], [13, 50, 87])
        if y < .93 or y > 3.08 or hi-lo > max(.628, .521*y):
            continue
        if (w < 1.68 or np.std(off) > .34) and hi-lo > .642:
            continue
        if coverage < .3 and (w < 1.69 or np.std(off) > .273):
            continue
        # At a measured screen require a second signal offset from the
        # rail, with a broad crown projecting over its top.
        if screen[i] and (w < 1.687 or abs(off.mean()) < .39 or y < screen[i]+.26):
            continue
        uneven = hi-lo > .47 or abs(off.mean()) > .96 or w > 2.27
        yield (int(ids[i]), left, right, np.clip(off.mean(), -1.05, 1.05),
               min(2.2, w), min(3.15, y+.069), uneven)


def encode(records):
    # Five bytes per continuous strip, keyed by existing parcel ordinal.
    # Width 0.8–2.2 m in decimetre pairs, trim in 5 cm steps. Horizontal
    # range in 40 cm units and signed offset in 15 cm units.
    buf = bytearray()
    for index, a, b, shift, w, y, natural in records:
        offset = round(shift / .15) + 8
        start, end = round(a / .4), round(b / .4)
        depth, height = round((w - .8) / .2), round(y / .05)
        assert 0 <= index < 8192 and 0 <= depth < 8
        assert 0 <= start < end < 128 and 0 <= offset < 16 and 0 < height < 64
        # Station order distinguishes a loose group of shrubs from a
        # clipped row, retaining the same five-byte record layout.
        if natural:
            start, end = end, start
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
