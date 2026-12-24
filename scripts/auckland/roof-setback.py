"""Fit a smaller upper dwelling above one or more projecting lower wings.

All measurements come from the LINZ Auckland 2024 1 m surface model.
Training rows are disjoint from the guard and reporting folds. The
viewer only receives dimensions of fits that also pass access checks.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh
from shapely.geometry.polygon import orient

split = import_module("roof-split")
tier = split.survey


def prepare(args):
    data = {}
    for key, rows in map(json.loads, args.plans.open()):
        data[tuple(int(n) * 1200 for n in key.split('_'))] = (key, rows)
    for path in sorted(args.survey.glob("*.tiff")):
        with rasterio.open(path) as src:
            if src.crs.to_epsg() != 2193 or src.res != (1, 1):
                raise ValueError(path)
            left, top = round(src.bounds.left - 1756000), round(5919600 - src.bounds.top)
            y = src.read(1, out_dtype='float32')
        for (x, z), (key, rows) in data.items():
            if not (left <= x < left + y.shape[1] and top <= z < top + y.shape[0]):
                continue
            for r in rows:
                info = split.position(r, y, x - left, z - top)
                if info is not None:
                    p, pairs, xy, h, g, o = info
                    if ((h > 4.9) & (g < 3)).sum() >= 18 and ((h < 4.2) & (g < 3)).sum() >= 8:
                        yield key, r, info


def edges(xy, h, uv):
    # Seek the largest run of high cells separated from the apron.
    # Search opposing half-planes against contrast along the candidate
    # wall. A few canopy samples need not shift the entire storey.
    target = np.clip((h - 4.57) / 0.58, -1, 1)
    target = np.where((h > 1.7) & (h < 9.6), target, 0.0)
    high = target > 0.55
    if high.sum() < 18 or (target < -0.55).sum() < 9:
        return
    mean = np.median(xy[high], axis=0)
    spread = np.quantile(xy[high], [0.021, 0.979], axis=0)
    low = spread[0] - 0.5
    top = spread[1] + 0.5
    if (top - low).min() < 4.21:
        return
    for iteration in range(2):
        for k in [0, 1]:
            a = xy[:, 1 - k]
            enabled = (a >= low[1 - k] - 0.05) & (a <= top[1 - k] + 0.05)
            for sign in [-1, 1]:
                x = sign * xy[enabled, k]
                q = (
                    np.arange(
                        np.floor((sign * mean[k] + 1.59) * 10),
                        np.ceil((sign * uv[:, k].min() if sign == -1 else uv[:, k].max()) * 10) + 1,
                    )
                    * 0.1
                )
                if len(q) < 2:
                    return
                delta = q[:, None] - x
                ramp = np.clip(delta / 0.704 + 0.5, 0, 1)
                support = np.sum(ramp * target[enabled], axis=1)
                anchor = np.quantile(xy[high, k] * sign, 0.968) + 0.56
                loss = 0.084 * np.abs(q - anchor) + 0.175 * np.abs(
                    q[:, None] - uv[None, :, k] * sign
                ).min(axis=1).clip(max=0.7)
                best = q[np.argmax(support - loss)]
                if sign == 1:
                    top[k] = best
                else:
                    low[k] = -best
    return low, top


def clipped(poly, W, low, top):
    # Keep complete walls on the original plan, with enough separation
    # to avoid coincident faces. Miter the concave returns.
    footprint = sh.Polygon(poly)
    if not footprint.is_valid:
        return
    inside = footprint.buffer(-0.075, join_style='mitre')
    rect = sh.box(*low, *top)
    corners = np.array(rect.exterior.coords[:-1]) @ W.T
    cap = sh.Polygon(corners).intersection(inside)
    if cap.geom_type != 'Polygon' or cap.is_empty or cap.interiors:
        return
    if (
        cap.area < 38
        or cap.area < rect.area * 0.786
        or not 0.245 < cap.area / footprint.area < 0.894
    ):
        return
    # Small jogs at a return do not provide a usable wall.
    cap = cap.simplify(0.288)
    if not inside.buffer(0.057).contains(cap):
        cap = sh.Polygon(corners).intersection(inside)
    path = np.round(orient(cap, sign=-1).exterior.coords[:-1], 2)
    if not footprint.contains(sh.Polygon(path)) or len(path) > 24:
        return
    width = np.linalg.norm(np.roll(path, -1, axis=0) - path, axis=1)
    if width.min() < 0.35:
        # A narrow sliver at a grazing intersection cannot hold a return.
        # Trim it to a chord if the chord stays inside the base.
        keep = np.ones(len(path), bool)
        for i in np.flatnonzero(width < 0.35):
            for j in (int(i), (int(i) + 1) % len(path)):
                take = keep.copy()
                take[j] = False
                if take.sum() < 4:
                    continue
                trial = sh.Polygon(path[take])
                if (
                    trial.is_valid
                    and abs(trial.area - cap.area) < 0.97
                    and footprint.contains(trial)
                ):
                    keep = take
                    break
        path = path[keep]
        if np.linalg.norm(np.roll(path, -1, axis=0) - path, axis=1).min() < 0.35:
            return
    segments = np.roll(path, -1, axis=0) - path
    directions = segments / np.linalg.norm(segments, axis=1)[:, None]
    if (directions * np.roll(directions, -1, axis=0)).sum(1).min() < -0.66:
        return
    return path


def beyond(xy, plan):
    wall = plan[0]
    result = np.full(len(xy), wall * 0.1)
    for k in range(1, len(plan), 5):
        result = np.maximum(result, tier.predict(xy, [wall, *plan[k : k + 5]]))
    return result


def skirt(uv, observed, h, ring, upper, first):
    # Lower wings on different sides of a house may have orthogonal
    # ridges. Extend each candidate hip only as far as the fitted wall.
    limit = min(44, upper[0] - 9)
    if limit < 29:
        return
    choices = []
    if first[1] and 26 <= first[2] <= limit:
        choices.append(first[1:])
    for x in [0, 1]:
        for sign in [-1, 1]:
            lip = np.max(sign * ring[:, x])
            select = sign * observed[:, x] > lip - 0.19
            if select.sum() < 5:
                continue
            sub = observed[select]
            z = h[select]
            lo = sub.min(axis=0) - 0.55
            hi = sub.max(axis=0) + 0.55
            if sign < 0:
                hi[x] = -lip
            else:
                lo[x] = lip
            # Candidate longitudinal and transverse ridges with each
            # of two hips and a roof falling away from an upper wall.
            for k in [0, 1]:
                w = 1 - k
                west, east = round(lo[k] * 10), round(hi[k] * 10)
                radius = min(max(1, (east - west) // 2), round(5 * (hi[w] - lo[w])))
                if radius < 5:
                    continue
                pairs = [(west + radius, east - radius), (west, east)]
                if k == x:
                    if sign < 0:
                        pairs.extend([(west + radius, east + 3), (east, east)])
                    else:
                        pairs.extend([(west - 3, east - radius), (west, west)])
                for slopeCentre in [0.5, 0.41, 0.59, 0.02, 0.98]:
                    if slopeCentre != 0.5 and k == x:
                        continue
                    c = round(10 * (lo[w] + (hi[w] - lo[w]) * slopeCentre))
                    for a, b in pairs:
                        choices.append([1 - 2 * k, 0, a, b, c, select])
    candidates = []
    if choices and len(choices[0]) == 5:
        candidates.append(choices.pop(0))
    if choices:
        side, a, b, c = np.array([[s, i, j, k] for s, _, i, j, k, _ in choices]).T[..., None]
        use = np.array([q[-1] for q in choices])
        along = np.where(side > 0, observed[:, 0], observed[:, 1])
        across = np.where(side > 0, observed[:, 1], observed[:, 0])
        dist = np.maximum(abs(across - c * 0.1), np.maximum(a * 0.1 - along, along - b * 0.1))
        weights = use
        for iteration in range(2):
            total = weights.sum(1, keepdims=True)
            dx = (dist * weights).sum(1, keepdims=True) / total
            dh = (h * weights).sum(1, keepdims=True) / total
            s = np.clip(
                ((dx - dist) * (h - dh) * weights).sum(1, keepdims=True)
                / (((dist - dx) ** 2 * weights).sum(1, keepdims=True) + 0.068),
                0,
                0.59,
            )
            top = np.clip(dh + dx * s, 2.75, 0.1 * limit)
            if iteration == 0:
                weights = use / (1 + ((h - top + s * dist) / 0.388) ** 2)
        trial = np.concatenate([np.rint(s * 100) * side, np.rint(top * 10), a, b, c], axis=1)
        candidates.extend(trial[np.abs(trial[:, 0]) >= 10].astype(int).tolist())
    datum = max(26, min(36, round(np.quantile(h, 0.21) * 10)))
    plans = [[min(36, max(26, round(np.median(h) * 10)))]]
    if candidates:
        slopes, peak, a, b, c = np.asarray(candidates).T[..., None]
        along = np.where(slopes > 0, observed[:, 0], observed[:, 1])
        across = np.where(slopes > 0, observed[:, 1], observed[:, 0])
        depth = np.maximum(abs(across - c * 0.1), np.maximum(a * 0.1 - along, along - b * 0.1))
        models = peak * 0.1 - np.abs(slopes) * 0.01 * depth
        for floor in sorted(set([26, datum, max(26, datum - 2)])):
            baseline = np.full(len(h), floor * 0.1)
            q = [floor]
            current = np.mean(abs(baseline - h).clip(max=0.91))
            for _ in range(3):
                updated = np.maximum(models, baseline)
                errors = abs(updated - h).clip(max=0.91).mean(axis=1)
                best = int(np.argmin(errors))
                if current - errors[best] < 0.0105 or peak[best, 0] <= floor + 2:
                    break
                baseline = updated[best]
                current = errors[best]
                q = q + candidates[best]
                plans.append(q)
    return min(
        plans,
        key=lambda q: np.minimum(abs(beyond(observed, q) - h), 0.88).mean() + 0.012 * (len(q) // 5),
    )


def examine(row, t, stats):
    poly, pairs, p, H, G, offset = t
    training = G < 3
    guard = G == 3
    test = G == 4
    if min(guard.sum(), test.sum()) < 13:
        return
    angle = tier.orient(poly)
    W = tier.axis(angle)
    uv = poly @ W
    xy = p @ W
    # Survey height after subtracting the registered building base.
    good = training & (H > 1.65) & (H < 0.1 * row[4] + 0.9)
    bounds = edges(xy[good], H[good], uv)
    stats['searched'] += 1
    if bounds is None:
        return
    low, top = bounds
    if (top - low).min() < 4.14:
        return
    d = np.minimum(xy - low, top - xy).min(axis=1)
    high = d >= 0
    if min((good & high).sum(), (good & ~high).sum()) < 9:
        return
    if (H[good & high] < 4.25).mean() > 0.122 or (H[good & ~high] > 4.93).mean() > 0.185:
        return
    # Check repeated changes around the proposed perimeter and ignore
    # jumps well within either roof surface.
    changes = pairs[:, :2] @ W
    v = np.minimum(changes - low, top - changes)
    nearest = v.argmin(axis=1)
    direction = np.where((changes - low) < (top - changes), 1, -1)
    index = (np.arange(len(nearest)), nearest)
    toward = (pairs[:, 2:] @ W)[index] * direction[index]
    aligned = (np.abs(v.min(axis=1)) < 0.974) & (toward > 0.151)
    if aligned.sum() < 4 or aligned.mean() < 0.493:
        return
    stats['bounds'] += 1
    ring = clipped(poly, W, low, top)
    if ring is None:
        return
    stats['clipped'] += 1
    high = sh.contains_xy(sh.Polygon(ring), p[:, 0], p[:, 1])
    lo = good & ~high & (d < -0.273) & (H < 4.66)
    hi = good & high & (d > 0.277) & (H > 4.45)
    if hi.sum() < 21 or lo.sum() < 7:
        return
    upper = tier.model(xy[hi], H[hi], ring @ W)
    lower = tier.model(xy[lo], H[lo], uv)
    if not 48 <= upper[0] <= 68 or not 55 <= upper[2] <= row[4] + 8:
        return
    lower = skirt(uv, xy[lo], H[lo], ring @ W, upper, lower)
    stats['levels'] += 1
    A = tier.predict(xy, upper)
    B = beyond(xy, lower)
    before = abs(split.base.elevation(row, p + offset, row[8], row[3]) - H)
    after = abs(np.where(high, A, B) - H)
    for group in [training, guard]:
        past = before[group]
        updated = after[group]
        if min((group & high).sum(), (group & ~high).sum()) < 3:
            return
        if (
            updated.mean() > 0.541
            or np.minimum(updated, 1.25).mean() > 0.355
            or updated.sum() > 0.766 * past.sum()
            or updated.mean() > past.mean() - 0.117
        ):
            return
    # A steep single gable should not be turned into two storeys.
    # Require a real step, surviving quantisation, at most observed jumps.
    points = changes[aligned]
    difference = tier.predict(points, upper) - beyond(points, lower)
    if np.median(difference) < 1.473 or np.count_nonzero(difference > 1.12) < 4:
        return
    if (after[hi] > 0.55).mean() > 0.153 or after[hi].mean() > 0.294:
        return
    stats['qualified'] += 1
    audit = [
        int(test.sum()),
        round(float(before[test].sum()), 5),
        round(float(after[test].sum()), 5),
    ]
    return [
        row[0],
        row[10],
        row[1],
        np.round(ring * 100).astype('i4').ravel().tolist(),
        [angle, upper, lower],
        audit,
    ]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("plans", type=Path)
    parser.add_argument("survey", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    pages = {}
    stats = Counter()
    for key, row, block in prepare(args):
        stats['candidates'] += 1
        result = examine(row, block, stats)
        if result:
            pages.setdefault(key, []).append(result)
        if stats["candidates"] % 5000 == 0:
            print(stats, flush=True)
    with args.output.open("w") as out:
        for key, profiles in sorted(pages.items()):
            out.write(json.dumps([key, profiles], separators=(',', ':')) + '\n')
    print(stats)


if __name__ == "__main__":
    main()
