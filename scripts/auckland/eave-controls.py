"""Compare direct, classified laser returns against the two edge positions.

The control does not participate in registration. Use independent tall
strips for the wall and first returns near the surveyed eave for the lip.
"""

from argparse import ArgumentParser
from pathlib import Path
import json

import laspy
import numpy as np
from scipy.spatial import cKDTree


def sections(file, rows):
    # A coarse mask restricts the index to houses with a candidate edge.
    mask = np.zeros((1280, 1280), "u1")
    parts = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as fp:
        origin = np.array([int(fp.header.mins[0]) - 1756000, 5919600 - int(fp.header.maxs[1])])
        for row in rows:
            poly = np.array(row["ring"]) - origin
            lo = np.floor(poly.min(0)).astype(int) - 2
            hi = np.ceil(poly.max(0)).astype(int) + 3
            assert lo.min() >= 0 and hi.max() <= len(mask)
            mask[lo[1] : hi[1], lo[0] : hi[0]] = 1
        for cloud in fp.chunk_iterator(240000):
            x = (np.asarray(cloud.x) - 1756000 - origin[0]).astype("f4")
            z = (5919600 - np.asarray(cloud.y) - origin[1]).astype("f4")
            use = (mask[z.astype("i4"), x.astype("i4")] > 0) & (np.asarray(cloud.return_number) == 1)
            use &= np.asarray(cloud.classification) == 6
            parts.append(
                np.stack(
                    [x[use], z[use], np.asarray(cloud.z)[use], np.asarray(cloud.number_of_returns)[use]],
                    axis=1,
                ).astype("f4")
            )
    data = np.concatenate(parts)
    del parts
    tree = cKDTree(data[:, :2], leafsize=40, compact_nodes=False, balanced_tree=False)
    for row in rows:
        p = np.asarray(row["ring"]) - origin
        lo, hi = p.min(0), p.max(0)
        q = data[tree.query_ball_point((lo + hi) * 0.5, np.linalg.norm(hi - lo) * 0.5 + 2.25)]
        loc = q[:, :2].astype(float)
        for j, (a, b) in enumerate(zip(p, np.roll(p, -1, axis=0))):
            w = np.linalg.norm(b - a)
            if w < 4.2:
                continue
            u = (b - a) / w
            n = np.asarray([-u[1], u[0]])
            along = (loc - a) @ u
            across = (loc - a) @ n
            keep = (along > 0.52) & (along < w - 0.52) & (abs(across) < 1.5)
            if keep.sum() < 32:
                continue
            top = np.interp(along[keep], np.linspace(0, w, 13), row["height"][j])
            yield row, j, w, along[keep], across[keep], q[keep, 2] - row["base"], top, q[keep, 3]


def evaluate(w, u, d, y, top, returns):
    # The outermost high return is generally just inside the true lip.
    # Report it raw and with an optional finite sampling correction.
    segments = int(np.ceil((w - 1.04) / 1.15))
    bins = ((u - 0.52) / (w - 1.04) * segments).astype(int)
    high = abs(y - top) < 0.84
    positions = np.full(segments, -100.0)
    np.maximum.at(positions, bins[high], d[high])
    usable = positions > -1.25
    edge = None
    if usable.sum() >= 3 and usable.mean() >= 0.76:
        raw = np.median(positions[usable])
        spread = np.median(abs(positions[usable] - raw))
        density = ((d < raw) & (d > raw - 0.84) & high).sum() / ((w - 1.04) * 0.84)
        if spread < 0.197 and density >= 3.78:
            correction = np.clip(np.log(2) / ((w - 1.04) * density / segments), 0.039, 0.135)
            edge = [float(raw), float(raw + correction), int(high.sum())]
    # Search the entire strip symmetrically. No sign, relationship to the
    # lip or pre-selected setback is required to identify a vertical face.
    wall = None
    low = (y >= 0.45) & (y < top - 0.59) & (returns == 1)
    if low.sum() >= 9:
        m = np.rint(d[low] * 25).astype(int) + 40
        hist = np.convolve(np.bincount(m, minlength=81), np.ones(5), mode="same")
        hits = low & (abs(d - (hist.argmax() - 40) * 0.04) < 0.101)
        if hits.sum() >= 7:
            center = np.median(d[hits])
            hits = low & (abs(d - center) < 0.103)
            lo, hi = np.percentile(y[hits], [8, 92])
            if (
                hits.sum() >= 9
                and np.median(abs(d[hits] - center)) < 0.053
                and hi - lo > 0.84
                and np.ptp(u[hits]) > 1.82
                and len(np.unique(np.floor(y[hits] / 0.32))) >= 4
                and len(np.unique(np.floor(u[hits] / 0.8))) >= 4
            ):
                wall = [float(center), int(hits.sum())]
    return edge, wall


def compare(plans, candidates, files):
    masks = {r[0]: r[1:3] for key, rows in map(json.loads, candidates.open()) for r in rows}
    data = []
    for file in files:
        rows = [q for q in plans[file.stem] if q["id"] in masks and q["stamp"] == masks[q["id"]][0]]
        if not rows:
            continue
        for row, j, *args in sections(file, rows):
            edge, wall = evaluate(*args)
            if edge or wall:
                data.append(
                    [
                        file.stem,
                        row["id"],
                        j,
                        row["over"],
                        bool(masks[row["id"]][1] & (1 << j)),
                        edge,
                        wall,
                    ]
                )
        print(file.stem, len(rows), len(data), flush=True)
    return data


def summary(data, selected):
    for name, index in [("raw", 0), ("lip", 1), ("wall", 2)]:
        samples = []
        for key, fid, j, over, target, edge, wall in data:
            if not selected(fid, j, target):
                continue
            if index == 2:
                if not wall:
                    continue
                difference = -wall[0]
            else:
                if not edge:
                    continue
                difference = over - edge[index]
            samples.append([abs(difference), abs(difference - 0.236)])
        if not samples:
            continue
        previous, after = np.array(samples).T
        print(
            name,
            len(samples),
            round(previous.mean(), 4),
            round(after.mean(), 4),
            int((after < previous).sum()),
            "improved",
            int((after > previous).sum()),
            "worse",
        )


def main():
    import sys

    if sys.argv[1:2] == ["--catalogue"]:
        bounds = {}
        for path in map(Path, sys.argv[2:]):
            with laspy.open(path) as src:
                x, y, _ = src.header.mins
                r, b, _ = src.header.maxs
                bounds[path.stem] = [
                    int(x) - 1756000,
                    5919600 - int(b),
                    int(r) - 1756000,
                    5919600 - int(y),
                ]
        print(json.dumps(bounds))
        return
    parser = ArgumentParser(description=__doc__)
    for arg in ["plans", "candidates", "registered"]:
        parser.add_argument(arg, type=Path)
    parser.add_argument("tiles", nargs="+", type=Path)
    args = parser.parse_args()
    registered = {(row[1], row[2]) for row in json.loads(args.registered.read_text())}
    data = compare(json.loads(args.plans.read_text()), args.candidates, args.tiles)
    print("Before service and clearance exclusions")
    summary(data, lambda fid, j, test: test)
    print("Hypothetical shift of unselected sides on those houses")
    summary(data, lambda fid, j, test: not test)
    print("Registered edges")
    summary(data, lambda fid, j, test: (fid, j) in registered)


if __name__ == "__main__":
    main()
