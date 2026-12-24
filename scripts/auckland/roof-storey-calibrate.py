"""Test a small horizontal step bias against single returns, grouped by tile."""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np

plan = import_module("roof-storey")


def inset(fixed, params, distance):
    # Only an internal, unanchored jump may move. Push the complete line
    # back, including perpendicular returns. Keep the local pitch and the
    # original perimeter of the roof. Reject slivers and reversals.
    angle, boxes, joints, fits = params
    moves = {}
    for a, b, x, z, u, w in joints:
        if x == u:
            j, pos = 0, x
            normal = 1 if w > z else -1
        else:
            j, pos = 1, z
            normal = 1 if x > u else -1
        if min(abs(t - pos) for t in fixed[j]) < 0.02:
            continue
        move = round(pos - distance * normal, 2)
        if min(abs(t - move) for t in fixed[j]) < 0.286:
            continue
        moves[j, pos] = move
    if not moves:
        return params, 0

    def point(j, x):
        return moves.get((j, x), x)

    spans = [[k, point(0, l), point(0, r), point(1, p), point(1, q)] for k, l, r, p, q in boxes]
    if min(min(r - l, q - p) for k, l, r, p, q in spans) < 0.286:
        return params, 0
    edges = [[a, b, point(0, x), point(1, z), point(0, u), point(1, w)] for a, b, x, z, u, w in joints]
    return [angle, spans, edges, fits], len(moves)


def measure(q, cloud, distances):
    _, _, ring, fields, params, *_ = q
    xyz = np.array(cloud)
    fixed = plan.frame(np.reshape(ring, (-1, 2)) * 0.1)[-1]
    local = (xyz[:, :2] - np.array(ring[:2]) * 0.1) @ plan.basis(params[0])
    _, bins = np.unique(np.floor(xyz[:, :2] * 2), axis=0, return_inverse=True)
    count = np.bincount(bins)
    risk = []
    for d in distances:
        (_, boxes, _, fits), changes = inset(fixed, params, d)
        if d == 0 and not changes:
            return None
        group = plan.assign(local, boxes)
        assert np.all(group >= 0)
        prediction = plan.heights(local, group, fits)
        delta = abs(xyz[:, 2] - fields[0] * 0.1 - prediction)
        cells = np.bincount(bins, delta) / count
        risk.append([delta.mean(), cells.mean()])
    return np.asarray(risk)


def evaluate(offers, las, log):
    sites = {r[0]: r for _, r in offers}
    records = dict(map(json.loads, gzip.open(las, "rt")))
    tiles = {
        int(fid): tile
        for tile, fid, n in (s.split() for s in log.read_text().splitlines() if s[0] in "AB")
    }
    keys = sorted(set(tiles.values()))
    test = [0.0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45]
    measured = {k: measure(sites[k], c, test) for k, c in records.items()}
    for part in range(2):
        sample = np.array(
            [v for k, v in measured.items() if v is not None and keys.index(tiles[k]) % 2 == part]
        )
        average = sample[:, :, 1].mean(axis=0)
        better = (sample[:, :, 1] < sample[:, :1, 1] - 0.003).sum(axis=0)
        worse = (sample[:, :, 1] > sample[:, :1, 1] + 0.003).sum(axis=0)
        # Choose a modest correction by the number of homes improved.
        # Break ties by mean cell error across the same homes.
        if part == 0:
            pos = min(range(len(test)), key=lambda i: (worse[i] - better[i], average[i]))
        print(keys[part::2], len(sample), average.round(4), better.tolist(), worse.tolist())
        print("Selected", test[pos], "mean", average[0], average[pos])
    veto = {k for k, v in measured.items() if v is not None and (v[pos] > v[0] + 0.003).any()}
    return test[pos], veto


def run(fits, las, log, out):
    offers = list(map(json.loads, fits.open()))
    correction, veto = evaluate(offers, las, log)
    totals = Counter()
    with out.open("w") as f:
        for key, q in offers:
            fixed = plan.frame(np.reshape(q[2], (-1, 2)) * 0.1)[-1]
            shifted, n = inset(fixed, q[4], correction)
            if q[0] in veto:
                totals["veto"] += 1
            elif n:
                q[4] = shifted
                q[6][0] = round(sum(abs(u - x) + abs(w - z) for _, _, x, z, u, w in shifted[2]), 2)
                totals["shift"] += 1
            else:
                totals["original"] += 1
            print(json.dumps([key, q], separators=(",", ":")), file=f)
    print(totals)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ["fits", "las", "log", "out"]:
        p.add_argument(name, type=Path)
    run(**vars(p.parse_args()))
