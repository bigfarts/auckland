"""Independent gables on regular staggered dwelling rows, from Auckland 2024 DSM/DEM."""
from collections import Counter
from pathlib import Path
import json
import sys

import numpy as np
import rasterio
import shapely as sh
from rasterio.windows import Window

from replacement_sites import tiles


def parts(ring, start):
    # Two opposed chains of returns. Cut between the two re-entrant
    # corners at each step. The original sides belong to just one home.
    n = len(ring)
    side = np.roll(ring, -1, axis=0) - ring
    prev = np.roll(side, 1, axis=0)
    concave = prev[:, 0]*side[:, 1] > prev[:, 1]*side[:, 0]

    def notch(i):
        if concave[i % n] == concave[(i+1) % n]:
            raise ValueError("notch")
        return (i + int(concave[(i+1) % n])) % n

    p = [(start+1, start)]
    for k in range(1, n//4):
        p.append((notch(start+2*k), notch(start-2*k)))
    p.append(((start+n//2) % n, (start+1+n//2) % n))
    prev = None
    area = 0.
    poly = sh.Polygon(ring)
    if not poly.is_valid:
        raise ValueError("ring")
    zones = []
    for k, ((a, d), (b, c)) in enumerate(zip(p, p[1:])):
        section = [int(a), int(b), int(c), int(d)]
        front = [i % n for i in range(a, a+(b-a) % n+1)]
        rear = [i % n for i in range(c, c+(d-c) % n+1)]
        unit = sh.Polygon(ring[front+rear])
        if not unit.is_valid or not 24 < unit.area < 142 or not poly.covers(unit):
            raise ValueError("unit")
        area += unit.area
        # Direction from the front face to the rear. Check both full
        # depth and alignment of the staggered facades on this plan.
        A, B = ring[(start+1+2*k) % n], ring[(start+2+2*k) % n]
        C, D = ring[(start-1-2*k) % n], ring[(start-2*k) % n]
        u = B-A+C-D
        width = np.linalg.norm(u)*.5
        u /= width*2
        v = np.array([u[1], -u[0]])
        depth = .5*(C+D-A-B) @ v
        if not (6.4 < depth < 16.5 and .8 < unit.area/(depth*width) < 1.2):
            raise ValueError("dimensions")
        if abs((C+D-A-B) @ u) > .12*depth or abs((D-C) @ v) > .2 or (
                prev is not None and abs(depth-prev) > 1.21):
            raise ValueError("offset")
        prev = depth
        zones.append((section, unit, v, .25*(A+B+C+D), depth))
    if abs(area-poly.area) > 1e-5:
        raise ValueError("coverage")
    return zones


def raster(source, bounds):
    l, t, r, b = np.rint(bounds).astype(int)
    with rasterio.open(source) as src:
        u = l + 1756000 - int(src.bounds.left)
        v = t - 5919600 + int(src.bounds.top)
        if u < 0 or v < 0 or u+r-l > src.width or v+b-t > src.height:
            raise ValueError("edge")
        return src.read(1, window=Window(u, v, r-l, b-t)).astype(float)


def fit(zones, source, file, ring, datum):
    poly = sh.Polygon(ring)
    l, t, r, b = np.rint(poly.bounds).astype(int)
    z, x = np.mgrid[t:b, l:r] + .5
    height = raster(source / "dsm" / file, poly.bounds) - datum
    ground = raster(source / "dem" / file, poly.bounds) - datum
    plates = []
    controls = []
    for section, unit, axis, centre, depth in zones:
        mask = sh.contains_xy(unit.buffer(-.56), x, z)
        run = (x-centre[0])*axis[0]+(z-centre[1])*axis[1]
        # Reserve a quarter across each transect before reading heights.
        order = np.argsort(run[mask], kind="stable")
        hold = np.zeros_like(mask)
        hold.flat[np.flatnonzero(mask)[order[1::4]]] = True
        if np.sum(mask & hold) < 5 or np.sum(mask & ~hold) < 14:
            raise ValueError("samples")
        above = height[mask]-ground[mask]
        if np.min(above) < 2.25 or np.max(above) > 13 or np.quantile(above, .15) < 4.23:
            raise ValueError("grade")
        train = mask & ~hold
        # Fit a common slope but independent intercepts for the two sides
        # of a centred gable. Remove a ridge band before fitting. Laser
        # returns near the apex are slightly lower than the true ridge.
        fit = train & (np.abs(run) > .64)
        distance = run[fit]
        if min(np.sum(distance < 0), np.sum(distance > 0)) < 5:
            raise ValueError("flank")
        design = np.stack([distance < 0, distance > 0, -np.abs(distance)], axis=1)
        y = height[fit]
        ok = np.ones(len(y), bool)
        for _ in range(3):
            if np.sum(ok) < .74*len(y):
                raise ValueError("outliers")
            p = np.linalg.lstsq(design[ok], y[ok], rcond=None)[0]
            ok = np.abs(y - design @ p) < .173
        low, high, slope = p
        if not .145 < slope < .67 or abs((high-low)/(2*slope)) > depth*.087:
            raise ValueError("pitch")
        for sign in (-1, 1):
            side = fit & (run*sign > 0)
            u = np.abs(run[side])
            h = height[side]
            g = u < depth*.284
            if min(np.sum(g), np.sum(~g)) < 2 or np.median(h[g])-np.median(h[~g]) < .232:
                raise ValueError("gable")
        # Local wing coordinates are east and north from the first corner.
        origin = ring[0]
        sx, sz = np.round(axis*slope, 4)
        offset = (origin-centre) @ [sx, sz]
        a, b = np.round([low+offset, high-offset], 3)
        pt = (x-origin[0])*sx+(z-origin[1])*sz
        predicted = np.minimum(a+pt, b-pt)
        for flag in (train, mask & hold):
            e = np.abs(predicted[flag]-height[flag])
            if np.median(e) > .104 or np.quantile(e, .8) > .206 or np.mean(e) > .144:
                raise ValueError("residual")
        # The local ground beneath this unit also differs on a hill.
        grade = np.median(ground[mask])
        ends = np.array(unit.exterior.coords)-origin
        h = ends @ [sx, sz]
        eave = np.min(np.minimum(a+h, b-h))
        if not 4.45 < eave-grade < 7.65:
            raise ValueError("storey")
        values = [a*1000, b*1000, sx*10000, -sz*10000, grade*100]
        plates.append(section+[int(round(k)) for k in values])
        controls.append([list(row) for row in zip(x[mask]-origin[0], z[mask]-origin[1],
                                                    np.round(height[mask], 3), hold[mask].astype(float))])
    return plates, controls


def main(source):
    by_key = tiles(source)
    count = Counter()
    for line in sys.stdin:
        key, fid, stamp, local, flags, start = json.loads(line)
        if key not in by_key:
            count["missing"] += 1
            continue
        ring = np.array(local, dtype=float).reshape(-1, 2)*.1
        ring += 1200*np.array([int(k) for k in key.split("_")])
        try:
            zones = parts(ring, start)
            plates, checks = fit(zones, source, by_key[key], ring, flags[0]*.1)
        except ValueError as err:
            count[str(err)] += 1
            continue
        print(json.dumps([key, [fid, stamp, 0, flags, local, plates], checks], separators=(",", ":")))
        count["fits"] += 1
    print(count, file=sys.stderr)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
