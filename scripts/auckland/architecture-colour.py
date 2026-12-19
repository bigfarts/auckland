"""Find stable colours in ordinary residential roof interiors.

Run from the repository root using the local ortho60 cache. Coordinates
are local NZTM metres. The 2024–25 urban aerial photographs from Auckland
Council via LINZ and NZ Building Outlines are licensed CC BY 4.0.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

survey = import_module("architecture-appearance")


def targets(directory, key):
    x, z = (int(k) * 1200 for k in key.split("_"))
    order = []
    for r in survey.rows(directory, key).values():
        if r[0] <= 0 or r[6] not in (1, 2) or not r[5] or len(r[1]) < 6:
            continue
        if any(len(r) > i and r[i] for i in (10, 11, 13, 14)):
            continue
        red, green, blue = survey.split(r[5])
        if green > 1.122 * red and green > 1.224 * blue:
            continue
        xs, zs = r[1][::2], r[1][1::2]
        w, d = max(xs) - min(xs), max(zs) - min(zs)
        # Keep compact buildings with a useful area after erosion.
        if min(w, d) < 70 or w * d < 7200 or w * w + d * d > 670 * 670:
            continue
        left, top = x + min(xs) * 0.1, z + min(zs) * 0.1
        order.append((int((left + 0.05 * w) // 480), int((top + 0.05 * d + 26400) // 720), r))
    for _, _, r in sorted(order):
        yield r


def collect(root, directory, out):
    counts = Counter()
    for path in sorted(directory.glob("*.js")):
        if not (directory.parent / "outlook" / path.name).exists():
            continue
        key = path.stem
        for r in targets(directory, key):
            counts["tested"] += 1
            p = survey.shape(key, r)
            sample = survey.roof_sample(root, p)
            if not sample:
                continue
            rgb, fraction, spread, n = sample
            change = max(abs(u - v) for u, v in zip(rgb, survey.split(r[5])))
            # The existing measured appearance tolerances reject large
            # disagreements, small changes and mixed surface palettes.
            if change < 12 or change > 42 or fraction < 0.73 or spread >= 68:
                continue
            counts["colour"] += 1
            if not survey.core_agrees(root, p, rgb):
                continue
            counts["confirmed"] += 1
            row = [key, r[:9], rgb, round(fraction, 4), round(spread, 2), n, change]
            out.write(json.dumps(row, separators=(",", ":")) + "\n")
    return counts


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("cache", type=Path)
    cli.add_argument("measurements", type=Path)
    args = cli.parse_args()
    if not (args.cache / "ortho60").is_dir():
        cli.error("Expected the ortho60 survey cache")
    with args.measurements.open("w") as out:
        print(collect(args.cache, Path("Auckland-data/sheets"), out))
