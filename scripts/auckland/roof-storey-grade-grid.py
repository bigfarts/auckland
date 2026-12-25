"""Retain pitched candidates on hillsides with strong training-group discontinuities."""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import rasterio
import shapely as sh

catalogue = import_module("roof-wing").catalogue


def points(row, dsm, dem, stats):
    poly = np.reshape(row[1], (-1, 2)) * 0.1
    ring = sh.Polygon(poly)
    if ring.area < 88 or ring.area > 512 or not ring.is_valid:
        return
    x, z = np.floor(poly.min(axis=0)).astype(int)
    u, v = np.ceil(poly.max(axis=0)).astype(int)
    if min(x, z) < 0 or max(u, v) > 1200 or max(u - x, v - z) > 45:
        return
    ground = dem[z:v, x:u]
    if not np.isfinite(ground).all() or np.ptp(ground) < 1.2 or ground.min() < -900:
        return
    grid = dsm[z:v, x:u]
    if not np.isfinite(grid).all() or grid.min() < -900:
        return
    stats["available"] += 1
    j, i = np.mgrid[z:v, x:u]
    keep = sh.contains_xy(ring.buffer(-0.53), i + 0.5, j + 0.5)
    if keep.sum() < 57:
        return
    grade = ground[keep]
    a, b = np.quantile(grade, [0.05, 0.95])
    if b - a < 0.86 or np.ptp(grade) < 1.17:
        return
    stats["slope"] += 1
    v = grid[keep] - row[2] * 0.1
    group = (i[keep] + j[keep] * 3) % 5
    train = v[group < 3]
    if len(train) < 34 or (train > 4.9).sum() < 10:
        return
    actual = (grid[keep] - grade)[group < 3]
    if (actual < 1.83).sum() > max(1, 0.035 * len(train)) or (actual > 10.5).sum() > max(
        1, 0.045 * len(train)
    ):
        return
    if np.quantile(train, 0.91) - np.quantile(train, 0.09) < 1.39:
        return
    stats["contrast"] += 1
    cells = np.column_stack([j[keep] * 1200 + i[keep], np.rint(v * 1000).astype(int)])
    return cells.ravel().tolist()


def run(plans, dsm, dem, output):
    stats = Counter()
    cache = catalogue(dsm)
    with gzip.open(plans, "rt") as src, gzip.open(output, "wt", compresslevel=2) as out:
        for index, (key, rows) in enumerate(map(json.loads, src)):
            if key not in cache:
                continue
            path, win = cache[key]
            with rasterio.open(path) as tile:
                grid = tile.read(1, window=win, out_dtype="float64")
            with rasterio.open(dem / path.name) as tile:
                terrain = tile.read(1, window=win, out_dtype="float64")
            for row in rows:
                stats["plans"] += 1
                cells = points(row, grid, terrain, stats)
                if cells:
                    stats[(row[5], row[6], row[7])] += 1
                    print(json.dumps([key, row, cells], separators=(",", ":")), file=out)
            if not (index + 1) % 500:
                print(index + 1, stats, flush=True)
    print(stats)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("plans", type=Path)
    p.add_argument("dsm", type=Path)
    p.add_argument("dem", type=Path)
    p.add_argument("output", type=Path)
    run(**vars(p.parse_args()))
