"""Measure roof transitions at the edge of existing detached plans.
The input is roof-primary-rows.mjs --refine. Only archive matches
passing the separate service, entrance and geometry checks are used.
"""

from argparse import ArgumentParser
from collections import Counter
import ctypes as ct
from importlib import import_module
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import rasterio as rio

catalogue = import_module("roof-wing").catalogue


def build(path):
    src = Path(__file__).with_suffix(".cpp")
    subprocess.run(["c++", "-O3", "-std=c++17", "-shared", "-fPIC", src, "-o", path], check=True)
    measure = ct.CDLL(str(path)).driplines
    p, i, f = ct.c_void_p, ct.c_int, ct.c_double
    measure.argtypes = [p, p, i, p, i, f, f, f, p]
    measure.restype = i
    return measure


def eligible(row):
    _, ring, _, wall, peak, kind, n, form, pitch, *_ = row
    return (
        kind == 1
        and n in (1, 2)
        and wall >= 23 * n
        and peak <= 113
        and form in (1, 2)
        and 8 <= len(ring) <= 40
        and len(ring) % 2 == 0
        and pitch
        and len(pitch) in (6, 11, 16, 21)
        and all(13 <= abs(k) <= 80 for k in pitch[1::5])
    )


def contacts(row, grid, measure):
    if grid.shape != (1200, 1200) or grid.dtype != np.float32 or not grid.flags.c_contiguous:
        raise ValueError("Expected one aligned 1200 m survey page of float32 elevations")
    polygon = np.asarray(row[1], dtype="i4")
    shape = np.asarray(row[8], dtype="i4")
    report = np.zeros((len(polygon) // 2, 5), dtype="i4")
    mask = measure(
        grid.ctypes.data,
        polygon.ctypes.data,
        len(report),
        shape.ctypes.data,
        len(shape),
        0.1 * row[2],
        0.1 * row[3],
        0.0001 * row[9],
        report.ctypes.data,
    )
    if mask:
        return [row[0], row[10], mask, report[report[:, 0] > 0].tolist()]


def run(measure, rows, directory, exclude, output):
    pages = catalogue(directory)
    stats = Counter()
    reserved = set()
    for name in ["empty.json", "bad.json"]:
        for _, (fid, *_), *_ in json.loads((exclude / name).read_text()):
            reserved.add(fid)
    with output.open("w") as out:
        for key, items in map(json.loads, rows.open()):
            if key not in pages:
                continue
            selected = [r for r in items if r[0] not in reserved and eligible(r)]
            if not selected:
                continue
            path, window = pages[key]
            with rio.open(path) as src:
                grid = src.read(1, window=window, out_dtype="float32")
            measured = []
            for row in selected:
                result = contacts(row, grid, measure)
                if result:
                    measured.append(result)
                    stats["edges"] += len(result[3])
            if measured:
                out.write(json.dumps([key, measured], separators=(",", ":")) + "\n")
            stats["plans"] += len(selected)
            stats["candidates"] += len(measured)
            stats["pages"] += 1
            if stats["pages"] % 200 == 0:
                print(stats, flush=True)
    print(stats)


def main():
    parser = ArgumentParser(description=__doc__)
    for name in ["rows", "dsm", "outlines", "results"]:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    with TemporaryDirectory() as folder:
        measure = build(Path(folder) / "eaves.so")
        run(measure, args.rows, args.dsm, args.outlines, args.results)


if __name__ == "__main__":
    main()
