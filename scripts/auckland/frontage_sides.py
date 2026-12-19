"""Measure partial upright boundary runs on existing urban parcel guides.

    python scripts/auckland/frontage_sides.py CITY_CACHE *.laz [--check]

Use the 2024 LINZ Auckland point-cloud tiles from frontage_laser.tiles,
citywide 1 m normalized heights and the 60 cm 2024–25 orthophoto cache.
Geometry is registered against the parcel ordinals and their source bytes.
The renderer decides which segments remain useful after access and existing
boundaries are accounted for. These samples do not establish material type.
"""

from argparse import ArgumentParser
import base64
from collections import defaultdict
from pathlib import Path
import re
import struct

import cv2
import numpy as np

from frontage_laser import frontage_points
from frontage_profiles import estimates, observed_caps, pages, parcel, sample

TARGET = Path("src/auckland/streetscape-side-bands.js")


# In centimetres across the parcel, look for returns on both the upright
# face and its crest. Require repeated hits in separate 85 cm bins.
def estimate(window, span):
    x, z, y, c = window.T
    use = (abs(z) < 83) & (y >= 40) & (y <= 233) & (c != 2)
    if use.sum() < 16:
        return
    x, z, y = x[use], z[use], y[use]
    peak = np.argmax(np.convolve(np.bincount((z + 85) // 5, minlength=35), np.ones(5), "same")) * 5 + 2 - 85
    if abs(peak) > 35:
        return
    close = abs(z - peak) <= 19
    if close.sum() < 13:
        return
    centre = np.median(z[close])
    narrow = abs(z - centre) <= 19
    h = np.percentile(y[narrow], 85)
    if h < 95 or h > 222:
        return
    upper = narrow & (y > h - 21) & (y < h + 20)
    lower = narrow & (y < h - 27)

    def support(p):
        return len(np.unique(x[p] // 85))

    if abs(centre) > 28 or narrow.mean() < 0.58 or narrow.sum() < 1.64 * span:
        return
    if np.std(z[narrow]) > 11.2 or support(narrow) < 0.78 * span:
        return
    if upper.sum() < 0.64 * span or support(upper) < 0.49 * span:
        return
    if lower.sum() < 0.48 * span or support(lower) < 0.36 * span:
        return
    if (narrow & (y > h + 20)).sum() > 0.15 * narrow.sum():
        return
    # Broad crowns, roofs and tall walls give too many returns above this face.
    if np.count_nonzero((abs(window[:, 1] - centre) < 38) & (window[:, 2] >= 240)) > 0.65 * narrow.sum():
        return
    return centre, h


def returns(points, length):
    if length < 7.4 or len(points) < 19:
        return []
    points = points.astype("i4")
    n = max(1, round((length - 9) / 2.84) + 1)
    L = min(9.5, length)
    matches = []
    for origin in np.linspace(0, length - L, n):
        span = points[(points[:, 0] >= origin * 100) & (points[:, 0] <= (origin + L) * 100)]
        if len(span) < 16:
            continue
        x, z, y, c = span.T
        # Reserve a fifth as witnesses, then check stability using all returns.
        keep = (x * 17 + z * 23 + y * 29) % 5 != 0
        pair = estimate(span[keep], L)
        if not pair:
            continue
        v, h = pair
        witness = ~keep & (abs(z - v) < 23) & (y >= 40) & (y <= h + 22) & (c != 2)
        if (
            len(np.unique(x[witness] // 100)) < 3
            or (y[witness] >= h - 29).sum() < 1
            or (y[witness] < h - 22).sum() < 1
        ):
            continue
        total = estimate(span, L)
        if not total or abs(total[0] - v) > 14 or abs(total[1] - h) > 16:
            continue
        v, h = total
        ok = x[(abs(z - v) < 24) & (y > 40) & (y < h + 24) & (c != 2)]
        if len(ok) < 16 or np.ptp(ok) < 0.66 * L * 100:
            continue
        matches.append((ok, h, v))
    if not matches:
        return []
    points = np.unique(np.concatenate([m[0] for m in matches])) * 0.01
    result = []
    # Stop at the last physical hit and retain gaps wider than 1.29 m.
    for run in np.split(points, 1 + np.flatnonzero(np.diff(points) > 1.29)):
        if np.ptp(run) < 4.2 or len(run) < 14:
            continue
        a, b = run[[0, -1]]
        hs = [m[1] for m in matches if m[0].min() <= b * 100 and m[0].max() >= a * 100]
        if np.ptp(hs) > 31:
            continue
        result.append(
            [max(1, int(a * 10)), min(round(length * 10) - 1, round(b * 10)), round((np.median(hs) - 4) / 4)]
        )
    return result


# Raster fallback. Separate the top, shoulders and two low flanks in
# elevation. Only sample colour along guides with repeated sharp crests.
def samples(city, key, recs, ids):
    lines = recs["points"][ids] * 0.05
    delta = lines[:, 1] - lines[:, 0]
    length = np.linalg.norm(delta, axis=1)
    n = np.ceil(length / 0.48).astype("i4")
    start = np.cumsum(n) - n
    owner = np.repeat(np.arange(len(n)), n)
    t = (np.arange(len(owner)) - start[owner] + 0.5) / n[owner]
    xy = lines[owner, 0] + t[:, None] * delta[owner]
    normal = (delta[:, ::-1] * [-1, 1] / length[:, None])[owner]
    cols = np.array([-1.58, -0.83, -0.32, 0, 0.32, 0.83, 1.58])
    h = sample(city, key, xy[:, None, :] + normal[:, None, :] * cols[None, :, None])
    middle = h[:, 2:5].max(axis=1)
    top = h[:, 1:6].max(axis=1)
    low = h[:, [0, 6]].max(axis=1)
    high = (middle > 0.56) & (middle < 2.41) & (middle > top - 0.25) & (middle > low + 0.3)
    present = np.bincount(owner, weights=high) >= 8
    if not present.any():
        return
    mask = present[owner]
    strip = np.array([-1.1, -0.43, 0, 0.43, 1.1])
    image = sample(city, key, xy[mask, None, :] + normal[mask, None, :] * strip[None, :, None], True)
    position = 0
    for i in np.flatnonzero(present):
        rgb = image[position : position + n[i]]
        position += n[i]
        if rgb.max() < 50:
            continue
        yield int(ids[i]), float(length[i]), h[start[i] : start[i] + n[i]], rgb


def scan(city, key, raw):
    length = np.linalg.norm((raw["points"][:, 1] - raw["points"][:, 0]) * 0.05, axis=1)
    ids = np.flatnonzero((raw["kind"] == 1) & (raw["flags"] == 0) & (length >= 6.4) & (length <= 63))
    if not len(ids):
        return
    for k, length, h, img in samples(city, key, raw, ids):
        bright = img.max(axis=1).mean(axis=1)
        if (bright > 124).sum() < 7:
            continue
        yield k, length, h, img


def thin_crest(rows, span, height):
    # A parking bay, van or broad trimmed shrub can have a pale, stable
    # top. Reject a sustained platform between the two inner shoulders
    # (1.66 m apart). A diagonal one-cell ridge can hit both in one bin.
    mid = rows[:, 2:5].max(1)
    both = (rows[:, [1, 5]].min(1) > 0.68 * mid) & (mid > 0.55)
    if both.mean() > 0.20 or (both[:-2] & both[1:-1] & both[2:]).any():
        return False
    # Demand more continuous relief for a low, possibly masonry edge.
    # Do not promote an isolated garden bed or low retaining lip.
    if height < 1.26:
        sharp = mid > rows[:, [0, 6]].max(1) + 0.26
        if height < 1 or sharp.mean() < 0.72 or span < 5.5:
            return False
    return True


def drive_crossing(light):
    # A broad, evenly lit strip of seal can be an unrecorded drive.
    # Do not connect the two sides of the fence over its mouth.
    axes = light[:, 1:4]
    left, right = light[:, 0], light[:, 4]
    pale = axes.max(1) > np.maximum(left, right) + 12
    shade = axes.min(1) < np.minimum(left, right) - 10
    seal = (light.min(1) > 88) & (np.ptp(light, axis=1) < 35) & ~(shade | pale)
    seal |= (light.min(1) > 153) & (np.ptp(light, axis=1) < 53)
    return seal & (np.r_[False, seal[:-1]] | np.r_[seal[1:], False]), pale, shade


# Require a pale, neutral linear trace in the photograph as independent
# support for relief. The alignment must hold in each half of the run.
def bright(length, height, image):
    n = len(height)
    picked = []
    mid = height[:, 2:5].max(1)
    entire = height[:, 1:6].max(1)
    side = height[:, [0, 6]].max(1)
    low = height[:, [0, 6]].min(1)
    valid = (mid >= 0.62) & (mid <= 2.34) & (mid >= entire - 0.21)
    sharp = valid & (mid > side + 0.29)
    if sharp.sum() < 6:
        return []
    face = valid & (mid > low + 0.41)
    light = image.mean(2)
    u = light[:, 1:4].argmax(1) + 1
    k = np.arange(n)
    white = light[k, u]
    rim = light[:, [0, 4]].max(1)
    c = image[k, u].astype("i2")
    mineral = (c[:, 1] - c[:, 0] < 9) & (c[:, 1] - c[:, 2] < 8) & (np.ptp(c, axis=1) < 27)
    pale = (white > 137) & (white > rim + 10) & mineral
    if pale.sum() < 6:
        return []
    supported = face & (sharp | pale)
    # Dark or unraised interruptions can be a foot gate or drive.
    missing = (entire < 0.28) & (side < 0.32) & ~pale
    bare = (mid < 0.26) & (side < 0.45)
    missing |= bare & (np.r_[False, bare[:-1]] | np.r_[bare[1:], False])
    flat, _, _ = drive_crossing(light)
    missing |= flat
    ids = np.flatnonzero(supported & ~missing)
    if len(ids) < 7:
        return []
    cut = np.diff(ids) > 3
    misses = np.cumsum(missing)[ids]
    cut |= np.diff(misses) >= 1
    for group in np.split(ids, 1 + np.flatnonzero(cut)):
        if len(group) < 8:
            continue
        a, b = group[0], group[-1] + 1
        if (b - a) * length / n < 5.4:
            continue
        sl = slice(a, b)
        if (
            face[sl].mean() < 0.70
            or sharp[sl].mean() < 0.49
            or pale[sl].mean() < 0.50
            or (pale[sl] & face[sl]).mean() < 0.34
            or mineral[sl].mean() < 0.78
        ):
            continue
        if np.mean(white[sl]) < 142 or np.mean(white[sl] - rim[sl]) < 10:
            continue
        if np.mean(side[sl] < 0.60) < 0.38 or np.mean(low[sl] < 0.43) < 0.73:
            continue
        values = mid[group]
        h = np.median(values)
        if np.mean(abs(values - h)) > 0.183 or np.ptp(np.percentile(values, [15, 85])) > 0.48:
            continue
        # Confirm repeated pale points and relief on both halves.
        half = (a + b) // 2
        if min(pale[a:half].mean(), pale[half:b].mean()) < 0.31:
            continue
        if not thin_crest(height[sl], (b - a) * length / n, h + 0.08):
            continue
        start = a + (0.98 if a > 0 and flat[a - 1] else 0.42)
        end = b - (0.98 if b < n and flat[b] else 0.42)
        picked.append(
            [
                round(start * length * 10 / n),
                round(end * length * 10 / n),
                min(56, round((h + 0.08) / 0.04)),
            ]
        )
    return picked


def repeated(length, height, image, code):
    predicted = (code & 63) * 0.04 - 0.17
    if predicted < 0.82:
        return []
    # Recheck a previous whole-guide crest against the shifted 48 cm
    # stations. Retain the observed upright sub-runs only.
    mid = height[:, 2:5].max(1)
    top = height[:, 1:6].max(1)
    low = height[:, [0, 6]].min(1)
    high = height[:, [0, 6]].max(1)
    crest = (abs(mid - predicted) < 0.22) & (mid >= top - 0.23) & (mid > low + 0.425)
    sharp = crest & (mid > high + 0.264) & (high < 0.638)
    if sharp.sum() < 6:
        return []
    # Compare the narrow band to both flanks. Pale and shaded edges are
    # admissible, but the same polarity has to repeat in each half.
    light = image.mean(2)
    flat, pale, shade = drive_crossing(light)
    b, g, r = image[:, 1:4].astype("i2").transpose(2, 0, 1)
    clear = ~((g > r + 2) & (g > b + 5)).any(axis=1) & (light[:, 2] > 36)
    ids = np.flatnonzero(crest & ((high < mid - 0.14) | clear))
    if len(ids) < 8:
        return []
    missing = ((top < 0.24) & (low < 0.32)) | flat
    ids = ids[~missing[ids]]
    cuts = (np.diff(ids) > 3) | (np.diff(np.cumsum(missing)[ids]) > 0)
    n = len(height)
    result = []
    for group in np.split(ids, 1 + np.flatnonzero(cuts)):
        if len(group) < 8:
            continue
        a, b = group[0], group[-1] + 1
        if length * (b - a) / n < 5.1:
            continue
        s = slice(a, b)
        if crest[s].mean() < 0.72 or sharp[s].mean() < 0.49 or clear[s].mean() < 0.59:
            continue
        if (height[s, 3] > mid[s] - 0.26).mean() < 0.53:
            continue
        if np.mean(low[s] < 0.53) < 0.73 or np.mean(high[s] < 0.86) < 0.59:
            continue
        half = (a + b) // 2
        edge = pale if (pale[s] & clear[s]).sum() > (shade[s] & clear[s]).sum() else shade
        trace = edge & clear
        if trace[s].mean() < 0.305 or min(trace[a:half].mean(), trace[half:b].mean()) < 0.19:
            continue
        if min(sharp[a:half].mean(), sharp[half:b].mean()) < 0.34:
            continue
        if min(clear[a:half].mean(), clear[half:b].mean()) < 0.34:
            continue
        start = a + (0.98 if a > 0 and flat[a - 1] else 0.42)
        end = b - (0.98 if b < n and flat[b] else 0.42)
        if not thin_crest(height[s], (b - a) * length / n, (code & 63) * 0.04):
            continue
        result.append([round(start * length * 10 / n), round(end * length * 10 / n), code & 63])
    return result


def planted_guides():
    # Keep the existing 5-byte surveyed hedge strips ahead of this inference.
    result = defaultdict(set)
    for filename in ("vegetation-frontage-data.js", "vegetation-screen-data.js"):
        text = (TARGET.parent / filename).read_text()
        for key, raw in re.findall(r'"(-?\d+_-?\d+)":\s*"([^"]+)"', text):
            selected = result[tuple(map(int, key.split("_")))]
            for k, _, _ in struct.iter_unpack("<HHB", base64.b64decode(raw)):
                selected.add(k & 8191)
    return result


def recheck(city, key, raw, candidates):
    if not candidates:
        return
    # Compute the original 53 cm whole-guide fit on just these candidates.
    # It uses wider shoulders and its own profile stability test. Only use
    # it if the second, finer pass finds a continuous part of the crest.
    ids = list(candidates)
    for i, code, _ in estimates(city, key, raw[ids], {}):
        k = ids[i]
        runs = repeated(*candidates[k], code)
        if runs:
            yield k, code >> 6 == 1, runs


# Six bytes per run. Pack the parcel ordinal, decimetre stations,
# a 4 cm height, and a flag for pale visible tops. Include every selected
# parcel's complete record in the page signature, once per run.
def packet(data, runs):
    out = bytearray()
    check = 2166136261
    for k, pale, bands in sorted(runs):
        for a, b, h in bands:
            assert data[k]["kind"] == 1 and data[k]["flags"] == 0
            assert 0 <= a < b <= 630 and 13 <= h <= 57
            for val in data[k].tobytes():
                check = ((check ^ val) * 16777619) & 0xFFFFFFFF
            out.extend(struct.pack("<HI", k, a | (b << 10) | (h << 20) | (int(pale) << 26)))
    return base64.b64encode(struct.pack("<I", check) + out).decode()


def emit(records):
    text = "// Generated by scripts/auckland/frontage_sides.py\nexport default {\n"
    for key, bands in sorted(records.items()):
        text += '  "%d_%d":"%s",\n' % (*key, packet(parcel(key), bands))
    return text + "}\n"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("tiles", type=Path, nargs="+")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=TARGET)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    records = defaultdict(list)
    known = set()
    seen = set()
    for path in sorted(args.tiles):
        for key, k, length, data in frontage_points(path, seen, limit=63):
            points = data[(data[:, 2] > 28) & (data[:, 2] <= 440) & (data[:, 3] != 2)]
            runs = returns(points, length)
            if runs:
                known.add((key, k))
                records[key].append((k, False, runs))
    print(len(seen), "tiles", len(known), "laser guides", flush=True)
    hedges, caps = planted_guides(), observed_caps()
    for i, key in enumerate(pages()):
        raw = parcel(key)
        skip = hedges.get(key, set()) | set(caps.get(key, {}))
        candidates = {}
        for k, length, height, image in scan(args.city, key, raw):
            if (key, k) in known:
                continue
            runs = bright(length, height, image)
            if runs:
                records[key].append((k, True, runs))
            elif k not in skip and length <= 30:
                candidates[k] = (length, height, image)
        for run in recheck(args.city, key, raw, candidates):
            records[key].append(run)
        if i % 200 == 199:
            print(i + 1, "parcel pages", len(records), "with matches", flush=True)
    if not records:
        raise ValueError("No confirmed runs")
    text = emit(records)
    if args.check:
        if args.output.read_text() != text:
            raise ValueError("Survey results changed")
    else:
        args.output.write_text(text)
    print(len(records), "pages", sum(map(len, records.values())), "guides")


if __name__ == "__main__":
    main()
