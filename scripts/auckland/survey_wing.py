"""Fit high and low hip planes to adjacent occupied sections in one house."""
import numpy as np
from scipy.optimize import least_squares
import shapely as sh


def contacts(upper, lower):
    for i, (a, b, c, d) in enumerate(upper):
        for j, (x, z, u, v) in enumerate(lower, len(upper)):
            left, right, start, end = max(x, a), min(c, u), max(z, b), min(v, d)
            assert left >= right or start >= end
            # The roof frame points into the dwelling. Its last coordinate
            # is the negative of the tracing frame's second coordinate.
            if left < right:
                if d == z:
                    yield [i, j, left, -d, right, -d]
                if b == v:
                    yield [i, j, right, -b, left, -b]
            if start < end:
                if c == x:
                    yield [i, j, c, -end, c, -start]
                if a == u:
                    yield [i, j, a, -start, a, -end]


def fithip(cells, heights, seed):
    sign, peak, a, b, mid = seed
    assert sign in (-1, 1) and b > a
    x, z = cells.T if sign == 1 else cells.T[::-1]
    initial = np.array([peak, .4, a, b, mid])
    limit = np.array([.65, .25, 1.1, 1.1, .75])

    def residual(p):
        h, s, l, r, k = p
        y = h - s * np.maximum(abs(z - k), np.maximum(l - x, x - r))
        return np.r_[y - heights, .02 * (p - initial) / limit]

    fit = least_squares(residual, initial, bounds=(initial - limit, initial + limit),
                        loss="soft_l1", f_scale=.07)
    h, slope, start, end, off = fit.x
    assert fit.success and end - start >= .25
    planes = np.array([[h - slope*start, slope, 0], [h + slope*end, -slope, 0],
                       [h - slope*off, 0, slope], [h + slope*off, 0, -slope]])
    if sign < 0:
        planes = planes[:, [0, 2, 1]]
    planes[:, 2] *= -1
    return planes.round(5), fit.x, sign


def solve(site, poly, cells, dem, dsm, bucket, basis):
    plan = site["lowerWing"]
    groups = [plan["upper"], plan["low"]]
    assert len(plan["ridges"]) == len(groups)
    parts = [sh.union_all([sh.box(*q) for q in group]) for group in groups]
    points = np.asarray(poly.exterior.coords[:-1])
    uv = (points - site["origin"]) @ basis
    assert sh.hausdorff_distance(sh.union_all(parts), sh.Polygon(uv)) < .09
    # A covered bay can have first returns all the way down to grade
    # well behind the drip. Keep the measured sheets separate from the
    # footprint that actually blocks a walker.
    drips = plan.get("drips")
    if drips:
        assert len(drips) == len(groups[0]) + len(groups[1])
        for box, drip in zip(groups[0] + groups[1], drips):
            assert sh.box(*drip).covers(sh.box(*box))
            assert np.max(abs(np.subtract(box, drip))) < 2.7
        high_edge = sh.union_all([sh.box(*r) for r in drips[:len(groups[0])]])
    assert np.all(dsm - dem >= 1.75)
    base = round(float(np.median(dem)) * 10)
    local = (cells - site["origin"]) @ basis
    query = np.c_[np.ones(len(cells)), local[:, 0], -local[:, 1]]
    checks, roofs, fits = [], [], []
    for index, boxes in enumerate(groups):
        inner = sh.contains_xy(parts[index].buffer(-.57), *local.T)
        if drips and index:
            # Exclude full 1 m cells touching the upper cover. Even a
            # corner crossing that drip can mix both tiers in the DSM.
            inner &= ~sh.contains_xy(high_edge.buffer(.71), *local.T)
        train, test = inner & (bucket < 4), inner & (bucket == 4)
        assert train.sum() >= 15 and test.sum() >= 4
        h = dsm - base * .1
        planes, p, sign = fithip(local[train], h[train], plan["ridges"][index])
        model = (query @ planes.T).min(axis=1)
        errors = abs(model - h)
        assert errors[train].mean() < .20 and errors[test].mean() < .24
        print(site["id"], "tier", index, "fit", int(train.sum()), "check", int(test.sum()),
              "error", round(errors[test].mean(), 3))
        fits.append((p, sign))
        checks.append(test)
        for a, b, c, d in boxes:
            # Extend the sheet to the drip, retaining the wall contact
            # at its unextended station on every height discontinuity.
            span = np.array([a-.29, c+.29, -d-.29, -b+.29]).round(3)
            if drips:
                l, z, r, v = drips[len(roofs)]
                span = np.array([l, r, -v, -z])
            roofs.append([span.tolist(), planes.tolist()])

    high, low = parts
    choices = [sh.box(*q) for boxes in groups for q in boxes]
    edge = []
    for a, b in zip(uv, np.roll(uv, -1, axis=0)):
        closest = [box.distance(sh.Point((a+b)*.5)) for box in choices]
        assert min(closest) < .09
        if drips:
            # A continuous shutter may sit below two independent storeys.
            # Preserve the opening, split the wall only above the lintel.
            spine = sh.LineString([a, b])
            crossing = [k for k, part in enumerate(choices)
                        if spine.intersection(part.buffer(.09)).length > .28]
            if any(k < len(groups[0]) for k in crossing) and any(k >= len(groups[0]) for k in crossing):
                edge.append(crossing)
                continue
        edge.append(int(np.argmin(closest)))
    joints = list(contacts(*groups))
    assert joints
    # Use the high roof for the conventional fallback. Bind the stepped
    # profile separately against this exact signed plan and pitch.
    (peak, slope, a, b, mid), sign = fits[0]
    plane = np.asarray(roofs[0][1])
    boundary = np.asarray(high.exterior.coords[:-1])
    level = (np.c_[np.ones(len(boundary)), boundary[:, 0], -boundary[:, 1]] @ plane.T).min(axis=1)
    wall = round(float(np.quantile(level, .2)) * 10)
    summit = round(peak * 10)
    assert 46 <= wall <= 78 and 4 <= summit - wall <= 39
    du, dv = (site["origin"] - points.min(axis=0)) @ basis
    if sign < 0:
        du, dv = dv, du
    pitch = [round(site["angle"] * 4), sign * round(slope * 100), summit - wall,
             round((a+du)*10), round((b+du)*10), round((mid+dv)*10)]
    i, j = map(int, site["sheet"].split("_"))
    origin = [1200*i + site["origin"][0], 1200*j + site["origin"][1], *basis[:, 0].round(10).tolist()]
    sections = dict(base=origin, roofs=roofs, joints=joints, underlap=[], levels=2)
    return (base, wall, summit, pitch, dict(edge=edge, sections=sections),
            checks[0] | checks[1], sh.contains_xy(high.buffer(-.65), *local.T))
