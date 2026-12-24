"""Verify the approved shifts from raw 2024 points, entirely offline.

    python3 scripts/auckland/alignment-returns.py CACHE

Read alignment-returns.md for the public point clouds, metre DEM and
the separate checks of surface steps, aerial alignment and clearance.
"""

import argparse
import base64
from collections import defaultdict
import gzip
import json
from pathlib import Path

import cv2
import laspy
import numpy as np
import rasterio
import shapely as sh

cv2.setNumThreads(1)
GRIDS = {4941: "AZ31_10000_0505", 4942: "AZ31_10000_0505", 5033: "AZ31_10000_0504"}


def source(file):
    packet = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
    length = int.from_bytes(packet[16:20], "little")
    return {r[0]: r for r in json.loads(packet[-length:])["b"]}


def fingerprint(row):
    assert len(row) <= 11 or not row[11]
    h = 2166136261
    for v in [row[2], len(row[1]), *row[1]]:
        h = ((h ^ v) * 16777619) & 0xFFFFFFFF
    return h


def local_points(path, bounds):
    """Point records are x east, z south, elevation, class, echo number."""
    groups = defaultdict(list)
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for points in reader.chunk_iterator(300000):
            x = (np.asarray(points.x) - 1756000).astype("f4")
            z = (5919600 - np.asarray(points.y)).astype("f4")
            for fid, (lo, hi) in bounds.items():
                use = (x > lo[0]) & (x < hi[0]) & (z > lo[1]) & (z < hi[1])
                if not use.any():
                    continue
                values = np.stack(
                    (
                        x[use],
                        z[use],
                        np.asarray(points.z)[use],
                        np.asarray(points.classification)[use],
                        np.asarray(points.return_number)[use],
                    ),
                    axis=1,
                )
                groups[fid].append(values.astype("f4"))
    return {k: np.vstack(v) for k, v in groups.items()}


def vote(q, h, p, lo, hi):
    # Each return votes at its original coordinate with 10 cm quantization.
    # Ignore low canopy, multi-hit vegetation and distant rooftop equipment.
    x, z, _, c, ordinal = q.T
    building = (c == 6) & (h >= 1.7) & (h < 13) & (ordinal == 1)
    negative = (h < 1.25) & np.isin(c, [1, 2, 3, 4]) & (ordinal == 1)
    labels = np.where(building, 1, np.where(negative, -1, 0)).astype("f4")
    edges = np.floor((q[:, :2] - lo) * 10).astype(int)
    extent = (hi - lo) * 10
    p0 = (p - lo) * 10
    pad = 46
    nx, nz = extent
    rowcol = tuple(edges[:, ::-1].T)
    splits = (
        np.floor(x.astype(float) / 2.3) + 2 * np.floor(z.astype(float) / 2.3)
    ).astype(int) % 5
    votes = np.zeros((5, nz, nx), "f4")
    np.add.at(votes, (splits, *rowcol), labels)
    # A shared overhang is fitted only for the optical/laser roof boundary.
    trial = np.arange(-0.2, 0.81, 0.1)
    field = np.zeros((len(trial), 5, 2 * pad + 1, 2 * pad + 1), "f4")
    for i, radius in enumerate(trial):
        outline = sh.Polygon(p0).buffer(radius * 10, join_style="mitre")
        if outline.geom_type != "Polygon":
            continue
        shape = np.zeros(((nz - 2 * pad) * 3, (nx - 2 * pad) * 3), "u1")
        points = np.rint(((np.array(outline.exterior.coords) - pad) * 3 - 0.5)).astype(
            int
        )
        cv2.fillPoly(shape, [points], 255)
        kernel = cv2.resize(
            shape, (nx - 2 * pad, nz - 2 * pad), interpolation=cv2.INTER_AREA
        ) / np.float32(255)
        kernel = cv2.GaussianBlur(kernel, (7, 7), 1.15)
        for j in range(5):
            field[i, j] = cv2.matchTemplate(votes[j], kernel, cv2.TM_CCORR)
    zgrid, xgrid = np.indices((pad * 2 + 1, pad * 2 + 1)) - pad
    region = np.hypot(zgrid, xgrid) <= 44

    def best(s):
        w = np.where(region[None, :, :], s, -1e6)
        o, j, i = np.unravel_index(np.argmax(w), w.shape)
        return int(o), int(j), int(i)

    train = field[:, [0, 1, 3, 4]].sum(1)
    k, j, i = best(train)
    tx, tz = i - pad, j - pad
    baseline = np.argmax(train[:, pad, pad])
    test = field[:, 2]
    gain = test[k, j, i] - test[baseline, pad, pad]
    held_total = int(np.count_nonzero((labels != 0) & (splits == 2)))
    d = np.hypot(zgrid - tz, xgrid - tx)
    gap = np.max(train) - np.max(train[:, d >= 7])
    fold = []
    for n in range(5):
        a, b, c = best(field.sum(1) - field[:, n])
        fold.append(
            [
                c - pad,
                b - pad,
                float(trial[a]),
                float(field[a, n, b, c] - field[baseline, n, pad, pad]),
            ]
        )
    err = np.linalg.norm(np.array(fold)[:, :2] - [tx, tz], axis=1)
    return dict(
        fit=[int(tx), int(tz)],
        overhang=round(float(trial[k]), 1),
        gap=round(float(gap), 2),
        training=int(np.count_nonzero((labels != 0) & (splits != 2))),
        held_count=held_total,
        held_net=float(gain),
        max_spread=float(err.max()),
        worst_net=min(x[3] for x in fold),
        folds=fold,
    )


def reserve(points, ring, edge):
    # Keep two groups of 70 cm squares out of the ridge fit. This uses
    # the original ring order and only classified first building returns.
    x, z, _, building, ordinal = points.T
    inside = sh.contains_xy(sh.Polygon(ring).buffer(-0.15), x, z)
    use = inside & (building == 6) & (ordinal == 1)
    q = points[use, :3].astype(float)
    delta = ring[(edge + 1) % len(ring)] - ring[edge]
    c, s = delta / np.linalg.norm(delta)
    u, w = ((q[:, :2] - ring[edge]) @ [[c, s], [s, -c]]).T
    part = (np.floor(u * 1.4) + np.floor(w * 1.4) * 2) % 5
    held = np.isin(part, [2, 4])
    assert held.sum() >= 140 and (~held).sum() >= 240
    return q[held].round(6).tolist()


def main(cache, root, checks):
    data = json.loads(Path(__file__).with_suffix(".json").read_text())
    jobs = defaultdict(dict)
    sites = json.loads(Path(__file__).with_name("alignment-ridges.json").read_text()) if checks else []
    edges = {site["id"]: site["edge"] for site in sites}
    controls = {}
    rings = {}
    expected = {}
    for page, fid, stamp, east, south in data:
        row = source(root / "Auckland-data/sheets" / (page + ".js"))[fid]
        assert stamp == fingerprint(row), f"Source plan changed: {fid}"
        plan = np.reshape(row[1], (-1, 2)) * 0.1 + np.array(page.split("_"), int) * 1200
        low = np.floor(plan.min(0)).astype(int) - 8
        high = np.ceil(plan.max(0)).astype(int) + 8
        column = int(np.floor(plan[:, 0].mean() / 480))
        row = int(np.floor((plan[:, 1].mean() + 26400) / 720))
        tile = (row % 50 + 1) * 100 + column % 50 + 1
        x0, z0 = column * 480, row * 720 - 26400
        assert tile in GRIDS
        assert np.all(low >= [x0, z0]) and np.all(high <= [x0 + 480, z0 + 720])
        jobs[tile][fid] = low, high
        rings[fid] = plan
        expected[fid] = [east, south]
    for tile, bounds in jobs.items():
        with rasterio.open(cache / (GRIDS[tile] + ".tiff")) as dem:
            assert dem.crs.to_epsg() == 2193 and dem.res == (1.0, 1.0)
            path = cache / f"CL2_AZ31_2024_1000_{tile}.laz"
            if not path.exists():
                path = cache / f"AZ31_{tile}.laz"
            for fid, q in local_points(path, bounds).items():
                lo, hi = bounds[fid]
                x = int(lo[0] + 1756000 - dem.bounds.left)
                z = int(lo[1] - 5919600 + dem.bounds.top)
                nx, nz = hi - lo
                surface = dem.read(1, window=((z, z + nz), (x, x + nx)))
                coords = np.floor(q[:, :2] - lo).astype(int)
                h = q[:, 2] - surface[coords[:, 1], coords[:, 0]]
                result = vote(q, h, rings[fid], lo, hi)
                if fid in edges:
                    translated = rings[fid] + np.array(result["fit"]) * 0.1
                    controls[fid] = reserve(q, translated, edges[fid])
                assert result["fit"] == expected.pop(fid), (fid, result)
                assert result["worst_net"] >= 8 and result["max_spread"] <= 3
                assert result["gap"] >= 15
                print(
                    fid,
                    result["fit"],
                    "dm, minimum held-out gain",
                    round(result["worst_net"], 1),
                )
    assert not expected, expected
    if checks:
        assert controls.keys() == edges.keys()
        checks.write_text(json.dumps(controls, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--checks", type=Path, help="Write reserved roof returns for the mesh test")
    options = parser.parse_args()
    main(options.cache, options.root, options.checks)
