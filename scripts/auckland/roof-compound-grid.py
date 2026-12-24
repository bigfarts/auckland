"""Select measured 1 m interior points for the generated-mesh comparison."""
from argparse import ArgumentParser
from importlib import import_module
import gzip
import json
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh

catalogue = import_module("roof-wing").catalogue


def cells(grid, row):
    shape = np.reshape(row[9], (-1, 2)) * 0.1
    l, t = np.floor(shape.min(axis=0)).astype(int)
    r, b = np.ceil(shape.max(axis=0)).astype(int)
    z, x = np.mgrid[t:b, l:r]
    keep = (x + z * 3) % 5 == 4
    x, z = x[keep], z[keep]
    p = sh.Polygon(shape)
    if not p.is_valid:
        return []
    y = grid[z, x]
    points = sh.points(x + 0.5, z + 0.5)
    ok = sh.contains(p, points) & (sh.distance(p.boundary, points) >= 0.58)
    return np.stack([x[ok], z[ok], y[ok]], axis=1).round(5).tolist()


def write(options):
    catalogue_pages = catalogue(options.dsm)
    count = 0
    with options.fits.open() as pages, gzip.open(options.out, "wt", compresslevel=3) as out:
        for key, rows in map(json.loads, pages):
            tile, window = catalogue_pages[key]
            with rasterio.open(tile) as src:
                dsm = src.read(1, window=window)
            for row in rows:
                hits = cells(dsm, row)
                if len(hits) < 9:
                    continue
                print(json.dumps([row[0], hits], separators=(",", ":")), file=out)
                count += len(hits)
    print(count, "reserved grid points")


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("fits", type=Path)
    p.add_argument("dsm", type=Path)
    p.add_argument("out", type=Path)
    write(p.parse_args())
