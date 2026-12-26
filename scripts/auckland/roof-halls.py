"""Resolve cross-sections of larger buildings from the 2024 Auckland surface survey.

Only the first three sublattices fit each piece. The fourth is a veto.
The last is reported separately on the frozen rendered models.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import gzip
import json
import numpy as np
import rasterio as rio
import shapely as sh

from replacement_sites import photo
from roof_wing_edges import confirm

catalogue = import_module("roof-wing").catalogue


def partitions(v, y, penalty):
    # Dynamic programming on a cross section every 0.9 m. Each bin
    # contributes the median, not the peak of a skylight or parapet.
    groups = np.floor((v - v.min()) / 0.9).astype(int)
    order = np.lexsort((y, groups))
    n = np.bincount(groups)
    stops = n.cumsum()
    ok = n >= 2
    if ok.sum() < 5:
        return
    x = np.bincount(groups, v)[ok] / n[ok]
    med = (y[order[stops[ok] - 1 - (n[ok] - 1) // 2]] + y[order[stops[ok] - 1 - n[ok] // 2]]) * 0.5
    N = len(x)
    values = np.stack([x, med, x * x, med * med, x * med], axis=1)
    F = np.vstack([np.zeros((1, 5)), values.cumsum(0)])
    cost = np.full(N + 1, np.inf)
    cost[0] = 0.0
    tail = [-1] * (N + 1)
    # Four occupied bins are the minimum evidence for one panel.
    for j in range(4, N + 1):
        sx, sy, xx, yy, xy = (F[j] - F[: j - 3]).T
        weight = np.arange(j, 3, -1)
        X = xx - sx * sx / weight
        Y = yy - sy * sy / weight
        C = xy - sx * sy / weight
        slope = (C / np.maximum(X, 1e-5)).clip(-0.55, 0.55)
        fit = cost[: j - 3] + Y - slope * (2 * C - slope * X) + penalty
        k = int(fit.argmin())
        cost[j] = fit[k]
        tail[j] = k
    splits = []
    k = tail[N]
    while k > 0:
        splits.append(0.5 * (x[k] + x[k - 1]))
        k = tail[k]
    return splits[::-1]


def reg(x, y):
    if len(x) < 11 or np.ptp(x) < 2.55:
        return
    w = np.ones(len(x))
    for i in range(5):
        mx = w @ x / w.sum()
        my = w @ y / w.sum()
        x0 = x - mx
        s = (w * x0) @ (y - my) / max(0.01, (w * x0) @ x0)
        if i == 4 and abs(s) < 0.015 and abs(s) * np.ptp(x) < 0.22:
            s = 0.0
        h = my - mx * s
        w = np.minimum(1.0, 0.13 / np.maximum(0.025, np.abs(y - s * x - h)))
    return np.array([s, h])


def cross(v, y, start, end, penalty):
    cuts = partitions(v, y, penalty)
    continuous = set()
    if cuts is None or len(cuts) > 12:
        return
    index = np.searchsorted(cuts, v)
    pieces = []
    for k in range(len(cuts) + 1):
        a = reg(v[index == k], y[index == k])
        if a is None or abs(a[0]) > 0.605:
            return
        pieces.append(a)
    for k, t in enumerate(cuts):
        s, h = pieces[k] - pieces[k + 1]
        if abs(t * s + h) < 0.30 or abs(s) > 0.041 and abs(t * s + h) < 1.37 * abs(s):
            if abs(s) < 0.041:
                return
            middle = -h / s
            if abs(t - middle) > 1.4:
                return
            cut = round(middle * 100)
            continuous.add(k)
        else:
            if abs(t * s + h) < 0.30 or abs(t * s + h) > 4.95:
                return
            # A vertical joint must separate two measured levels. Choose
            # its position using only the local training cells.
            use = np.abs(v - t) < 1.4
            x = v[use]
            q = y[use]
            if len(q) < 10:
                return
            pred = x[:, None] * pieces[k][0] + pieces[k][1]
            after = x[:, None] * pieces[k + 1][0] + pieces[k + 1][1]
            choices = t + 0.04 * np.arange(-18, 19)
            loss = np.minimum(
                1.0, np.abs(np.where(x[:, None] < choices, pred, after) - q[:, None])
            ).mean(0)
            cut = round(np.mean(choices[loss <= loss.min() + 0.007]) * 100)
            for side, r in ((-1, pieces[k]), (1, pieces[k + 1])):
                ok = (x - cut * 0.01) * side > 0.13
                tolerance = min(0.31, abs(t * s + h) * 0.32)
                if (
                    ok.sum() < 4
                    or (np.abs(q[ok] - (x[ok] * r[0] + r[1])) < tolerance).mean() < 0.69
                ):
                    return
        cuts[k] = int(cut)
    limits = np.array([int(np.floor(start * 100)), *cuts, int(np.ceil(end * 100))])
    if np.diff(limits).min() < 295:
        return
    ends = []
    for k, (s, h) in enumerate(pieces):
        ends.append(np.rint(limits[k : k + 2] * s + 100 * h).astype(int))
        if k - 1 in continuous:
            ends[-1][0] = ends[-2][1]
    return limits, np.array(ends)


def profile(u, v, y, limits, wall, points, stats, penalty):
    train = points < 3
    proposed = cross(v[train], y[train], *limits, penalty)
    if proposed is None:
        stats["section"] += 1
        return
    cuts, ends = proposed
    if (
        ends.min() < 264
        or ends.min() < 100 * wall - 370
        or np.ptp(ends) > 645
        or ends.max() < 100 * wall - 90
        or ends.max() > 100 * wall + 725
    ):
        stats["wall"] += 1
        return
    # Minor extrapolation below the existing plate may terminate at it.
    # A larger change requires a separate street and opening check.
    if ends.min() >= 100 * wall - 11:
        ends = np.maximum(ends, round(100 * wall))
    change = np.diff(ends, axis=1)[:, 0] / np.diff(cuts)
    if (
        np.max(abs(change)) > 0.61
        or np.ptp(ends) < 29
        or (abs(change) < 0.022).any()
        and len(change) == 1
    ):
        return
    index = np.searchsorted(cuts[1:-1], 100 * v)
    pred = ends[index, 0] * 0.01 + (v - 0.01 * cuts[index]) * change[index]
    err = np.abs(pred - y)
    jumps = []
    for k in range(1, len(ends)):
        jump = ends[k, 0] - ends[k - 1, 1]
        if jump:
            if abs(jump) < 29:
                return
            jumps.append(cuts[k])
        elif abs(change[k] - change[k - 1]) < 0.047:
            return
    for check in (train, ~train):
        mad = err[check].mean()
        if mad > 0.285 or (err[check] > 0.58).mean() > 0.103 or (err[check] > 1.15).mean() > 0.039:
            stats["residual"] += 1
            return
    # The profile must represent each strip and both ends, including
    # a shorter side exposed by a re-entrant warehouse wall.
    for k in range(len(ends)):
        use = index == k
        x = u[use]
        if len(x) < 18 or np.ptp(x) < 3.4:
            return
        mid = np.median(x)
        for sub in [use & train, use & ~train, use & (u < mid), use & (u >= mid)]:
            if (
                sub.sum() < 4
                or (err[sub] > 0.49).mean() > 0.22
                or np.minimum(err[sub], 2).mean() > 0.32
            ):
                stats["part"] += 1
                return
    score = np.abs(pred[train] - y[train]).mean() + 0.009 * len(ends)
    return score, pred, cuts, ends, jumps


def decode(cuts, ends):
    return [int(cuts[0]), *[int(n) for row in zip(ends[:, 0], ends[:, 1], cuts[1:]) for n in row]]


def existing_pitches(xy, poly, pitch):
    # Reproduce architecture-ridges.envelope on ordinary non-residential
    # plans. These quarter-degree records have no eave drop. The old
    # geometry uses the highest wing at each point and clips to the plate.
    origin = poly.min(axis=0)
    theta = pitch[0] * np.pi / 720
    axis = np.array([np.cos(theta), np.sin(theta)])
    cross = np.array([-axis[1], axis[0]])
    result = np.zeros(len(xy))
    for slope, rise, a, b, offset in np.reshape(pitch[1:], (-1, 5)):
        along, across = (cross, axis) if slope < 0 else (axis, cross)
        u = (xy - origin) @ along
        extent = (poly - origin) @ along
        run = abs((xy - origin) @ across - offset * 0.1)
        if a * 0.1 > extent.min() + 0.052:
            run = np.maximum(run, a * 0.1 - u)
        if b * 0.1 < extent.max() - 0.052:
            run = np.maximum(run, u - b * 0.1)
        result = np.maximum(result, rise * 0.1 - abs(slope) * 0.01 * run)
    return result


def record(row, g, d, stats):
    id, arr, base, wall, peak, kind, n, form, stamp, units, named, planes, c, s, x0, z0, *source = row
    poly = np.array(arr).reshape(-1, 2) * 0.1
    box = sh.Polygon(poly)
    a, b, f, h = box.bounds
    if not box.is_valid or min(a, b) < 2.5 or max(f, h) > 1197.5:
        return
    dx, dz = (np.roll(poly, -1, axis=0) - poly).T
    ang = np.arctan2(dz, dx)
    length = np.hypot(dx, dz)
    axis = np.angle(length @ np.exp(4j * ang)) * 0.25
    if length[abs(np.sin(2 * (ang - axis))) < 0.112].sum() < length.sum() * 0.71:
        return
    z, x = np.mgrid[int(b) - 2 : int(h) + 3, int(a) - 2 : int(f) + 3]
    split = (x + 3 * z) % 5
    fit = sh.contains_xy(box.buffer(-0.72), x + 0.5, z + 0.5) & (split != 4)
    i = x[fit]
    j = z[fit]
    group = split[fit]
    if len(i) < 62:
        return
    q = g[j, i].astype(float) - 0.1 * base
    ground = d[j, i].astype(float) - 0.1 * base
    low = (q < 0.25) | (q - ground < 1.65)
    if low.mean() > 0.004 or np.max(abs(ground)) > 12:
        return
    if low.any():
        # A large plan may contain a few mixed edge pixels. Require all
        # low cells within half a pixel of the first interior sample.
        if sh.contains_xy(box.buffer(-1.22), i[low] + 0.5, j[low] + 0.5).any():
            return
        active = sh.contains_xy(box.buffer(-1.22), i + 0.5, j + 0.5)
        if (~active).sum() == 0 or low.sum() > 0.036 * (~active).sum():
            return
    support = (
        (split != 4)
        & sh.contains_xy(box.buffer(2.0), x + 0.5, z + 0.5)
        & ~sh.contains_xy(box.buffer(0.87), x + 0.5, z + 0.5)
    )
    if support.sum() < 22:
        return
    ai = x[support]
    aj = z[support]
    if np.mean(g[aj, ai] < (0.1 * (base + wall) - 1.12)) < 0.54:
        return
    xy = np.column_stack((i + 0.5, j + 0.5))
    if source:
        old = 0.1 * wall + existing_pitches(xy, poly, source[0])
    else:
        p = np.array(planes)
        proj = np.min(xy @ p[:, :2].T + p[:, 2], axis=1).clip(0.0, 1.0)
        old = 0.1 * wall + min(6.85, 0.1 * (peak - wall)) * proj
    initial = np.abs(old - q)
    if initial.mean() < 0.157:
        return
    center = np.array([x0, z0]) * 0.05
    stats["tried"] += 1
    best = None
    # Find both a fine and a coarser partition. The model selection cost
    # is evaluated on fit cells, with a small surcharge for each panel.
    for candidate, penalty in (
        (angle, cost) for angle in (axis, axis + np.pi * 0.5) for cost in (0.11, 0.46)
    ):
        phi = round((candidate % np.pi) * 1e5)
        normal = np.array([np.cos(phi * 1e-5), np.sin(phi * 1e-5)])
        bound = (poly - center) @ normal
        u = (xy - center) @ (normal[::-1] * [1, -1])
        v = (xy - center) @ normal
        proposal = profile(u, v, q, [bound.min(), bound.max()], 0.1 * wall, group, stats, penalty)
        if proposal is None:
            continue
        score, pred, cuts, ends, jumps = proposal
        if best and score >= best[0]:
            continue
        # Confirm a changed shape, not just a uniform change of height.
        errors = []
        for check in (group < 3, group == 3):
            p = pred[check] - q[check]
            o = old[check] - q[check]
            prior = abs(o).mean()
            after = abs(p).mean()
            if prior - after < 0.113 or after > 0.596 * prior:
                break
            if any(abs(p + t).mean() > abs(o + t).mean() - 0.042 for t in [-0.11, 0.11]):
                break
            if abs(o - np.median(o)).mean() - abs(p - np.median(p)).mean() < 0.044:
                break
            errors.append([int(check.sum()), round(prior, 3), round(after, 3)])
        else:
            if abs(ends.max() - peak * 10) > 188 or (
                kind != 6 and ends.min() < min(7.7 * wall, 10 * wall - 143)
            ):
                continue
            # A defensible change of roof level is locally better
            # supported than a continuous plane. Measure samples close
            # to both sides, including on a different set of cells.
            valid = True
            for step in jumps:
                k = int(np.searchsorted(cuts, step))
                delta = abs(int(ends[k - 1, 1]) - int(ends[k, 0])) * 0.01
                r = v - 0.01 * step
                tol = min(0.41, 0.39 * delta)
                for sense in (-1, 1):
                    mask = (r * sense > 0.09) & (r * sense < 1.91)
                    independent = mask & (group == 3)
                    if (
                        mask.sum() < 9
                        or independent.sum() < 2
                        or np.ptp(u[mask]) < 3.24
                        or (np.abs((pred - q)[mask]) < tol).mean() < 0.73
                        or np.median(np.abs((pred - q)[independent])) > tol
                    ):
                        valid = False
                        break
            if not valid:
                continue
            stats["potential"] += 1
            # No fitted step through an existing light or cabinet.
            if units:
                theta = units[0] * np.pi / 720
                rail = np.array([np.cos(theta), np.sin(theta)])
                for x1, z1, w, r, ht in np.reshape(units[1:], (-1, 5)):
                    along = (np.array([x1, z1]) * 0.1 - center) @ normal
                    half = 0.05 * (
                        abs(normal @ rail) * w + abs(normal @ (rail[::-1] * [1, -1])) * r
                    )
                    if any(abs(0.01 * k - along) < half + 0.2 for k in jumps):
                        break
                else:
                    along = None
                if along is not None:
                    continue
            best = score, [
                id,
                stamp,
                [phi, *decode(cuts, ends)],
                kind,
                named,
                round(box.area),
                len(jumps),
                errors,
            ]
    if best is None:
        return
    return best[1]


def run(opts, measure=record):
    pages = catalogue(opts.surveys / "dsm")
    bare = catalogue(opts.surveys / "dem")
    stats = Counter()
    with opts.output.open("w") as out, gzip.open(opts.plans, "rt") as plans:
        for n, (key, rows) in enumerate(map(json.loads, plans)):
            if key not in pages or key not in bare:
                continue

            def read(path, window):
                with rio.open(path) as src:
                    return src.read(1, window=window)

            grid = read(*pages[key])
            ground = read(*bare[key])
            optical = None
            result = []
            for row in rows:
                stats["count"] += 1
                fit = measure(row, grid, ground, stats)
                if fit is None:
                    continue
                stats["guard"] += 1
                if optical is None:
                    optical = photo(key)
                ring = np.array(row[1]).reshape(-1, 2) * 0.1
                proof = confirm(optical, np.vstack([ring, ring[0]]), stats)
                if proof is not None:
                    result.append(fit + [proof])
                    stats["matched"] += 1
            if result:
                print(json.dumps([key, result], separators=(",", ":")), file=out, flush=True)
            if n % 150 == 0:
                print(n, stats, flush=True)
    print(stats)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("plans", type=Path)
    p.add_argument("surveys", type=Path)
    p.add_argument("output", type=Path)
    run(p.parse_args())
