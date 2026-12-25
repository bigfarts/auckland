"""Estimate maximum-sampled roof profiles on unclaimed Auckland plans.

Reads the paired 2024 surface and terrain grids. No point returns or
reporting groups are used in fitting the roof or selecting a neighbourhood.
"""

from argparse import ArgumentParser
from collections import Counter, defaultdict
import ctypes as C
import gzip
from importlib import import_module
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import rasterio

fit = import_module("roof-connected")


def frequency(tmp):
    output = Path(tmp) / "fraction.so"
    source = Path(__file__).with_suffix(".cpp")
    subprocess.run(
        ["c++", "-std=c++17", "-O3", "-fPIC", "-shared", source, "-o", output], check=True
    )
    f = C.CDLL(str(output)).evenFraction
    f.argtypes = [C.c_void_p, C.c_void_p, C.c_void_p, C.c_int, C.c_double]
    f.restype = C.c_double
    return f


def supported(rows):
    if len(rows) < 22:
        return False
    values = list(rows.values())
    return np.mean(values) > 0.66 and np.quantile(values, 0.25) > 0.40


def location(key, path):
    tile = np.array(key.split("_"), dtype=int) * 1200
    corners = tile + path.reshape(-1, 2) * 0.1
    lo, hi = corners.min(0), corners.max(0)
    step = np.array([480, 720])
    origin = np.array([0, 240])
    center = tuple(np.floor_divide((lo + hi) * 0.5 - origin, step).astype(int).tolist())
    start = np.array(center) * step + origin
    return center, bool((lo >= start).all() and (hi < start + step).all())


def grids(a, b):
    src, w = a
    with rasterio.open(src) as f:
        grid = f.read(1, window=w, out_dtype="float32")
    with rasterio.open(b / src.name) as f:
        terrain = f.read(1, window=w, out_dtype="float32")
    assert grid.shape == terrain.shape == (1200, 1200)
    assert grid.flags.c_contiguous and terrain.flags.c_contiguous
    return grid, terrain


def classify(plans, pages, dem, measure):
    zones = defaultdict(dict)
    inside = set()
    with gzip.open(plans, "rt") as f:
        for key, rows in map(json.loads, f):
            if key not in pages:
                continue
            g, t = grids(pages[key], dem)
            for q in rows:
                fid, path, base, _, _, kind = q[:6]
                if kind > 2:
                    continue
                p = np.array(path, dtype="i4")
                fraction = measure(
                    g.ctypes.data, t.ctypes.data, p.ctypes.data, len(p) // 2, base * 0.1
                )
                if fraction < 0:
                    continue
                zone, complete = location(key, p)
                zones[zone][fid] = fraction
                if complete:
                    inside.add(fid)
    high = {k: v for k, v in zones.items() if supported(v)}
    allowed = inside.intersection(fid for rows in high.values() for fid in rows)
    print(
        "analysed", len(zones), "supported", len(high), "interior plans", len(allowed), flush=True
    )
    return allowed, high


def run(plans, dsm, dem, out, source):
    pages = fit.catalogue(dsm)
    counts = Counter()
    with TemporaryDirectory() as tmp:
        allowed, high = classify(plans, pages, dem, frequency(tmp))
        source.write_text(json.dumps([[list(key), values] for key, values in high.items()]))
        solve = fit.compile_solver(tmp)
        with gzip.open(plans, "rt") as src, out.open("w") as dst:
            for page, rows in map(json.loads, src):
                rows = [r for r in rows if r[0] in allowed]
                if not rows:
                    continue
                g, t = grids(pages[page], dem)
                fits = [p for r in rows if (p := fit.propose(solve, r, g, t, counts, 0.435))]
                if fits:
                    print(json.dumps([page, fits], separators=(",", ":")), file=dst)
    print(counts)


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    for k in ("plans", "dsm", "dem", "out", "source"):
        args.add_argument(k, type=Path)
    run(**vars(args.parse_args()))
