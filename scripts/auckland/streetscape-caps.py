"""Recover pale fence tops from Auckland public parcel geometry.

Run after property_lines.py. The optional --check mode verifies the current
geometry and colours without writing. Only a survey line in the existing
parcel files receives a hint. No ownership fields are read or exported.

Sources are the LINZ NZ Primary Parcels, Auckland surface returns, and
2024–25 urban orthophotos at 60 cm per pixel. Validation used independent
7.5 cm windows including BA31_1000_3648, BA31_1000_3649, BA32_1000_4002,
BA32_1000_4015, BA32_1000_4234, BA31_1000_3742 and BA31_1000_3126.
A dark strip often proves to be a hedge or cast shadow in the finer photo.
Only strong, pale ridges with repeated support above grade are retained.
"""

import argparse
import base64
import struct
import time
from pathlib import Path

import cv2
import numpy as np

from frontage_samples import aerial, heights, sheets
from pack import DEST, read_data
from sample import SPAN, tag

PAD = 24
TARGET = DEST.parent / "src/auckland/streetscape-lot-caps.js"
PARCEL = [("points", "<i2", (2, 2)), ("kind", "u1"), ("height", "u1")]


def image(root, key, colour):
    # Parcels belong to the sheet at the midpoint. An end may cross
    # the seam by 21.6 m. Include the full line and both outer probes.
    scale = .6 if colour else 1
    pad = round(PAD / scale)
    side = round(SPAN / scale) + 2*pad
    out = np.zeros((side, side, 3) if colour else (side, side), "u1")
    for path, x, z, w, h in sheets(root, key, colour):
        u, v = round(x / scale) + pad, round(z / scale) + pad
        a, b = max(0, u), max(0, v)
        c, d = min(side, u + round(w / scale)), min(side, v + round(h / scale))
        if a >= c or b >= d:
            continue
        source = np.s_[b-v:d-v, a-u:c-u]
        tile = out[b:d, a:c]
        if colour:
            tile[:] = aerial(path)[source]
        else:
            np.maximum(tile, heights(path)[source], out=tile)
    return out if colour else out.astype("f4") ** 2 / 128


def stations(lines, spacing, limit):
    delta = lines[:, 1] - lines[:, 0]
    length = np.linalg.norm(delta, axis=1)
    normal = delta[:, ::-1] * [-1, 1] / length[:, None]
    n = np.ceil(length / spacing).clip(3, limit).astype("i4")
    owner = np.repeat(np.arange(len(n)), n)
    start = np.cumsum(n) - n
    t = (np.arange(len(owner)) - start[owner] + .5) / n[owner]
    p = lines[owner, 0] + delta[owner] * t[:, None]
    return p, normal[owner], n, owner


def crests(root, key, lines):
    p, normal, n, owner = stations(lines, .446, 70)
    surface = image(root, key, False)

    def sample(d):
        x, z = np.floor(p + normal*d + PAD).astype("i4").T
        return surface[z, x]

    def rate(values):
        return np.bincount(owner, weights=values) / n

    top = np.maximum.reduce([sample(-.52), sample(0), sample(.52)])
    back, front = sample(-1.76), sample(1.76)
    valid = ((top > .462) & (top < 2.619) &
             (top > np.minimum(back, front) + .317))
    support = rate(valid)
    steep = rate(valid & (top > np.maximum(back, front) + .247))
    rise = rate(top * valid) / np.maximum(support, .03)
    rough = rate(np.abs(top - rise[owner]) * valid) / np.maximum(support, .03)
    good = ((support > .38) & (steep > .14) & (rough < .357) &
            (rise > .624) & (rise < 2.51))
    return good, rise


def probe(root, key, lines):
    p, normal, n, owner = stations(lines, .413, 73)
    cross = np.arange(-13, 14) * .167
    points = p[:, None, :] + cross[None, :, None] * normal[:, None, :]
    samples = ((points + PAD) / .6 - .5).astype("f4")
    source = image(root, key, True)
    # Remap in strips as OpenCV supports up to 32,766 destination rows.
    parts = np.array_split(samples, 1 + len(samples) // 32720)
    data = np.concatenate([cv2.remap(source, strip, None, cv2.INTER_LINEAR)
                           for strip in parts])
    b, g, r = data.transpose(2, 0, 1).astype("f4")
    light = .271*r + .61*g + .119*b
    neutral = (np.ptp(data, axis=2) < 22) & ~((g-r > 6) & (g-b > 8))
    centre = light[:, 7:-7]
    start = np.cumsum(n) - n

    def mean(values):
        return np.add.reduceat(values, start, axis=0) / n[:, None]

    def rank(sign):
        def contrast(d):
            left = light[:, 7-d:-7-d]
            right = light[:, 7+d:None if d == 7 else -7+d]
            return np.minimum(sign*(centre-left), sign*(centre-right))

        # Qualify a common crest position along the entire frontage. To
        # reject a pavement edge, require contrast on both flanks and at
        # two different widths. A second strong dark stripe is ambiguous.
        inner = contrast(4)
        outer = .63*inner + .37*contrast(7)
        tone = centre > 136 if sign > 0 else centre < 93
        covered = mean((inner > 8) & tone & neutral[:, 7:-7])
        strength = .74*mean(outer.clip(-31, 68)) + .26*mean(inner.clip(-20, 42))
        score = covered * np.maximum(0, strength+7) * np.minimum(1, covered/.49)
        return score, covered, strength

    score, covered, strength = rank(1)
    shade = rank(-1)[0].max(axis=1)
    i = np.arange(len(n)), score.argmax(axis=1)
    bright = mean(centre)[i]
    warm = mean((r-b)[:, 7:-7])[i]
    valid = ((score[i] > 12.82) & (covered[i] > .527) & (strength[i] > 14) &
             (np.abs(cross[7:-7][i[1]]) < .51) & (bright > 145) &
             (shade < .421 * score[i]))
    tone = np.where(warm > 11.5, 1, np.where(bright > 179, 2, 0))
    return valid, tone


def estimate(root, key):
    data = read_data(DEST / "parcels" / (tag(key) + ".js"))
    records = np.frombuffer(data, dtype=PARCEL)
    lines = records["points"].astype("f8") * .05
    length = np.linalg.norm(lines[:, 1] - lines[:, 0], axis=1)
    ids = np.flatnonzero((records["kind"] == 1) & (length > 6))
    if not len(ids):
        return
    assert lines[ids].min() >= 2.2-PAD and lines[ids].max() < SPAN+PAD-2.2
    good, rise = crests(root, key, lines[ids])
    ids, rise = ids[good], rise[good]
    if not len(ids):
        return
    valid, tone = probe(root, key, lines[ids])
    for k in np.flatnonzero(valid):
        i = int(ids[k])
        h = round(np.clip(rise[k] - .045, .6, 2.28) / .04)
        # Every entry references an existing parcel segment by ordinal.
        # A checksum prevents applying a paint hint to a stale ordinal.
        a, b, c, d = records["points"][i].ravel().tolist()
        check = (a + 13*b + 3*c + 29*d) & 255
        yield struct.pack("<HBB", i, check, h + 64*int(tone[k]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--output", type=Path, default=TARGET)
    args = parser.parse_args()
    if not (args.root / "ortho60").is_dir() or not (args.root / "heights").is_dir():
        parser.error("Prepare orthophotos and surface heights first")
    cv2.setNumThreads(1)
    files = (DEST / "parcels").glob("*.js")
    keys = [tuple(map(int, file.stem.split("_"))) for file in files]
    keys.sort(key=lambda q: (q[0] // 4, q[1] // 6, q[0], q[1]))
    pages = {}
    start = time.monotonic()
    count = 0
    for i, key in enumerate(keys, 1):
        packet = b"".join(estimate(args.root, key))
        if packet:
            count += len(packet) // 4
            pages[key] = base64.b64encode(packet).decode()
        if i % 200 == 0:
            print(i, "/", len(keys), count, "hints", round(time.monotonic() - start, 1), "s", flush=True)
    if not pages:
        parser.error("No matching caps, check parcel and image paths")
    text = "// Generated by scripts/auckland/streetscape-caps.py\nexport default {\n"
    for key in sorted(pages):
        text += f'  "{tag(key)}":"{pages[key]}",\n'
    text += "}\n"
    print(len(pages), "sheets,", count, "caps,", len(text), "bytes")
    if args.check:
        if args.output.read_text() != text:
            raise SystemExit("Garden wall measurements changed")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
