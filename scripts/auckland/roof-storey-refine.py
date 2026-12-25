"""Additional stepped dwelling registrations from surface cells and first returns."""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np

plan = import_module("roof-storey")
dense = import_module("roof-compound-check")


def sheets(tiles):
    # Keep only complete buildings. The classification near a laser tile
    # boundary need not agree with that on the neighbouring swath.
    areas = {}
    for path in tiles:
        with dense.laspy.open(path, laz_backend=dense.laspy.LazBackend.Lazrs) as stream:
            x0, y0, _ = stream.header.mins
            x1, y1, _ = stream.header.maxs
        lo = np.array([x0 - 1756000, 5919600 - y1])
        hi = np.array([x1 - 1756000, 5919600 - y0])
        for i in range(int(lo[0] // 1200), int(hi[0] // 1200) + 1):
            for j in range(int(lo[1] // 1200), int(hi[1] // 1200) + 1):
                areas.setdefault(f"{i}_{j}", []).append((lo, hi))
    return areas


def run(base, stacks, fits, cells, las):
    areas = sheets(las)
    records = []
    stats = Counter()
    counts = Counter()
    selected = {}

    def check(row, site, xyz, _):
        key, raw = site
        counts["dense candidates"] += 1
        result = plan.trial(row, raw, stats, laser=xyz)
        if result:
            return key, row, raw, result + ["first"]

    for source in [stacks, base]:
        with gzip.open(source, "rt") as src:
            for key, row, raw in map(json.loads, src):
                # Keep the original simple DSM choice if it worked.
                # Non-stack homes already went through that first survey.
                fit = plan.trial(row, raw, stats) if source == stacks else None
                label = "stack"
                if not fit:
                    fit = plan.trial(row, raw, stats, corner=True)
                    label = "notch"
                if fit:
                    selected[row[0]] = (key, row, raw, fit)
                    counts[label] += 1
                elif key in areas:
                    origin = np.array(key.split("_"), int) * 1200
                    ring = np.reshape(row[1], (-1, 2)) * 0.1 + origin
                    a, b = ring.min(0), ring.max(0)
                    if any((lo <= a).all() and (hi >= b).all() for lo, hi in areas[key]):
                        records.append((a, b, origin, row, (key, raw)))
                counts["rows"] += 1
                if not counts["rows"] % 10000:
                    print(counts, flush=True)

    for tile in sorted(las):
        for fid, result in dense.scan(tile, records, check, first=True):
            assert fid not in selected
            selected[fid] = result
            counts["first"] += 1
        print(tile.stem, counts, flush=True)

    with gzip.open(cells, "wt") as data, fits.open("w") as out:
        for key, row, raw, fit in selected.values():
            print(json.dumps([key, row, raw], separators=(",", ":")), file=data)
            print(json.dumps([key, fit], separators=(",", ":")), file=out)
    print(counts)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ["base", "stacks", "fits", "cells"]:
        p.add_argument(name, type=Path)
    p.add_argument("las", type=Path, nargs="+")
    run(**vars(p.parse_args()))
