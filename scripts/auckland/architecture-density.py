"""Rank unopened 15 cm image blocks by the roof planes that could be resolved."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import json
import math

import numpy as np

overview = import_module("architecture-overview")
survey = overview.survey


def feasible():
    # The spectrum of a visible tile row should be measurable on this plane
    # given the 15 cm overview pixels. Average over a broad range of candidate
    # repeats without assuming a specific roof type or observed frequency.
    k, s, mm = np.mgrid[:181, :86, 275:410:5]
    angle = k * np.pi / 720
    slope = s * 0.01
    mag = 150 * np.hypot(1, slope) / mm
    x = np.rint(np.cos(angle) * mag * 48) / 48
    z = np.rint(np.sin(angle) * mag * 48) / 48
    length = np.hypot(x, z)
    valid = (x < 0.47) & (z < 0.47) & (slope > 0.185)
    valid &= 150 * np.hypot(1, slope) / length < 410
    p = np.zeros((int(valid.sum()), 22))
    p[:, 20] = x[valid] * 0.5
    p[:, 21] = z[valid] * 0.5
    p[:, 11] = length[valid] * 0.5
    p[:, 5] = slope[valid]
    valid[valid] &= ~overview.replicas(p).any(1)
    return valid.mean(2)


def rank(plans):
    first = json.loads(overview.MANIFEST.read_bytes())
    seen = {(key, k) for key, items in first.items() for k in items}
    weights = feasible()
    blocks = defaultdict(lambda: [0, 0, 0])
    for page, items in map(json.loads, plans.open()):
        ox, oz = [int(v) * 1200 for v in page.split("_")]
        for row in items:
            ring, pitch = row[1], row[8]
            if not pitch:
                continue
            u, v = ring[::2], ring[1::2]
            left, right, top, bottom = min(u), max(u), min(v), max(v)
            x, z = ox + 0.05 * (left + right), oz + 0.05 * (top + bottom)
            a, b = (right - left) * 0.1, (bottom - top) * 0.1
            if min(a, b) < 6 or max(a, b) > 62 or a * b < 85:
                continue
            key, x0, z0 = survey.tile(x, z)
            ix = int((x - x0) / 76.8)
            iz = int((z - z0) / 76.8)
            chip = (key, iz * 7 + ix)
            if chip in seen:
                continue
            f = blocks[chip]
            f[0] += 1
            theta = abs(pitch[0]) % 360
            angle = min(theta, 360 - theta)
            possible = max(weights[angle, min(85, abs(k))] for k in pitch[1::5])
            if not possible:
                continue
            # A full roof interior is preferable to one clipped by the edge.
            distance = min(
                x - x0 - ix * 76.8,
                z - z0 - iz * 76.8,
                x0 + min((ix + 1) * 76.8, 480) - x,
                z0 + min((iz + 1) * 76.8, 720) - z,
            )
            value = (0.06 + possible) * min(1, 0.42 + distance / 14) * min(1, a * b / 160)
            f[1] += 1
            f[2] += round(1000 * value)
    ranked = []
    for (key, k), (sites, count, score) in blocks.items():
        if count:
            x, z = overview.centre(key, k)
            page = (int((x + 38.4) // 1200), int((z + 38.4) // 1200))
            ranked.append((key, k, score, count, sites, page))
    ranked.sort(key=lambda q: (-q[2], -q[3], q[0], q[1]))
    used = set()
    regions = set()
    choice = []
    # Reserve broad coverage first, with at least one informative block
    # in populated sheets. Let the denser areas fill the remaining budget.
    for key, k, score, count, sites, page in ranked:
        region = page[0] // 4, (page[1] + 22) // 6
        spread = region not in regions or page not in used and (count >= 2 or sites >= 4)
        if spread:
            used.add(page)
        regions.add(region)
        if spread or len(choice) < 12500:
            choice.append((key, k, score, count, sites, spread))
    print(len(choice), "blocks", sum(q[5] for q in choice), "spread", len(regions), "survey regions")
    print("potential", sum(q[3] for q in choice), "sites", sum(q[4] for q in choice))
    return choice


def select(ranked, source, limit):
    ordered = []
    for key, k, score, count, sites, spread in ranked:
        offset, n = source.layout(key)[k]
        # Penalise only unusually expensive blocks. Prioritize resolvable
        # planes, not smooth images that compress to a small byte count.
        value = score / math.sqrt(max(55000, n))
        ordered.append((not spread, -value, key, k, offset, n, count, sites))
    total = 0
    out = defaultdict(list)
    parts = []
    used = Counter()
    for _, _, name, k, off, n, count, sites in sorted(ordered):
        if total + n > limit:
            continue
        total += n
        out[name].append(k)
        parts.append((name, off, n))
        used["potential"] += count
        used["sites"] += sites
    print("selected", len(parts), "blocks on", len(out), "images,", total, "bytes", used)
    return {key: sorted(out[key]) for key in sorted(out)}, sorted(parts)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="*", type=Path)
    parser.add_argument("--limit", type=int)
    parser.add_argument("--ranges", type=Path)
    opts = parser.parse_args()
    ranked = rank(opts.plans)
    unique = sorted(set(q[0] for q in ranked))
    print(len(unique), "TIFF headers")
    if opts.limit:
        selected, parts = select(ranked, overview.Source(opts.sources), opts.limit)
        opts.out.write_text(
            "{\n"
            + ",\n".join(
                '  "' + k + '": ' + json.dumps(v, separators=(",", ":")) for k, v in selected.items()
            )
            + "\n}\n"
        )
        if opts.ranges:
            opts.ranges.write_text(json.dumps(parts) + "\n")
    else:
        opts.out.write_text(json.dumps([(k, 0, 16384) for k in unique]) + "\n")
