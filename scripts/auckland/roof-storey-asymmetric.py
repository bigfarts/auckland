"""Re-evaluate a supported roof step with off-centre hip and gable planes."""

from argparse import ArgumentParser
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path
import numpy as np

plan = import_module("roof-storey")


def displaced_eaves(xy, y, box, upper, limits=None):
    # At a fixed pitch each potential face must lie above the measured
    # envelope. Start just below the upper support of its residuals.
    l, r, p, q = box
    u, w = xy.T
    depth = np.array([u - l, r - u, w - p, q - w])
    lo, hi = limits or ((4.68, 6.97) if upper else (2.36, 4.12))
    slopes = np.array([0.045, 0.11, 0.175, 0.245, 0.308, 0.369, 0.425, 0.489, 0.561, 0.627])
    bases = y[None, None, :] - depth[None, :, :] * slopes[:, None, None]
    offsets = np.quantile(bases, 0.818, axis=-1).clip(lo, hi)
    pred = offsets[..., None] + depth[None, :, :] * slopes[:, None, None]
    # Single, gabled, hipped and cropped hip sections. Use the simpler
    # family unless adding a face improves the training error.
    sets = [
        [0],
        [1],
        [2],
        [3],
        [0, 1],
        [2, 3],
        [0, 1, 2, 3],
        [0, 1, 2],
        [0, 1, 3],
        [0, 2, 3],
        [1, 2, 3],
    ]
    active = np.asarray([[i in group for i in range(4)] for group in sets])
    penalty = 0.009 * (active.sum(axis=1) - 1)
    offer = np.where(active[:, None, :, None], pred[None, :, :, :], np.inf).min(axis=2)
    loss = np.minimum(1.0, abs(offer - y)).mean(axis=2) + penalty[:, None]
    loss[:4, 6:] = np.inf
    loss[4:, :2] = np.inf
    loss[active.sum(axis=1) * 3 > len(y)] = np.inf
    candidate = np.argmin(loss, axis=1)
    order = np.argsort(loss.min(axis=1))
    # Update all intercepts from their own exposed samples. Refit a
    # common slope across the occupied faces only, using robust weights.
    masks = np.arange(4)[:, None]
    out = []
    for k in order[:3]:
        if not np.isfinite(loss[k].min()):
            continue
        s = slopes[candidate[k]]
        eligible = active[k]
        a = offsets[candidate[k]].copy()
        d1, d2 = (0.024, 0.38) if len(sets[k]) == 1 else (0.12, 0.652)
        for _ in range(5):
            est = np.where(eligible[:, None], a[:, None] + s * depth, np.inf)
            owner = est.argmin(axis=0)
            residual = abs(y - est.min(axis=0))
            weights = (masks == owner) / np.maximum(0.08, residual)
            total = weights.sum(axis=1).clip(min=0.01)
            x0 = (weights * depth).sum(axis=1) / total
            y0 = (weights @ y) / total
            x = depth - x0[:, None]
            s = np.clip((weights * x * y).sum() / max(0.01, (weights * x * x).sum()), d1, d2)
            a = np.clip(y0 - s * x0, lo, hi)
        s = round(s, 3)
        est = np.where(eligible[:, None], a[:, None] + s * depth, np.inf)
        owner = est.argmin(axis=0)
        actual = est.min(axis=0)
        diff = abs(y - actual)
        ok = diff < 0.29
        if any(np.count_nonzero(ok & (owner == j)) < 3 for j in sets[k]):
            continue
        if max(a[eligible]) - min(a[eligible]) > 1.34:
            continue
        value = np.minimum(1.0, diff).mean() + penalty[k]
        planes = [
            [round(a[j] + s * t, 3), s * dx, s * dw]
            for j, (t, dx, dw) in enumerate([(-l, 1, 0), (r, -1, 0), (-p, 0, 1), (q, 0, -1)])
            if eligible[j]
        ]
        out.append((value, planes))
    return min(out, key=lambda q: q[0]) if out else None


def adaptive(xy, y, box, upper):
    old = plan.envelope(xy, y, box, upper)
    if old:
        h = plan.heights(xy, np.zeros(len(y)), [old])
        err = np.minimum(1.0, abs(h - y)).mean()
        if err < 0.11:
            return old
    fit = displaced_eaves(xy, y, box, upper)
    if fit and fit[0] < (0.289 if upper else 0.272) and (not old or fit[0] < err - 0.013):
        return fit[1]
    return old


def propose(row, raw, stats):
    # Shift the level classifier only. Do not bias the measured heights,
    # alter the wall coordinates or select a variant by the final fold.
    for shift, corner in [(0.0, False), (0.42, False), (-0.39, False), (0.0, True)]:
        proposal = plan.trial(
            row, raw, stats, corner=corner, profile=adaptive, shift=shift, local_gain=True
        )
        if proposal:
            return (shift, corner), proposal


def run(cells, out):
    metrics = Counter()
    histogram = Counter()
    with gzip.open(cells, "rt") as data, out.open("w") as dst:
        for key, row, raw in map(json.loads, data):
            metrics["rows"] += 1
            result = propose(row, raw, metrics)
            if result:
                choice, fit = result
                histogram[choice] += 1
                print(json.dumps([key, fit], separators=(",", ":")), file=dst)
            if not metrics["rows"] % 5000:
                print(metrics, histogram, flush=True)
    print(metrics, histogram)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("cells", type=Path)
    p.add_argument("out", type=Path)
    run(**vars(p.parse_args()))
