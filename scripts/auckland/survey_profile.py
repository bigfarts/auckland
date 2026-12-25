"""Register a stepped roof from one flight line with held-out 1 m cells.

Trace each connected wall group independently of its drip. Ridges share
a pitch within a tier. A low metal sheet may instead be one fitted plane.
Keep measured supports independent of the hidden grade and wall returns.
"""
import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from survey_planes import hips, strip_block
from survey_wing import contacts


def pieces(rects):
    boxes = [sh.box(*box) for box in rects]
    area = sh.union_all(boxes)
    assert area.geom_type == "Polygon" and abs(area.area - sum(b.area for b in boxes)) < .0001
    return area


def values(planes, points):
    query = np.c_[np.ones(len(points)), points]
    return np.stack([(query @ face.T).min(axis=1) for face in planes])


def join(a, b, upper, lower, spans, planes):
    # Every ridge change on either side can interrupt a return. Split
    # there in survey space so the renderer only needs its normal joints.
    p, q = np.array(a), np.array(b)
    indices = upper + lower
    ts = [0., 1.]
    for i in indices:
        for k, (x, y) in enumerate(zip(p, q)):
            if x != y:
                ts.extend((spans[i].bounds[j] - x) / (y - x) for j in (k, k + 2))
    cuts = np.concatenate([planes[i] for i in indices])
    h = cuts @ np.r_[1., p]
    d = cuts @ np.r_[0., q-p]
    for i, height in enumerate(h):
        for j in range(i):
            if abs(d[i]-d[j]) > .00001:
                ts.append((h[j]-height)/(d[i]-d[j]))
    ts = sorted(set(round(t, 7) for t in ts if 0 <= t <= 1))
    mid = p + np.asarray([(x+y)*.5 for x, y in zip(ts, ts[1:])])[:, None] * (q-p)
    heights = values(planes, mid)
    result = []
    for k, (x, y) in enumerate(zip(ts, ts[1:])):
        def active(ids):
            ok = [i for i in ids if spans[i].covers(sh.Point(mid[k]))]
            return max(ok, key=lambda i: heights[i, k])
        top, base = active(upper), active(lower)
        assert heights[top, k] > heights[base, k] + .6
        start = [top, base, *(p+x*(q-p))]
        if result and result[-1][:2] == start[:2]:
            result[-1][-2:] = p+y*(q-p)
        else:
            result.append(start + list(p+y*(q-p)))
    return [[*line[:2], *np.round(line[2:], 6).tolist()] for line in result]


def solve(site, polygon, cells, dem, dsm, inner, basis, folder):
    profile = site["pulseProfile"]
    file, strip = profile["source"]
    bands = profile["bands"]
    assert site["homes"][0][0] == 2 and len(bands) >= 2
    origin = site["origin"]
    ring = np.asarray(polygon.exterior.coords[:-1])
    boundary = (ring - origin) @ basis
    footprint = pieces([w for band in bands for w in band["walls"]])
    assert sh.hausdorff_distance(footprint, sh.Polygon(boundary)) < .085
    base = round(float(np.median(dem[inner])) * 10)
    x, z = np.rint(ring.mean(axis=0) / 300) * 300
    assert sh.box(x-175, z-175, x+175, z+175).contains(polygon.buffer(4))
    rows = strip_block(folder / file, site["sheet"], x, z)
    near = (rows[:, 5] == 1) & sh.contains_xy(polygon.buffer(4), *rows[:, :2].T)
    rows = rows[near]
    ground = rows[rows[:, 3] == 2]
    assert len(ground) >= 125 and abs(np.median(ground[:, 2]) - base * .1) < .65
    assert not sh.contains_xy(polygon.buffer(-.62), *ground[:, :2].T).any()
    echoes = rows[(rows[:, 3] == 6) & (rows[:, 4] == strip)]
    u, v, y = echoes[:, :3].T
    height = y - base * .1
    uv = (echoes[:, :2] - origin) @ basis
    sample = (cells - origin) @ basis
    test = (np.floor(u) + 3*np.floor(v)) % 4 == 0
    safe = test & sh.contains_xy(polygon.buffer(-.65), u, v)
    covered = sh.Polygon()
    checked = np.zeros(len(y), dtype=bool)
    h = np.full(len(cells), -np.inf)
    planes, spans, members, supports = [], [], [], []
    for k, band in enumerate(bands):
        walls, cover = pieces(band["walls"]), pieces(band["drips"])
        assert cover.covers(walls)
        exposed = cover.difference(covered)
        seen = sh.contains_xy(exposed, *uv.T)
        high = (height > 4.68) & (height < 9.5)
        low = (height > 2.05) & (height < 4.52)
        use = seen & (low if k else high)
        train, validate = use & ~test, use & test
        assert train.sum() >= 21 and validate.sum() >= 6
        support = sh.convex_hull(sh.MultiPoint(uv[use])).intersection(exposed)
        assert support.area > .68 * exposed.area
        if "ridges" in band:
            surfaces, main = hips(band, uv[train], height[train], (2.4, 5) if k else (5.5, 9.6))
            if not k:
                primary = main
        else:
            assert k and "plane" in band
            start = np.asarray(band["plane"])
            query = np.c_[np.ones(train.sum()), uv[train]]
            fit = least_squares(lambda p: query @ p - height[train], start, loss="soft_l1", f_scale=.044)
            assert fit.success and np.linalg.norm(fit.x[1:]) < .18
            surfaces = [fit.x[None, :]]
        predicted = values(surfaces, uv)
        error = np.abs(predicted.max(axis=0) - height)
        for mask in (train, validate):
            assert np.bincount(predicted[:, mask].argmax(axis=0), minlength=len(surfaces)).min() >= 4
            assert error[mask].mean() < .109 and np.quantile(error[mask], .9) < .20
        checked |= safe & use & sh.contains_xy(exposed.buffer(-.05), *uv.T)
        print("profile", site["id"], k, train.sum(), validate.sum(),
              np.round([error[train].mean(), error[validate].mean(), support.area/exposed.area], 4))
        active = sh.contains_xy(cover, *sample.T)
        h[active] = np.maximum(h[active], values(surfaces, sample[active]).max(axis=0))
        members.append([])
        supports.append(walls)
        for box in band["drips"]:
            for face in surfaces:
                members[-1].append(len(planes))
                spans.append(sh.box(*box))
                planes.append(face)
        covered = covered.union(cover)

    joints, underlap = [], []
    for k in range(1, len(bands)):
        for _, _, u0, v0, u1, v1 in contacts(bands[0]["walls"], bands[k]["walls"]):
            a, b = [u0, -v0], [u1, -v1]
            seams = join(a, b, members[0], members[k], spans, planes)
            # join() clips in the survey frame. Restore the signed roof
            # coordinate used by contacts(), the drip boxes and the mesh.
            joints.extend([i, j, x, -z, u, -w] for i, j, x, z, u, w in seams)
            # Retain the lower sheet beneath all the other overlapping
            # high pitches, all the way to the measured wall contact.
            section = sh.LineString([a, b])
            for top in members[0]:
                for bottom in members[k]:
                    if any(row[:2] == [top, bottom] for row in seams):
                        continue
                    if section.intersection(spans[top]).intersection(spans[bottom]).length > .01:
                        underlap.append([top, bottom, u0, v0, u1, v1])
    assert joints
    edge = []
    for a, b in zip(boundary, np.roll(boundary, -1, axis=0)):
        side = sh.LineString([a, b])
        ids = [i for k, part in enumerate(supports) if side.intersection(part.buffer(.08)).length > .16
               for i in members[k] if spans[i].intersects(side.buffer(.08))]
        assert ids
        edge.append(ids if len(ids) > 1 else ids[0])
    roofs = []
    for box, face in zip(spans, planes):
        l, t, r, b = box.bounds
        roofs.append([[l, r, -b, -t], (face * [1, 1, -1]).round(7).tolist()])
    local = np.asarray(supports[0].exterior.coords)
    wall = round(float(np.quantile(values([planes[i] for i in members[0]], local).max(axis=0), .2)) * 10)
    sign, slope, peak, a, b, mid = primary
    summit = round(peak * 10)
    assert 46 <= wall <= 69 and 4 <= summit - wall <= 39
    delta = (origin - ring.min(axis=0)) @ basis
    du, dv = delta if sign > 0 else delta[::-1]
    pitch = [round(site["angle"] * 4), sign * round(slope * 100), summit - wall,
             round((a+du)*10), round((b+du)*10), round((mid+dv)*10)]
    i, j = map(int, site["sheet"].split("_"))
    pivot = [1200*i + origin[0], 1200*j + origin[1], *basis[:, 0].round(10).tolist()]
    sections = dict(base=pivot, roofs=roofs, joints=joints, underlap=underlap, levels=2)
    visible = inner & (abs(dsm - base * .1 - h) < .30)
    assert visible.sum() >= 22 and checked.sum() >= 90
    subset = echoes[checked, :3]
    checks = subset[np.lexsort((subset[:, 1], subset[:, 0]))].round(4).tolist()
    print("coverage", site["id"], checked.sum(), round(polygon.area, 2), round(covered.area, 2))
    return base, wall, summit, pitch, dict(edge=edge, sections=sections), checks, visible
