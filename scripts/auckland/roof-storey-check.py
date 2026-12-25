"""Prepare final group 4 controls and withheld, classified building returns."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import shapely as sh

dense = import_module("roof-compound-check")


def cloud(row, candidate, xyz, _):
    # A stable interior, sampled independently from the final DSM fold.
    # Retain individual heights, without collapsing multiple scan lines.
    core = sh.Polygon(np.reshape(row[1], (-1, 2)) * 0.1).buffer(-0.53)
    i, j = xyz[:, 0], xyz[:, 1]
    group = (np.floor(i) + np.floor(j) * 3) % 5
    # First-return fits use groups 0 to 3. Check separate single-return
    # positions only in group 4, the same cells reserved for the DSM.
    fitted = candidate[-1] == "first"
    keep = sh.contains_xy(core, i, j) & ((group == 4) if fitted else (group != 4))
    if keep.sum() < (70 if fitted else 140):
        return
    points = xyz[keep]
    occupied = np.unique(np.floor(points[:, :2] * 2), axis=0)
    minimum = max(25, core.area * 0.325) if fitted else max(60, core.area * 1.45)
    if len(occupied) < minimum:
        return
    return points.round(4).tolist()


def run(fits, cells, controls, sites, las):
    offers = defaultdict(dict)
    for key, q in map(json.loads, fits.open()):
        offers[key][q[0]] = q
    records = []
    metrics = Counter()
    with gzip.open(cells, "rt") as src, gzip.open(controls, "wt", compresslevel=2) as out:
        for key, row, raw in map(json.loads, src):
            proposal = offers[key].get(row[0])
            if not proposal:
                continue
            assert proposal[1] == row[10] and proposal[2] == row[1] and proposal[3] == row[2:9]
            origin = np.array(key.split("_"), int) * 1200
            polygon = np.reshape(row[1], (-1, 2)) * 0.1 + origin
            records.append((polygon.min(0), polygon.max(0), origin, row, proposal))
            d = np.reshape(raw, (-1, 2))
            i, j = d[:, 0] % 1200, d[:, 0] // 1200
            keep = (i + 3 * j) % 5 == 4
            obs = np.column_stack([i[keep], j[keep], np.round(d[keep, 1] * 0.001 + row[2] * 0.1, 3)])
            assert len(obs) == proposal[5][2][0]
            print(json.dumps([row[0], obs.tolist()], separators=(",", ":")), file=out)
            metrics["plans"] += 1
            metrics["cells"] += len(obs)
    assert metrics["plans"] == sum(map(len, offers.values()))
    with gzip.open(sites, "wt", compresslevel=2) as out:
        for path in sorted(las):
            for fid, v in dense.scan(path, records, cloud):
                print(path.stem, fid, len(v), flush=True)
                metrics["dense"] += 1
                metrics["points"] += len(v)
                print(json.dumps([fid, v], separators=(",", ":")), file=out)
    print(metrics)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ["fits", "cells", "controls", "sites"]:
        p.add_argument(name, type=Path)
    p.add_argument("las", type=Path, nargs="+")
    run(**vars(p.parse_args()))
