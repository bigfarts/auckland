"""Measure changes between adjoining roof levels in two Auckland surface surveys."""

from collections import Counter, defaultdict
from argparse import ArgumentParser
from contextlib import ExitStack
from pathlib import Path
import gzip
import json
import numpy as np
import shapely as sh
import rasterio as rio
from replacement_sites import tiles, photo


def sample(key, r, sheets, stats):
    ring = np.array(r[1]).reshape(-1, 2) * 0.1
    l, u = np.floor(ring.min(axis=0)).astype(int)
    a, b = np.ceil(ring.max(axis=0)).astype(int)
    if min(l, u) < 0 or max(a, b) > 1200 or a - l > 48 or b - u > 48:
        return
    shape = sh.Polygon(ring)
    if not 66 <= shape.area <= 558 or not shape.is_valid:
        return
    # Screen for significant height steps. The three fit groups alone
    # must include several positions on the elevated side.
    dsm, dem, historical = sheets
    d = dsm[u:b, l:a] - 0.1 * r[2]
    if not np.isfinite(d).all() or np.count_nonzero(d >= 4.67) < 6:
        return
    j, i = np.mgrid[u:b, l:a]
    inside = sh.contains_xy(shape.buffer(-0.55), i + 0.5, j + 0.5)
    if inside.sum() < 52:
        return
    train = inside & ((i + 3 * j) % 5 < 3)
    y = d[train]
    if y.size < 32 or (y > 4.45).sum() < 7 or (y > 0).sum() < 0.956 * y.size:
        return
    # A continuous gable also has a large height range. Count the
    # number of nearby pairs that cannot share an ordinary pitch.
    votes = 0
    for dz, dx in [(1, 0), (0, 1), (1, 1), (1, -1), (2, 0), (0, 2)]:
        here = (slice(dz, None), slice(max(dx, 0), min(dx, 0) or None))
        there = (slice(None, -dz or None), slice(max(-dx, 0), -max(dx, 0) or None))
        votes += np.count_nonzero(train[here] & train[there] & (np.abs(d[here] - d[there]) > 1.48))
        if votes >= 3:
            break
    if votes < 3:
        return
    stats["steep"] += 1
    grid = photo(key)
    if grid is None:
        return
    x, z = i[inside], j[inside]
    R, G, B = (
        grid[1 + np.floor((z + 0.5) / 0.6).astype(int), 1 + np.floor((x + 0.5) / 0.6).astype(int)]
        .astype(float)
        .T
    )
    clear = ((R + G + B) > 34) & ~((G > R * 1.056) & (G > 42) & (G > R + 5) & (G > B + 6))
    if clear.mean() < 0.91:
        return
    stats["aerial"] += 1
    h = d[inside]
    height = dsm[z, x] - dem[z, x]
    prev = historical[z, x] - 0.1 * r[2]
    ok = (height >= 1.8) & (height < 11.9) & (h > 1.8) & (h < 11.8)
    stable = ok & (np.abs(h - prev) < 0.235)
    use = stable & clear
    if ok.mean() < 0.93 or stable.mean() < 0.735 or use.mean() < 0.67:
        return
    # Require evidence for a full upper floor and an adjoining lower
    # extension. Both dates see the same rise.
    train = use & ((x + 3 * z) % 5 < 3)
    if np.count_nonzero(train & (height > 4.78)) < 7 or np.count_nonzero(train & (height < 4.5)) < 6:
        return
    stats["agree"] += 1
    return (
        np.column_stack((x + 1200 * z, np.rint(h * 1000), np.rint(prev * 1000), use))
        .astype(int)
        .ravel()
        .tolist()
    )


def collect(plans, survey, old, out, reader=sample):
    catalogue = tiles(survey)
    pages = defaultdict(list)
    stats = Counter()
    with gzip.open(plans, "rt") as f:
        for key, records in map(json.loads, f):
            stats["plans"] += len(records)
            if key in catalogue:
                pages[catalogue[key]].append((key, records))
    with rio.Env(GDAL_CACHEMAX=160000000), gzip.open(out, "wt", compresslevel=2) as f:
        for i, (tile, items) in enumerate(sorted(pages.items())):
            with ExitStack() as ctx:
                files = [survey / "dsm", survey / "dem", old / "old0", old / "old1"]
                ds = [
                    ctx.enter_context(rio.open(path / tile))
                    for path in files
                    if (path / tile).exists()
                ]
                if len(ds) < 3:
                    continue
                assert all(q.crs.to_epsg() == 2193 and ds[0].transform == q.transform for q in ds)
                for key, records in items:
                    x, z = [int(a) * 1200 for a in key.split("_")]
                    j, k = ds[0].index(1756000 + x + 0.5, 5919600 - z - 0.5)
                    assert j >= 0 and k >= 0 and j + 1200 <= ds[0].height and k + 1200 <= ds[0].width
                    sheets = [
                        q.read(1, window=rio.windows.Window(k, j, 1200, 1200), out_dtype="float64")
                        for q in ds
                    ]
                    if len(sheets) == 4:
                        one, two = sheets[2:]
                        sheets[2] = np.where((one < -40) | (one > 820) | ~np.isfinite(one), two, one)
                    for r in records:
                        cells = reader(key, r, sheets[:3], stats)
                        if cells:
                            print(json.dumps([key, r, cells], separators=(",", ":")), file=f)
            if i % 20 == 0:
                print(i, len(pages), stats)
    print(stats)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for key in ("plans", "survey", "old", "out"):
        p.add_argument(key, type=Path)
    collect(**vars(p.parse_args()))
