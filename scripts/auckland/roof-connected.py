"""Resolve intersecting ridges from the paired Auckland surface and terrain grids.

The input is a compressed JSONL inventory from roof-wing-rows.mjs
--connected. The solver reads one 1200 m page at a time in a single thread.
"""

from argparse import ArgumentParser
from collections import Counter
import ctypes as C
import gzip
from importlib import import_module
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import rasterio

catalogue = import_module("roof-wing").catalogue


def compile_solver(work, *, opposed=False):
    binary = Path(work) / "connected.so"
    source = Path(__file__).with_suffix(".cpp")
    if opposed:
        source = source.with_name("roof-opposed.cpp")
    subprocess.run(
        ["c++", "-std=c++17", "-O3", "-fPIC", "-shared", source, "-o", binary], check=True
    )
    solver = getattr(C.CDLL(str(binary)), "opposed" if opposed else "connected")
    p, i, d = C.c_void_p, C.c_int, C.c_double
    solver.argtypes = [p, p, p, i, d, i, i, i, i, d, p, i, d, p, i, p, p, d]
    solver.restype = i
    return solver


def propose(f, row, grid, dem, counts, radius=0.0):
    fid, path, base, wall, peak, kind, levels, form, pitch, drop, stamp, faces, plate = row
    polygon = np.asarray(path, dtype="i4")
    old = np.asarray(pitch or [], dtype="i4")
    planes = np.asarray(faces or [], dtype="f8")
    metrics = np.zeros(18, dtype="f8")
    result = np.zeros(23, dtype="i4")
    size = f(
        grid.ctypes.data,
        dem.ctypes.data,
        polygon.ctypes.data,
        len(path) // 2,
        base * 0.1,
        wall,
        peak,
        levels,
        kind,
        plate,
        old.ctypes.data,
        len(old),
        drop * 0.0001,
        planes.ctypes.data,
        len(planes),
        result.ctypes.data,
        metrics.ctypes.data,
        radius,
    )
    counts[size] += 1
    if size > 0:
        return [
            fid,
            stamp,
            base,
            wall,
            peak,
            kind,
            levels,
            form,
            pitch,
            path,
            result[:size].tolist(),
            metrics.round(5).tolist(),
            0,
        ]


def run(options):
    pages = catalogue(options.dsm)
    counts = Counter()
    with TemporaryDirectory() as tmp, gzip.open(options.plans, "rt") as plans, options.out.open(
        "w"
    ) as out:
        solver = compile_solver(tmp, opposed=options.opposed)
        for i, line in enumerate(plans):
            if i % options.stride:
                continue
            key, rows = json.loads(line)
            if key not in pages:
                continue
            name, window = pages[key]
            with rasterio.open(name) as src:
                grid = src.read(1, window=window, out_dtype="float32")
            assert grid.shape == (1200, 1200) and grid.flags.c_contiguous
            with rasterio.open(options.dem / name.name) as src:
                dem = src.read(1, window=window, out_dtype="float32")
            assert dem.shape == grid.shape and dem.flags.c_contiguous
            selected = [item for row in rows if (item := propose(solver, row, grid, dem, counts))]
            if selected:
                print(json.dumps([key, selected], separators=(",", ":")), file=out)
            if (i // options.stride + 1) % 250 == 0:
                print(i, counts, flush=True)
    print(counts)


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument("plans", type=Path)
    args.add_argument("dsm", type=Path)
    args.add_argument("dem", type=Path)
    args.add_argument("out", type=Path)
    args.add_argument("--stride", type=int, default=1)
    args.add_argument("--opposed", action="store_true")
    run(args.parse_args())
