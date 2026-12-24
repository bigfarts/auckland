"""Recover local road offsets and widths from packed LINZ 60 cm detail pages.

See local-roads.md for release guards, independent checks and exclusions.
"""

import argparse
from collections import Counter
import gzip
import io
import json
from pathlib import Path
import struct
import time

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
import shapely as shp
from berm_paths import root, unpack
from local_road_seal import reshape
from shoulder_kerbs import stamp


def eligible(r):
    fid, k, width, lanes, flags, speed, name, path = r
    return bool(
        fid > 0
        and k in (6, 7)
        and 520 <= width <= 1300
        and lanes == 2
        and flags & 128
        and not flags & 95
        and not flags & (3072 | 65536)
        and speed <= 60
        and name
        and len(path) >= 4
    )


def raw_page(key):
    payload = gzip.decompress(unpack(root / "sheets" / (key + ".js")))
    n = struct.unpack_from("<I", payload, 16)[0]
    return json.loads(payload[-n:])


def page_candidates(page):
    nodes = Counter()
    for q in page["r"]:
        p = q[7]
        nodes.update(zip(p[::2], p[1::2]))
    controls = {(x, z) for k, x, z, *_ in page["p"] if k <= 10 or k == 19}

    def locked(x, z):
        return nodes[x, z] > 1 or any(
            (u, v) in controls for u in {x // 2, (x + 1) // 2} for v in {z // 2, (z + 1) // 2}
        )

    for r in page["r"]:
        if not eligible(r):
            continue
        p = r[7]
        if min(p) < 680 or max(p) > 23320:
            continue
        xy = list(zip(p[::2], p[1::2]))
        if len(set(xy)) != len(xy):
            continue
        path = np.asarray(xy) * 0.05
        d = np.linalg.norm(np.diff(path, axis=0), axis=1)
        L = float(d.sum())
        if L < 69 or min(d) < 0.25:
            continue
        fixed = [i for i, v in enumerate(xy) if i == 0 or i == len(xy) - 1 or locked(*v)]
        yield r, round(L, 2), fixed


def frame(r, fixed):
    path = np.reshape(r[7], (-1, 2)) * 0.05
    d = np.diff(path, axis=0)
    lengths = np.linalg.norm(d, axis=1)
    dist = np.r_[0.0, lengths.cumsum()]
    station = np.arange(0.5, dist[-1], 1.0)
    station = station[(abs(station[:, None] - dist[fixed]) >= 9.0).all(axis=1)]
    i = np.searchsorted(dist, station, side="right") - 1
    u = d[i] / lengths[i, None]
    mid = path[i] + u * (station - dist[i])[:, None]
    return mid, u[:, ::-1] * [1, -1], station


def profiles(rgb, mid, n, r):
    p = np.concatenate([mid, mid])
    a = np.concatenate([n, -n])
    distances = r[2] * 0.005 + np.arange(-12, 13) * 0.3
    query = (p[:, None] + a[:, None] * distances[None, :, None]) / 0.6 + 0.5
    z = query[..., ::-1].transpose(2, 0, 1)
    return np.stack([map_coordinates(ch, z, order=1) for ch in rgb.transpose(2, 0, 1)], axis=-1)


def evaluate(rgb):
    # A kerb must separate steady neutral asphalt from a warmer planted
    # verge. Require a pale, narrow crest and bound each metre's vote.
    red, green, blue = rgb.astype("f4").transpose(2, 0, 1)
    y = 0.243 * red + 0.65 * green + 0.107 * blue
    colour = green - 0.4 * red - 0.6 * blue
    warm = red - blue

    def view(arr, j=0):
        return arr[:, 5 + j : 20 + j]

    def mean(arr, i, j):
        return sum(view(arr, n) for n in range(i, j + 1)) / (j - i + 1)

    road = mean(y, -5, -3)
    light = view(y) - road
    ridge = view(y) - 0.5 * (view(y, -2) + view(y, 2))
    prior = (road > 50) & (road < 171) & (mean(warm, -5, -3) < 6) & (mean(colour, -5, -3) < 7)
    stable = abs(view(y, -5) - view(y, -2)) < 22
    outer = mean(colour, 2, 4)
    verge = (outer > 5) & (mean(warm, 2, 4) > 0) & (mean(y, 2, 4) > 44)
    high = mean(warm, 2, 5) - mean(warm, -5, -3) > 9
    response = (
        np.clip((light - 5) / 23, 0, 1) * 0.54
        + np.clip((ridge - 2) / 14, 0, 1) * 0.32
        + 0.14 * np.clip((outer - 4) / 5, 0, 1)
    )
    valid = prior & stable & verge & high & (light > 7) & (ridge > 3) & (view(y) > 78) & (view(y) < 235)
    return np.where(valid, response, 0.0).astype("f4")


# Fit three of every five three-metre runs. One run confirms, the fifth
# remains unseen until the audit against the final quantized geometry.
def subset(at):
    return (at.astype(int) // 3) % 5


def peaks(rows, minimum):
    if rows.shape[1] < 5:
        return
    q = rows.mean(axis=1)
    j = q.argmax(axis=1)
    h = q.max(axis=1)
    if np.min(h) < minimum or min(j) == 0 or max(j) == 14:
        return
    other = np.max(np.where(abs(np.arange(15) - j[:, None]) >= 3, q, 0), axis=1)
    if (other > 0.71 * h).any():
        return
    a, b, c = q[np.arange(2)[:, None], j[:, None] + [-1, 0, 1]].T
    # The blurred cream ridge in the six-decimetre overview falls
    # slightly outside the seal. Centre its height curve and subtract
    # the pooled 14 cm bias from previously fitted non-default roads.
    delta = (j - 7 + 0.5 * np.clip((c - a) / (2 * b - a - c + 1e-6), -1, 1)) * 0.3 - 0.14
    return np.round(delta, 3)


def fit(at, y, old, length):
    fit = subset(at) < 3
    verify = subset(at) == 3
    # Require two consecutive, disjoint 24 m neighbourhoods for a
    # local realignment. Opposing edges must move in the same direction.
    blocks = {}
    for k in range(0, int(length), 12):
        use = (at >= k) & (at < k + 24) & fit
        if use.sum() < 8:
            continue
        q = peaks(y[:, use], 0.077)
        if q is not None:
            blocks[k] = q
    if len(blocks) < 2:
        return

    def agrees(left, right, pair):
        use = verify & (at >= left) & (at < right)
        if use.sum() < 6:
            return False
        check = peaks(y[:, use], 0.055)
        return check is not None and np.max(abs(check - pair)) <= 0.345

    # A single width must hold from end to end. Do not change an
    # independently measured seal based on one good grass strip.
    q = peaks(y[:, fit], 0.064)
    if q is not None and agrees(0, length, q):
        shift = (q[0] - q[1]) * 0.5
        change = q.sum()
        support = [k for k, x in blocks.items() if max(abs(x - q)) <= 0.445]
        conflict = any(max(abs(x - q)) > 0.60 for x in blocks.values())
        spread = (
            len(support) >= 2
            and support[-1] - support[0] >= 24
            and len(support) * 12 >= length * 0.308
            and max(np.diff([-12, *support, length])) <= 96
        )
        if spread and not conflict and abs(shift) <= 1.06 and (abs(shift) >= 0.345 or abs(change) >= 0.58):
            width = old + (round(change * 20) * 5 if abs(change) >= 0.44 else 0)
            if 545 <= width <= 1210 and abs(width - old) <= (295 if old == 854 else 102):
                return width, [(0, length, shift)] if abs(shift) > 0.24 else []
    spans = []
    for k, a in blocks.items():
        b = blocks.get(k + 24)
        if b is None or max(abs(a - b)) > 0.5:
            continue
        q = 0.5 * (a + b)
        if max(abs(a.sum()), abs(b.sum())) > 0.70 or abs(q.sum()) > 0.45:
            continue
        shift = (q[0] - q[1]) * 0.5
        if not 0.36 <= abs(shift) <= 1.16:
            continue
        start = k
        if agrees(start, start + 48, q):
            spans.append((int(start), int(start + 48), shift))
    if spans:
        return old, spans


def clear_walks(image, r, mid, n, shift, dr):
    # Measured footpaths are checked by the viewer pass. Do not move
    # even an inferred footway from pale concrete into grass.
    for sign, bit in ((1, 256), (-1, 512)):
        use = abs(shift + sign * dr) > 0.32
        if not r[4] & bit or use.sum() < 12:
            continue
        axis = mid[use]
        normal = n[use] * sign
        old = r[2] * 0.005 + 2.23
        change = sign * shift[use, None] + dr

        def concrete(offset):
            p = axis + normal * offset
            coord = (p[:, ::-1] / 0.6 + 0.5).T
            red, green, blue = [
                map_coordinates(ch, coord, order=1).astype(float) for ch in image.transpose(2, 0, 1)
            ]
            return np.mean((green > 108) & (green - 0.55 * red - 0.45 * blue < 8) & (abs(red - blue) < 22))

        if concrete(old) - concrete(old + change) > 0.18:
            return False
    return True


def proposal(page, image, r, length, fixed):
    mid, n, at = frame(r, fixed)
    if len(mid) < 36:
        return
    rgb = profiles(image, mid, n, r)
    replies = evaluate(rgb).reshape(2, len(mid), 15)
    guess = fit(at, replies, r[2], length)
    if not guess:
        return
    width, spans = guess
    result = reshape(page, r, fixed, spans, width)
    if result is None:
        return
    new, edits, seal = result
    lane = shp.LineString(np.reshape(new, (-1, 2)) * 0.05)
    center = shp.get_coordinates(
        shp.line_interpolate_point(lane, shp.line_locate_point(lane, shp.points(mid)))
    )
    offset = ((center - mid) * n).sum(axis=1)
    dr = (width - r[2]) * 0.005
    line = np.concatenate([center + width * 0.005 * n, center - width * 0.005 * n])
    if np.quantile(shp.distance(seal.boundary, shp.points(line)), 0.94) > 0.19:
        return
    if not clear_walks(image, r, mid, n, offset, dr):
        return

    # Keep the reserved fifth separate from all acceptance decisions.
    # Compare the matched region's paired kerb displacements to its
    # final signed seal corrections after easing and quantization.
    regions = abs(offset) + abs(dr) > 0.25
    runs = np.flatnonzero(np.diff(np.r_[False, regions, False]))
    audit = []
    for a, b in runs.reshape(-1, 2):
        use = np.flatnonzero(subset(at[a:b]) == 4) + a
        if len(use) < 6:
            continue
        check = peaks(replies[:, use], 0.05)
        if check is not None:
            d = offset[use].mean()
            audit.append([len(use), *check, np.round(dr + d, 3), np.round(dr - d, 3)])
    digest = stamp([r[1], r[2], r[4], len(r[7]), *r[7]], 2166136261)
    return [r[0], digest, width, new if new != r[7] else 0, edits, audit]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("draft", type=Path)
    args = cli.parse_args()
    started = time.monotonic()
    revisions = {}
    checked = 0
    for i, file in enumerate(sorted((root / "detail").glob("*.js"))):
        page = raw_page(file.stem)
        candidates = list(page_candidates(page))
        if not candidates:
            continue
        image = np.asarray(Image.open(io.BytesIO(unpack(file))).convert("RGB"))
        if image.shape != (2002, 2002, 3):
            raise ValueError(file)
        for r, length, fixed in candidates:
            checked += 1
            row = proposal(page, image, r, length, fixed)
            if row:
                revisions.setdefault(file.stem, []).append(row)
        if i % 100 == 0:
            print(checked, len(revisions), round(time.monotonic() - started, 1), "s", flush=True)
    print(
        "Screened",
        checked,
        "ways, proposed",
        sum(map(len, revisions.values())),
        "on",
        len(revisions),
        "sheets",
    )
    args.draft.write_text(json.dumps(revisions, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
