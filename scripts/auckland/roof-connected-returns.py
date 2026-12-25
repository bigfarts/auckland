"""Compare registered ridges to individual single returns in withheld cells."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import shapely as sh

dense = import_module("roof-compound-check")


def measure(row, site, xyz, _):
    xyz = xyz.round(4)
    x, z = xyz[:, :2].T
    reserve = (np.floor(x) + 3 * np.floor(z)) % 5 == 4
    core = sh.Polygon(np.reshape(row[1], (-1, 2)) * 0.1).buffer(-0.58)
    use = reserve & sh.contains_xy(core, x, z)
    pts = xyz[use]
    if len(pts) < 70 or len(np.unique(np.floor(pts[:, :2]), axis=0)) < 10:
        return
    return pts.round(4).tolist()


def run(plans, selection, out, tiles, maxima=False):
    pages = {}
    for item in json.loads(selection.read_text())["accepted"]:
        # The sampling study used every fifth ID for calibration.
        if maxima and item["id"] % 5 == 0:
            continue
        pages.setdefault(item["page"], []).append([item["id"]])
    records = list(dense.sites(plans, pages.items()))
    assert len(records) == sum(map(len, pages.values()))
    count = points = 0
    seen = set()
    with gzip.open(out, "wt", compresslevel=2) as dst:
        for tile in sorted(tiles):
            for fid, row in dense.scan(tile, records, measure):
                print(tile.stem, fid, len(row), flush=True)
                assert fid not in seen
                seen.add(fid)
                print(json.dumps([fid, row], separators=(",", ":")), file=dst)
                count += 1
                points += len(row)
    print(count, points)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("plans", type=Path)
    p.add_argument("selection", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("tiles", type=Path, nargs="+")
    p.add_argument("--maxima", action="store_true")
    run(**vars(p.parse_args()))
