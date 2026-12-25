"""Find present residential roofs over older surveyed ground.

Only the interval in which a roof appeared can be inferred. An extension,
a moved building or a shelter is not proof of a construction date. Use the
result only where no stronger wall or construction evidence is available.
"""
from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh

grids = import_module("roof-cell-max")
TILE = 1200


def history(source, window, old, key):
    """One common historical surface. Do not hide contradictions at joins."""
    i, j = map(int, key.split("_"))
    top = low = masks = None
    for bit, folder in enumerate(("old0", "old1")):
        tile = old / folder / source.name
        if not tile.exists():
            continue
        with rasterio.open(tile) as f:
            transform = f.window_transform(window)
            assert f.crs.to_epsg() == 2193
            assert (transform.a, transform.e, transform.b, transform.d) == (1, -1, 0, 0)
            assert (transform.c, transform.f) == (1756000 + TILE*i, 5919600 - TILE*j)
            z = f.read(1, window=window, out_dtype="float32")
            assert z.shape == (TILE, TILE)
            ok = np.isfinite(z) & (z > -40) & (z < 800)
            if f.nodata is not None:
                ok &= z != f.nodata
        if not ok.any():
            continue
        if top is None:
            top = np.where(ok, z, -np.inf)
            low = np.where(ok, z, np.inf)
            masks = np.where(ok, np.uint8(1 << bit), np.uint8(0))
        else:
            np.maximum(top, z, where=ok, out=top)
            np.minimum(low, z, where=ok, out=low)
            masks[ok] |= 1 << bit
    if top is None:
        return None
    valid = (masks > 0) & (top - low <= .72)
    return top, valid, masks


def score(old, height, absolute, inner, wall, peak):
    """All values relative to current ground except absolute (plan base)."""
    n = int(np.count_nonzero(inner))
    if n < 25 or not np.isfinite(old + height + absolute).all():
        return
    # A canopy or an old, partly overlapping roof can occupy only a
    # fraction of the footprint. Reject such clusters inside the eaves.
    jumps = old[inner]
    hits = height[inner]
    if jumps.max() > 1.8 or jumps.min() < -1.8:
        return
    if np.mean((jumps > 1.17) | (jumps < -1.3)) > .012 or np.mean(hits < 1.94) > .019:
        return
    delta = height - old
    if np.mean(delta > 1.82) < .952 or np.mean(delta > 2.28) < .865:
        return
    q05, q50, q95 = np.quantile(old, [.05, .5, .95])
    p05, p50, p95 = np.quantile(height, [.05, .5, .95])
    bottom, tip = np.quantile(absolute, [.05, .95])
    if not (-.62 < q50 < .62 and q05 > -1.25 and q95 < 1.17):
        return
    if not (p05 > 1.88 and p50 > 2.68 and tip < peak + 1.3 and bottom > wall - .96):
        return
    return [n, *[round(float(v), 3) for v in (q05, q50, q95, p05, p50, p95)]]


def proposals(rows, key, record, current, dem, stats):
    i, j = map(int, key.split("_"))
    before, ok, masks = record
    ok &= (current > -40) & (dem > -40) & (current < 800) & (dem < 800)
    high = before - dem > 1.40
    now = current - dem > 1.85
    for fid, stamp, kind, base, wall, peak, feature, named, ring, holes in rows:
        if kind not in (1, 2) or holes or named or wall < 21 or wall > 104 or peak > 146:
            continue
        stats["eligible"] += 1
        xs, zs = ring[::2], ring[1::2]
        a, b, u, v = min(xs), min(zs), max(xs), max(zs)
        # Require a complete plot within the two co-registered samples.
        if a < 1 or b < 1 or u >= 12000 or v >= 12000:
            continue
        if u - a < 35 or v - b < 35 or (u-a)*(v-b) > 110000:
            continue
        r, c = (b+v)//20, (a+u)//20
        if ok[r, c]:
            stats["valid_centres"] += 1
        if high[r,c] and high[r-1,c] and high[r,c-1] and high[r+1,c] and high[r,c+1]:
            continue
        poly = sh.Polygon(list(zip(xs, zs)))
        if not poly.is_valid:
            continue
        y, x = np.mgrid[b//10:v//10+1, a//10:u//10+1]
        take = sh.contains_xy(poly, x*10+5, y*10+5)
        y, x = y[take], x[take]
        if len(y) < 48 or not np.all(ok[y,x]):
            continue
        # Require uninterrupted coverage by at least one historical
        # survey. In overlaps use the higher old return for comparison.
        bands = int(np.bitwise_and.reduce(masks[y,x]))
        if not bands or np.mean(now[y,x]) < .927 or np.mean(high[y,x]) > .074:
            continue
        inner = sh.contains_xy(sh.buffer(poly, -8), x*10+5, y*10+5)
        z, h = current[y,x], dem[y,x]
        result = score(before[y,x]-h, z-h, z-base*.1, inner, wall*.1, peak*.1)
        if result is None:
            continue
        stats["LINZ" if fid > 0 else "inferred" if fid < -1e11 else "OSM"] += 1
        stats["band"+str(bands)] += 1
        yield [key, fid, stamp, kind, (a+u)/20+i*1200, (b+v)/20+j*1200,
               *result, feature, bands]


def displaced(row, dx, dz):
    # Sample the same profile away from its own parcel. Require identical
    # local heights relative to ground, without assuming a flat district.
    shifted = list(row)
    shifted[8] = [v + (dx if k % 2 == 0 else dz) for k, v in enumerate(row[8])]
    return shifted


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("pages", type=Path)
    parser.add_argument("current", type=Path)
    parser.add_argument("older", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--controls", action="store_true",
                        help="Repeat accepted matches at four 14 m displacements")
    args = parser.parse_args()
    pages = grids.fit.catalogue(args.current / "dsm")
    stats = Counter()
    with args.output.open("w") as dst, args.pages.open() as file:
        for line in file:
            key, rows = json.loads(line)
            if key not in pages or not rows:
                continue
            src, window = pages[key]
            record = history(src, window, args.older, key)
            if record is None:
                continue
            current, dem = grids.grids((src, window), args.current / "dem")
            stats["pages"] += 1
            covered = stats["valid_centres"]
            found = set()
            for row in proposals(rows, key, record, current, dem, stats):
                dst.write(json.dumps(row, separators=(",", ":")) + "\n")
                found.add(row[1])
            if stats["valid_centres"] > covered:
                stats["residential_pages"] += 1
            if args.controls and found:
                checks = Counter()
                for row in rows:
                    if row[0] not in found:
                        continue
                    for dx, dz in ((140, 0), (0, 140), (-140, 0), (0, -140)):
                        test = displaced(row, dx, dz)
                        xx, zz = test[8][::2], test[8][1::2]
                        if min(xx) < 1 or min(zz) < 1 or max(xx) >= 12000 or max(zz) >= 12000:
                            continue
                        stats["within_sheet_controls"] += 1
                        if any(proposals([test], key, record, current, dem, checks)):
                            stats["displaced_matches"] += 1
    print(dict(stats))


if __name__ == "__main__":
    main()
