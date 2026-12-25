"""Check the sampling assumption on fresh roof returns in held-out cells."""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
from functools import lru_cache
import gzip
import json
import sys

import laspy
import numpy as np
import rasterio
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
sampling = import_module("roof-cell-max")
dense = import_module("roof-compound-check")


def cells(xyz, polygon, grid):
    x, z = xyz[:, :2].T
    keep = (np.floor(x) + 3 * np.floor(z)) % 5 == 4
    use = keep & sh.contains_xy(polygon, x, z)
    grouped = defaultdict(list)
    for u, v, y in xyz[use]:
        grouped[(int(u), int(v))].append((u % 1 - 0.5, v % 1 - 0.5, 1, y))
    for (i, j), rows in grouped.items():
        if min(i, j) < 0 or i >= grid.shape[1] or j >= grid.shape[0]:
            continue
        h = grid[j, i]
        if len(rows) < 5 or h < -500:
            continue
        xyz = np.array(rows)
        q, y = xyz[:, :3], xyz[:, 3]
        plane, _, rank, _ = np.linalg.lstsq(q, y, rcond=None)
        slope = np.hypot(*plane[:2])
        if rank < 3 or not 0.14 <= slope <= 0.8 or np.mean((q @ plane - y) ** 2) > 0.044**2:
            continue
        centre = plane[-1]
        yield abs(h - centre), abs(h - y.max()), abs(h - centre - 0.435 * slope)


def run(plans, dsm, areas, tiles):
    high = {tuple(k) for k, _ in json.loads(areas.read_text())}
    pages = sampling.fit.catalogue(dsm)
    positions = {}
    for tile in tiles:
        with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as src:
            x, y, _ = src.header.mins
            _, z, _ = src.header.maxs
            # Tile bounds may be slightly inset from the nominal edge.
            loc = round((x - 1756000) / 480), round((5919600 - z - 240) / 720)
            positions[loc] = tile

    @lru_cache(maxsize=5)
    def surface(key):
        file, window = pages[key]
        with rasterio.open(file) as f:
            return f.read(1, window=window)

    references = defaultdict(list)
    with gzip.open(plans, "rt") as f:
        for key, rows in map(json.loads, f):
            if key not in pages:
                continue
            origin = np.array(key.split("_"), int) * 1200
            if not any(
                (i, j) in positions
                for i in range(origin[0] // 480, (origin[0] + 1200) // 480 + 1)
                for j in range((origin[1] - 240) // 720, (origin[1] + 960) // 720 + 1)
            ):
                continue
            for r in rows:
                if r[0] % 5 == 0 or r[5] > 2:
                    continue
                path = np.array(r[1])
                loc, complete = sampling.location(key, path)
                if not complete or loc not in positions:
                    continue
                ring = path.reshape(-1, 2) * 0.1 + origin
                references[loc].append((ring.min(0), ring.max(0), origin, r, key))
    for loc, rows in references.items():
        tile = positions[loc]

        def measure(row, key, xyz, _):
            p = sh.Polygon(np.array(row[1]).reshape(-1, 2) * 0.1)
            if not p.is_valid:
                return
            values = list(cells(xyz.round(4), p.buffer(-0.74), surface(key)))
            return values or None

        values = [a for _, a in dense.scan(tile, rows, measure)]
        if not values:
            continue
        c = np.vstack(values)
        print(tile.stem, loc in high, len(values), len(c), *(100 * c.mean(0)).round(2), flush=True)
        if loc in high:
            assert c[:, 2].mean() < c[:, 0].mean()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for arg in ("plans", "dsm", "areas"):
        parser.add_argument(arg, type=Path)
    parser.add_argument("tiles", type=Path, nargs="+")
    run(**vars(parser.parse_args()))
