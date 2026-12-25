"""Fit intersecting roof faces independently on paired Auckland surface and ground tiles.

Run from the viewer root with an existing roof-wing-rows inventory. All
intermediate records use survey coordinates on the source 1,200 m sheet.
This is an offline measurement tool, with no fetch or runtime dependency.
"""

from argparse import ArgumentParser
from collections import Counter
import ctypes as C
import gzip
from importlib import import_module
import json
from pathlib import Path
import subprocess
from time import monotonic
import zlib

import numpy as np
import shapely as sh

from roof_facet_fit import encode, levels

grids = import_module("roof-cell-max")
photo = import_module("roof-connected-check")


def grid_worker(path):
    c = C.CDLL(str(path))
    p, i, d = C.c_void_p, C.c_int, C.c_double
    f = c.controlGrid
    f.argtypes = [p, p, p, i, i, i, i, d, p, i, d, p, i, p, i]
    f.restype = i
    return f


def load_hits(f, row, grid, terrain, buffer):
    fid, ring, base, wall, peak, kind, n, style, data, drop, stamp, planes, eave = row
    prev = np.array(data or [], np.int32)
    path = np.array(ring, np.int32)
    coords = np.array(planes or [], np.float64)
    size = f(
        grid.ctypes.data,
        terrain.ctypes.data,
        path.ctypes.data,
        len(ring) // 2,
        base,
        wall,
        peak,
        eave,
        prev.ctypes.data,
        len(prev),
        drop * 0.0001,
        coords.ctypes.data,
        len(coords),
        buffer.ctypes.data,
        len(buffer),
    )
    return buffer[:size]


def collect(plan, dsm, dem, root, solver):
    """Extract DSM observations, separating the likely maximum-cell regions.
    Only training groups contribute heights to the local sample convention.
    """
    start = monotonic()
    catalogue = grids.fit.catalogue(dsm)
    counts = Counter()
    f = grid_worker(solver)
    buf = np.empty((1200, 6), np.int32)
    offset = 0
    labels = {}
    with gzip.open(plan, "rt") as src, (root / "samples.bin").open("wb") as dst, (
        root / "items.jsonl"
    ).open("w") as idx:
        for ii, (key, items) in enumerate(map(json.loads, src)):
            if key not in catalogue:
                continue
            sheet, terrain = grids.grids(catalogue[key], dem)
            rows = []
            for row in items:
                counts["seen"] += 1
                r = load_hits(f, row, sheet, terrain, buf)
                if not len(r):
                    continue
                fold = (r[:, 0] + 3 * r[:, 1]) % 5
                train = r[fold < 3]
                zone, contained = grids.location(key, np.array(row[1], int))
                even = float(np.mean(train[:, 2] % 2 == 0))
                labels.setdefault(zone, {})[row[0]] = even
                e = np.minimum(np.abs(train[:, 2, None] - train[:, 3:5]), 900) * 0.001
                avg = e.mean(0)
                if max(avg) < 0.151 or min(avg) < 0.09:
                    continue
                # The cache stores complete records as signed 16-bit values.
                if np.max(abs(r)) >= 32768:
                    counts["encoding"] += 1
                    continue
                encoded = zlib.compress(r.astype("<i2").tobytes(), 1)
                dst.write(encoded)
                counts["usable"] += 1
                counts["points"] += len(r)
                rows.append(
                    [
                        row,
                        offset,
                        len(encoded),
                        np.round(avg, 4).tolist(),
                        [int(x) for x in zone],
                        bool(contained),
                    ]
                )
                offset += len(encoded)
            if rows:
                print(json.dumps([key, rows], separators=(",", ":")), file=idx)
            if (ii + 1) % 250 == 0:
                print(ii, counts, round(monotonic() - start, 1), flush=True)
    zones = {
        str(x)
        + "_"
        + str(y): [
            len(v),
            round(float(np.mean(list(v.values()))), 4),
            bool(grids.supported(v)),
        ]
        for (x, y), v in labels.items()
    }
    (root / "zones.json").write_text(json.dumps(zones, separators=(",", ":")))
    print("high", sum(m[2] for m in zones.values()), len(zones))
    print(counts, monotonic() - start)


def table(root, pick):
    zones = json.loads((root / "zones.json").read_text())
    with (root / "items.jsonl").open() as rows, (root / "samples.bin").open("rb") as f:
        for key, items in map(json.loads, rows):
            for row, o, l, mae, zone, interior in items:
                zone = zones["_".join(map(str, zone))]
                if not pick(row, mae, zone, interior):
                    continue
                f.seek(o)
                g = np.frombuffer(zlib.decompress(f.read(l)), dtype="<i2").reshape(-1, 6)
                fold = (g[:, 0] + 3 * g[:, 1]) % 5
                yield key, row, mae, zone, g, fold


def get_solver(path):
    c = C.CDLL(str(path))
    p, i, d = C.c_void_p, C.c_int, C.c_double
    f = c.cellPlanes
    f.argtypes = [p, i, p, i, d, d, d, p]
    f.restype = i
    return f


def axis(P, r):
    # A fourth angular moment gives the common rectangular orientation.
    # Where it agrees, incorporate an earlier measured ridge bearing.
    delta = np.roll(P, -1, axis=0) - P
    w = np.linalg.norm(delta, axis=1)
    a = np.arctan2(delta[:, 1], delta[:, 0])
    z = np.exp(4j * a) @ w
    if r[8] and len(r[8]) >= 6:
        prior = r[8][0] * np.pi / 720
        if abs(np.sin(2 * (prior - np.angle(z) / 4))) < 0.19:
            z += 0.5 * w.sum() * np.exp(4j * prior)
    return np.angle(z) / 4


def fit(f, row, g, fold, stats):
    """Cover each wing with observed planes and locate a new eave.
    Folds 0 to 2 fit the surface. Fold 3 accepts or rejects the assembled
    roof. Fold 4 is reserved for the post-registration comparison.
    """
    fid, ring, base, w, t, k, n, style = row[:8]
    stats["tried"] += 1
    P = np.reshape(ring, (-1, 2)) * 0.1
    start = P.min(axis=0)
    P -= start
    G = np.column_stack((g[:, :2] + 0.5 - start, g[:, 2] * 0.001))
    train = G[fold < 3]
    X = train[:, :2]
    Y = train[:, 2]
    low, high = np.quantile(Y, [0.05, 0.97])
    if low < 1.97 or high > t * 0.1 + 1.27 or high < low + 0.29 or high < t * 0.1 - 1.29:
        stats["profile"] += 1
        return
    floor = round(max(n * 2.32, min(w * 0.1 - 0.2, low - 0.37)), 1)
    a = axis(P, row)
    result = np.zeros(64, dtype="f8")
    size = f(
        P.ctypes.data,
        len(P),
        train.ctypes.data,
        len(train),
        a,
        floor,
        t * 0.1,
        result.ctypes.data,
    )
    if size <= 0:
        stats["plane" + str(size)] += 1
        return
    count = int(result[0])
    end = count * 3 + 1
    masks = result[end:size].astype(int)
    ids = np.arange(count)
    codes = ids[((1 << ids) & np.bitwise_or.reduce(masks)) != 0]
    terms = [np.flatnonzero(((1 << codes) & m) > 0).tolist() for m in masks]
    planes = np.round(np.reshape(result[1:end], (-1, 3))[codes], 4)
    H = levels(X, terms, planes, floor)
    rough = abs(Y - H)
    if np.mean(np.minimum(rough, 0.97)) > 0.16 or np.mean(rough < 0.108) < 0.66:
        stats["rough"] += 1
        return
    edges = np.asarray(sh.segmentize(sh.Polygon(P).exterior, 0.28).coords)
    edgeH = levels(edges, terms, planes, floor)
    wall = round(max(n * 2.41, min(w * 0.1 + 0.5, np.quantile(edgeH, 0.024))), 1)
    if abs(w * 0.1 - wall) > 0.63 or wall > n * 3.71 or min(edgeH) < wall - 0.61:
        stats["edge"] += 1
        return
    peak = max(np.max(edgeH), np.max(H))
    if (
        peak - wall < 0.38
        or peak > high + 0.79
        or peak > t * 0.1 + 0.99
        or peak < t * 0.1 - 1.13
    ):
        stats["peak"] += 1
        return
    G = G[fold != 4]
    g = g[fold != 4]
    fold = fold[fold != 4]
    H = levels(G[:, :2], terms, planes, wall)
    e = np.abs(H - G[:, 2])
    r = np.abs(g[:, 3] * 0.001 - G[:, 2])

    def check(mask, err, thr):
        b = e[mask]
        return (
            np.mean(np.minimum(b, 0.97)) < err
            and np.mean(b > 0.22) < thr
            and np.median(b) < 0.079
        )

    if not check(fold < 3, 0.107, 0.12):
        stats["fit"] += 1
        return
    guard = fold == 3
    if (
        not check(guard, 0.144, 0.18)
        or np.mean(e[guard]) > 0.219
        or np.mean(np.minimum(r[guard], 1) - np.minimum(e[guard], 1)) < 0.075
    ):
        stats["guard"] += 1
        return
    stats["accepted"] += 1
    m = dict(id=fid, w=wall, n=n, F=terms, P=planes.tolist(), peak=round(peak, 4))
    return encode(row, m)


def eligible(row, mae, zone, _interior):
    # Do not interpret heights likely to be maxima as cell-centre samples.
    return not zone[2] and zone[1] < 0.625 and 1 <= row[6] <= 2 and mae[0] > 0.145


def propose(root, solver):
    start = monotonic()
    stats = Counter()
    f = get_solver(solver)
    with (root / "fits.jsonl").open("w") as dst:
        for i, (key, row, _, _, g, fold) in enumerate(table(root, eligible)):
            profile = fit(f, row, g, fold, stats)
            if profile is not None:
                print(
                    json.dumps([key, row[0], row[10], "dsm", profile], separators=(",", ":")),
                    file=dst,
                )
            if (i + 1) % 10000 == 0:
                print(i + 1, stats, round(monotonic() - start, 2), flush=True)
    print(stats, round(monotonic() - start, 2))


def check(root, dsm, dem):
    """Screen the mapped perimeter using 60 cm colour edges and independent
    outer-wall supports. Save exact sample coordinates for mesh verification.
    """
    with (root / "fits.jsonl").open() as f:
        ids = {q[1]: q for q in map(json.loads, f)}
    counts = Counter()
    start = monotonic()
    pages = grids.fit.catalogue(dsm)
    prior = None
    with (root / "accepted.jsonl").open("w") as result, gzip.open(
        root / "guard.gz", "wt"
    ) as guard, gzip.open(root / "held.gz", "wt") as held:
        for key, r, *_ in table(root, lambda row, *args: row[0] in ids):
            counts["seen"] += 1
            entry = ids[r[0]]
            if key != prior:
                prior = key
                image = photo.photo(key)
                if image is not None:
                    surface, ground = grids.grids(pages[key], dem)
            if image is None:
                counts["missing"] += 1
                continue
            test = photo.accept([*r[:9], r[1], entry[-1]], image, surface, ground, counts)
            if not test:
                continue
            note, gate, private = test
            print(json.dumps(entry + [note], separators=(",", ":")), file=result)
            for sample, out in [(gate, guard), (private, held)]:
                pts = np.array(sample)
                pts[:, :2] += 0.5
                print(
                    json.dumps([r[0], np.round(pts, 3).tolist()], separators=(",", ":")),
                    file=out,
                )
            if counts["supported"] % 1000 == 0:
                print(key, counts, round(monotonic() - start, 2), flush=True)
    print(counts, round(monotonic() - start, 2))


def run(plan, dsm, dem, root, stage):
    root.mkdir(exist_ok=True, parents=True)
    lib = root.resolve() / "cells.so"
    if stage != "check":
        source = Path(__file__).with_suffix(".cpp")
        subprocess.run(
            ["c++", "-std=c++17", "-O3", "-fPIC", "-shared", source, "-o", lib], check=True
        )
    if stage in ("all", "collect"):
        collect(plan, dsm, dem, root, lib)
    if stage in ("all", "fit"):
        propose(root, lib)
    if stage in ("all", "check"):
        check(root, dsm, dem)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for name in ("plan", "dsm", "dem", "root"):
        parser.add_argument(name, type=Path)
    parser.add_argument("--stage", choices=["collect", "fit", "check", "all"], default="all")
    run(**vars(parser.parse_args()))
