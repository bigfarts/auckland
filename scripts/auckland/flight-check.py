"""Measure held-out photo alignment using the browser's packed lookup."""

import argparse
import json
from importlib import import_module
from pathlib import Path
import subprocess

import cv2
import numpy as np
from offset_lean import gradients, sample_scores
from vehicle_crossings import sheet

grid = import_module("flight-grid")
# Threshold selection used these pages, never the remaining test plans.
pilot = set("6_10 3_0 -1_0 -8_-6 10_16 -3_3 0_0 1_3 4_8 -9_5 11_11 16_19".split())


def query(coordinates):
    text = subprocess.run(
        ["node", "test/flight-slope.mjs", "--samples"],
        input=json.dumps(coordinates.tolist()),
        text=True,
        stdout=subprocess.PIPE,
        check=True,
    ).stdout
    return np.array([p or [0] * 4 for p in json.loads(text)], float)


def score(q, p):
    u, v = (p / grid.step + grid.rad).T
    rows = np.arange(len(q))
    x, z = np.floor(u).astype(int), np.floor(v).astype(int)
    i = x + grid.span * z
    a, b = u - x, v - z
    return ((1 - a) * q[rows, i] + a * q[rows, i + 1]) * (1 - b) + (
        (1 - a) * q[rows, i + grid.span] + a * q[rows, i + grid.span + 1]
    ) * b


def report(tag, meta, profiles, pred):
    print(tag, len(meta), "test plans")
    if not len(meta):
        return
    v = meta[:, 6:8]
    h = meta[:, 3]
    clear = (meta[:, 8] > 0.041) & (np.max(abs(v), axis=1) < 0.445) & (meta[:, 10] > 0.28)
    shift = pred[:, :2]
    before = np.linalg.norm(v, axis=1) * h
    after = np.linalg.norm(v - shift, axis=1) * h
    reverse = np.linalg.norm(v + shift, axis=1) * h
    base = profiles[:, grid.null]
    actual = score(profiles, shift)
    opposite = score(profiles, -shift)
    for name, keep in [("all", pred[:, 2] > 0), ("quality", pred[:, 2] >= 0.67)]:
        if not keep.any():
            continue
        print(
            name,
            "covered",
            int(keep.sum()),
            "direct edge scores",
            np.round([base[keep].mean(), actual[keep].mean(), opposite[keep].mean()], 4),
            "stronger",
            int(np.sum(keep & (actual > base))),
        )
        good = keep & clear
        if not good.any():
            continue
        print(
            "distinct peaks",
            int(good.sum()),
            "of",
            int(clear.sum()),
            "better",
            int((after[good] < before[good]).sum()),
            "worse by >0.4m",
            int((after[good] > before[good] + 0.4).sum()),
        )
        for desc, error in [("zero", before), ("forward", after), ("reversed", reverse)]:
            print(desc, "p50 p75 p90", np.round(np.percentile(error[good], [50, 75, 90]), 4))
    # Distinct plan examples across the full range of observed gains.
    valid = np.flatnonzero(clear & (pred[:, 2] > 0))
    if len(valid) > 5:
        valid = valid[np.argsort((before - after)[valid])]
        for i in valid[np.floor((len(valid) - 1) * np.array([0.1, 0.25, 0.5, 0.75, 0.9])).astype(int)]:
            print(
                "sample",
                int(meta[i, 0]),
                np.round(meta[i, 1:4], 2),
                np.round(pred[i], 4),
                round(before[i], 3),
                round(after[i], 3),
            )


def details(work):
    batch = []
    for path in sorted(work.glob("*.npz")):
        if path.stem in pilot:
            continue
        with np.load(path) as part:
            rows = part["tests"]
            if not len(rows):
                continue
            rows[:, 1:3] += np.array(path.stem.split("_"), int) * 1200
            batch.append((rows, part["profiles"]))
    rows, profiles = map(np.vstack, zip(*batch))
    prod = query(rows[:, 1:3])
    report("60 cm", rows, profiles.astype("f") / 150, prod)
    return rows, prod


def fine(cache, folders, rows, pred, limit):
    # Re-evaluate separate colour-gradient profiles on fully contained
    # 15 cm overview blocks. Shared acquisition, different sampling.
    control = import_module("entrance-controls")
    block = control.Cache(folders)
    pages = {}
    for i in np.flatnonzero(pred[:, 2] > 0):
        ident, x, z = rows[i, :3]
        name, b, ox, oz = control.keyAt((x, z))
        source = block.tile(name).get(b)
        if source:
            sx, sz = int(x // 1200), int(z // 1200)
            pages.setdefault(f"{sx}_{sz}", []).append(
                (i, int(ident), source, np.array([ox, oz]) - [sx * 1200, sz * 1200])
            )
    patches = sorted(pages, key=lambda k: (-len(pages[k]), k))[:limit]
    saved, profiles, actual = [], [], []
    for k in patches:
        labels, ids = grid.labels(k)
        _, surface = sheet(cache, k)
        edges = grid.raster_edges(surface)
        x, z, h, gx, gz, _ = edges.T
        owners = labels[(z + gz * 1.24).astype(int), (x + gx * 1.24).astype(int)]
        outer = labels[(z - gz * 1.72).astype(int), (x - gx * 1.72).astype(int)]
        active = owners != outer
        for i, ident, path, origin in pages[k]:
            e = edges[(ids[owners] == ident) & active].copy()
            e[:, :2] -= origin
            image = cv2.imread(str(path))
            if image is None:
                raise ValueError(str(path))
            area, valid = gradients(image, 0.15, 0.30)
            ix = np.floor(e[:, :2] / 0.15).astype(int)
            keep = np.all((ix >= 0) & (ix < 512), 1)
            e, ix = e[keep], ix[keep]
            # Entire direction search must be within valid imagery,
            # including both axes at their most extreme trial.
            edge = np.minimum(ix, 511 - ix).min(axis=1) * 0.15
            margin = np.minimum(edge, valid[ix[:, 1], ix[:, 0]])
            e = e[margin > 0.69 * e[:, 2] + 0.81]
            if len(e) < 19:
                continue
            axes = np.linalg.eigvalsh(e[:, 3:5].T @ e[:, 3:5] / len(e))
            if axes[0] < 0.155:
                continue
            E = sample_scores(e, area, grid.alpha.astype("f"), 0.15).mean(1)
            v, gap, top = grid.peak(E[None])
            if top[0] <= 0.04:
                continue
            target = rows[i].copy()
            target[3] = e[:, 2].mean()
            target[6:9] = [*v[0], gap[0]]
            target[10] = top[0]
            saved.append(target)
            profiles.append(E)
            actual.append(pred[i])
    report(f"15 cm on {len(patches)} pages", np.array(saved), np.array(profiles), np.array(actual))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--blocks", type=Path, nargs="+")
    parser.add_argument("--limit", type=int, default=48)
    args = parser.parse_args()
    rows, pred = details(args.work)
    if args.cache and args.blocks:
        fine(args.cache, args.blocks, rows, pred, args.limit)
