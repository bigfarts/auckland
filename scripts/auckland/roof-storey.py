"""Locate steps in rectilinear dwelling roofs using the 2024 surface grid.

Coordinates of the inferred roof are local to the first normalised wall
corner. The wall ring is immutable. Each connected part of the roof has
one continuous envelope clipped to non-overlapping rectangles.
"""

from argparse import ArgumentParser
from collections import Counter
import gzip
from importlib import import_module
import json
from math import atan2, cos, sin, pi
from pathlib import Path
import numpy as np
import shapely as sh

control = import_module("roof-primary-control")


def basis(angle):
    c, s = cos(angle * pi / 18000), sin(angle * pi / 18000)
    return np.array([[c, s], [s, -c]])


def frame(poly):
    # Opposing walls and the two perpendicular directions all contribute.
    d = np.roll(poly, -1, axis=0) - poly
    theta = np.arctan2(d[:, 1], d[:, 0]) * 4
    weight = (d * d).sum(axis=1)
    a = atan2(weight @ np.sin(theta), weight @ np.cos(theta)) * 0.25
    angle = round(a * 18000 / pi)
    local = (poly - poly[0]) @ basis(angle)
    run = np.roll(local, -1, axis=0) - local
    if np.max(np.abs(run).min(axis=1)) > 0.306:
        return
    # Every fascia must overhang the entire wall. A station used by two
    # opposing walls cannot be moved out in both directions at once.
    stations = []
    roof = []
    snapped = np.empty_like(local)
    for j in range(2):
        order = np.argsort(local[:, j])
        vals = local[order, j]
        starts = np.r_[0, 1 + np.where(np.diff(vals) > 0.32)[0], len(vals)]
        marks = []
        ext = []
        for left, right in zip(starts[:-1], starts[1:]):
            lo, hi = vals[left], vals[right - 1]
            if hi - lo > 0.336:
                return
            indices = order[left:right]
            side = run[indices, 1 - j] * (1 - 2 * j)
            side = side[np.abs(side) > 0.344]
            if not len(side) or side.min() * side.max() < 0:
                return
            # In U,W the exterior side of each wall is (dw,-du).
            marks.append(round((lo + hi) * 0.5, 2))
            ext.append(round(hi + 0.098 if side[0] > 0 else lo - 0.098, 2))
            snapped[indices, j] = marks[-1]
        if len(marks) < 2 or np.min(np.diff(ext)) < 0.357:
            return
        stations.append(marks)
        roof.append(ext)
    delta = snapped - np.roll(snapped, 1, axis=0)
    if (delta[:, 0] * delta[:, 1] != 0).any() or not sh.Polygon(snapped).is_valid:
        return
    return angle, snapped, stations, roof


def bounds(xy, y, stations, cap=None):
    # A sample near the change of level can be a mixture of the two
    # surfaces. Give it a ramp instead of treating it as a hard vote.
    v = np.clip((y - 4.62) / 0.58, -1.0, 1.0)
    v[(y < 1.8) | (y > 10.2)] = 0.0
    high = xy[v > 0.71]
    if len(high) < 14:
        return
    centre = np.median(high, axis=0)
    low = np.array([s[0] for s in stations])
    top = np.array([s[-1] for s in stations])
    ends = [low, top]
    for _ in range(2):
        for j in range(2):
            use = (xy[:, 1 - j] >= low[1 - j]) & (xy[:, 1 - j] <= top[1 - j])
            x = xy[use, j]
            vote = v[use]
            if (vote > 0.5).sum() < 10:
                return
            for k, sign in enumerate((-1, 1)):
                marks = np.asarray(stations[j]) * sign
                limit = marks.max()
                target = sign * centre[j] + 1.65
                if limit < target:
                    return
                grid = np.arange(round(target * 10), round(limit * 10) + 1) * 0.1
                if cap:
                    edge = np.array(cap[j]) * sign
                    active = grid[abs(grid[:, None] - edge).min(axis=1) > 0.38]
                else:
                    active = grid[abs(grid[:, None] - marks).min(axis=1) > 0.635]
                cuts = np.r_[marks[marks >= target], active]
                weights = np.clip((cuts[:, None] - x * sign) / (0.33 if cap else 0.78) + 0.5, 0.0, 1.0)
                score = weights @ vote
                # Prefer a mapped wall return to a neighbouring arbitrary
                # cut. When the transition is unobserved, keep the full eave.
                score[: len(score) - len(active)] += 0.319
                score[abs(cuts - limit) < 0.02] += 0.536
                ends[k][j] = round(float(sign * cuts[np.argmax(score)]), 2)
    if min(top - low) < 4.06:
        return
    return low, top


def notch(xy, y, cut, stations, cap=None):
    """Detect a rectangular low corner inside the main high roof.

    Only training cells vote. Keep both sides of the cut observable and
    reject a low projection instead of inventing a skinny upper room.
    """
    lo, hi = cut
    if (hi - lo).min() < 6:
        return
    inside = ((xy >= lo) & (xy <= hi)).all(axis=1)
    low = (y > 1.9) & (y < 4.08) & inside
    if low.sum() < 4:
        return
    high = (y > 5.07) & (y < 10.2) & inside
    weights = np.where(low, 1.0, np.where(high, -1.45, 0.0))
    best = None
    middle = (lo + hi) * 0.5
    for sx, sz in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:
        sign = np.array([sx, sz])
        if (((xy[low] - middle) * sign > -0.25).all(axis=1)).sum() < 3:
            continue
        choices = []
        for j in range(2):
            start, end = sorted([lo[j] * sign[j], hi[j] * sign[j]])
            marks = np.array(stations[j]) * sign[j]
            grid = np.arange(np.ceil(10 * (start + 2.75)), np.floor(10 * (end - 1.35)) + 1) * 0.1
            grid = grid[abs(grid[:, None] - marks[None, :]).min(axis=1) > 0.61]
            valid = marks[(marks > start + 2.4) & (marks < end - 1)]
            choices.append(np.r_[valid, grid])
        if min(map(len, choices)) == 0:
            continue
        u, w = (xy * sign).T
        x, z = choices
        width = 0.37 if cap else 0.82
        a = np.clip((u[None, :] - x[:, None]) / width + 0.5, 0, 1)
        b = np.clip((w[None, :] - z[:, None]) / width + 0.5, 0, 1)
        votes = (a * weights[None, :]) @ b.T
        ix, iz = np.unravel_index(votes.argmax(), votes.shape)
        starts = np.array([x[ix], z[iz]]) * sign
        drops = (xy - starts) * sign > 0
        corner = drops.all(axis=1)
        count, errors = (corner & low).sum(), (corner & high).sum()
        if count < (12 if cap else 4) or errors > (0.19 * count if cap else 1):
            continue
        if (drops & high[:, None]).sum(axis=0).min() < 3:
            continue
        score = votes[ix, iz]
        if score >= 3.38 and (best is None or score > best[0]):
            best = score, starts.round(2), sign, corner & inside
    if not best:
        return
    _, starts, sign, exclude = best
    # With the low rectangle accounted for, re-evaluate the two boundaries
    # of the parent roof. The original global fit could be biased inward.
    revised = bounds(xy[~exclude], y[~exclude], stations, cap)
    if not revised:
        return
    a, b = revised
    if np.any(a > starts - 1.04) or np.any(b < starts + 1.04):
        return
    return a, b, (starts, sign)


def pieces(poly, stations, over, low, high, *corners):
    coords = []
    cap = []
    for j in range(2):
        raw = sorted(set(stations[j] + [low[j], high[j]] + [start[j] for start, _ in corners]))
        all_bounds = [dict(zip(stations[j], over[j])).get(q, q) for q in raw]
        if min(np.diff(all_bounds)) < 0.377:
            return
        coords.append(np.array(raw))
        cap.append(np.array(all_bounds))
    x, z = coords
    a, b = cap
    u = (x[:-1] + x[1:]) * 0.5
    w = (z[:-1] + z[1:]) * 0.5
    inside = sh.contains_xy(sh.Polygon(poly), u[None, :], w[:, None])
    h = (u >= low[0]) & (u < high[0])
    upper = h[None, :] & ((w >= low[1]) & (w < high[1]))[:, None]
    for starts, sign in corners:
        recessed = ((u - starts[0]) * sign[0] > 0)[None, :] & ((w - starts[1]) * sign[1] > 0)[:, None]
        upper &= ~recessed
    upper &= inside
    if upper.sum() == 0 or upper.sum() == inside.sum():
        return
    # Find the connected components of the low roofs. Never bridge a
    # courtyard, a path around a return or a gap between two garages.
    layer = np.where(inside, np.where(upper, 0, -2), -1)
    n = 1
    rows, cols = layer.shape
    for j in range(rows):
        for i in range(cols):
            if layer[j, i] != -2:
                continue
            stack = [(j, i)]
            while stack:
                r, c = stack.pop()
                if 0 <= r < rows and 0 <= c < cols and layer[r, c] == -2:
                    layer[r, c] = n
                    stack.extend([(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)])
            n += 1
    if n > 3:
        return
    area = np.diff(z)[:, None] * np.diff(x)[None, :]
    if area[upper].sum() < 36 or area[upper].sum() < area[inside].sum() * 0.245:
        return
    for k in range(1, n):
        if area[layer == k].sum() < 11.4:
            return
    # Share the exact grid vertices at the steps, retaining the eave
    # projection everywhere else. Merge coplanar cells into wider spans.
    todo = layer.copy()
    boxes = []
    labels = np.full(layer.shape, -1)
    for j in range(rows):
        for i in range(cols):
            k = todo[j, i]
            if k < 0:
                continue
            m = i + 1
            while m < cols and todo[j, m] == k:
                m += 1
            q = j + 1
            while q < rows and (todo[q, i:m] == k).all():
                q += 1
            todo[j:q, i:m] = -1
            labels[j:q, i:m] = len(boxes)
            boxes.append([int(k), a[i], a[m], b[j], b[q]])
    if len(boxes) > 9:
        return
    joints = []
    for j, i in zip(*np.where(upper)):
        for r, c in [(j, i + 1), (j, i - 1), (j + 1, i), (j - 1, i)]:
            if not (0 <= r < rows and 0 <= c < cols and layer[r, c] > 0):
                continue
            if c > i:
                ends = [a[c], b[j], a[c], b[j + 1]]
            elif c < i:
                ends = [a[i], b[j + 1], a[i], b[j]]
            elif r > j:
                ends = [a[i + 1], b[r], a[i], b[r]]
            else:
                ends = [a[i], b[j], a[i + 1], b[j]]
            joints.append([int(labels[j, i]), int(labels[r, c]), *ends])
    if not joints or len(joints) > 10:
        return
    return n, boxes, joints


def assign(xy, boxes):
    group = np.full(len(xy), -1)
    u, w = xy.T
    for k, l, r, p, q in boxes:
        here = (u >= l) & (u <= r) & (w >= p) & (w <= q)
        if k:
            here &= group < 0
        group[here] = k
    return group


def evidence(xy, y, g, joints, boxes):
    # Require changes on both sides of a step. Projected station bins
    # prevent a lone high pixel from supporting a long wall.
    length = 0.0
    support = 0
    jumps = []
    for k in set(range(1, 1 + max(q[0] for q in boxes))):
        points = []
        extent = 0.0
        for a, b, x, z, u, w in joints:
            if boxes[b][0] != k:
                continue
            span = abs(u - x) + abs(z - w)
            along = ((xy[:, 0] - x) * (u - x) + (xy[:, 1] - z) * (w - z)) / span
            away = ((xy[:, 0] - x) * (w - z) - (xy[:, 1] - z) * (u - x)) / span
            within = (along >= -0.32) & (along < span + 0.32)
            left = np.flatnonzero(within & (g == 0) & (away < 0.01) & (away > -1.7))
            right = np.flatnonzero(within & (g == k) & (away >= 0) & (away < 1.7))
            for i in left:
                if not len(right):
                    break
                d = abs(along[right] - along[i]) * 0.96 + away[right]
                j = right[d.argmin()]
                rise = y[i] - y[j]
                if abs(along[i] - along[j]) < 1.65 and rise > 1.095:
                    points.append(extent + min(span, max(0, along[i])))
                    jumps.append(rise)
            extent += span
        if extent < 2.25 or len(points) < 2 or max(points) - min(points) < 0.29 * extent:
            return
        bins = len(set(round(q) for q in points))
        if bins < max(2, 0.223 * extent):
            return
        length += extent
        support += bins
    jump = float(np.median(jumps))
    if jump < 1.52:
        return
    return [round(length, 2), support, round(jump, 3)]


def envelope(xy, y, box, upper):
    l, r, p, q = box
    u, w = xy.T
    depth = np.array([u - l, r - u, w - p, q - w])
    # Robustly fit the common rise and eave on mono, gabled, hipped and
    # half-hipped profiles. The orientation always follows the plan.
    masks = [1, 2, 4, 8, 3, 12, 15, 7, 11, 13, 14]
    sets = [[j for j in range(4) if mask & (1 << j)] for mask in masks]
    D = np.stack([depth[t].min(axis=0) for t in sets])
    a, b = (4.759, 6.68) if upper else (2.355, 3.91)
    tilt = np.array([0.25 if i < 4 else 0.74 for i in range(len(sets))])
    weight = np.ones_like(D)
    for it in range(4):
        den = weight.sum(axis=1)
        x = (weight * D).sum(axis=1) / den
        z = (weight * y).sum(axis=1) / den
        s = ((D - x[:, None]) * weight * y).sum(axis=1) / np.maximum(
            0.01, ((D - x[:, None]) ** 2 * weight).sum(axis=1)
        )
        s = s.clip(0.0, tilt)
        e = (z - s * x).clip(a, b)
        # A trial eave limit changes the optimum slope. Solve again
        # with that intercept held before updating the robust weights.
        s = (
            (weight * D * (y - e[:, None])).sum(axis=1) / np.maximum(0.01, (weight * D * D).sum(axis=1))
        ).clip(0.0, tilt)
        error = abs(y - (e[:, None] + s[:, None] * D))
        weight = 1.0 / np.maximum(0.103, error)
    value = error.clip(0, 1.0).mean(axis=1) + np.array([0] * 4 + [0.009, 0.009, 0.018] + [0.015] * 4)
    for i in np.argsort(value):
        m = sets[i]
        if len(m) > 1 and (
            s[i] < 0.14 or any(np.count_nonzero(depth[j] < (D[i] + 0.08)) < 2 for j in m)
        ):
            continue
        if value[i] > (0.286 if upper else 0.264):
            return
        offsets = np.full(len(m), float(e[i]))
        rise = round(s[i], 3)
        if len(m) > 1:
            # A centre-line offset can come from the eave projection
            # measured on only one side of an outline. Retain the common
            # fall and bound independent height adjustment to 26 cm.
            yhat = depth[m] * rise + offsets[:, None]
            for _ in range(2):
                owner = yhat.argmin(axis=0)
                for k, j in enumerate(m):
                    owned = owner == k
                    if owned.sum() < 4:
                        continue
                    target = np.median(y[owned] - depth[j, owned] * rise)
                    trial = np.clip(target, max(a, e[i] - 0.26), min(b, e[i] + 0.26))
                    old = abs(y - yhat.min(axis=0)).clip(max=1.0).sum()
                    yhat[k] = trial + rise * depth[j]
                    if abs(y - yhat.min(axis=0)).clip(max=1.0).sum() + 0.014 < old:
                        offsets[k] = trial
                    else:
                        yhat[k] = offsets[k] + rise * depth[j]
        if rise < 0.014:
            return [[round(float(np.median(y)), 3), 0.0, 0.0]]
        return [
            [round(offsets[m.index(j)] + rise * offset, 3), rise * x, rise * w]
            for j, (offset, x, w) in enumerate([(-l, 1, 0), (r, -1, 0), (-p, 0, 1), (q, 0, -1)])
            if j in m
        ]


def heights(xy, group, planes):
    out = np.zeros(len(xy))
    for k, s in enumerate(planes):
        segment = group == k
        f = np.asarray(s)
        out[segment] = np.min(xy[segment] @ f[:, 1:].T + f[:, 0], axis=1)
    return out


def trial(row, raw, stats, corner=False, laser=None, profile=envelope, shift=0., local_gain=False):
    points = np.array(raw).reshape(-1, 2)
    indices = points[:, 0]
    xy = np.column_stack([indices % 1200, indices // 1200]) + 0.5
    y = points[:, 1] * 0.001
    g = (indices % 1200 + indices // 1200 * 3) % 5
    path = np.reshape(row[1], (-1, 2)) * 0.1
    system = frame(path)
    if system is None:
        return
    stats["plan"] += 1
    angle, poly, marks, ext = system
    if laser is not None:
        # Keep the same final check on the 1 m surface as for every roof.
        # Train on the highest classified first return in each third of
        # a metre, so vertical faces are not confused with lower roofs.
        x, z, h = laser.T
        cells = np.floor(laser[:, :2] * 3)
        sort = np.argsort(-h, kind="stable")
        _, indices = np.unique(cells[sort], axis=0, return_index=True)
        group = (np.floor(x) + np.floor(z) * 3) % 5
        interior = sh.Polygon(path).buffer(-0.37)
        ok = sh.contains_xy(interior, x, z) & (group < 4)
        use = sort[indices]
        use = use[ok[use]]
        if len(use) < max(170, 2.65 * interior.area):
            return
        xy = np.vstack([xy[g == 4], laser[use, :2]])
        y = np.r_[y[g == 4], h[use] - 0.1 * row[2]]
        g = np.r_[g[g == 4], group[use]]
        stats["dense"] += 1
    tr = g < 3
    local = (xy - path[0]) @ basis(angle)
    cap = ext if laser is not None else None
    cut = bounds(local[tr], y[tr] - shift, marks, cap)
    if not cut:
        return
    cuts = []
    if corner or cap:
        a, b = local[tr], y[tr] - shift
        for _ in range(2 if cap else 1):
            change = notch(a, b, cut, marks, cap)
            if not change:
                break
            lo, hi, (start, sign) = change
            cuts.append((start, sign))
            cut = lo, hi
            live = ~np.all((a - start) * sign > 0, axis=1)
            a, b = a[live], b[live]
        if not cuts and not cap:
            return
        stats["corner"] += len(cuts)
    parts = pieces(poly, marks, ext, *cut, *cuts)
    if not parts:
        return
    n, boxes, joints = parts
    stats["parts"] += 1
    group = assign(local, boxes)
    if (group < 0).any() or (tr & (group == 0)).sum() < 16:
        return
    high = group == 0
    mismatch = (high & (y < 4.24)) | (~high & (y > 5.05))
    if np.count_nonzero(tr & mismatch) > max(2, 0.042 * tr.sum()):
        return
    stats["groups"] += 1
    check = evidence(local[tr], y[tr], group[tr], joints, boxes)
    if not check:
        return
    stats["step"] += 1
    fits = []
    for k in range(n):
        hit = (group == k) & tr
        if hit.sum() < 7 or (group[g == 3] == k).sum() < 2 or (group[g == 4] == k).sum() < 2:
            return
        boxes2 = np.array([r[1:] for r in boxes if r[0] == k])
        box = [boxes2[:, 0].min(), boxes2[:, 1].max(), boxes2[:, 2].min(), boxes2[:, 3].max()]
        plan = profile(local[hit], y[hit], box, k == 0)
        if not plan:
            return
        fits.append(plan)
    stats["roofs"] += 1
    for a, b, x, z, u, w in joints:
        xy0 = np.linspace([x, z], [u, w], 17)
        h = heights(xy0, np.zeros(17), fits)
        low = heights(xy0, np.full(17, boxes[b][0]), fits)
        if min(h - low) < 0.536 or np.mean(h - low) < 1.21:
            return
    prior = control.elevation(row, xy, row[8], row[3]) if row[7] else np.full(len(y), row[12])
    out = heights(local, group, fits)
    if out[high].max() > 9.94 or out[high].min() < 4.71 or out[~high].max() > 5.59:
        return
    ma = abs(prior - y)
    mb = abs(out - y)
    scores = []
    for j, select in enumerate((tr, g == 3, g == 4)):
        count = select.sum()
        if count < 9:
            return
        a, b = ma[select].mean(), mb[select].mean()
        scores.append([int(count), round(a, 5), round(b, 5)])
        if j == 2:
            continue
        # A garage-sized part of a larger house may gain metres locally
        # without changing the mean by 15 cm over the entire building.
        if local_gain:
            if b > (0.26 if j == 0 else 0.325) or b > a * 0.759 or a - b < 0.091:
                return
        elif b > (0.27 if j == 0 else 0.347) or b > a * 0.705 or a - b < 0.147:
            return
        if (mb[select] > 0.46).mean() > (0.151 if j == 0 else 0.188):
            return
    stats["predictions"] += 1
    for zone in [high, ~high]:
        use = zone & (g < 4)
        if mb[use].mean() > 0.308 or mb[use].mean() > ma[use].mean() + 0.116:
            return
    if local_gain:
        # Require repeated support in the same region on both groups.
        def benefit(zone, select):
            use = zone & select
            return np.mean(ma[use] - mb[use])

        if not any(min(benefit(zone, tr), benefit(zone, g == 3)) > 0.213 for zone in [high, ~high]):
            return
    stats["areas"] += 1
    params = [angle, boxes, joints, fits]
    return [row[0], row[10], row[1], row[2:9], params, scores, check]


def run(cells, output, stride):
    stats = Counter()
    with gzip.open(cells, "rt") as src, output.open("w") as out:
        for k, line in enumerate(src):
            if k % stride:
                continue
            key, row, points = json.loads(line)
            stats["count"] += 1
            r = trial(row, points, stats)
            if r:
                print(json.dumps([key, r], separators=(",", ":")), file=out)
            if stats["count"] % 5000 == 0:
                print(stats, flush=True)
    print(stats)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("cells", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--stride", type=int, default=1)
    run(**vars(p.parse_args()))
