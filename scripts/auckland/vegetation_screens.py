"""Recover continuous low planting beneath taller returns on parcel guides.

Run from the app root after vegetation-frontage.py, using the same LINZ
Auckland 2024 NZTM tiles as frontage_laser.py (see frontage_laser.tiles)
and the same 60 cm aerial and 1 m surface cache as vegetation-frontage.py.

    python scripts/auckland/vegetation_screens.py CITY *.laz [--check]

Clipped hedge form is inferred from the return distribution. A line in the
parcel survey, the topmost return or a green image alone is insufficient.
No address attributes, place names or manually chosen coordinates enter
the measurement.
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict
from importlib import import_module
import math
from pathlib import Path
import re
import struct

import cv2
import numpy as np

from frontage_profiles import parcel, sample
from frontage_laser import frontage_points

encode = import_module("vegetation-frontage").encode
DIRECTORY = Path("src/auckland")
TARGET = DIRECTORY / "vegetation-screen-data.js"


def fit(data, length):
    s, v, y, cls, rank, intensity = data.T
    n = math.ceil(length / 1.12)
    step = length / n
    cell = np.clip((s / (100 * step)).astype("i4"), 0, n - 1)
    # Withhold a reproducible fifth of the returns before searching for
    # the dominant height. Dimensions in this function are centimetres.
    hold = (s * 17 + v * 23 + y * 29) % 5 == 0
    canopy = (cls < 6) & (y > 76) & (y <= 325)
    use = ~hold & canopy
    if use.sum() < 42:
        return
    # The shelf should span adjacent metre bins. Find the height of
    # maximum support over three bins, then test each bin separately.
    hist = np.zeros((n, 35), "f4")
    np.add.at(hist, (cell[use], (y[use] + 5) // 10), 1)
    score = cv2.sepFilter2D(hist, -1, np.array([1, 2, 3, 3, 3, 2, 1], "f4"),
                           np.array([1, 2, 1], "f4"), borderType=cv2.BORDER_CONSTANT)
    level = np.argmax(score, axis=1) * 10
    # An isolated stronger return may belong to overhanging branches.
    # Retest the neighbours' level here, requiring real returns in it.
    level[1:-1] = np.median([level[:-2], level[1:-1], level[2:]], axis=0)
    near = use & (np.abs(y - level[cell]) <= 28)
    valid = np.bincount(cell[near], minlength=n) >= 6
    if valid.sum() < 5:
        return
    spans = np.zeros(n)
    centres = np.zeros(n)
    tops = np.zeros(n)
    for i in np.flatnonzero(valid):
        selected = near & (cell == i)
        lateral = np.sort(v[selected])
        a = int(len(lateral) * .095)
        spans[i] = lateral[-a - 1] - lateral[a]
        centres[i] = (int(lateral[-a - 1]) + lateral[a]) * .5
        tops[i] = np.median(y[selected])
    valid &= (spans > 43) & (spans <= 262) & (np.abs(centres) <= 147)
    valid &= (tops > 88) & (tops < 308)
    # Do not bridge a gap through an entry or across a change of height.
    split = np.where((~valid[1:]) | (~valid[:-1]) | (np.abs(np.diff(tops)) > 40)
                     | (np.abs(np.diff(centres)) > 78))[0] + 1
    for a, b in zip(np.r_[0, split], np.r_[split, n]):
        if (b - a) * step < 5.67:
            continue
        width = np.median(spans[a:b])
        middle = np.median(centres[a:b])
        level = np.median(tops[a:b])
        if abs(middle) > 111 or not 72 <= width <= 220 or not 99 <= level <= 297:
            continue
        if np.std(centres[a:b]) > 29 or np.std(tops[a:b]) > 16:
            continue
        section = (cell >= a) & (cell < b)
        footprint = section & (np.abs(v - middle) < width * .65 + 15)
        shelf = near & footprint
        # Require a leafy band rather than a thin, flat edge. Reject
        # sparse artefacts, dark returns and deliberate roof classes.
        if shelf.sum() < 10 * (b - a) or np.median(intensity[shelf]) < 970:
            continue
        thickness = np.std(y[shelf] - tops[cell[shelf]])
        roof = (cls == 6) & section & (np.abs(v - middle) < width * .53)
        if thickness < 6 or roof.sum() > .1 * shelf.sum():
            continue
        agree = footprint & hold & canopy & (np.abs(y - level) <= 33)
        if len(np.unique(cell[agree])) < .7 * (b - a):
            continue
        secondary = (rank[shelf] > 1).mean()
        # A partial end bin must stop with its points. Protect an
        # unrecorded side gate even when it straddles a bin boundary.
        along = np.sort(s[shelf])
        start = max(a * step, along[0] * .01)
        end = min(b * step, along[-1] * .01)
        if end - start >= 5.65 and np.diff(along).max() < 91:
            yield start, end, middle * .01, width * .01, level * .01, secondary


def supported(root, key, line, a, b, shift, width, height, secondary):
    d = line[1] - line[0]
    tx, tz = d / np.linalg.norm(d)
    stations = line[0] + np.outer(np.arange(a + .24, b, .41), [tx, tz])
    offset = shift + width * np.array([-.287, 0, .287])
    xy = stations[:, None, :] + np.outer(offset, [-tz, tx])
    top = np.median(sample(root, key, xy))
    # A high surface and many later echoes indicate that the clipped
    # foliage is hidden. The orthophoto colours the *overstorey* here.
    if top > height + .8 and secondary >= .234:
        return True
    # In open gardens the upper surface should match the observed
    # shelf. Check colour across its width and along its length.
    if abs(top - height) >= .672:
        return False
    b, g, r = sample(root, key, xy, True).astype("i2").transpose(2, 0, 1)
    leaf = (g >= 32) & (g > r * 1.03) & (g > b + 5) & (r > b * .71) & (2*g-b-r > 14)
    return leaf.mean() >= .663 and (leaf.sum(axis=1) >= 2).mean() > .72


def measured():
    # Prioritise pre-existing first-return rows, including untrimmed ones.
    known = defaultdict(list)
    text = (DIRECTORY / "vegetation-frontage-data.js").read_text()
    for page, raw in re.findall(r'"(-?\d+_-?\d+)":"([^"]+)"', text):
        key = tuple(map(int, page.split("_")))
        for record, code, _ in struct.iter_unpack("<HHB", base64.b64decode(raw)):
            a, b = sorted((code & 127, (code >> 7) & 127))
            known[key, record & 8191].append((a * .4, b * .4))
    return known


def estimate(root, observations):
    known = measured()
    records = defaultdict(list)
    for key, k, length, data in observations:
        for a, b, shift, width, height, secondary in fit(data, length):
            if any(x < b + .6 and z > a - .6 for x, z in known[key, k]):
                continue
            line = parcel(key)[k]["points"] * .05
            if not supported(root, key, line, a, b, shift, width, height, secondary):
                continue
            # Span excludes the outer ~10% on each side. Restore the
            # observed shoulder, allowing for leaves beyond the trim.
            depth = np.clip(width * 1.184, 1, 2.2)
            offset = np.clip(shift, -1.05, 1.05)
            records[key].append((k, a, b, offset, depth, height + .095, False))
    return records


def render(records):
    text = "// Generated by scripts/auckland/vegetation_screens.py\nexport default {\n"
    for key, rows in sorted(records.items()):
        text += '  "%d_%d":"%s",\n' % (*key, encode(sorted(rows)))
    return text + "}\n"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("tiles", type=Path, nargs="+")
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not all((args.root / d).is_dir() for d in ("ortho60", "heights")):
        parser.error("Prepare the 60 cm imagery and surface heights first")
    cv2.setNumThreads(1)
    seen = set()
    observations = (r for path in sorted(args.tiles) for r in frontage_points(path, seen, hedge=True))
    records = estimate(args.root, observations)
    if not records:
        parser.error("No confirmed low strips found")
    text = render(records)
    print(len(seen), "tiles", len(records), "pages", sum(map(len, records.values())), "strips")
    if args.check:
        if args.output.read_text() != text:
            raise SystemExit("Low hedge measurements changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
