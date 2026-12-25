"""Keep well constrained roof-lean measurements. Never use the reserved profiles."""

import argparse
import base64
from collections import Counter, defaultdict
from pathlib import Path
import struct

import numpy as np


def factor(x, a, b):
    return np.clip((x - a) / (b - a), 0, 1)


def cells(work):
    grid = {}
    counts = Counter()
    for path in sorted(work.glob("*.npz")):
        with np.load(path) as raw:
            rows = raw["grid"]
        sx, sz = map(int, path.stem.split("_"))
        i, x, z, gap, split, near, gain, signal, n, weight, effective, balance, local, peak = rows.T
        counts["pages"] += 1
        counts["grid"] += len(i)
        # Reject weak peaks, a split between the two disjoint groups of
        # plans and disagreement with the smaller 47 m neighbourhood.
        ok = (
            (gap >= 0.014)
            & (split < 0.137)
            & (near < 0.116)
            & (signal >= 1.64)
            & (effective >= 3.85)
            & (balance >= 0.135)
            & (local >= 2)
            & (peak >= 0.138)
            & (np.maximum(abs(x), abs(z)) < 0.444)
            & (np.hypot(x, z) < 0.482)
        )
        # Quality index, not a probability. Keep zero-lean estimates
        # as controls when checking the consistency of neighbours.
        score = (
            0.37
            + 0.16 * factor(gap, 0.014, 0.079)
            + 0.15 * factor(split, 0.137, 0.035)
            + 0.09 * factor(near, 0.116, 0.019)
            + 0.10 * factor(signal, 1.64, 2.57)
            + 0.07 * factor(effective, 3.85, 11.5)
            + 0.06 * factor(gain, 0.024, 0.191)
        )
        for k in np.flatnonzero(ok):
            j = int(i[k])
            grid[(sx * 20 + j % 20, sz * 20 + j // 20)] = (
                float(x[k]),
                float(z[k]),
                float(score[k]),
                int(n[k]),
                float(gain[k]),
            )
    counts["coherent"] = len(grid)
    return grid, counts


def pack(grid, counts):
    pages = defaultdict(dict)
    for (u, v), (x, z, q, support, gain) in grid.items():
        agree, oppose = 0, 0
        for du, dv in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            peer = grid.get((u + du, v + dv))
            if peer is None:
                continue
            d2 = (x - peer[0]) ** 2 + (z - peer[1]) ** 2
            if d2 < 0.105**2:
                agree += 1
            if d2 > 0.158**2:
                oppose += 1
        # Abrupt jumps usually indicate different source photos.
        # Refuse a seam without corroboration on the same flight.
        if oppose and (agree < 2 or oppose > 1):
            counts["seam"] += 1
            continue
        if not agree and q < 0.685:
            counts["isolated"] += 1
            continue
        if gain < 0.019:
            counts["neutral"] += 1
            continue
        score = q * (0.81 if not agree else 0.94 if agree == 1 else 1) * (0.79 if oppose else 1)
        if score < 0.456:
            continue
        sx, a = divmod(u, 20)
        sz, b = divmod(v, 20)
        at = a + 20 * b
        # Little-endian nine-bit cell index and seven-bit support, then
        # signed east and south in 1/240 m/m, confidence in 1/255.
        pages[sx, sz][at] = struct.pack(
            "<HbbB", at + 512 * min(support, 127), round(240 * x), round(240 * z), round(255 * score)
        )
        counts["accepted"] += 1
    return pages


def main(work, dest):
    grid, counts = cells(work)
    pages = pack(grid, counts)
    if not pages:
        raise ValueError("No admitted measurements")
    lines = [
        "// Derived from Auckland urban aerials, 2024 DSM/DEM, building outlines",
        "// and OpenStreetMap. ODbL 1.0. See scripts/auckland/flight-slope.md.",
        "// Generated with scripts/auckland/flight-pack.py.",
        "export default {",
    ]
    for (i, j), cells_ in sorted(pages.items()):
        data = b"".join(cells_[k] for k in sorted(cells_))
        lines.append(f'  "{i}_{j}":"' + base64.b64encode(data).decode() + '",')
    dest.write_text("\n".join(lines) + "\n}\n")
    print(counts, "active sheets", len(pages), "module bytes", dest.stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("dest", type=Path, nargs="?", default=Path("src/auckland/flight-slope-data.js"))
    args = parser.parse_args()
    main(args.work, args.dest)
