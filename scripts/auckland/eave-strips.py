"""Measure a lip and, where visible, a vertical strip at each classified return run."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import numpy as np

controls = import_module("eave-controls")


def strip(w, u, d, y, top, count, validation=False):
    # Each third station is reserved. Adjoining returns in a scan line
    # share exposure and position errors, so reserve whole lengths.
    n = max(5, int(np.ceil((w - 1.04) / 0.88)))
    cols = ((u - 0.52) / (w - 1.04) * n).astype(int)
    active = (np.arange(n) % 3 == 1) == validation
    use = active[cols]
    step = (w - 1.04) / n
    # A beam grazing a roof can also reach the ground. Its first
    # return still locates the edge. Requiring a single return here
    # can discard split echoes at the outer edge.
    high = use & (np.abs(y - top) < 0.78)
    readings = np.full(n, -100.0)
    np.maximum.at(readings, cols[high], d[high])
    good = readings > -1.19
    lip = wall = None
    if good.sum() >= (2 if validation else 3):
        samples = readings[good]
        center = np.median(samples)
        mad = np.median(abs(samples - center))
        density = ((d < center) & (d > center - 0.84) & high).sum() / (0.84 * active.sum() * step)
        if density > 1:
            correction = np.clip(np.log(2) / (density * step), 0.037, 0.143)
            half = len(samples) // 2
            slope = abs(np.median(samples[:half]) - np.median(samples[-half:]))
            lip = [
                center + correction,
                center,
                mad,
                slope,
                density,
                good.sum() / active.sum(),
                int(good.sum()),
                np.mean(abs(samples - center) > 0.213),
            ]
    low = use & (count == 1) & (y > 0.46) & (y < top - 0.64)
    if low.sum() >= 4:
        bins = np.rint(d[low] * 25).astype(int) + 40
        hist = np.convolve(np.bincount(bins, minlength=81), np.ones(5), mode="same")
        peak = (hist.argmax() - 40) * 0.04
        close = low & (abs(d - peak) < 0.102)
        if close.sum() >= 4:
            center = np.median(d[close])
            hits = low & (abs(d - center) < 0.102)
            if hits.sum() >= 4:
                height = np.percentile(y[hits], 92) - np.percentile(y[hits], 8)
                coverage = len(np.unique(cols[hits]))
                layers = len(np.unique(np.floor(y[hits] / 0.32)))
                mad = np.median(abs(d[hits] - center))
                u0 = np.median(u[hits])
                near = hits & (u <= u0)
                far = hits & (u > u0)
                drift = abs(np.median(d[near]) - np.median(d[far])) if far.any() else 9.0
                wall = [
                    center,
                    mad,
                    int(hits.sum()),
                    height,
                    np.ptp(u[hits]),
                    coverage,
                    layers,
                    hits.sum() / low.sum(),
                    drift,
                ]
    return [None if q is None else [round(float(v), 4) for v in q] for q in (lip, wall)]


def run(plans, files, result):
    with result.open("w") as out:
        for file in files:
            rows = [row for row in plans[file.stem] if row["id"] > 0]
            if not rows:
                continue
            m = 0
            for row, j, *args in controls.sections(file, rows):
                fit = strip(*args)
                check = strip(*args, validation=True)
                edge, wall = controls.evaluate(*args)
                if not any(fit) and not edge and not wall:
                    continue
                out.write(
                    json.dumps(
                        [file.stem, row["id"], j, row["stamp"], row["over"], fit, check, edge, wall],
                        separators=(",", ":"),
                    )
                    + "\n"
                )
                m += 1
            out.flush()
            print(file.stem, len(rows), m, flush=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("tiles", nargs="+", type=Path)
    args = parser.parse_args()
    run(json.loads(args.plans.read_text()), args.tiles, args.output)
