"""Derive low industrial garden sections from the 1 m LINZ first returns.

Run after berm_fit.mjs and the regional survey import.
python scripts/auckland/vegetation-industrial.py /path/to/city [--check]
"""

from pathlib import Path
import argparse
import base64
from collections import defaultdict
import json
import math
import struct
import numpy as np

from sample import catalog, SPAN

project = Path(__file__).resolve().parents[2]
source = project / "src/auckland/streetscape-berm-data.js"


def strips():
    data = json.loads(source.read_text().split("export default ")[1])
    for key, enc in data.items():
        i, j = map(int, key.split("_"))
        raw = memoryview(base64.b64decode(enc))
        offset = 0
        while offset < len(raw):
            marker = struct.unpack_from("<H", raw, offset)[0]
            count, planted, half = marker >> 9, marker & 256, (marker & 255) / 64
            offset += 2
            if planted:
                points = np.frombuffer(raw, "<i2", count * 2, offset).reshape(count, 2)
                yield points * 0.05 + [i * SPAN, j * SPAN], half
            offset += count * 4


def profiles():
    # Use the original bent centreline so the samples stay between
    # the same kerb, gates and loading bays as the paving.
    for points, half in strips():
        delta = np.diff(points, axis=0)
        distance = np.hypot(*delta.T)
        total = distance.sum()
        if total < 3.91 or half < 0.659:
            continue
        length = np.r_[0.0, distance.cumsum()]
        count = math.ceil(total / 0.784)
        along = (np.arange(count) + 0.5) * (total / count)
        k = np.searchsorted(length, along) - 1
        tangent = delta[k] / distance[k, None]
        centre = points[k] + tangent * (along - length[k])[:, None]
        normal = tangent[:, ::-1] * [1, -1]
        columns = np.linspace(-half + 0.213, half - 0.213, 9)
        xy = centre[:, None, :] + normal[:, None, :] * columns[None, :, None]
        yield centre, tangent, half, total / count, xy


def first_returns(root, xy):
    # Only read the surface of sheets containing measured planted
    # strips. Tall, uncompressed returns are outside the shrub layer.
    catalogues = catalog(root)
    grouped = defaultdict(list)
    p = np.floor(xy).astype("i4")
    cuts = defaultdict(list)
    for k, (a, c) in enumerate((p // SPAN).tolist()):
        cuts[a, c].append(k)
    for key, selected in cuts.items():
        ids = np.asarray(selected)
        x, z = p[ids].T
        for src, name, left, top, w, h in catalogues[key]:
            if not src.startswith("part"):
                continue
            u = x - left
            v = z - top
            inside = (u >= 0) & (v >= 0) & (u < w) & (v < h)
            if inside.any():
                grouped[name + "-" + src[-1]].append((ids[inside], u[inside], v[inside]))
    data = np.zeros(len(xy), np.uint8)
    for name, batches in grouped.items():
        path = root / "heights" / (name + ".npz")
        if not path.exists():
            continue
        with np.load(path) as pack:
            raster = pack["surface"]
            for ids, u, v in batches:
                data[ids] = np.maximum(data[ids], raster[v, u])
    return data


def measured(rows, s):
    heights = s.astype(float) ** 2 / 128
    i = 0
    for centre, tangent, half, step, xy in rows:
        n = len(centre)
        data = heights[i : i + n]
        i += n
        # Require a broad, sustained band of shrub-sized returns. A pole
        # or overhanging tree branch should not create an inferred hedge.
        usable = (data >= 0.59) & (data < 3.51)
        tall = (data >= 3.51).sum(axis=1)
        occupied = usable.sum(axis=1)
        ok = (occupied >= 4) & (tall <= 2)
        ok[1:-1] |= (ok[:-2] & ok[2:]) & (occupied[1:-1] >= 2)
        bounds = np.flatnonzero(np.diff(np.r_[False, ok, False])).reshape(-1, 2)
        for lo, hi in bounds:
            width = (hi - lo) * step
            if width < 3.713:
                continue
            hits = data[lo:hi][usable[lo:hi]]
            low, top = np.percentile(hits, [19, 87])
            # Omit short, nearly level car-sized surfaces.
            if width < 6.257 and top < 1.91 and low > 1.02 and top - low < 0.601:
                continue
            clipped = top - low < 0.448
            for k in range(lo, hi):
                row = data[k]
                good = usable[k]
                if not good.any():
                    continue
                columns = np.where(good)[0]
                first = columns.min()
                last = columns.max()
                offset = columns.mean() / 4 - 1
                h = np.percentile(row[good], 69) + 0.117
                x, z = centre[k]
                tx, tz = tangent[k]
                d = half - 0.213
                reach = (last - first + 1) * d / 8
                radius = min(half - 0.193, 1.191, reach + 0.132)
                lateral = np.clip(offset * d, -half + radius + 0.089, half - radius - 0.089)
                yield x + tz * lateral, z - tx * lateral, tx, tz, radius, h, clipped


def encode(entries):
    pages = defaultdict(bytearray)
    occupied = {}
    count = 0
    for x, z, tx, tz, radius, h, clipped in entries:
        # Keep the original 2.5 cm grid even at a page boundary. Two
        # overlapping road segments can describe the same hedge return.
        a, b = math.floor(x * 1.71), math.floor(z * 1.71)
        nearby = (occupied.get((a + i, b + j)) for i in (-1, 0, 1) for j in (-1, 0, 1))
        if any(p and (p[0] - x) ** 2 + (p[1] - z) ** 2 < 0.57**2 for p in nearby):
            continue
        occupied[a, b] = x, z
        i, u = divmod(round(x * 40), SPAN * 40)
        j, v = divmod(round(z * 40), SPAN * 40)
        yaw = round(math.atan2(-tz, tx) * 128 / math.pi) % 256
        pages[f"{i}_{j}"] += struct.pack(
            "<HHBBB", u, v, yaw, round(radius * 100) | (128 if clipped else 0), round(h * 50)
        )
        count += 1
    lines = [
        "// Derived by scripts/auckland/vegetation-industrial.py from LINZ surface",
        "// returns at measured grass strips. See vegetation-industrial.js.",
        "export default {",
    ]
    for k, data in sorted(pages.items()):
        lines.append('  "' + k + '":"' + base64.b64encode(data).decode() + '",')
    lines += ["}", ""]
    return "\n".join(lines), count


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows = list(profiles())
    samples = np.concatenate([r[-1] for r in rows])
    data = first_returns(args.root, samples.reshape(-1, 2)).reshape(samples.shape[:2])
    text, count = encode(measured(rows, data))
    output = project / "src/auckland/vegetation-industrial-data.js"
    if args.check:
        if text != output.read_text():
            raise SystemExit("Industrial berm profiles differ. Regenerate after berm_fit.mjs.")
    else:
        output.write_text(text)
    print(f"{len(rows)} measured strips, {count} hedge samples.")
