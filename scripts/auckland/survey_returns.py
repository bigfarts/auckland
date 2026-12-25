"""Measure connected hip planes on roofs with holes in the 1 m grid.

The contour and approximate ridge axes come from orthophotography. Fit
the surface to classified first echoes. Reserve entire square metres of
the survey for checking, including one part of every proposed plane set.
"""
import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from survey_hips import crop


def surfaces(points, crests, signs, slope):
    values = []
    for (height, a, b, k), sign in zip(crests, signs):
        u, v = points.T if sign > 0 else points.T[::-1]
        values.append(height - slope * np.maximum(abs(v - k), np.maximum(a - u, u - b)))
    return np.stack(values)


def solve(site, poly, cells, dem, dsm, inner, basis, folder):
    source = site["pulseHips"]
    seed = np.asarray(source["ridges"])
    n = len(seed)
    assert 1 <= n <= 4 and seed.shape == (n, 5)
    signs = seed[:, 0].astype(int)
    assert set(signs) <= {-1, 1} and site["angle"] * 4 % 1 == 0
    levels = site["homes"][0][0]
    wall = round(source["eave"] * 10)
    assert 23 * levels <= wall <= 39 * levels

    rows = crop(folder / source["tile"], site, poly)
    points = rows[:, :2]
    y, cls, line, echo = rows[:, 2:].T
    base = round(float(np.median(dem[inner])) * 10)
    ground = cls == 2
    in_plan = sh.contains_xy(poly, *points.T)
    assert ground.sum() >= 80 and not (in_plan & ground).any()
    assert abs(np.median(y[ground]) - base * .1) < .38
    first = in_plan & (echo == 1) & (cls != 7) & (cls != 18)
    assert not (first & (y < base * .1 + 1.75)).any()
    roof = first & (cls == 6) & (line == source["strip"])
    assert roof.sum() >= 225
    # Even a sparsely sampled slope needs classified roof returns on
    # all sides. Reject an unobserved wing or a second building.
    local = (points[roof] - site["origin"]) @ basis
    outline = np.asarray(poly.exterior.coords[:-1])
    rim = sh.Polygon((outline - site["origin"]) @ basis)
    assert sh.convex_hull(sh.MultiPoint(local)).intersection(rim).area >= .80 * rim.area
    assert sh.contains_xy(poly.buffer(-.65), *points[roof].T).sum() >= 150
    check = (np.floor(points[roof, 0]) + 3 * np.floor(points[roof, 1])) % 4 == 0
    assert check.sum() >= 45 and (~check).sum() >= 150
    h = y[roof] - base * .1
    initial = np.r_[.46, seed[:, 1:].ravel()]
    limits = np.r_[.17, np.tile([.59, .6, .6, .46], n)]

    def residual(p):
        top = surfaces(local[~check], p[1:].reshape(n, 4), signs, p[0]).max(axis=0)
        return np.r_[top - h[~check], .055 * (p - initial) / limits]

    fit = least_squares(residual, initial, bounds=(initial - limits, initial + limits),
                        loss="soft_l1", f_scale=.065)
    assert fit.success
    slope = float(fit.x[0])
    crests = fit.x[1:].reshape(n, 4)
    top = surfaces(local, crests, signs, slope)
    owners = top.argmax(axis=0)
    assert np.bincount(owners[~check], minlength=n).min() >= 10
    assert np.bincount(owners[check], minlength=n).min() >= 4
    error = abs(top.max(axis=0) - h)
    assert error[~check].mean() < .15 and error[check].mean() < .14
    assert np.quantile(error[check], .95) < .31

    # At one common drip level each hip has a rectangular boundary.
    # Keep the union of the sheets separate from the walkable perimeter.
    pitch = [round(site["angle"] * 4)]
    offset = (site["origin"] - outline.min(axis=0)) @ basis
    boxes, roofs = [], []
    for (peak, a, b, k), sign in zip(crests, signs):
        half = (peak - source["eave"]) / slope
        assert 1.6 < half < 8 and b - a > .55
        start = np.array([a, k]) - half
        stop = np.array([b, k]) + half
        planes = np.array([[peak-slope*a, slope, 0], [peak+slope*b, -slope, 0],
                           [peak-slope*k, 0, slope], [peak+slope*k, 0, -slope]])
        if sign < 0:
            start, stop = start[::-1], stop[::-1]
            planes = planes[:, [0, 2, 1]]
        planes[:, 2] *= -1
        boxes.append(sh.box(*start, *stop))
        span = np.array([start[0], stop[0], -stop[1], -start[1]])
        roofs.append([span.round(5).tolist(), planes.round(6).tolist()])
        du, dv = offset if sign > 0 else offset[::-1]
        x, z, w = round((a+du)*10), round((b+du)*10), round((k+dv)*10)
        pitch.extend([int(sign) * round(slope * 100), round(peak * 10) - wall, x, z, w])

    cover = sh.union_all(boxes)
    aerial = sh.Polygon(np.asarray(source["outline"]).reshape(-1, 2))
    ratio = cover.intersection(aerial).area / cover.union(aerial).area
    print("check", site["id"], "photo", round(ratio, 3), "coverage", round(cover.area, 2),
          "shell", round(poly.area, 2), "omission", round(rim.difference(cover).area, 3),
          "cells", int((dsm-dem < 1.75).sum()), len(cells), "pulses", int(roof.sum()), int(check.sum()),
          "errors", np.round([error[~check].mean(), error[check].mean(), np.quantile(error[check], .95)], 3))
    assert ratio > .90 and cover.contains(rim) and aerial.contains(rim)
    edge = []
    for a, b in zip(rim.exterior.coords, rim.exterior.coords[1:]):
        side = sh.LineString([a, b])
        ids = [j for j, box in enumerate(boxes) if box.intersects(side)]
        assert ids
        edge.append(ids[0] if len(ids) == 1 else ids)

    i, j = map(int, site["sheet"].split("_"))
    origin = [1200*i + site["origin"][0], 1200*j + site["origin"][1], *basis[:, 0].round(10).tolist()]
    sections = dict(base=origin, roofs=roofs, joints=[], levels=levels)
    # The DSM is not an independent survey. Use only compatible cells
    # to estimate roof paint, without filling its holes at terrain level.
    model = surfaces((cells-site["origin"]) @ basis, crests, signs, slope).max(axis=0)
    visible = inner & (abs(dsm - base * .1 - model) < .25)
    assert visible.sum() >= 20
    safe = check & sh.contains_xy(poly.buffer(-.65), *points[roof].T)
    assert safe.sum() >= 32
    controls = rows[roof][safe, :3]
    controls = controls[np.lexsort((controls[:, 1], controls[:, 0]))].round(4).tolist()
    return base, wall, wall + max(pitch[2::5]), pitch, dict(edge=edge, sections=sections), controls, visible
