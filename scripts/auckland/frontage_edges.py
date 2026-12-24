"""Front garden screen and open-edge profiles from the aligned DSM, DEM and colour strips."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
import base64
import json
import re
import struct
import time

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window

from frontage_profiles import parcel, ROOT
from sample import extents

DISTRICT = Path("src/auckland")
TARGET = DISTRICT / "streetscape-edge-data.js"


def tables(name):
    text = (DISTRICT / (name + ".js")).read_text()
    for page, packed in re.findall(r'"(-?\d+_-?\d+)":"([^"]+)"', text):
        yield tuple(map(int, page.split("_"))), base64.b64decode(packed)


def existing():
    """Avoid replacing the existing, higher confidence classes."""
    assigned = defaultdict(dict)
    for name, label in (("profile-data", "hint"), ("laser-data", "crest")):
        for key, raw in tables("streetscape-" + name):
            p, k = 4, -1
            while p < len(raw):
                step, n = 0, 0
                while True:
                    b = raw[p]
                    p += 1
                    step += (b & 127) << n
                    if b < 128:
                        break
                    n += 7
                k += step >> 1
                assigned[key][k] = "open" if raw[p] == 1 else label
                p += 3 if step & 1 else 1
    for key, raw in tables("streetscape-lot-caps"):
        for k, _, _ in struct.iter_unpack("<HBB", raw):
            assigned[key][k] = "cap"
    for key, raw in tables("streetscape-side-bands"):
        for k, _ in struct.iter_unpack("<HI", raw[4:]):
            assigned[key][k] = "side"
    for table in ("vegetation-frontage-data", "vegetation-screen-data"):
        for key, raw in tables(table):
            for k, _, _ in struct.iter_unpack("<HHB", raw):
                assigned[key].setdefault(k & 8191, "hedge")
    return assigned


def passages(key, records, ground, surface, mask):
    lines = records["points"] * .05
    length = np.linalg.norm(lines[:, 1] - lines[:, 0], axis=1)
    inside = ((lines >= 3) & (lines < 1197)).all(axis=(1, 2))
    ids = np.flatnonzero(mask & inside & (length >= 6.4) & (length <= 31.75))
    if not len(ids):
        return
    lines, length = lines[ids], length[ids]
    axis = (lines[:, 1] - lines[:, 0]) / length[:, None]
    n = np.ceil(length / .5).astype("i4")
    starts = n.cumsum() - n
    owner = np.repeat(np.arange(len(ids)), n)
    along = (np.arange(len(owner)) - starts[owner] + .5) * (length / n)[owner]
    point = lines[owner, 0] + axis[owner] * along[:, None]
    normal = (axis[:, ::-1] * [-1, 1])[owner, None]
    # The native metre grids use pixel centres. Never blend returns from
    # neighbouring pixels when testing whether a section is really open.
    xy = point[:, None] + normal * (np.arange(-6, 7) * .413)[:, None]
    u, v = xy.astype("i4").transpose(2, 0, 1)
    upper = surface[v, u]
    lower = ground[v, u]
    ok = (upper > -9998) & (lower > -9998) & np.isfinite(upper) & np.isfinite(lower)
    keep = np.logical_and.reduceat(ok.all(axis=1), starts)
    if not keep.any():
        return
    h = np.rint((upper - lower) * 100).clip(-100, 1000).astype("i2")
    raw = (ROOT.parent / "detail" / ("%d_%d.js" % key)).read_bytes().split(b'"')[3]
    photo = cv2.imdecode(np.frombuffer(base64.b64decode(raw), "u1"), cv2.IMREAD_COLOR)
    if photo.shape != (2002, 2002, 3):
        raise ValueError(f"Expected the 60 cm image of {key}")
    uv = point[:, None] + normal * np.array([-1.81, -1.12, -.52, 0, .52, 1.12, 1.81])[:, None]
    x, z = (uv / .6 + 1).astype("i4").transpose(2, 0, 1)
    bgr = photo[z, x]
    for i in np.flatnonzero(keep):
        band = slice(starts[i], starts[i] + n[i])
        yield int(ids[i]), float(length[i]), h[band], bgr[band]


def sections(path, cache, known=None, sites=None):
    x, z, w, h = extents(path.stem)
    with rasterio.open(path) as dsm, rasterio.open(cache / "dem" / path.name) as dem:
        for grid in [dsm, dem]:
            if (grid.crs.to_epsg() != 2193 or grid.res != (1, 1) or grid.nodata != -9999
                    or grid.width != w or grid.height != h
                    or grid.bounds.left != 1756000 + x or grid.bounds.top != 5919600 - z):
                raise ValueError(f"Unexpected grid {grid.name}")
        for j in range(z // 1200, (z + h) // 1200):
            for i in range(x // 1200, (x + w) // 1200):
                key = i, j
                if sites is not None and key not in sites:
                    continue
                if not (ROOT / ("%d_%d.js" % key)).exists():
                    continue
                if not (ROOT.parent / "detail" / ("%d_%d.js" % key)).exists():
                    continue
                rec = parcel(key)
                mask = (rec["kind"] == 1) & (rec["flags"] == 0)
                if known:
                    mask[list(known[key])] = False
                if sites is not None:
                    mask &= np.isin(np.arange(len(rec)), list(sites[key]))
                if not mask.any():
                    continue
                frame = Window(i * 1200 - x, j * 1200 - z, 1200, 1200)
                surface = dsm.read(1, window=frame)
                if not np.any(surface > -9998):
                    continue
                ground = dem.read(1, window=frame)
                for k, length, a, b in passages(key, rec, ground, surface, mask):
                    yield key, k, length, a, b


# Tags in low two bits of the unsigned parcel delta.
OPEN, GAP, PANEL, PLANTS = range(4)


def runs(ok, weak, size):
    # At most one weak sample between two strong stations. Never bridge
    # a bare gate or extend a feature to a neighbouring title.
    active = ok.copy()
    active[1:-1] |= ok[:-2] & ok[2:] & weak[1:-1]
    if active.sum() < size:
        return
    boundary = np.flatnonzero(active[1:] != active[:-1]) + 1
    for a, b in zip(np.r_[0, boundary], np.r_[boundary, len(ok)]):
        if active[a] and b - a >= size:
            yield int(a), int(b)


def profiles(length, h, bgr):
    """Find supported intervals along one straight chord, in eighths of a metre."""
    n = len(h)
    step = length * 8 / n
    axis = h[:, 5:8].max(axis=1)
    near = h[:, 4:9].max(axis=1)
    low = np.minimum(h[:, 1], h[:, -2])
    high = np.maximum(h[:, 1], h[:, -2])
    blue, g, r = bgr.astype("i2").transpose(2, 0, 1)
    light = .60 * g + .30 * r + .10 * blue
    shade = light[:, 2:5].min(axis=1)
    if (light[:, 3] < 12).mean() > .21:
        return []
    pale = light[:, 2:5].max(axis=1) - np.maximum(light[:, 1], light[:, 5])
    dark = np.minimum(light[:, 1], light[:, 5]) - shade
    leaf = (g >= 32) & (g >= 1.03*r) & (g > blue+5) & (2*g-r-blue >= 14)
    green = leaf[:, 2:5].mean(axis=1)

    # A thin fence can be absent from the 1 m DSM. Require low ground
    # across it AND a lack of a persistent light or dark photographic
    # stripe. Shorter openings also require a continuous mineral strip.
    flat = (axis < 26) & (near < 37) & (low < 40)
    plain = (shade > 43) & (pale < 24) & (dark < 22) & (np.ptp(light[:, 1:6], axis=1) < 48)
    clear = flat & plain
    cuts = []
    for a, b in runs(flat, (axis < 31) & (near < 43), 6):
        s = slice(a, b)
        if clear[s].mean() < .62 or (high[s] < 51).mean() < .45:
            continue
        if (dark[s] > 24).mean() > .19 or (pale[s] > 23).mean() > .20:
            continue
        if b - a < 9 and (clear[s].mean() < .72 or green[s].mean() > .29):
            continue
        if a <= 1 and n - b <= 1:
            return [(OPEN,)]
        cuts.append((GAP, round(a*step), round(b*step)))

    # Inspect the continuous shelf and both flanks. The width proxy is
    # deliberately wider than the plant. The measured top and offset
    # belong only to the supported run, never to the rest of this lot.
    occupied = h[:, 2:11] > np.maximum(38, axis[:, None] * .6)
    count = occupied.sum(axis=1)
    width = count * .413
    offset = (occupied @ (np.arange(-4, 5) * .413)) / np.maximum(1, count)
    sharp = high < axis - 28
    leafy = (axis > 70) & (axis < 332) & (axis > low+34) & (near < axis+61) & (green >= 1/3)
    plants = []
    for a, b in runs(leafy, (axis > 63) & (axis < 355), 10):
        s = slice(a, b)
        y = axis[s]
        depth, shift = width[s].mean(), offset[s].mean()
        if not 1.0 <= depth <= 2.825 or abs(shift) > .87 or offset[s].std() > .5:
            continue
        if green[s].mean() < .64 or sharp[s].mean() < .18:
            continue
        if not 91 <= np.median(y) <= 294 or y.std() > 42:
            continue
        height = min(63, max(20, round((np.percentile(y, 67) + 14) / 5)))
        spread = min(7, max(1, round((depth * .78 - .8) / .2)))
        loose = y.std() > 22 or depth > 2.34 or offset[s].std() > .395
        shape = round(shift / .15) + 8 + 16 * spread + 128 * int(loose)
        plants.append((PLANTS, round(a*step), round(b*step), height, shape))
    if plants:
        return sorted(cuts + plants, key=lambda row: row[1])

    # A narrow, repeated crest can be visible through just one window
    # between trees. Keep it bounded by the returns, not the house width.
    # Vegetated or wide platform-like tops are poor evidence for a wall.
    raised = (axis > 49) & (axis < 236) & (axis > low+38) & (near < axis+25) & (width < 2.6)
    panels = []
    for a, b in runs(raised, (axis > 34) & (axis < 261) & (width < 3), 8):
        s = slice(a, b)
        y = axis[s]
        if sharp[s].mean() < .32 or np.median(y) < 59 or width[s].mean() > 1.86:
            continue
        if abs(offset[s].mean()) > .65 or y.std() > 35 or green[s].mean() > .65:
            continue
        q18, crest, q82 = np.percentile(y, [18, 72, 82])
        if q82 - q18 > 52:
            continue
        # A vertical face tends to return several cm below the true
        # crest. The rendering datum already adds 13 cm at the foot.
        height = min(55, max(14, round((crest - 3) / 4)))
        tone = 0
        if ((pale[s] > 13) & (light[s, 2:5].max(axis=1) > 130)).mean() > .38:
            tone = 1
        elif ((r[s, 3] - g[s, 3] > 9) & (r[s, 3] - blue[s, 3] > 14)).mean() > .42:
            tone = 2
        elif ((dark[s] > 14) & (shade[s] < 94)).mean() > .5:
            tone = 3
        # At an overhang, a higher neighbouring cell can hide a section
        # of the crest in the max filter. Follow the same elevation on
        # any of the three central samples. Never cross a bare opening.
        matches = (np.abs(h[:, 5:8] - crest) <= 24).any(axis=1)
        for _ in range(4):
            if not a or not matches[a-1]:
                break
            a -= 1
        for _ in range(4):
            if b == n or not matches[b]:
                break
            b += 1
        if panels:
            a = max(a, panels[-1][2]/step)
        if b - a >= 7:
            panels.append((PANEL, round(a*step), round(b*step), height | (tone << 6)))
    # Two independent runs can flank an entrance. Preserve the gap and
    # fit a shared finish only if their crest estimates agree.
    if panels:
        main = max(panels, key=lambda row: row[2] - row[1])
        return [(PANEL, a, b, main[3]) for _, a, b, code in panels if abs((code & 63) - (main[3] & 63)) <= 6]
    return cuts


def encode(records, rows):
    # One signature over all referenced source records. Positive deltas
    # start a new guide. Zero deltas add a second run on the same guide.
    stamps = 2166136261
    blob = bytearray()
    last = -1
    for k, entries in sorted(rows.items()):
        for value in records[k].tobytes():
            stamps = ((stamps ^ value) * 16777619) & 0xffffffff
        for tag, *fields in entries:
            value = ((k - last) << 2) | tag
            last = k
            while value >= 128:
                blob.append(128 | (value & 127))
                value >>= 7
            blob.extend((value, *fields))
    return base64.b64encode(struct.pack("<I", stamps) + blob).decode()


def publish(results, target, check):
    parts = ["// Generated by scripts/auckland/frontage_edges.py", "export default {"]
    count = Counter()
    for key, rows in sorted(results.items()):
        parts.append('  "%d_%d":"%s",' % (*key, encode(parcel(key), rows)))
        count.update(r[0] for entries in rows.values() for r in entries)
    text = "\n".join(parts + ["}", ""])
    print(len(results), "pages", sum(map(len, results.values())), "guides",
          count[OPEN], "open", count[GAP], "gaps", count[PANEL], "panels",
          count[PLANTS], "planted", len(text), "bytes")
    if check:
        if target.read_text() != text:
            raise SystemExit("Boundary profiles changed")
    else:
        target.write_text(text)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path, help="Aligned grids from street-surveys.py")
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    opt = parser.parse_args()
    sheets = json.loads(Path(__file__).with_name("street-surveys.json").read_text())
    cv2.setNumThreads(1)
    results = defaultdict(dict)
    known = existing()
    start = time.monotonic()
    for i, name in enumerate(sheets, 1):
        path = opt.survey / "dsm" / (name + ".tiff")
        for key, k, length, h, im in sections(path, opt.survey, known):
            entries = profiles(length, h, im)
            if entries:
                results[key][k] = entries
        if i % 10 == 0:
            print(i, len(results), round(time.monotonic() - start, 1), "s", flush=True)
    if not results:
        raise ValueError("No accepted survey intervals")
    publish(results, opt.output, opt.check)


if __name__ == "__main__":
    main()
