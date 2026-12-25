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


def join(a, b, upper, lower, spans, planes, taper=False):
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
        drop = heights[top, k] - heights[base, k]
        if taper and abs(drop) < .00001:
            continue
        assert drop > (0 if taper else .6)
        start = [top, base, *(p+x*(q-p))]
        if result and result[-1][:2] == start[:2]:
            result[-1][-2:] = p+y*(q-p)
        else:
            result.append(start + list(p+y*(q-p)))
    return [[*line[:2], *np.round(line[2:], 6).tolist()] for line in result]


def eave(control, uv, height, test, footprint, covered, sections, fringe):
    """An open, lower cross-gable under one edge of a measured roof.

    Keep the common plane and pitch. Estimate the intercept of the
    opposite plane only from echoes outside the main drip. Recess the
    back of the sheet to the wall and leave the ground open below.
    """
    l, t, r, b = control["drip"]
    hood = sh.box(l, t, r, b)
    out = hood.difference(covered)
    assert out.geom_type == "Polygon" and .4 < out.area/hood.area < .9
    assert footprint.intersection(hood).area < .001
    i, left, right = control["parent"]
    roofs = sections["roofs"]
    shared = roofs[i][1][left]
    other = roofs[i][1][right]
    assert shared[1] > 0 and shared[1] == -other[1] and shared[2] == other[2] == 0
    use = sh.contains_xy(out.buffer(-.02), *uv.T) & (height > 2.1) & (height < 5.5)
    u, _ = uv.T
    train, check = use & ~test, use & test
    assert train.sum() >= 15 and check.sum() >= 6
    # A safe starting interval for the new ridge, set by its return
    # on the common pitch before the independent test points are read.
    slope = shared[1]
    initial = shared[0] + 2*slope*control["ridge"]
    a = shared[0] + slope*u
    def residual(x):
        return np.minimum(a[train], x[0]-slope*u[train])-height[train]

    fit = least_squares(residual, [initial], loss="soft_l1", f_scale=.04)
    assert fit.success
    k = round(float(fit.x[0]), 7)
    assert abs(k-initial) < .18 and .3 < other[0]-k < 1.4
    d = k - slope*u
    error = np.abs(np.minimum(a, d)-height)
    for p, count in ((train, 4), (check, 1)):
        assert min((p & (a < d)).sum(), (p & (a > d)).sum()) >= count
        assert error[p].mean() < .085 and np.quantile(error[p], .9) < .15
    # Reject short isolated clusters and long unsupported returns.
    from scipy.spatial import cKDTree
    vertices = np.asarray(out.exterior.coords)
    assert cKDTree(uv[use]).query(vertices)[0].max() < 1.5
    # A narrow gutter or edge can be unclassified. Require nearby
    # plane-consistent echoes there too, without fitting elevations
    # to unclassified points or accepting high/low noise.
    edge = np.minimum(shared[0]+slope*fringe[:, 0], k-slope*fringe[:, 0])
    other = fringe[np.abs(fringe[:, 2]-edge) < .09, :2]
    support = np.vstack([other, uv[use & (error < .15)]])
    assert cKDTree(support).query(vertices)[0].max() < .85
    print("eave", train.sum(), check.sum(), error[train].mean(), error[check].mean())
    # Only attach to an exposed, parallel edge. The continuing pitch
    # is coplanar with its parent, so the renderer trims it once.
    x, y, z, w = out.bounds
    assert abs(l-x)+abs(r-z)+abs(b-w) < .001 and t < y < b
    for j, ((a, d, f, h), _) in enumerate(roofs):
        if min(d,r)-max(l,a) > .01 and f < -t < h:
            sections["underlap"].append([j, len(roofs), l, -t, r, -t])
    roofs.append([[l, r, -b, -t], [shared, [k, -slope, 0.]]])
    return covered.union(hood)


def solve(site, polygon, cells, dem, dsm, inner, basis, folder):
    profile = site["pulseProfile"]
    file, strip = profile["source"]
    bands = profile["bands"]
    levels = site["homes"][0][0]
    single = levels == 1
    shared = profile.get("sharedSlope")
    if shared:
        assert single and len(bands) == 2 and len(bands[0]["ridges"]) == 1
    else:
        assert (single and len(bands) == 1) or (levels == 2 and len(bands) >= 2)
    origin = site["origin"]
    ring = np.asarray(polygon.exterior.coords[:-1])
    boundary = (ring - origin) @ basis
    footprint = pieces([w for band in bands for w in band["walls"]])
    assert sh.hausdorff_distance(footprint, sh.Polygon(boundary)) < .085
    base = round(float(np.median(dem[inner])) * 10)
    x, z = np.rint(ring.mean(axis=0) / 300) * 300
    assert sh.box(x-175, z-175, x+175, z+175).contains(polygon.buffer(4))
    # Keep the strip ID fixed at a map-sheet join. A house on a tile
    # boundary needs both crops for the ground and the roof tests.
    files = [file, *profile.get("adjacent", [])]
    assert len(set(files)) == len(files)
    screen = profile.get("screen")
    rows = np.concatenate([strip_block(folder / f, site["sheet"], x, z, bool(screen)) for f in files])
    if screen:
        pulses = rows[(rows[:, 4] == strip) & sh.contains_xy(polygon.buffer(7), *rows[:, :2].T)]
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
        surface = (height > 2.05) & (height < 5.95) if single else (low if k else high)
        use = seen & surface
        train, validate = use & ~test, use & test
        assert train.sum() >= 21 and validate.sum() >= 6
        support = sh.convex_hull(sh.MultiPoint(uv[use])).intersection(exposed)
        assert support.area > (.85 if single else .68) * exposed.area
        if single:
            # A bounding hull alone can bridge a large gap in the scan.
            # Require nearby observed heights throughout the wall plan.
            from scipy.spatial import cKDTree
            probes = sample[inner & sh.intersects_xy(exposed, *sample.T)] if shared else sample[inner]
            assert len(probes) >= (18 if shared else 45)
            assert cKDTree(uv[use]).query(probes)[0].max() < 1.85
        if "ridges" in band:
            limits = (3, 6) if single else ((2.4, 5) if k else (5.5, 9.6))
            link = (shared, primary) if shared and k else None
            surfaces, main = hips(band, uv[train], height[train], limits, 5 if single else 4, link)
            assert not single or .08 < main[1] < .65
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

    if shared:
        # All probes must be assigned to at least one surveyed band,
        # including cells on the common wall or exactly under a drip.
        assert inner.sum() >= 45 and sh.intersects_xy(covered, *sample[inner].T).all()
    joints, underlap = [], []
    for k in range(1, len(bands)):
        for _, _, u0, v0, u1, v1 in contacts(bands[0]["walls"], bands[k]["walls"]):
            a, b = [u0, -v0], [u1, -v1]
            seams = join(a, b, members[0], members[k], spans, planes, shared)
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
    assert bool(joints) == (len(bands) > 1)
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
    assert (23 <= wall <= 39 if single else 46 <= wall <= 69) and 4 <= summit - wall <= 39
    delta = (origin - ring.min(axis=0)) @ basis
    du, dv = delta if sign > 0 else delta[::-1]
    pitch = [round(site["angle"] * 4), sign * round(slope * 100), summit - wall,
             round((a+du)*10), round((b+du)*10), round((mid+dv)*10)]
    i, j = map(int, site["sheet"].split("_"))
    pivot = [1200*i + origin[0], 1200*j + origin[1], *basis[:, 0].round(10).tolist()]
    sections = dict(base=pivot, roofs=roofs, joints=joints, underlap=underlap, levels=levels)
    if "eave" in profile:
        f = rows[(rows[:, 3] == 1) & (rows[:, 4] == strip)]
        fringe = np.c_[(f[:, :2]-origin) @ basis, f[:, 2]-base*.1]
        covered = eave(profile["eave"], uv, height, test, footprint, covered, sections, fringe)
    if screen:
        from survey_screen import shade
        sections["lightRoof"] = shade(screen, pulses, origin, basis, base, covered, footprint)
    visible = inner & (abs(dsm - base * .1 - h) < .30)
    assert visible.sum() >= 22 and checked.sum() >= 90
    subset = echoes[checked, :3]
    checks = subset[np.lexsort((subset[:, 1], subset[:, 0]))].round(4).tolist()
    print("coverage", site["id"], checked.sum(), round(polygon.area, 2), round(covered.area, 2))
    return base, wall, summit, pitch, dict(edge=edge, sections=sections), checks, visible
