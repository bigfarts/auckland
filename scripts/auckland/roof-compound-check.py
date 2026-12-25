"""Check proposed wings against 2024 single building returns, streaming one tile at a time."""
from argparse import ArgumentParser
from collections import defaultdict
import gzip
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np

control = import_module("roof-primary-control")


def sites(path, fits):
    needed = {key: {r[0]: r for r in rows} for key, rows in fits}
    with gzip.open(path, "rt") as plans:
        for key, rows in map(json.loads, plans):
            if key not in needed:
                continue
            origin = np.array(key.split("_"), int) * 1200
            for row in rows:
                match = needed[key].get(row[0])
                if match:
                    ring = np.reshape(row[1], (-1, 2)) * 0.1 + origin
                    yield (ring.min(0), ring.max(0), origin, row, match)


def scan(path, records, compare=control.compare, first=False):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as stream:
        x0, y0, _ = stream.header.mins
        x1, y1, _ = stream.header.maxs
        lo = np.array([x0 - 1756000, 5919600 - y1])
        hi = np.array([x1 - 1756000, 5919600 - y0])
        relevant = [site for site in records if (site[0] >= lo).all() and (site[1] <= hi).all()]
        if not relevant:
            return
        points = defaultdict(list)
        for part in stream.chunk_iterator(250000):
            pulse = part.return_number if first else part.number_of_returns
            select = (part.classification == 6) & (pulse == 1)
            if not select.any():
                continue
            x = np.asarray(part.x)[select] - 1756000
            z = 5919600 - np.asarray(part.y)[select]
            y = np.asarray(part.z)[select]
            for a, b, tile, row, _ in relevant:
                inside = (x > a[0]) & (x < b[0]) & (z > a[1]) & (z < b[1])
                if inside.any():
                    cloud = np.column_stack([x[inside] - tile[0], z[inside] - tile[1], y[inside]])
                    points[row[0]].append(cloud)
        for a, b, tile, row, candidate in relevant:
            if row[0] not in points:
                continue
            cloud = np.concatenate(points[row[0]])
            result = compare(row, candidate, cloud, True)
            if result is not None:
                yield row[0], result


def main(args):
    fits = list(map(json.loads, args.fits.open()))
    records = list(sites(args.plans, fits))
    assert len(records) == sum(len(page) for _, page in fits)
    checked = set()
    blocked = set()
    for path in sorted(args.las):
        for fid, result in scan(path, records):
            worse, n, old, new, weighted = result
            checked.add(fid)
            if worse:
                blocked.add(fid)
            print(path.stem, fid, n, round(old, 5), round(new, 5), round(weighted, 5), flush=True)
    kept = 0
    with args.out.open("w") as out:
        for key, page in fits:
            rows = []
            for raw in page:
                fid, stats = raw[0], raw[11]
                # Report the independent estimate on all proposals before
                # this additional per-home audit of the reserved group.
                if fid in blocked or stats[15] >= stats[14]:
                    continue
                raw[12] = int(fid in checked)
                rows.append(raw)
            if rows:
                kept += len(rows)
                print(json.dumps([key, rows], separators=(",", ":")), file=out)
    print("proposed", len(records), "clouds", len(checked), "declined", len(blocked), "kept", kept)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path)
    parser.add_argument("fits", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("las", nargs="+", type=Path)
    main(parser.parse_args())
