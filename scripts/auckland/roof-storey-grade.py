"""Recover level changes parallel to measured walls on sloping sites."""

from argparse import ArgumentParser
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import label
import shapely as sh

plan = import_module("roof-storey")
eaves = import_module("roof-storey-asymmetric").displaced_eaves


def split(xy, y, marks, dense=False, shoulder=False):
    # Independent votes for a sudden change in height. A steep but
    # continuous pitched roof stays within this slope allowance.
    d = 0.77 if shoulder else 0.94 if dense else 2.03
    a, b = cKDTree(xy).query_pairs(d, output_type="ndarray").T
    good = abs(y[a] - y[b]) > (0.53 if shoulder else 1.37 if dense else 1.48)
    a, b = a[good], b[good]
    if len(a) < 3:
        return []
    left = np.where(y[a] > y[b], a, b)
    right = np.where(y[a] > y[b], b, a)
    diff = xy[left] - xy[right]
    mid = (xy[left] + xy[right]) * 0.5
    results = []
    for axis in range(2):
        direct = (abs(diff[:, axis]) > 0.22) & (
            abs(diff[:, 1 - axis]) < (0.38 if shoulder else 0.42 if dense else 1.05)
        )
        for sign in [-1, 1]:
            side = direct & (diff[:, axis] * sign > 0)
            if side.sum() < 3:
                continue
            x, z = mid[side].T[:: (1 - 2 * axis)]
            remains = np.ones(len(x), bool)
            for _ in range(3):
                if remains.sum() < 3:
                    break
                order = np.sort(x[remains])
                width = 0.54 if dense else 1.2
                i = (np.searchsorted(order, order + width) - np.arange(len(order))).argmax()
                centre = order[i] + width * 0.5
                votes = (abs(x - centre) <= width * 0.5 + 1e-6) & remains
                centre = np.median(x[votes])
                remains &= abs(x - centre) > 1.3
                span = np.ptp(z[votes])
                count = len(np.unique(np.round(z[votes])))
                if count < 3 or span < 1.85:
                    continue
                nearest = min(marks[axis], key=lambda q: abs(q - centre))
                if abs(centre - nearest) < (0.32 if dense else 0.47):
                    centre = nearest
                centre = round(centre, 2)
                gap = (xy[:, axis] - centre) * sign
                n1 = (gap < 0).sum()
                if min(n1, len(xy) - n1) < (32 if dense else 10):
                    continue
                score = count + min(12, span) * 0.25
                results.append((score, (axis, centre, sign)))
    return sorted(results, reverse=True)


def divide(points, cuts):
    layer = np.zeros(len(points), int)
    for k, (region, axis, threshold, side, *target) in enumerate(cuts):
        layer[(layer == region) & ((points[:, axis] - threshold) * side < 0)] = (
            target[0] if target else k + 1
        )
    return layer


def boxes(system, cuts, dense=False):
    _, poly, marks, ext = system
    coords = []
    cap = []
    for j in range(2):
        raw = sorted(set(marks[j] + [t for _, a, t, *_ in cuts if a == j]))
        bounds = [dict(zip(marks[j], ext[j])).get(x, x) for x in raw]
        if min(np.diff(bounds)) < (0.18 if dense else 0.35):
            return
        coords.append(np.array(raw))
        cap.append(np.array(bounds))
    x, z = coords
    a, b = cap
    u = (x[:-1] + x[1:]) * 0.5
    w = (z[:-1] + z[1:]) * 0.5
    inside = sh.contains_xy(sh.Polygon(poly), u[None, :], w[:, None])
    points = np.array(np.meshgrid(u, w)).reshape(2, -1).T
    labels = divide(points, cuts).reshape(inside.shape)
    labels[~inside] = -1
    # One inferred pitch cannot jump across an open notch or a second
    # storey. Disconnected fragments would need separate support.
    n = 1 + max(k[4] if len(k) > 4 else j + 1 for j, k in enumerate(cuts))
    if any(label(labels == k)[1] != 1 for k in range(n)):
        return
    rows, cols = labels.shape
    out = []
    for j in range(rows):
        for i in range(cols):
            k = labels[j, i]
            if k < 0:
                continue
            m = i + 1
            while m < cols and labels[j, m] == k:
                m += 1
            q = j + 1
            while q < rows and (labels[q, i:m] == k).all():
                q += 1
            labels[j:q, i:m] = -1
            out.append([int(k), a[i], a[m], b[j], b[q]])
    if len(out) > 10:
        return
    return out


def contacts(rect):
    for i, (a, l, r, p, q) in enumerate(rect):
        for j, (b, x, y, v, w) in enumerate(rect):
            if a >= b:
                continue
            m, n = max(p, v), min(q, w)
            if n > m:
                if r == x:
                    yield [i, j, r, m, r, n]
                if l == y:
                    yield [i, j, l, n, l, m]
            m, n = max(l, x), min(r, y)
            if n > m:
                if q == v:
                    yield [i, j, n, q, m, q]
                if p == w:
                    yield [i, j, m, p, n, p]


def anchor(xy, y, box, model):
    # Where many individual measurements support an asymmetric outer
    # eave, anchor the rake to it. Independent side slopes meet at the
    # original crest. Reject distant or inconsistent extrapolations.
    if len(model) != 2:
        return model
    l, r, p, q = box
    planes = np.array(model)
    active = np.abs(planes[:, 1:]).sum(0)
    if np.count_nonzero(active) != 1:
        return model
    axis = active.argmax()
    x = xy[:, axis]
    edges = [l, r] if axis == 0 else [p, q]
    base = planes[:, 0]
    slope = planes[:, axis + 1]
    if slope[0] < 0.08 or slope[1] > -0.08:
        return model
    centre = (base[1] - base[0]) / (slope[0] - slope[1])
    peak = base[0] + slope[0] * centre
    out = planes.copy()
    for j, v in enumerate(edges):
        if abs(v - centre) < 2.4:
            continue
        marks = []
        for i in range(6):
            use = ((x - v) * (1 - 2 * j) >= 0.4 * i) & ((x - v) * (1 - 2 * j) < 0.4 * (i + 1))
            if use.sum() < 3:
                continue
            marks.append([np.median(x[use]), np.median(y[use])])
            if len(marks) == 4:
                break
        if len(marks) < 4:
            continue
        u, h = np.array(marks).T
        t, b = np.polyfit(u, h, 1)
        k = t * v + b
        delta = k - (base[j] + v * slope[j])
        a = (peak - k) / (centre - v)
        if (
            abs(t * u + b - h).max() > 0.048
            or not 0.105 < abs(delta) < 0.36
            or a * slope[j] <= 0
            or abs(a) > 0.58
        ):
            continue
        out[j, axis + 1] = round(a, 3)
        out[j, 0] = round(peak - out[j, axis + 1] * centre, 3)
    error = lambda f: np.minimum(abs(np.min(xy @ f[:, 1:].T + f[:, 0], axis=1) - y), 1).mean()
    return out.tolist() if error(out) < error(planes) + 0.028 else model


def fits(xy, y, group, rect, n, dense):
    models = []
    for k in range(n):
        use = group == k
        if use.sum() < (35 if dense else 10):
            return
        b = np.array([r[1:] for r in rect if r[0] == k])
        box = [b[:, 0].min(), b[:, 1].max(), b[:, 2].min(), b[:, 3].max()]
        lo, hi = np.quantile(y[use], [0.055, 0.945])
        lim = (max(-2.25, lo - 1.11), min(9.1, hi + 0.23))
        choice = eaves(xy[use], y[use], box, False, lim)
        if not choice or choice[0] > 0.255:
            return
        models.append(anchor(xy[use], y[use], box, choice[1]) if dense else choice[1])
    return models


def evaluate(xy, y, g, prior, system, cuts, stats, dense=False):
    rect = boxes(system, cuts, dense)
    if not rect:
        return
    n = 1 + max(r[0] for r in rect)
    labels = plan.assign(xy, rect)
    tr = g < 3
    if (labels < 0).any():
        return
    if any((labels[g == j] == k).sum() < 2 for k in range(n) for j in (3, 4)):
        return
    stats["zones"] += 1
    # Order from highest to lowest to make the orientation of every
    # shared vertical return unambiguous in the packed model.
    mid = [np.median(y[tr & (labels == k)]) for k in range(n)]
    rank = np.argsort(np.argsort(-np.array(mid)))
    rect = [[int(rank[k]), *box] for k, *box in rect]
    labels = rank[labels]
    joints = list(contacts(rect))
    if not joints:
        return
    if dense:
        check = observed(xy[tr], y[tr], labels[tr], joints, rect)
    else:
        check = transitions(xy[tr], y[tr], labels[tr], joints, rect)
    if check is None:
        return
    stats["step"] += 1
    f = fits(xy[tr], y[tr], labels[tr], rect, n, dense)
    if not f:
        return
    stats["profile"] += 1
    rises = {}
    for a, b, x, z, u, w in joints:
        along = np.linspace([x, z], [u, w], 17)
        high = plan.heights(along, np.full(17, rect[a][0]), f)
        low = plan.heights(along, np.full(17, rect[b][0]), f)
        if min(high - low) < (0.164 if dense else 0.53):
            return
        if not dense and np.mean(high - low) < 1.21:
            return
        k = rect[a][0], rect[b][0]
        width = abs(x - u) + abs(w - z)
        rises[k] = rises.get(k, 0) + width * (np.mean(high - low) - 0.57)
    if min(rises.values()) <= 0:
        return
    stats["jump"] += 1
    target = plan.heights(xy, labels, f)
    before = abs(y - prior)
    after = abs(y - target)
    if dense:
        # Preserve full errors in the independent survey fold. Classified
        # first returns can include wall faces and overhanging trees.
        before[g < 4] = np.minimum(before[g < 4], 1.0)
        after[g < 4] = np.minimum(after[g < 4], 1.0)
    scores = []
    for j, use in enumerate((tr, g == 3, g == 4)):
        count = use.sum()
        if count < 9:
            return
        a, b = before[use].mean(), after[use].mean()
        scores.append([int(count), round(a, 5), round(b, 5)])
        if j == 2:
            continue
        if b > (0.262 if not j else 0.325) or b > 0.745 * a or a - b < 0.136:
            return
        if (after[use] > 0.46).mean() > (0.151 if not j else 0.187):
            return
    stats["scores"] += 1
    for k in range(n):
        use = (labels == k) & (g < 4)
        if after[use].mean() > 0.315 or after[use].mean() > before[use].mean() + 0.117:
            return
    stats["areas"] += 1
    return [system[0], rect, joints, f], scores, check


def transitions(xy, y, group, joints, rect):
    # Reuse the metre survey standard for each distinct adjacent roof
    # pair. A lower tier can itself overlook a still lower extension.
    pairs = {}
    for i, j, *ends in joints:
        pairs.setdefault((rect[i][0], rect[j][0]), []).append([0, 1, *ends])
    length = support = 0
    jump = None
    for (a, b), edges in pairs.items():
        labels = np.where(group == a, 0, np.where(group == b, 1, -1))
        check = plan.evidence(xy, y, labels, edges, [[0], [1]])
        if not check:
            return
        length += check[0]
        support += check[1]
        jump = check[2] if jump is None else min(jump, check[2])
    return [round(length, 2), support, jump]


def observed(xy, h, group, joints, rect):
    # Direct returns support shallower annex steps. Require measurements
    # on each side in multiple along-wall bins, with a dominant storey
    # jump elsewhere on the same building.
    bypair = {}
    for i, j, x, z, u, w in joints:
        key = rect[i][0], rect[j][0]
        offset, marks = bypair.get(key, (0, {}))
        span = abs(u - x) + abs(w - z)
        along = ((xy[:, 0] - x) * (u - x) + (xy[:, 1] - z) * (w - z)) / span
        away = ((xy[:, 0] - x) * (w - z) - (xy[:, 1] - z) * (u - x)) / span
        ok = (along >= -0.1) & (along < span + 0.1)
        a = np.flatnonzero(ok & (group == key[0]) & (away <= 0) & (away > -0.96))
        b = np.flatnonzero(ok & (group == key[1]) & (away >= 0) & (away < 0.96))
        if len(a) and len(b):
            for t in a:
                delta = abs(along[b] - along[t])
                q = np.argmin(delta + 0.34 * away[b])
                jump = h[t] - h[b[q]]
                if delta[q] < 0.67 and jump > 0.31:
                    marks.setdefault(round(along[t] + offset), []).append(jump)
        bypair[key] = offset + span, marks
    supports = []
    for span, marks in bypair.values():
        if span < 2.2 or len(marks) < max(3, span * 0.29) or max(marks) - min(marks) < 0.35 * span:
            return
        supports.extend(np.median(values) for values in marks.values())
    if not supports or np.median(supports) < 1.52:
        return
    return [
        round(sum(v[0] for v in bypair.values()), 2),
        len(supports),
        round(float(np.median(supports)), 3),
    ]


def refine(row, raw, xyz, stats):
    path = np.reshape(row[1], (-1, 2)) * 0.1
    system = plan.frame(path)
    if system is None:
        return
    angle, polygon, marks, ext = system
    key, h = np.reshape(raw, (-1, 2)).T
    xy = np.column_stack([key % 1200, key // 1200]) + 0.5
    group = (key % 1200 + key // 1200 * 3) % 5
    y = h * 0.001
    points = (xy - path[0]) @ plan.basis(angle)
    tr = group < 3
    grid = split(points[tr], y[tr], marks)
    if not grid:
        return
    # Highest first return in each third-metre square. No survey point
    # in a reserved metre cell may influence a pitch or cut.
    x, z, h = xyz.T
    sort = np.argsort(-h, kind="stable")
    _, indices = np.unique(np.floor(xyz[sort, :2] * 3), axis=0, return_index=True)
    g = (np.floor(x) + np.floor(z) * 3) % 5
    core = sh.Polygon(path).buffer(-0.36)
    ok = sh.contains_xy(core, x, z) & (g < 4)
    index = sort[indices]
    index = index[ok[index]]
    if len(index) < max(160, core.area * 2.65):
        return
    xy = np.vstack([xy[group == 4], xyz[index, :2]])
    y = np.r_[y[group == 4], h[index] - row[2] * 0.1]
    group = np.r_[group[group == 4], g[index]]
    tr = group < 3
    points = (xy - path[0]) @ plan.basis(angle)
    direct = split(points[tr], y[tr], marks, True)
    # Independently require the finer point survey to locate the same
    # rise with the same sign as the metre grid.
    transitions = []
    for _, (a, t, sign) in grid:
        link = next(
            (q for _, q in direct if q[0] == a and sign == q[2] and abs(t - q[1]) < 0.67), None
        )
        if link:
            transitions.append(link)
    if not transitions:
        return
    stats["matched"] += 1
    prior = plan.control.elevation(row, xy, row[8], row[3]) if row[7] else np.full(len(y), row[12])
    choices = []

    def offer(cuts):
        shape = evaluate(points, y, group, prior, system, cuts, stats, True)
        if shape:
            choices.append(shape)

    for a, t, sign in transitions[:3]:
        offer([(0, a, t, sign)])
        for c, s, f in transitions:
            if a != c or sign != -f or (s - t) * sign < 3.42:
                continue
            # Crop the central raised section to the width where both
            # sides are observed. A projecting corner is part of the
            # lower extension, rather than a continuation of the ridge.
            axis, other = polygon.T[:: 1 - 2 * a]
            mid = (t + s) * 0.5
            cross = (axis - mid) * (np.roll(axis, -1) - mid) < 0
            if cross.sum() != 2:
                continue
            l, r = sorted(other[cross])
            # At an outside corner let the taller cap cover its whole
            # wall. Do not leave a low seam across a long high face.
            edge = t
            if t in marks[a]:
                b = ext[a][marks[a].index(t)]
                if (b - t) * sign > 0:
                    edge = round(t - (b - t), 2)
            cuts = [(0, a, edge, sign), (0, a, s, f), (0, 1 - a, l, 1, 1), (0, 1 - a, r, -1, 1)]
            offer(cuts)
            where = tr & (divide(points, cuts) == 1)
            if where.sum() < 90:
                continue
            for _, (v, u, d) in split(points[where], y[where], marks, True, True)[:3]:
                if v != a:
                    offer([*cuts, (1, v, u, d, 3)])
    if choices:
        best = min(choices, key=lambda q: q[1][0][2] + 0.011 * len(q[0][3]))
        return [row[0], row[10], row[1], row[2:9], *best, "first"]


def trial(row, raw, stats):
    path = np.reshape(row[1], (-1, 2)) * 0.1
    system = plan.frame(path)
    if system is None:
        return
    stats["plan"] += 1
    key, h = np.reshape(raw, (-1, 2)).T
    xy = np.column_stack([key % 1200, key // 1200]) + 0.5
    group = (key % 1200 + key // 1200 * 3) % 5
    y = h * 0.001
    points = (xy - path[0]) @ plan.basis(system[0])
    tr = group < 3
    cuts = split(points[tr], y[tr], system[2])
    if not cuts:
        return
    stats["candidates"] += 1
    prior = plan.control.elevation(row, xy, row[8], row[3]) if row[7] else np.full(len(y), row[12])
    choices = []
    for _, cut in cuts[:2]:
        steps = [(0, *cut)]
        result = evaluate(points, y, group, prior, system, steps, stats)
        if result:
            choices.append(result)
        labels = divide(points, steps)
        for k in [0, 1]:
            use = tr & (labels == k)
            if use.sum() < 23:
                continue
            extra = split(points[use], y[use], system[2])
            if not extra:
                continue
            result = evaluate(points, y, group, prior, system, [*steps, (k, *extra[0][1])], stats)
            if result:
                choices.append(result)
    if not choices:
        return
    best = min(choices, key=lambda q: q[1][0][2] + 0.013 * len(q[0][3]))
    return [row[0], row[10], row[1], row[2:9], *best]


def classify(cells, out, tiles):
    stage = import_module("roof-storey-refine")
    areas = stage.sheets(tiles)
    direct = stage.dense
    stats = Counter()
    used = {r[0] for _, r in map(json.loads, out.open())}
    records = []
    with gzip.open(cells, "rt") as src:
        for key, row, raw in map(json.loads, src):
            if row[0] in used or key not in areas:
                continue
            origin = np.array(key.split("_"), int) * 1200
            ring = np.reshape(row[1], (-1, 2)) * 0.1 + origin
            a, b = ring.min(0), ring.max(0)
            if any((lo <= a).all() and (b <= hi).all() for lo, hi in areas[key]):
                records.append((a, b, origin, row, (key, raw)))

    def check(row, site, xyz, _):
        stats["dense"] += 1
        key, raw = site
        q = refine(row, raw, xyz, stats)
        if q:
            stats["accepted"] += 1
            return key, q

    with out.open("a") as f:
        for tile in sorted(tiles):
            for fid, item in direct.scan(tile, records, check, first=True):
                print(tile.stem, fid, len(item[1][4][3]), flush=True)
                assert fid not in used
                used.add(fid)
                print(json.dumps(item, separators=(",", ":")), file=f)
    print(stats)


def run(cells, out, tiles):
    stats = Counter()
    with gzip.open(cells, "rt") as src, out.open("w") as f:
        for key, row, c in map(json.loads, src):
            stats["total"] += 1
            item = trial(row, c, stats)
            if item:
                stats["accepted"] += 1
                print(json.dumps([key, item], separators=(",", ":")), file=f)
            if not stats["total"] % 5000:
                print(stats, flush=True)
    print(stats, flush=True)
    if tiles:
        classify(cells, out, tiles)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("cells", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("tiles", type=Path, nargs="*")
    run(**vars(p.parse_args()))
