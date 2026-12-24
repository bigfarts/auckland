"""Register photographed crossings of residential parcel boundaries."""

from argparse import ArgumentParser
from collections import defaultdict, Counter
import base64
import json
from pathlib import Path
import struct

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window

from sample import extents

TARGET = Path("src/auckland/streetscape-gate-data.js")
OBSERVED = Path(__file__).with_name("gate-observations.json")


def image(i, j):
    raw = Path("Auckland-data/detail/%d_%d.js" % (i, j)).read_bytes().split(b'"')[3]
    return cv2.imdecode(np.frombuffer(base64.b64decode(raw), "u1"), cv2.IMREAD_COLOR)


def sample(i, j, group):
    rows = [item[0] for item in group]
    img = image(i, j)
    front = np.array([q[2:7] for q in rows])
    a = front[:, :2] - np.array([i, j]) * 1200
    e = front[:, 2:4] - front[:, :2]
    span = np.linalg.norm(e, axis=1)
    axis = e / span[:, None]
    normal = axis[:, ::-1] * np.stack([-front[:, 4], front[:, 4]], axis=1)
    n = np.ceil(span / 0.354).astype("i4")
    st = n.cumsum() - n
    idx = np.repeat(np.arange(len(n)), n)
    along = (np.arange(len(idx)) - st[idx] + 0.5) * (span / n)[idx]
    pts = a[idx] + axis[idx] * along[:, None]
    uv = pts[:, None] + normal[idx, None] * (np.arange(-5, 13) * 0.33)[:, None]
    raw = np.vstack(
        [
            cv2.remap(img, (chunk / 0.6 + 0.5).astype("f"), None, cv2.INTER_LINEAR)
            for chunk in np.array_split(uv, 1 + len(uv) // 30000)
        ]
    )
    return [
        (q, plants, float(l), raw[left : left + size])
        for (q, plants), l, left, size in zip(group, span, st, n)
    ]


def walk_width(v, i, length):
    # Reject broad vehicle approaches and off-colour or faint strips.
    b, g, r = v.astype("f").transpose(2, 0, 1)
    y = 0.60 * g + 0.30 * r + 0.10 * b
    leaf = 2 * g - r - b
    light = y[:, 7:13].mean(axis=1)
    left = light[max(0, i - 5) : i - 2].mean()
    right = light[i + 3 : i + 6].mean()
    high = light[i]
    threshold = (max(left, right) + high) * 0.5
    width = np.sum(light[i - 3 : i + 4] > threshold) * length / len(v)
    green = min(np.median(leaf[i - 3, 7:13]), np.median(leaf[i + 3, 7:13]))
    pigment = leaf[i, 7:13].mean()
    return (
        0.85 < width < 1.48
        and high >= 134
        and y[i, 5] >= 94
        and y[i, 6] >= 99
        and abs(green - pigment) < 7.75
    )


def detect(group):
    # One narrow longitudinal stripe near the inferred entrance. Compare
    # a station against *both* flanks. These samples are correlated because
    # they share 60 cm pixels, and cannot verify a gate by themselves.
    obs = []
    support = []
    for q, plants, l, v in group:
        _, _, ax, az, bx, bz, side, a, h, c, d, *drive = q
        u = a + (c - a) * h / (h - d)
        n = len(v)
        spacing = l / n
        left = max(3, round((max(a - min(3.5, 0.68 * h), u - 3.74)) / spacing))
        right = min(n - 3, round(min(a + min(3.5, 0.68 * h), u + 3.74) / spacing))
        if right <= left:
            continue
        stations = []
        for i in range(left, right):
            t = (i + 0.5) * spacing
            if drive:
                x, y, z, w, r = drive
                near = x + (z - x) * y / max(0.2, y - w)
                if abs(near - t) < r + 1.09:
                    continue
            covered = bool(plants and any(start + 0.546 < t < end - 0.546 for start, end in plants))
            stations.append((i, t, covered))
        if not stations:
            continue
        obs.append((q, l, u, stations, v))
        j = np.array([e[0] for e in stations])
        support.append(
            (
                v[j],
                v[j - 1],
                v[j + 1],
                v[j - 3],
                v[j + 3],
                v[np.maximum(0, j - 4)],
                v[np.minimum(n - 1, j + 4)],
            )
        )
    if not obs:
        return
    v = np.concatenate(support, axis=1).astype("f")
    b, g, r = v.transpose(3, 0, 1, 2)
    light = 0.60 * g + 0.30 * r + 0.10 * b
    leaf = 2 * g - r - b
    y, u, w, L, R, L2, R2 = light
    c = 0.68 * y + 0.16 * (u + w)
    lo = (L + L2) * 0.5
    hi = (R + R2) * 0.5
    a = c - lo
    d = c - hi
    sym = np.abs(lo - hi)
    bright = np.minimum(a, d)
    dark = np.minimum(-a, -d)

    def avg(x, l, r):
        return x[:, l:r].mean(axis=1)

    mask = np.array([e[2] for row in obs for e in row[3]])
    side = np.minimum(avg(leaf[3], 4, 10), avg(leaf[4], 4, 10))
    garden = np.minimum(avg(leaf[3], 7, 15), avg(leaf[4], 7, 15))
    # Bright paving extending into a garden, or a compact light or dark
    # break through a confirmed hedge. Suppress another peak nearby.
    lawn = (avg(c, 7, 15) > 94) & (garden > 15) & (avg(bright, 7, 15) > 21) & (avg(sym, 7, 15) < 28)
    lawn &= (avg(bright, 6, 9) > 12) & (avg(bright, 11, 15) > 13) & ((bright[:, 6:15] > 12).sum(1) >= 7)
    contrast = np.maximum(bright, dark)
    ledge = (avg(bright, 5, 9) > 18) | (avg(dark, 5, 9) > 18)
    ledge &= (avg(sym, 5, 9) < 17) & (avg(sym, 2, 5) < 23) & (avg(contrast, 5, 8) > 19) & (side >= 12)
    ledge &= ((bright[:, 5:9] > 14).sum(1) >= 3) | ((dark[:, 5:9] > 14).sum(1) >= 3)
    score = np.maximum(
        np.where(lawn, avg(bright, 7, 15) - 0.21 * avg(sym, 7, 15), 0),
        np.where(mask & ledge, avg(contrast, 5, 9) - 0.28 * avg(sym, 5, 9), 0),
    )
    seq = 0
    for q, l, old, stations, pixels in obs:
        values = score[seq : seq + len(stations)]
        best = values.argmax()
        peak = values[best]
        center = stations[best][1]
        location = seq + best
        seq += len(stations)
        if peak < 18:
            continue
        if any(
            abs(t - center) > 1.29 and values[i] > peak * 0.43 for i, (_, t, _) in enumerate(stations)
        ):
            continue
        if sum(values > peak * 0.5) > 4:
            continue
        if abs(old - center) < 0.47:
            continue
        typ = "lawn" if lawn[location] else "light" if bright[location, 6] > 0 else "shade"
        if typ == "lawn" and (
            round(float(peak), 1) < 27 or not walk_width(pixels, stations[best][0], l)
        ):
            continue
        yield [q, l, old, center, typ, round(float(peak), 1)]


def patches(rows, root):
    manifest = json.loads(Path(__file__).with_name("street-surveys.json").read_text())
    bounds = {}
    for name in manifest:
        x, z, w, h = extents(name)
        for i in range(x // 1200, (x + w) // 1200):
            for j in range(z // 1200, (z + h) // 1200):
                bounds[i, j] = (x, z, w, h, name)
    cells = defaultdict(list)
    for row in rows:
        q, l, old, t, kind, score = row
        ax, az, bx, bz = q[2:6]
        x, z = ax + (bx - ax) * t / l, az + (bz - az) * t / l
        key = int(x // 1200), int(z // 1200)
        if key in bounds:
            cells[bounds[key][-1]].append((row, *bounds[key][:-1]))
    for name, candidates in cells.items():
        with rasterio.open(root / "dem" / (name + ".tiff")) as dem, rasterio.open(
            root / "dsm" / (name + ".tiff")
        ) as dsm:
            for row, x, z, w, h in candidates:
                q, l, old, t, kind, score = row
                _, _, ax, az, bx, bz, side = q[:7]
                tx, tz = (bx - ax) / l, (bz - az) / l
                T = t + np.arange(-4, 5)[:, None] * 0.413
                D = np.arange(-4, 13)[None] * 0.413 * side
                X = (ax + tx * T - tz * D - x).astype("i")
                Z = (az + tz * T + tx * D - z).astype("i")
                if X.min() < 0 or Z.min() < 0 or X.max() >= w or Z.max() >= h:
                    continue
                window = Window(X.min(), Z.min(), X.max() - X.min() + 1, Z.max() - Z.min() + 1)
                upper = dsm.read(1, window=window)
                lower = dem.read(1, window=window)
                if not ((upper > -9998) & (lower > -9998)).all():
                    continue
                grid = np.rint((upper - lower) * 100).clip(-50, 1000).astype("i2")
                yield row, grid[Z - Z.min(), X - X.min()]


def supported(kind, h):
    # A ground-level walk should remain low on the house side. A hedge
    # gate can keep a continuous, raised top right across its opening.
    if kind != "lawn":
        return True
    walk = h[3:6, 7:12]
    return (
        np.median(walk) < 15
        and (walk < 36).mean() > 0.72
        and np.max(h[:, 4:9]) < 421
        and np.median(h[4, 7:12]) < 20
        and np.max(h[4, :2]) < 300
    )


def signature(q):
    value = 2166136261
    for v in [q[0], q[1], *(round(t * 20) for t in q[2:6])]:
        value = ((value ^ v) * 16777619) & 0xFFFFFFFF
    return value


def point(q, length, t):
    a, b, x, z = q[2:6]
    return round(a + (x - a) * t / length, 2), round(b + (z - b) * t / length, 2)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("survey", type=Path)
    parser.add_argument("--output", type=Path, default=TARGET)
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--proposals", type=Path, help="Optional full review list, including unverified candidates"
    )
    args = parser.parse_args()
    cv2.setNumThreads(1)
    approved = {}
    for tile, x, z in json.loads(OBSERVED.read_text()):
        a, b, w, h = extents(tile)
        if not (a <= x < a + w and b <= z < b + h) or (x, z) in approved:
            raise ValueError((tile, x, z))
        approved[x, z] = tile
    sigs = Counter()
    candidates = []
    with args.frames.open() as stream:
        for line in stream:
            i, j, rows = json.loads(line)
            sigs.update(signature(q) for q, _ in rows)
            candidates.extend(detect(sample(i, j, rows)))
    matched = set()
    pages = {}
    counts = Counter()
    proposals = []
    for row, h in patches(candidates, args.survey):
        q, length, old, t, kind, score = row
        if not supported(kind, h):
            continue
        xy = point(q, length, t)
        proposals.append([*xy, kind, score, q[0], round(old, 3)])
        if xy not in approved:
            continue
        stamp = signature(q)
        if xy in matched or sigs[stamp] != 1:
            raise ValueError("Ambiguous gate")
        matched.add(xy)
        pages[stamp] = round(t * 8)
        counts[kind] += 1
    if args.proposals:
        args.proposals.write_text(json.dumps(sorted(proposals)) + "\n")
    if set(approved) != matched:
        raise ValueError(("Unregistered gates", set(approved) - matched))
    raw = b"".join(struct.pack("<IB", stamp, n) for stamp, n in sorted(pages.items()))
    text = (
        '// Generated by scripts/auckland/frontage_gates.py\nexport default "'
        + base64.b64encode(raw).decode()
        + '"\n'
    )
    print(sum(sigs.values()), "frames", len(proposals), "proposals", dict(counts), len(text), "bytes")
    if args.check:
        if text != args.output.read_text():
            raise ValueError("Changed gate survey")
    else:
        args.output.write_text(text)


if __name__ == "__main__":
    main()
