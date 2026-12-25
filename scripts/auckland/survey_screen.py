"""Thin canopy registration from paired airborne laser echoes.

Use only a return and a subsequent echo of the same pulse on one strip.
The 75 mm aerial fixes the runs, rib pitch and approximate colours.
The separate room plan keeps the area below open and walkable.
"""
import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from scipy.spatial import cKDTree


def shade(site, pulses, origin, basis, base, covered, walls):
    back, lip, l, r = site["edge"]
    assert l < r and back != lip
    sign = 1 if lip > back else -1
    box = sh.box(min(back, lip), l, max(back, lip), r)
    assert box.intersection(walls).area < .01
    exposed = box.difference(covered)
    assert exposed.geom_type == "Polygon" and exposed.area > .72 * box.area
    # Measure the uncovered part only. A short flashing may disappear
    # beneath a higher eave on the way to the return or supporting wall.
    y = pulses[:, 2] - .1*base
    coords = (pulses[:, :2] - origin) @ basis
    inside = sh.contains_xy(exposed.buffer(-.055), *coords.T)
    roof = inside & (pulses[:, 3] == 6) & (pulses[:, 5] == 1) & (y > 2.1) & (y < 3.4)
    a, b = np.floor(pulses[:, :2]).T
    reserved = (a + 3*b) % 4 == 0
    train, check = roof & ~reserved, roof & reserved
    assert train.sum() >= 35 and check.sum() >= 10
    query = np.c_[np.ones(len(coords)), coords]
    fit = least_squares(lambda q: query[train] @ q - y[train],
                        [2.6, 0., 0.], loss="soft_l1", f_scale=.046)
    h, u, v = fit.x
    assert fit.success and -.135 < sign*u < -.018 and abs(v) < .045
    error = np.abs(query @ fit.x - y)
    for sample in train, check:
        assert error[sample].mean() < .088 and np.quantile(error[sample], .9) < .15
    direct = roof & (error < .15)
    span = sh.MultiPoint(coords[direct]).convex_hull
    assert span.area > .65*exposed.area
    corners = np.asarray(exposed.exterior.coords)
    assert cKDTree(coords[direct]).query(corners)[0].max() < 1.65

    # Pair by GPS time inside one flight line. Later echoes may lie on
    # a raised deck instead of classified bare earth. Reject echoes
    # reflected far from the incoming pulse or near the roof itself.
    assert len(np.unique(pulses[:, 4])) == 1 and np.isfinite(pulses[:, 6]).all()
    later = (pulses[:, 5] > 1) & ~np.isin(pulses[:, 3], [7, 18]) & (np.abs(y) < .82)

    def pairs(mask):
        _, first, last = np.intersect1d(pulses[mask, 6], pulses[later, 6], return_indices=True)
        top, foot = np.where(mask)[0][first], np.where(later)[0][last]
        ok = (y[top]-y[foot] > 1.8) & (np.linalg.norm(coords[top]-coords[foot], axis=1) < 1.45)
        return top[ok]

    valid = pairs(direct)
    print("light", int(train.sum()), int(check.sum()), round(float(error[check].mean()), 4),
          int(direct.sum()), len(valid), fit.x.round(5), round(span.area / exposed.area, 3))
    assert len(valid) >= max(20, .28*direct.sum())
    assert sh.MultiPoint(coords[valid]).convex_hull.area > .34*exposed.area

    # A clear sheet is occasionally classified as vegetation. Require
    # an edge return on the roof fit and a second echo well below it.
    # Such points can validate a corner but never set the plane.
    fringe = inside & np.isin(pulses[:, 3], [1, 4, 5]) & (pulses[:, 5] == 1) & (error < .09)
    supported = np.vstack((coords[direct], coords[pairs(fringe)]))
    assert cKDTree(supported).query(corners)[0].max() < 1.08

    # Rotate U,V into the screen's local width and depth frame.
    ends = sorted([l*sign, r*sign])
    seats = sorted(t*sign for t in site["seats"])
    assert ends[0] < seats[0] < seats[-1] < ends[1]
    start, pitch, count = site["bars"]
    assert ends[0] < start+pitch < start+(count-1)*pitch < ends[1]
    plane = [round(float(x), 7) for x in (h, sign*v, sign*u)]
    screen = {"turn": sign, "plane": plane, "ends": ends, "to": lip*sign, "bars": site["bars"],
              "seats": seats, "metal": site["metal"], "glass": site["glass"], "from": [back*sign]}
    if "pad" in site:
        # Keep an at-grade surface only where a broad bed of near-ground
        # returns reaches the exposed apron and is clear of adjacent walls.
        x, z, a, b, kind = site["pad"]
        slab = sh.box(min(x, z), a, max(x, z), b)
        assert b > a and sign*(z-x) > 1.8 and kind in (1, 2)
        assert slab.intersection(walls).area < .01
        assert slab.intersection(exposed).area > .72 * exposed.area
        grade = np.isin(pulses[:, 3], [1, 2, 3, 4, 6]) & (np.abs(y) < .42)
        base = grade & sh.contains_xy(slab, *coords.T)
        hull = sh.MultiPoint(coords[base]).convex_hull
        print("pad", int(base.sum()), round(hull.area/slab.area, 3))
        assert base.sum() > 30 and abs(np.median(y[base])) < .20
        assert hull.area > .56 * slab.area
        assert sh.contains_xy(slab, *coords[valid].T).sum() > .72*len(valid)
        screen["pad"] = site["pad"]
    if "deck" in site:
        assert "pad" not in site
        deck = site["deck"]
        l, r, wall, side, edge = deck["bounds"]
        toe, crown, low, count = deck["flight"]
        assert l < toe < crown < r and .9 < edge-side < 2.3
        top = deck["top"]
        rise, run = (top-low)/count, (crown-toe)/(count-1)
        assert .115 < rise < .194 and .22 < run < .41
        # The top is a broad low level visible through the canopy, not
        # the nearest terrain echo across the drop. Verify using the
        # paired returns, excluding furniture above the proposed deck.
        x, z = sign*coords[:, 1], sign*coords[:, 0]
        _, _, indexes = np.intersect1d(pulses[valid, 6], pulses[later, 6], return_indices=True)
        on = np.where(later)[0][indexes]
        level = (x[on] > l) & (x[on] < r) & (z[on] > wall) & (z[on] < side)
        floor = y[on[level]]
        assert len(floor) >= 90 and abs(np.median(floor)-top) < .04
        assert np.mean(np.abs(floor-top) < .11) >= .8
        assert (query[valid] @ fit.x).min()-top > 2.26

        # Pulse support along the narrow exposed side. Do not extend
        # the platform to the ground beside this flight.
        safe = ~np.isin(pulses[:, 3], [7, 18])
        stairs = safe & (z > side+.03) & (z < edge-.03) & (x > toe-.31) & (x < crown+.26)
        index = np.clip(np.floor((x-toe)/run)+1, 0, count).astype(int)
        along = stairs & (np.abs(y-low-index*rise) < .115)
        assert np.bincount(index[along], minlength=count+1).min()
        rail = safe & (np.abs(z-edge) < .135) & (x > crown) & (x < r)
        rail &= np.abs(y-deck["rail"]) < .19
        assert rail.sum() >= 6 and np.ptp(x[rail]) > .72*(r-crown)
        print("deck", len(floor), round(np.median(floor), 3), along.sum(), rail.sum())
        screen["deck"] = deck
    return screen
