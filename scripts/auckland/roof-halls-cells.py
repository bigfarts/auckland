"""Extract verification cells or withheld cells from selected larger plans."""

from argparse import ArgumentParser
from importlib import import_module
import gzip, json
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely as sh

catalogue = import_module("roof-wing").catalogue


def run(opts):
    pages = catalogue(opts.dsm)
    with opts.rows.open() as f:
        if opts.report:
            need = {r["id"] for r in json.load(f)["accepted"]}
        else:
            need = {r[0] for key, rows in map(json.loads, f) for r in rows}
    with gzip.open(opts.output, "wt", compresslevel=1) as target, gzip.open(
        opts.plans, "rt"
    ) as plans:
        for key, rows in map(json.loads, plans):
            rows = [r for r in rows if r[0] in need]
            if not rows:
                continue
            path, window = pages[key]
            with rio.open(path) as src:
                g = src.read(1, window=window)
            for row in rows:
                poly = sh.Polygon(np.reshape(row[1], (-1, 2)) * 0.1).buffer(-0.72)
                a, b, c, d = poly.bounds
                z, x = np.mgrid[int(b) : int(d) + 1, int(a) : int(c) + 1]
                select = sh.contains_xy(poly, x + 0.5, z + 0.5) & (
                    (x + 3 * z) % 5 == (4 if opts.report else 3)
                )
                i, j = x[select], z[select]
                y = g[j, i].astype(float)
                valid = (y > -100) & (y < 1000)
                if not valid.all():
                    raise ValueError("Missing survey elevations")
                data = np.column_stack([i + 0.5, j + 0.5, y.round(4)])
                print(json.dumps([row[0], data.tolist()], separators=(",", ":")), file=target)
                need.remove(row[0])
    if need:
        raise ValueError(f"Missing {len(need)} plans")


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ("plans", "dsm", "rows", "output"):
        p.add_argument(name, type=Path)
    p.add_argument("--report", action="store_true")
    run(p.parse_args())
