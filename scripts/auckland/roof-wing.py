"""Locate roof steps anchored to real return corners of unchanged homes.

A projection may change the roof without changing the main dwelling's
wall or ridge. The 2024 surface model tests the two sides of a possible
seam. The final interleaved group does not take part in selection.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely as sh

tier = import_module('architecture-tiers')
base = import_module('roof-primary-control')


def area(poly):
    return abs(sum(p[0] * q[1] - p[1] * q[0] for p, q in zip(poly, np.roll(poly, -1, axis=0)))) * 0.5


def candidate(poly):
    # Two near-perpendicular side walls end at an outside edge. The
    # shorter wall anchors the step to a re-entrant corner. Keep the
    # endpoints on the original segments after 1/256 quantisation.
    n = len(poly)
    dxy = np.roll(poly, -1, axis=0) - poly
    span = np.hypot(*dxy.T)
    tangent = dxy / span[:, None]
    norm = tangent[:, ::-1] * np.array([1, -1])
    before = np.roll(dxy, 1, axis=0)
    after = np.roll(dxy, -1, axis=0)
    l = -(before * norm).sum(axis=1)
    r = (after * norm).sum(axis=1)
    depth = np.minimum(l, r)
    choices = (
        (span > 2.72)
        & (span < 14.2)
        & (depth > 1.92)
        & (depth < 11.5)
        & (span * depth > 13.1)
        & (span * depth < 80)
    )
    choices &= (np.abs((before * tangent).sum(axis=1)) < np.minimum(0.72, l * 0.119)) & (
        np.abs((after * tangent).sum(axis=1)) < np.minimum(0.72, r * 0.119)
    )

    def point(k):
        i, t = divmod(k, 256)
        return poly[i] + t / 256 * dxy[i]

    def ring(a, b):
        if b < a:
            b += n * 256
        return np.array(
            [point(a)]
            + [poly[j % n] for j in range(a // 256 + 1, (b - 1) // 256 + 1)]
            + [point(b % (n * 256))]
        )

    for i in np.nonzero(choices)[0]:
        dt = depth[i]
        if 0.22 < abs(l[i] - r[i]) < 0.67:
            continue
        b = ((int(i) - 1) * 256 + (round(256 * (1 - dt / l[i])) if l[i] > dt + 0.22 else 0)) % (n * 256)
        a = ((int(i) + 1) * 256 + (round(256 * dt / r[i]) if r[i] > dt + 0.22 else 256)) % (n * 256)

        # A nearly square corner can differ by a few centimetres from
        # the perpendicular. On a longer wall slide the interpolated end
        # at most 19 cm and choose the nearest cut that keeps the upper
        # ring completely on its own side. Never move an actual vertex.
        def offsets():
            yield a, b
            if a % 256:
                edge, num = a // 256, a
            elif b % 256:
                edge, num = b // 256, b
            else:
                return
            for step in range(1, 1 + int(256 * 0.19 / span[edge])):
                for direction in (-1, 1):
                    alternate = num + step * direction
                    if (
                        alternate // 256 != edge
                        or min(alternate % 256, 256 - alternate % 256) * span[edge] / 256 < 0.59
                    ):
                        continue
                    yield (alternate, b) if a % 256 else (a, alternate)

        for start, end in offsets():
            A, B = point(start), point(end)
            axis = (A - B)[::-1] * np.array([1, -1]) / np.linalg.norm(A - B)
            # Ignore just the two terminal corners in the lower wing.
            distance = (poly - A) @ axis
            distance[[i, (i + 1) % n]] = 0
            if np.min(distance) < -1e-7:
                continue
            high, low = ring(start, end), ring(end, start)
            if len(low) != 4 or area(high) < max(42, area(low) * 1.32):
                break
            yield start, end, A, B, high, low, axis
            break


def division(poly, a, b):
    def point(code):
        i, t = divmod(code, 256)
        return poly[i] + t / 256 * (poly[(i + 1) % len(poly)] - poly[i])

    A, B = point(a), point(b)
    axis = (A - B)[::-1] * np.array([1, -1]) / np.linalg.norm(A - B)
    return A, B, axis


def elevations(row, xy, params):
    a, b, angle, hi, lo = params
    poly = np.array(row[1]).reshape(-1, 2) * 0.1
    A, _, axis = division(poly, a, b)
    plane = (xy - poly.min(axis=0)) @ tier.axis(angle)
    below = (xy - A) @ axis < 0
    previous = base.elevation(row, xy, row[8], row[3])
    predicted = np.where(below, tier.predict(plane, lo), tier.predict(plane, hi))
    return previous, predicted, below


def support(A, B, q, d, points, index, width, known, minimum):
    # Independent adjacent pairs. Both samples must lie outside the
    # reporting fold. A smooth pitched slope can explain a single rise.
    w = np.linalg.norm(A - B)
    tangent = (B - A) / w
    ranks = (points - A) @ tangent
    steps = []
    for jump, threshold in [(1, 0.54), (width, 0.54), (2, 0.72), (2 * width, 0.72)]:
        other = np.searchsorted(index, index + jump)
        near = np.nonzero((other < len(index)) & known & (np.abs(d) < 2.01))[0]
        k = other[near]
        exact = (index[k] == index[near] + jump) & known[k] & (d[k] * d[near] < 0)
        if jump < width:
            exact &= index[k] // width == index[near] // width
        low = np.minimum(d[k], d[near])
        high = np.maximum(d[k], d[near])
        middle = 0.5 * (ranks[k] + ranks[near])
        height = (q[k] - q[near]) * np.sign(d[k] - d[near])
        selected = exact & (low < -0.065) & (high > 0.065) & (middle > 0.12) & (middle < w - 0.12)
        selected &= height >= max(threshold, minimum * 0.42)
        steps.extend(middle[selected])
    if len(steps) < 2 or max(steps) - min(steps) < max(0.97, w * 0.22):
        return 0
    return len(steps)


def pitches(row, local, high, low, xy, q, highFit, lowFit):
    # Where the measured main ridge is already valid, keep it. Folding
    # its eave drop into the wall offset preserves every old ordinate
    # without changing the roof or skyline decoder.
    profile = row[8]
    if profile and len(profile) == 6:
        angle, slope, rise, x, y, c = profile
        uv = tier.axis(angle)
        plane = xy @ uv
        hi = [row[3] - row[9] * 0.001, slope, row[3] + rise, x, y, c]
        if slope and rise >= 2:
            lo = tier.model(plane[lowFit], q[lowFit], low @ uv)
            yield angle, uv, plane, hi, lo, True
    angle = tier.orient(local)
    uv = tier.axis(angle)
    plane = xy @ uv
    lo = tier.model(plane[lowFit], q[lowFit], low @ uv)
    hi = tier.model(plane[highFit], q[highFit], high @ uv)
    yield angle, uv, plane, hi, lo, False


def sample(row, g, stats):
    poly = np.array(row[1]).reshape(-1, 2) * 0.1
    origin = poly.min(axis=0)
    local = poly - origin
    options = list(candidate(local))
    if not options:
        return
    stats['return'] += 1
    l, t = np.floor(origin).astype(int)
    r, b = np.ceil(poly.max(axis=0)).astype(int)
    if min(l, t) < 0 or max(r, b) > 1200 or min(r - l, b - t) < 6 or max(r - l, b - t) > 45:
        return
    window = g[t:b, l:r]
    if window.min() < -990 or not np.isfinite(window).all():
        return
    j, i = np.indices(window.shape)
    px, pz = i + 0.5 + l, j + 0.5 + t
    orig = sh.Polygon(poly)
    if not orig.is_valid or not 59 < orig.area < 585:
        return
    inset = sh.contains_xy(orig.buffer(-0.48), px, pz)
    xy = np.column_stack([px[inset], pz[inset]]) - origin
    if len(xy) < 41:
        return
    index = np.flatnonzero(inset.ravel())
    q = window[inset] - row[2] * 0.1
    groups = ((i + l + 3 * (j + t))[inset]) % 5
    fit = groups < 3
    guard = groups == 3
    test = groups == 4
    old = base.elevation(row, xy + origin, row[8], row[3])
    stats['survey'] += 1
    picks = []
    for a, b, A, B, high, low, axis in options:
        d = (xy - A) @ axis
        lower = d < -0.39
        upper = d > 0.39
        lowFit = lower & fit
        highFit = upper & fit
        if lowFit.sum() < 6 or (lower & guard).sum() < 2 or highFit.sum() < 22 or (upper & guard).sum() < 6:
            continue
        median = np.median(q[lowFit])
        if not 2.25 < median < 4.1 or np.median(q[highFit]) - median < 0.77:
            continue
        if np.mean(abs(old[lowFit] - q[lowFit])) < 0.321:
            continue
        if np.percentile(q[lowFit], 80) - np.percentile(q[lowFit], 20) > 0.73:
            continue
        if not sh.Polygon(high).is_valid or not sh.Polygon(low).is_valid:
            continue
        stats['low'] += 1
        for angle, uv, plane, hi, lo, intact in pitches(row, local, high, low, xy, q, highFit, lowFit):
            if lo[0] < 23 or lo[2] > 44 or abs(lo[1]) > 55 or hi[0] < 24 or hi[2] > row[4] + 10:
                continue
            seam = (A + np.arange(17)[:, None] / 16 * (B - A)) @ uv
            step = tier.predict(seam, hi) - tier.predict(seam, lo)
            if step.min() < 0.758 or np.median(step) < 0.99:
                continue
            stats['join'] += 1
            pred = np.where(d < 0, tier.predict(plane, lo), tier.predict(plane, hi))
            e = abs(pred - q)
            delta = abs(old - q) - e
            if np.mean(e[lowFit]) > 0.22 or np.mean(e[lower & guard]) > 0.31:
                continue
            if np.mean(e[highFit]) > 0.29 or np.mean(e[upper & guard]) > 0.36:
                continue
            if np.mean(delta[lowFit]) < 0.23 or np.mean(delta[lower & guard]) < 0.15:
                continue
            if min(np.mean(delta[fit]), np.mean(delta[guard])) < 0.048:
                continue
            if min(np.mean(delta[highFit]), np.mean(delta[upper & guard])) < -0.029:
                continue
            if max(e[lower & ~test]) > 1.04 or np.mean(e[(d < 0) & ~test] > 0.86) > 0.21:
                continue
            if max(np.mean(e[fit]), np.mean(e[guard])) > 0.379:
                continue
            stats['fit'] += 1
            jumps = support(A, B, q, d, xy, index, r - l, ~test, step.min())
            if not jumps:
                continue
            stats['step'] += 1

            def errors(mask):
                return [
                    int(mask.sum()),
                    round(float(abs(old[mask] - q[mask]).sum()), 5),
                    round(float(e[mask].sum()), 5),
                ]

            info = [
                errors(test),
                errors(test & (d < 0)),
                round(area(low), 2),
                jumps,
                round(float(np.min(step)), 3),
                errors(guard),
                intact,
            ]
            params = [a, b, angle, hi, lo]
            picks.append(
                (np.mean(delta[fit]) + (0.023 if intact else 0), [row[0], row[10], row[1], params, info])
            )
    if picks:
        return max(picks, key=lambda q: q[0])[1]


def catalogue(directory):
    pages = {}
    for path in sorted(directory.glob('*.tiff')):
        with rio.open(path) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            x, z = int(src.bounds.left) - 1756000, 5919600 - int(src.bounds.top)
            assert x % 1200 == z % 1200 == src.width % 1200 == src.height % 1200 == 0
            for i in range(0, src.width, 1200):
                for j in range(0, src.height, 1200):
                    pages[f'{(x+i)//1200}_{(z+j)//1200}'] = path, rio.windows.Window(i, j, 1200, 1200)
    return pages


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('dsm', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    stats = Counter()
    pages = catalogue(args.dsm)
    with args.out.open('w') as out:
        for key, rows in map(json.loads, args.plans.open()):
            if key not in pages:
                continue
            path, window = pages[key]
            with rio.open(path) as src:
                grid = src.read(1, window=window)
            candidates = []
            for row in rows:
                stats['rows'] += 1
                result = sample(row, grid, stats)
                if result:
                    candidates.append(result)
                    stats['accepted'] += 1
                    if row[5] == 9:
                        stats['shed'] += 1
                    if row[4] - row[3] < 24:
                        stats['smallRise'] += 1
            if candidates:
                out.write(json.dumps([key, candidates], separators=(',', ':')) + '\n')
            stats['pages'] += 1
            if stats['pages'] % 180 == 0:
                print(stats, flush=True)
    print(stats)


if __name__ == '__main__':
    main()
