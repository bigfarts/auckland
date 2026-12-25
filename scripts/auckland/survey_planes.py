"""Fit surveyed drip polygons spanning several ridges or stepped shed roofs.

All inputs are sheet metres. Trace the occupied wall polygon separately
from the higher roof edges. Only one flight line contributes heights to
the fit. Reserve the other line for a check of each ridge and the shell.
"""
from functools import lru_cache
import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from survey_hips import crop
from survey_returns import surfaces
from survey_wing import contacts


@lru_cache(maxsize=1)
def strip_block(path, sheet, x, z, timing=False):
    # Neighbouring addresses share a crop. This keeps the raw download
    # outside the project data without unpacking the whole LAZ per house.
    return crop(path, {"sheet": sheet}, sh.box(x-175, z-175, x+175, z+175), timing)


def hips(source, uv, y, limits_y=(5.5, 9.6), max_ridges=4, continuation=None):
    seed = np.asarray(source["ridges"])
    n = len(seed)
    assert 1 <= n <= max_ridges and seed.shape == (n, 5)
    signs = seed[:, 0].astype(int)
    assert set(signs) <= {-1, 1}
    initial = np.r_[source.get("pitch", .395), seed[:, 1:].ravel()]
    limits = np.r_[.195, np.tile([.69, .85, .85, .52], n)]

    def unpack(p):
        slope = p[0]
        peaks = p[1:].reshape(n, 4).copy()
        if continuation:
            # One plane goes all the way from the high gable to the
            # rear hip. Keep that slope and intercept exactly shared.
            side, (axis, slope, h, _, _, offset) = continuation
            assert axis == signs[0] and side in (-1, 1)
            peaks[0, 0] = h - slope * side * (peaks[0, 3] - offset)
        return slope, peaks

    def residual(p):
        slope, peaks = unpack(p)
        top = surfaces(uv, peaks, signs, slope).max(axis=0)
        # A short hip can resolve almost to a point. Prevent a reversed
        # ridge or an unconstrained endpoint in the shared valley.
        runs = np.maximum(0, peaks[:, 1] - peaks[:, 2] + .18)
        return np.r_[top - y, .09 * (p - initial) / limits, 4 * runs]

    fit = least_squares(residual, initial, bounds=(initial - limits, initial + limits),
                        loss="soft_l1", f_scale=.074)
    assert fit.success
    slope, crests = unpack(fit.x)
    planes = []
    for (h, a, b, k), sign in zip(crests, signs):
        assert b - a > .09 and limits_y[0] < h < limits_y[1]
        face = np.array([[h-slope*a, slope, 0], [h+slope*b, -slope, 0],
                         [h-slope*k, 0, slope], [h+slope*k, 0, -slope]])
        if sign < 0:
            face = face[:, [0, 2, 1]]
        planes.append(face)
    i = crests[:, 0].argmax()
    return planes, (int(signs[i]), slope, *crests[i])


def sheds(source, uv, y, boxes):
    # Two opposing pitches with distinct high edges. A single shared
    # ridge would remove the step visible between them in both strips.
    groups = source["divide"]
    planes, peaks = [], []
    for index, parts in enumerate((boxes[:groups], boxes[groups:])):
        cover = sh.union_all(parts)
        keep = sh.contains_xy(cover.buffer(-.14), *uv.T)
        assert keep.sum() >= 140
        v, h = uv[keep, 1], y[keep]
        fit = least_squares(lambda p: p[0] + (v-v.mean()) * p[1] - h,
                            [h.mean(), -.3 if index else .4], loss="soft_l1", f_scale=.058)
        value, slope = fit.x
        assert fit.success and .13 < slope * (-1 if index else 1) < .62
        level = value - v.mean() * slope
        planes.append(np.array([[level, 0., slope]]))
        left, top, right, bottom = cover.bounds
        k = top if index else bottom
        peaks.append((1, abs(slope), level+slope*k, left, right, k))
    assert peaks[0][2] > peaks[1][2] + .28
    return planes, peaks[0]


def solve(site, polygon, cells, dem, dsm, inner, basis, folder):
    source = site["pulsePlan"]
    file, train, test = source["source"]
    assert train != test
    boxes = [sh.box(*d) for d in source["drips"]]
    cover = sh.union_all(boxes)
    assert cover.geom_type == "Polygon" and abs(cover.area - sum(b.area for b in boxes)) < 1e-5
    outline = np.asarray(polygon.exterior.coords[:-1])
    boundary = (outline - site["origin"]) @ basis
    walls = sh.Polygon(boundary)
    assert cover.contains(walls.buffer(.19)) and .67 < walls.area / cover.area < .94
    x, z = np.rint(outline.mean(axis=0) / 300) * 300
    assert sh.box(x-175, z-175, x+175, z+175).contains(polygon.buffer(4))
    data = strip_block(folder / file, site["sheet"], x, z)
    rows = data[sh.contains_xy(polygon.buffer(3.8), *data[:, :2].T)]
    base = round(float(np.median(dem[inner])) * 10)
    points, grade = rows[:, :2], rows[:, 2] - base * .1
    ground = (rows[:, 3] == 2) & (rows[:, 5] == 1)
    assert ground.sum() >= 180 and abs(np.median(grade[ground])) < .5
    assert not sh.contains_xy(polygon.buffer(-1.25), *points[ground].T).any()
    coords = (points - site["origin"]) @ basis
    first = (rows[:, 3] == 6) & (rows[:, 5] == 1)
    high = first & (grade > 4.65) & (grade < 9.75) & sh.contains_xy(cover, *coords.T)
    roof = rows[high]
    uv, h = coords[high], grade[high]
    learn, check = roof[:, 4] == train, roof[:, 4] == test
    assert min(learn.sum(), check.sum()) >= 400
    for take in (learn, check):
        span = sh.convex_hull(sh.MultiPoint(uv[take]))
        assert span.intersection(cover).area > .91 * cover.area
    split = source.get("divide")
    if split:
        planes, main = sheds(source, uv[learn], h[learn], boxes)
    else:
        planes, main = hips(source, uv[learn], h[learn])

    def predict(q):
        values = np.stack([(np.c_[np.ones(len(q)), q] @ p.T).min(axis=1) for p in planes])
        if split:
            side = sh.contains_xy(sh.union_all(boxes[:split]), *q.T)
            values[0, ~side] = values[1, side] = -np.inf
        return values

    values = predict(uv)
    owner = values.argmax(axis=0)
    for take in (learn, check):
        assert np.bincount(owner[take], minlength=len(planes)).min() >= 10
    error = np.abs(values.max(axis=0) - h)
    safe = check & sh.contains_xy(polygon.buffer(-.65), *roof[:, :2].T)
    assert safe.sum() >= 185
    local = (cells - site["origin"]) @ basis
    visible = inner & (abs(dsm - base * .1 - predict(local).max(axis=0)) < .25)
    print("planes", site["id"], "training", learn.sum(), "check", check.sum(), "inside", safe.sum(),
          "error", np.round([error[learn].mean(), error[check].mean(), error[safe].mean(),
                             np.quantile(error[check], .9)], 4), "paint", visible.sum(),
          "area", round(walls.area, 2), round(cover.area, 2))
    assert error[learn].mean() < .11 and error[check].mean() < .11
    assert np.quantile(error[check], .9) < .235 and visible.sum() >= 20

    # Clip every observed ridge to the measured drip polygons. The union
    # of the wings uses the existing nearer and packed skyline paths.
    zones, roofs = [], []
    for index, box in enumerate(boxes):
        l, t, r, b = box.bounds
        ids = [int(index >= split)] if split else range(len(planes))
        for k in ids:
            face = planes[k].copy()
            face[:, 2] *= -1
            zones.append(box)
            roofs.append([[l, r, -b, -t], face.round(7).tolist()])
    joints = list(contacts(source["drips"][:split], source["drips"][split:])) if split else []
    edge = []
    for a, b in zip(boundary, np.roll(boundary, -1, axis=0)):
        side = sh.LineString([a, b])
        active = [i for i, box in enumerate(zones) if box.intersects(side)]
        assert active
        edge.append(active if len(active) > 1 else active[0])

    sign, slope, peak, a, b, k = main
    wall = round(float(np.quantile(predict(boundary).max(axis=0), .18)) * 10)
    summit = round(peak * 10)
    assert 46 <= wall <= 69 and 4 <= summit - wall <= 39
    delta = (site["origin"] - outline.min(axis=0)) @ basis
    du, dv = delta if sign > 0 else delta[::-1]
    pitch = [round(site["angle"] * 4), sign * round(slope * 100), summit - wall,
             round((a+du)*10), round((b+du)*10), round((k+dv)*10)]
    i, j = map(int, site["sheet"].split("_"))
    origin = [1200*i + site["origin"][0], 1200*j + site["origin"][1], *basis[:, 0].round(10).tolist()]
    sections = dict(base=origin, roofs=roofs, joints=joints, levels=2)
    support = roof[safe, :3]
    support = support[np.lexsort((support[:, 1], support[:, 0]))].round(4).tolist()
    return base, wall, summit, pitch, dict(edge=edge, sections=sections), support, visible
