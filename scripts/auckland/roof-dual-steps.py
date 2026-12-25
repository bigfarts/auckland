"""Fit distinct upper roofs and side wings using evidence from two different survey years."""

from collections import Counter
from pathlib import Path
from importlib import import_module
import gzip
import json
from argparse import ArgumentParser
import numpy as np

solver = import_module("roof-storey-grade")
shape = solver.plan


def solve(row, raw, stats):
    k, d, h, stable = np.reshape(raw, (-1, 4)).T
    d, h = d * 0.001, h * 0.001
    x, z = k % 1200, k // 1200
    fold = (x + 3 * z) % 5
    ok = stable.astype(bool)
    p = np.column_stack((k[ok], np.rint(d[ok] * 1000).astype(int)))
    candidate = solver.trial(row, p, stats)
    if not candidate:
        return
    stats["trial"] += 1
    # Verify the same quantised roof on the historical surface. Request
    # improvement on the last fold for each generation in turn.
    angle, rect, joints, faces = candidate[4]
    xy = np.column_stack([x, z]) + 0.5
    points = (xy - np.array(row[1][:2]) * 0.1) @ shape.basis(angle)
    index = shape.assign(points, rect)
    if np.min(index) < 0:
        return
    predicted = shape.heights(points, index, faces)
    old = shape.control.elevation(row, xy, row[8], row[3]) if row[7] else np.full(len(k), row[12])
    use = (fold == 4) & ok
    if use.sum() < 10:
        return
    for y in [d, h]:
        before, after = np.abs(old - y), np.abs(predicted - y)
        if after[use].mean() > 0.325 or after[use].mean() + 0.101 > before[use].mean():
            return
        if after[ok].mean() > 0.295 or np.quantile(after[ok], 0.82) > 0.392:
            return
        if after[ok].mean() + 0.142 > before[ok].mean():
            return
    # Include unstable cells in a second full-interior screen. Flat spots
    # with tree cover should not be able to hide a misplaced transition.
    if np.mean(abs(predicted - d)) + 0.11 > np.mean(abs(old - d)):
        return
    if np.mean(abs(predicted - d)) > 0.42:
        return
    if np.mean(abs(predicted - h)) + 0.075 > np.mean(abs(old - h)):
        return
    if np.mean(abs(predicted - h)) > 0.46:
        return
    stats["older"] += 1
    keep = fold == 4
    controls = [
        [int(a), int(b), round(c + row[2] * 0.1, 3)] for a, b, c in zip(x[keep], z[keep], d[keep])
    ]
    return candidate, controls


def trial(line):
    key, r, raw = json.loads(line)
    stats = Counter(plans=1)
    result = solve(r, raw, stats)
    return key, r[0], result, stats


def run(src, out, controls, jobs=1):
    from multiprocessing import Pool

    stats = Counter()
    with gzip.open(src, "rt") as rows, out.open("w") as dest, gzip.open(controls, "wt") as ct, Pool(
        processes=jobs
    ) as pool:
        for key, id, result, batch in pool.imap(trial, rows, chunksize=64):
            stats.update(batch)
            if result:
                item, test = result
                print(json.dumps([key, item], separators=(",", ":")), file=dest)
                print(json.dumps([id, test], separators=(",", ":")), file=ct)
            if stats["plans"] % 1000 == 0:
                print(stats)
    print(stats)


check = import_module("roof-storey-check")


def review(fits, output, files):
    records = []
    for key, proposal in map(json.loads, fits.open()):
        origin = np.array(key.split("_"), int) * 1200
        path = np.reshape(proposal[2], (-1, 2)) * 0.1 + origin
        row = proposal[0], proposal[2]
        records.append((path.min(0), path.max(0), origin, row, proposal))
    seen = set()
    with gzip.open(output, "wt", compresslevel=2) as dest:
        for file in sorted(files, key=lambda f: f.name):
            for fid, points in check.dense.scan(file, records, check.cloud):
                assert fid not in seen
                seen.add(fid)
                print(file.stem, fid, len(points))
                print(json.dumps([fid, points], separators=(",", ":")), file=dest)
        if not seen:
            print("[-1,[]]", file=dest)
    print(len(seen), "plans")


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for key in ("src", "out", "controls", "dense"):
        p.add_argument(key, type=Path)
    p.add_argument("las", nargs="*", type=Path)
    p.add_argument("--jobs", type=int, default=1)
    opts = p.parse_args()
    run(opts.src, opts.out, opts.controls, opts.jobs)
    review(opts.out, opts.dense, opts.las)
