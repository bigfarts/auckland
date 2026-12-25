"""Fit one or two shallow falls to previously modelled commercial roofs.

The 2024 one metre DSM and bare elevation share the 1200 m viewer origin.
Three interleaved cell sets supply the coefficients. The fourth checks the
result. The fifth is used only for a separate report after registration.
"""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import numpy as np
import shapely as sh

halls = import_module("roof-halls")


def plane(points, y, active):
    design = np.column_stack((points, np.ones(len(y))))
    # Iterative trimming on the fitting cells only. Require a continuous
    # plane rather than one of two wings or the top of a service enclosure.
    keep = active
    for radius in (0.32, 0.16, 0.105, 0.105):
        fit, _, rank, _ = np.linalg.lstsq(design[keep], y[keep], rcond=None)
        if rank < 3:
            return
        keep = active & (np.abs(design @ fit - y) <= radius)
        if keep.sum() < 0.76 * active.sum():
            return
    return fit


def proposals(xy, poly, y, axis, fit):
    # Single plane with a free normal constrained by the structural axes.
    model = plane(xy, y, fit)
    if model is not None:
        gradient = np.linalg.norm(model[:2])
        normal = np.arctan2(model[1], model[0]) % (2 * np.pi)
        if 0.013 < gradient < 0.135 and abs(np.sin(2 * (normal - axis))) < 0.286:
            phi = round(normal * 1e5)
            unit = np.array([np.cos(phi * 1e-5), np.sin(phi * 1e-5)])
            bound = poly @ unit
            cuts = np.rint(100 * np.array([bound.min(), bound.max()])).astype(int)
            ends = np.rint(cuts * gradient + 100 * model[2]).astype(int)
            if np.ptp(cuts) >= 450:
                yield phi, unit, cuts, ends

    # Ask the hall partitioner for one continuous opposing pair. Discard
    # additional wings, jumps, shelves and merged adjacent roof fields.
    for normal in [axis, axis + np.pi * 0.5]:
        phi = round((normal % np.pi) * 1e5)
        unit = np.array([np.cos(phi * 1e-5), np.sin(phi * 1e-5)])
        measure = xy @ unit
        extent = poly @ unit
        if np.ptp(extent) < 8.4:
            continue
        profile = halls.cross(measure[fit], y[fit], extent.min(), extent.max(), 0.09)
        if profile is None:
            continue
        cuts, levels = profile
        if len(cuts) != 3 or levels[0, 1] != levels[1, 0] or min(np.diff(cuts)) < 346:
            continue
        ends = np.array([levels[0, 0], levels[0, 1], levels[1, 1]])
        steps = np.diff(ends)
        if steps[0] * steps[1] >= 0 or min(abs(steps)) < 17:
            continue
        yield phi, unit, cuts, ends


def resolve(xy, poly, y, initial, axis, fit, wall, peak, kind, form):
    best = None
    for phi, unit, cuts, ends in proposals(xy, poly, y, axis, fit):
        result = verify(xy, poly, y, initial, fit, wall, peak, kind, form, phi, unit, cuts, ends)
        if result:
            cost = result[2][0][-1] + (0.018 if len(ends) == 3 else 0)
            if best is None or cost < best[0]:
                best = (cost, result)
    if best:
        return best[1]


def verify(xy, poly, y, initial, fit, wall, peak, kind, form, phi, unit, cuts, ends):
    inset = not form and kind in (4, 5)
    if form and min(ends) >= -7:
        ends = np.maximum(ends, 0)
    if np.ptp(ends) < 28 or (abs(np.diff(ends)) > 0.14 * np.diff(cuts)).any():
        return
    if min(ends) < -130 or max(ends) > (peak - wall) * 10 + 100 or min(ends) + 10 * wall < 264:
        return
    if inset and (min(ends) < -47 or max(ends) > 21):
        return

    def height(points):
        return np.interp(points @ unit, cuts * 0.01, ends * 0.01)

    err = height(xy) - y
    scores = []
    for group_mask in (fit, ~fit):
        r = err[group_mask]
        q = initial[group_mask]
        before = np.mean(abs(q))
        after = np.mean(abs(r))
        if (
            after > 0.093
            or (abs(r) > 0.29).mean() > 0.067
            or before - after < 0.078
            or after > 0.56 * before
            or np.mean(abs(q - np.median(q))) - np.mean(abs(r - np.median(r))) < 0.05
        ):
            return
        if any(
            np.mean(abs(q + shift)) - np.mean(abs(r - shift)) < 0.013 for shift in [-0.054, 0.054]
        ):
            return
        scores.append([int(group_mask.sum()), round(before, 3), round(after, 3)])
    # Require the independent fit on the fourth set to agree at the
    # far corners. Each pitch must stand on its own sample.
    v = xy @ unit
    u = xy @ (unit[::-1] * [1, -1])
    for a, b in zip(cuts, cuts[1:]):
        use = (v > 0.01 * a) & (v < 0.01 * b)
        outer = (poly @ unit > 0.01 * a - 0.006) & (poly @ unit < 0.01 * b + 0.006)
        if (use & fit).sum() < 15 or (use & ~fit).sum() < 7 or np.ptp(u[use]) < 3.3:
            return
        check = plane(xy, y, use & ~fit)
        if check is None:
            return
        joins = np.array(
            [[l, t] for l in (u[use].min(), u[use].max()) for t in (0.01 * a, 0.01 * b)]
        ) @ np.array([[unit[1], -unit[0]], unit])
        corners = np.vstack([joins, poly[outer]])
        if np.max(abs(corners @ check[:2] + check[2] - height(corners))) > 0.121:
            return
        for t in (v, u):
            lower, upper = np.quantile(t[use], [0.19, 0.81])
            for active in (use & (t <= lower), use & (t >= upper)):
                if (
                    not (active & fit).any()
                    or not (active & ~fit).any()
                    or np.mean(abs(err[active])) > 0.135
                ):
                    return
    panels = np.stack((ends[:-1], ends[1:]), axis=1) + wall * 10
    section = [phi, *halls.decode(cuts, panels)]
    return section, height, scores, inset


def record(row, g, d, stats):
    fid, arr, base, wall, peak, kind, n, form, stamp, units, named, planes, _, _, x0, z0 = row
    if not 4 <= kind <= 8 or form not in (0, 1, 2) or peak - wall > 19 or units:
        return
    poly = np.reshape(arr, (-1, 2)) * 0.1
    box = sh.Polygon(poly)
    a, b, f, h = box.bounds
    if not box.is_valid or min(a, b) < 2.5 or max(f, h) > 1197.5:
        return
    # Require a legible orthogonal frame and a straight perimeter. In
    # particular do not extrapolate a plane across a tank or a silo.
    edges = np.roll(poly, -1, axis=0) - poly
    length = np.linalg.norm(edges, axis=1)
    angles = np.arctan2(edges[:, 1], edges[:, 0])
    basis = length @ np.exp(4j * angles)
    if abs(basis) < 0.84 * length.sum() or length.min() < 0.6:
        return
    z, x = np.mgrid[int(b) - 2 : int(h) + 3, int(a) - 2 : int(f) + 3]
    group = (x + 3 * z) % 5
    inside = (group != 4) & sh.contains_xy(box.buffer(-0.72), x + 0.5, z + 0.5)
    fit = group[inside] < 3
    if fit.sum() < 33 or (~fit).sum() < 10:
        return
    i, j = x[inside], z[inside]
    centre = np.array([x0, z0]) * 0.05
    xy = np.column_stack([i + 0.5, j + 0.5]) - centre
    datum = (wall + base) * 0.1
    y = g[j, i].astype(float) - datum
    bare = d[j, i].astype(float) - datum
    if (
        not np.isfinite(y + bare).all()
        or np.max(abs(y)) > 2
        or np.min(y - bare) < 1.72
        or np.max(abs(bare + wall * 0.1)) > 9
    ):
        stats["low or mixed"] += 1
        return
    coeff = np.asarray(planes)
    old = (
        0.1
        * (peak - wall)
        * np.min((xy + centre) @ coeff[:, :2].T + coeff[:, 2], axis=1).clip(0, 1)
    )
    initial = y - old
    if np.mean(abs(initial[fit])) < 0.086:
        return
    stats["tried"] += 1
    axis = np.angle(basis) * 0.25
    choice = resolve(xy, poly - centre, y, initial, axis, fit, wall, peak, kind, form)
    if choice is None:
        return
    section, height, scores, inset = choice
    stats["planes" if len(section) == 5 else "paired"] += 1
    # A continuous raised strip would be evidence for a parapet or a
    # neighbour at the same station. Do not lower that edge. Check the
    # skirt and presence of an exterior drop independently of the fit.
    outside = (
        (group != 4)
        & sh.contains_xy(box.buffer(2.03), x + 0.5, z + 0.5)
        & ~sh.contains_xy(box.buffer(0.91), x + 0.5, z + 0.5)
    )
    ii, jj = x[outside], z[outside]
    if len(ii) < 24 or np.mean(g[jj, ii] < datum - 1.12) < 0.54:
        return
    skirt = (group != 4) & sh.contains_xy(box.buffer(0.25), x + 0.5, z + 0.5) & ~inside
    ii, jj = x[skirt], z[skirt]
    pts = np.column_stack([ii + 0.5, jj + 0.5])
    delta = g[jj, ii].astype(float) - datum - height(pts - centre)
    if len(delta) < 12:
        return
    raised = (height(pts - centre) < -0.12) & (delta > 0.20)
    if (abs(delta) < 0.16).mean() < 0.38 or (not inset and raised.mean() > 0.081):
        stats["border"] += 1
        return
    if inset and np.sum((delta > 0.15) & (g[jj, ii] > datum - 0.06)) < 2:
        stats["unconfirmed coping"] += 1
        return
    for corner, edge, span in zip(poly, edges, length):
        if span < 3:
            continue
        t = (pts - corner) @ edge / span
        side = (pts - corner) @ (edge[::-1] * np.array([1, -1])) / span
        sample = (t >= 0) & (t <= span) & (np.abs(side) < 0.73)
        if not inset and np.sum(raised[sample]) >= max(2, 0.22 * sample.sum()):
            stats["rim"] += 1
            return
    return [fid, stamp, section, kind, named, round(box.area), 0, scores]


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("plans", type=Path)
    p.add_argument("surveys", type=Path)
    p.add_argument("output", type=Path)
    halls.run(p.parse_args(), record)
