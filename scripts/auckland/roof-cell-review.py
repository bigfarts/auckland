"""Review weaker raster fits against individual single-return building points.

The fourth residual group of the 1 m raster is a screening comparison,
not an independent test of the release after this review. Raw points are
measurements from the same flight and share some errors with the raster.
"""

from argparse import ArgumentParser
import gzip
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import shapely as sh
from roof_facet_fit import report

laser = import_module("roof-facets")


def sheet(x, z):
    # NZTM metres relative to (1756000,5919600) with south-positive z.
    i = int(x // 480)
    j = int((z + 26400) // 720)
    return f'{["AY","AZ","BA","BB","BC"][j//50+2]}{32+i//50}_{j%50+1:02d}{i%50+1:02d}'


def scan(root, tiles, target):
    out = root / "points"
    out.mkdir(exist_ok=True)
    for name in tiles:
        dest = out / (name + ".npz")
        if not dest.exists():
            laser.building_points(target / (name + ".laz"), dest)
        yield np.load(dest)["xyz"]


def single_returns(root, key, row, source):
    origin = np.array(key.split("_"), int) * 1200
    ring = np.reshape(row[1], (-1, 2)) * 0.1
    floor = sh.Polygon(ring).buffer(-0.58)
    # The 1,200 m origin is divisible by five. Preserve the original
    # integer precision for cell assignment on both sides of a boundary.
    tiles = sorted(set(sheet(x, z) for x, z in ring + origin))
    clouds = []
    for xyz in scan(root, tiles, source):
        local = xyz - np.array([origin[0] * 1000, origin[1] * 1000, row[2] * 100])
        xy = local[:, :2] * 0.001
        keep = sh.contains_xy(floor, xy[:, 0], xy[:, 1])
        clouds.append(local[keep])
    raw = np.vstack(clouds)
    group = (raw[:, 0] // 1000 + 3 * (raw[:, 1] // 1000)) % 5
    if (
        len(raw) < max(265, floor.area * 3.9)
        or min(np.bincount(group.astype(int), minlength=5)) < 24
    ):
        raise ValueError(f"Insufficient raw coverage at {row[0]}")
    return raw * 0.001, group, tiles


def emit(f, fid, pts, base):
    x = pts.copy()
    x[:, 2] += base * 0.1
    print(json.dumps([fid, np.round(x, 3).tolist()], separators=(",", ":")), file=f)


def follow_up(root, source):
    pilot = json.loads((root / "screen.json").read_text())
    weak = {
        r["id"] for r in pilot["rows"] if any(b > a for a, b in zip(r["before"], r["after"]))
    }
    guarded = {}
    with gzip.open(root / "guard.gz", "rt") as f:
        for fid, samples in map(json.loads, f):
            guarded[fid] = samples
    targets = {}
    with (root / "items.jsonl").open() as f:
        for key, page in map(json.loads, f):
            for row, *_ in page:
                if row[0] in weak:
                    targets[row[0]] = key, row
    # All the flagged fits leave the automatic set. Higher-resolution
    # proposals have to pass the same access, fit, and visibility checks.
    with (root / "accepted.jsonl").open() as proposals, (root / "final.jsonl").open(
        "w"
    ) as result, gzip.open(root / "review.gz", "wt") as guard, gzip.open(
        root / "follow-up.gz", "wt"
    ) as check:
        for entry in map(json.loads, proposals):
            key, fid = entry[:2]
            if fid not in weak:
                print(json.dumps([fid, guarded[fid]], separators=(",", ":")), file=guard)
            else:
                before, row = targets[fid]
                if before != key:
                    raise ValueError(fid)
                X, groups, tiles = single_returns(root, key, row, source)
                emit(check, fid, X[groups == 4], row[2])
                candidate = report(key, row, ",".join(tiles), X, groups)
                print(fid, tiles, len(X), "review" if candidate else "omit")
                if not candidate:
                    continue
                entry = candidate[:5]
                emit(guard, fid, X[groups == 3], row[2])
            print(json.dumps(entry, separators=(",", ":")), file=result)
    print("screened", len(pilot["rows"]), "followed up", len(weak))


def comparison(root, source, pages, inventory):
    # Use a separate fixed set of tiles, including the original pilot
    # neighbourhoods. Retain every eligible point and every matched roof.
    meta = json.loads(Path(__file__).with_name("roof-facets.json").read_text())
    tiles = laser.prepare(meta, source, root / "points")
    accepted = json.loads((root / "selection.json").read_text())
    ids = {r["id"] for r in accepted["chosen"]}
    rows = laser.candidates(tiles, pages)
    selected = {k: [r for r in page if r[1] in ids] for k, page in rows.items()}
    selected = {k: v for k, v in selected.items() if v}
    seen = set()
    with gzip.open(root / "control.gz", "wt") as f:
        for tile, key, q, raw, fold in laser.samples(selected, inventory, root / "points"):
            if q[0] in seen:
                raise ValueError(q[0])
            seen.add(q[0])
            emit(f, q[0], raw[fold == 4] * 0.001, q[2])
    print("control matches", len(seen), "eligible", sum(map(len, selected.values())))


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("root", type=Path)
    p.add_argument("source", type=Path)
    p.add_argument("--controls", nargs=2, type=Path, metavar=("PAGES", "INVENTORY"))
    args = p.parse_args()
    if args.controls:
        comparison(args.root, args.source, *args.controls)
    else:
        follow_up(args.root, args.source)
