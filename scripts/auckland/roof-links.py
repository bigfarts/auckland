"""Independent high and low sections in rows with repeated inset links."""
from collections import Counter
from pathlib import Path
from runpy import run_path
import json
import sys

import numpy as np
from scipy.optimize import least_squares
import shapely as sh

from replacement_sites import tiles

raster = run_path(str(Path(__file__).with_name("roof-party.py")))["raster"]


def strips(ring, start, count, mirrored):
    n = len(ring)
    side = np.roll(ring, -1, axis=0)-ring
    prev = np.roll(side, 1, axis=0)
    inward = prev[:, 0]*side[:, 1] > prev[:, 1]*side[:, 0]
    cuts = []
    front = [(start+1) % n]
    rear = [start]
    for k in range(1, 2*count+1):
        a = (start+2*k+(k % 2)) % n
        b = (start-2*k+(1-k % 2)) % n
        if not inward[a] or mirrored and not inward[b]:
            raise ValueError("return")
        front.append(a)
        if mirrored:
            rear.append(b)
        else:
            # Project the inside corner to the uninterrupted wall. Never
            # move a vertex of the archived envelope or alter its length.
            back = (start-1) % n
            edge = side[back]
            t = (ring[a]-ring[back]) @ edge/(edge @ edge)
            code = int(round(t*65535))
            if not 0 < code < 65535 or cuts and code >= cuts[-1][1]:
                raise ValueError("station")
            cuts.append([back, code])
    front.append((start+4*count+2) % n)
    rear.append((start+4*count+3) % n)
    if cuts:
        cuts.reverse()
        amend = [ring[back]+code/65535*edge for _, code in cuts]
        ring = np.insert(ring, back+1, amend, axis=0)
        n = len(ring)
        offset = lambda i: i+(len(cuts) if i > back else 0)
        front = list(map(offset, front))
        rear = [offset(rear[0]), *range(back+len(cuts), back, -1), back]
    boundary = sh.Polygon(ring)
    zones = []
    if not boundary.is_valid:
        raise ValueError("shape")
    for k in range(2*count+1):
        a, b, c, d = front[k], front[k+1], rear[k+1], rear[k]
        indices = [t % n for t in range(a, a+(b-a) % n+1)]
        indices.extend([t % n for t in range(c, c+(d-c) % n+1)])
        poly = sh.Polygon(ring[indices])
        if not poly.is_valid or not boundary.covers(poly):
            raise ValueError("outline")
        # Use the two opposed long edges of each home. Ignore projecting
        # returns when determining pitch and angular correspondence.
        P = ring[indices]
        delta = np.roll(P, -1, axis=0)-P
        direction = ring[b]-ring[a]+ring[c]-ring[d]
        direction /= np.linalg.norm(direction)
        widths = delta @ direction
        first, last = delta[np.argmax(widths)], delta[np.argmin(widths)]
        axis = first-last
        axis /= np.linalg.norm(axis)
        basis = np.array([axis, [axis[1], -axis[0]]])
        p = (P-ring[0]) @ basis.T
        span = np.ptp(p, axis=0)
        if min(span) < 3.21 or np.prod(span)*.88 > poly.area:
            raise ValueError("skew")
        if k % 2 and (poly.area > 82 or span[0] > 7.78):
            raise ValueError("link")
        zones.append(([a, b, c, d], poly, basis, span, .5*(p.max(axis=0)+p.min(axis=0))))
    if abs(sum(q.area for _, q, *_ in zones)-boundary.area) > 1e-4:
        raise ValueError("coverage")
    return zones, cuts


def planes(xy, heights, span, hip=False):
    if hip:
        if len(xy) < 37 or max(span) > 1.56*min(span):
            return
        axes = [0, 1]
    else:
        axes = [0]
    n = len(axes)
    t = xy[:, axes]
    size = span[axes]
    start = np.r_[np.quantile(heights, .95)+.14, np.zeros(n), [.30]*n]
    limits = np.r_[.12*size, [.17]*n]

    def error(p):
        apex, centre, slope = p[0], p[1:n+1], p[1+n:]
        return apex-np.max(np.abs(t-centre)*slope, axis=1)-heights

    result = least_squares(error, start, loss="soft_l1", f_scale=.055, max_nfev=55,
                            bounds=(np.r_[1.5, -limits[:n], limits[n:]], np.r_[11., limits[:n], [.64]*n]))
    if not result.success:
        return
    p = result.x
    apex, centre, slope = p[0], p[1:n+1], p[1+n:]
    # Hips can have a short horizontal ridge in the longer direction.
    if hip:

        def crossed(v):
            err = v[0]+np.r_[0, v[-1]]-np.abs(t-v[1:3])*v[3:5]
            return err.min(axis=1)-heights

        alt = least_squares(crossed, np.r_[p, 0.], loss="soft_l1", f_scale=.061,
                            bounds=(np.r_[1.5, -limits[:n], limits[n:], -.52],
                                    np.r_[11., limits[:n], [.64]*n, .52]), max_nfev=55)
        if alt.success:
            p = alt.x
            apex, centre, slope = p[0], p[1:3], p[3:5]
        else:
            return
        peaks = [apex, apex+p[-1]]
    else:
        peaks = [apex]
    a = np.array(peaks)-centre*slope
    b = np.array(peaks)+centre*slope
    v = np.stack([a+t*slope, b-t*slope], axis=2).reshape(len(t), -1)
    y = v.min(axis=1)
    e = np.abs(y-heights)
    if np.median(e) > .093 or np.quantile(e, .8) > .203 or np.mean(np.minimum(e, .49)) > .137:
        return
    for j in range(2*n):
        support = (np.argmin(v, axis=1) == j) & (e < .17)
        if support.sum() < 4 or np.ptp(y[support]) < .282:
            return
    return np.column_stack((a, b, slope)), np.median(e)


def estimate(xz, y, origin, zone):
    _, unit, matrix, span, centre = zone
    uv = (xz-origin) @ matrix.T-centre
    choices = []
    for order in ([0, 1], [1, 0]):
        result = planes(uv[:, order], y, span[order])
        if result:
            levels, score = result
            choices.append((score, levels, order))
    # Prefer an unbroken ridge unless all four facets have support and
    # they reduce training error by more than two centimetres.
    hip = planes(uv, y, span, True)
    if hip:
        levels, score = hip
        choices.append((score+.022, levels, [0, 1]))
    if not choices:
        raise ValueError("shape fit")
    _, levels, order = min(choices, key=lambda q:q[0])
    panels = []
    for (a, b, slope), axis in zip(levels, order):
        u, v = np.round(matrix[axis]*slope, 4)
        p = int(round(1000*(a-centre[axis]*slope)))
        q = int(round(1000*(b+centre[axis]*slope)))
        panels.append([p, q, int(round(10000*u)), int(round(-10000*v))])

    def surface(points):
        return np.min([np.minimum(p*.001+(points-origin) @ [u*.0001, -v*.0001],
                                  q*.001-(points-origin) @ [u*.0001, -v*.0001])
                       for p, q, u, v in panels], axis=0)

    return panels, surface


def fit(source, filename, flags, ring, descriptor):
    zones, cuts = strips(ring, *descriptor)
    bounds = sh.Polygon(ring).bounds
    low, top, right, bottom = np.rint(bounds).astype(int)
    z, x = np.mgrid[top:bottom, low:right]+.5
    y = raster(source/"dsm"/filename, bounds)-flags[0]*.1
    g = raster(source/"dem"/filename, bounds)-flags[0]*.1
    plates = []
    checks = []
    data = []
    for k, zone in enumerate(zones):
        _, poly, basis, span, _ = zone
        # Low roofs have a taller party wall at both ends. Leave a full
        # cell clear there so mixed pixels do not raise the fitted eaves.
        mask = sh.contains_xy(poly.buffer(-.97 if k % 2 else -.73), x, z)
        xy = np.column_stack([x[mask], z[mask]])
        if len(xy) < 12:
            raise ValueError("sample")
        heights = y[mask]
        ground = g[mask]
        if np.min(ground) < -3 or np.max(ground) > 3 or min(heights) < 1.68 or max(heights) > 11:
            raise ValueError("grade")
        order = np.argsort(xy @ basis[1], kind="stable")
        held = np.zeros(len(order), bool)
        held[order[1::4]] = True
        # Tall volumes alternate with lower, fully inset links.
        obs = (heights-ground)[~held]
        if (k % 2 == 0 and (np.quantile(obs, .12) < 4.29 or np.median(obs) < 4.88) or
                k % 2 and not 2.53 < np.median(obs) < 3.84):
            raise ValueError("levels")
        data.append((zone, xy, heights, ground, held))
    for k, (zone, xy, height, ground, held) in enumerate(data):
        panels, field = estimate(xy[~held], height[~held], ring[0], zone)
        _, poly, *_ = zone
        error = np.abs(field(xy)-height)
        # One isolated high return can dominate a 4-5 point link check.
        # Constrain the median and support on both sets, plus the raw
        # mean on each complete section. The packing stage
        # then scores the actual rendered meshes on *all* withheld cells.
        if error.mean() > .138 or np.mean(error > 1.02) > .034:
            raise ValueError("residual")
        for selected in (~held, held):
            e = error[selected]
            if np.median(e) > .104 or np.mean(e <= .208) < .75:
                raise ValueError("residual")
        grade = int(round(100*np.median(ground)))
        bottom = np.min(field(np.array(poly.exterior.coords)))-grade*.01
        if bottom < (4.24 if k % 2 == 0 else 2.12):
            raise ValueError("eave")
        extra = panels[1] if len(panels) == 2 else []
        plates.append([*zone[0], *panels[0], grade, 2-k % 2, *extra])
        control = np.column_stack((xy-ring[0], height, held)).round(3)
        checks.append(control.tolist())
    return plates, cuts, checks


if __name__ == "__main__":
    source = Path(sys.argv[1])
    by_key = tiles(source)
    counts = Counter()
    for line in sys.stdin:
        key, fid, stamp, local, flags, descriptor = json.loads(line)
        if key not in by_key:
            counts["no data"] += 1
            continue
        ring = np.array(local).reshape(-1, 2)*.1+np.array(list(map(int, key.split("_"))))*1200
        try:
            plates, cuts, checks = fit(source, by_key[key], flags, ring, descriptor)
        except ValueError as exc:
            counts[str(exc)] += 1
            if "--verbose" in sys.argv and descriptor[1] >= 2:
                print(fid, exc, file=sys.stderr)
            continue
        counts["accepted"] += 1
        print(json.dumps([key, [fid, stamp, 0, flags, local, plates, cuts], checks], separators=(",",":")))
    print(counts, file=sys.stderr)
