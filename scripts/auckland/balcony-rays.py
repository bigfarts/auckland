"""Trace class-2 first echoes through a proposed solid balcony.

A scanner poses no direct line-of-sight constraint unless its direction is
known. Learn it from nearby pulses with both high and low returns. A low
first echo is useful only where the reconstructed ray crosses the slab.
See balcony-ground.md for the signed projection and limits of this fit.
"""
import laspy
import numpy as np
from scipy.spatial import cKDTree


def directions(points):
    """Return paired high echoes, their slopes per vertical metre and a local predictor."""
    s, d, h, cls, nth, count, strip, time, angle, channel = points.T
    useful = (count >= 2) & (cls != 7) & (cls != 18)
    first = np.flatnonzero(useful & (nth == 1))
    last = np.flatnonzero(useful & (nth == count))
    _, i, j = np.intersect1d(time[first], time[last], return_indices=True)
    a, b = first[i], last[j]
    height = h[a]-h[b]
    pair = ((height > 1.8) & (np.abs(h[a]) < 17) & (strip[a] == strip[b]) &
            (channel[a] == channel[b]) & (count[a] == count[b]) & (angle[a] == angle[b]))
    a, b = a[pair], b[pair]
    slopes = np.column_stack((s[a]-s[b], d[a]-d[b])) / height[pair, None]

    def estimate(k):
        # Never use the pulse being reconstructed. This also lets the caller
        # assess leave-one-out slope error on the nearest split returns.
        dt = np.abs(time[a]-time[k])
        local = ((strip[a] == strip[k]) & (channel[a] == channel[k]) &
                 (dt > 0) & (dt < .04) & (np.abs(angle[a]-angle[k]) < 130))
        ix = np.flatnonzero(local)
        if ix.size < 5:
            return
        closest = ix[np.argsort(dt[ix])[:12]]
        slope = np.median(slopes[closest], axis=0)
        disagreement = np.linalg.norm(slopes[closest]-slope, axis=1)
        if np.max(abs(slope)) <= .76 and np.percentile(disagreement, 82) <= .025:
            return slope

    return a, slopes, estimate


def score(points, width, above, roof_count):
    """The original landing origin is at the wall. Distances are outward in metres."""
    s, d, h, cls, nth = points[:, :5].T
    valid = (cls != 7) & (cls != 18)
    occupied = ((np.abs(s) < width/2-.11) & (d >= .35) & (d <= 1.37) &
                (h >= -1.17) & (h <= 1.68))
    # Even a later strike can support a deck, rail or another projection.
    if np.any(valid & occupied):
        return 'occupied', None
    first = ((cls == 2) & (nth == 1) & (h < -1.5) & (h > -5.3) &
             (np.abs(s) < width/2+2.7) & (d > -2.1) & (d < 3.6))
    if first.sum() < 10:
        return 'few', None
    a, slopes, estimate = directions(points)
    clear = []
    for k in np.flatnonzero(first):
        v = estimate(k)
        if v is None:
            continue
        # Intersect the actual centre of the 193 mm slab at h = -84 mm.
        u, w = points[k, :2] - (h[k]+.084)*v
        if abs(u) < width/2-.20 and .25 < w < .925:
            clear.append([u, w, h[k], v[1]])
    if len(clear) < max(10, 2.1*width):
        return 'few', None
    u, w, heights, rates = np.array(clear).T
    gap = np.max(np.diff(np.sort(np.r_[-width/2, u, width/2])))
    outer = np.count_nonzero(w > .65)
    if np.ptp(u) < .68*width or gap > .925 or outer < 3:
        return 'coverage', None
    if np.ptp(heights) > .65 or np.max(np.abs(heights+above)) > 1.05:
        return 'grade', None
    # At least two independent rays on either side of the angular spread.
    spread = np.sort(rates)[-2]-np.sort(rates)[1]
    if spread < .09:
        return 'parallel', None
    errors = []
    for i in np.argsort(s[a]**2+d[a]**2)[:40]:
        v = estimate(a[i])
        if v is not None:
            errors.append(np.linalg.norm(slopes[i]-v))
    if len(errors) < 16 or np.percentile(errors, 90) > .025:
        return 'uncertain', None
    return 'through', [int(v) for v in (
        len(clear), np.ptp(u)*1000, np.floor(heights.min()*100), roof_count, np.ceil(heights.max()*100),
        np.ceil(gap*1000), outer, spread*1000, len(errors), np.ceil(np.percentile(errors, 90)*1000))]


def intersecting(points, width, above, roof_count):
    """Require a clear inner strip both at the ground and on the actual slab."""
    s, d, h, cls, nth = points[:, :5].T
    valid = (cls != 7) & (cls != 18)
    edge = valid & (np.abs(s) < width/2-.11) & (d >= .34) & (d <= 1.38)
    if np.any(edge & (h >= -1.20) & (h <= 1.74)):
        return 'occupied', None
    # A string of first terrain echoes directly under the projection.
    # Exclude trees, lower terraces and sheer banks from this second test.
    first = ((cls == 2) & (nth == 1) & (h < -1.9) & (h > -5.1) &
             (np.abs(h+above) < .75) & (np.abs(s) < width/2+2.7) & (d > -2.1) & (d < 3.6))
    centres = (np.abs(s) < width/2-.18) & (d >= .44) & (d <= 1.12)
    direct = first & centres
    if direct.sum() < max(9, 1.8*width):
        return 'direct', None
    if (direct.sum() < .72*np.count_nonzero(valid & (nth == 1) & centres)
            or np.ptp(s[direct]) < .7*width or np.ptp(h[direct]) > .51):
        return 'span', None

    def gaps(q):
        return np.ptp(q), np.max(np.diff(np.sort(np.r_[-width/2, q, width/2])))

    span, gap = gaps(s[direct])
    if gap > .96:
        return 'direct_gap', None
    a, slopes, estimate = directions(points)
    rows = []
    for k in np.flatnonzero(first):
        v = estimate(k)
        if v is None:
            continue
        u, w = points[k, :2]-(h[k]+.084)*v
        if abs(u) < width/2-.20 and .21 < w < 1.02:
            rows.append([u, w, h[k], v[1]])
    if len(rows) < max(13, 2.65*width):
        return 'few', None
    u, w, y, tz = np.array(rows).T
    spread, space = gaps(u)
    outer = np.sum(w > .65)
    if spread < .73*width or space > 1.1 or outer < 5 or np.sum(w < .55) < 4:
        return 'coverage', None
    if np.ptp(y) > .51 or np.max(np.abs(tz)) > .24:
        return 'unlevel', None
    errors = []
    for i in np.argsort(s[a]**2+d[a]**2)[:60]:
        v = estimate(a[i])
        if v is not None:
            errors.append(np.linalg.norm(slopes[i]-v))
    if len(errors) < 28 or np.percentile(errors, 95) > .016:
        return 'uncertain', None
    return 'cross', [int(x) for x in (
        len(u), np.floor(spread*1000), np.floor(y.min()*100), roof_count,
        np.ceil(y.max()*100), np.ceil(space*1000), outer, np.ceil(np.max(np.abs(tz))*1000),
        len(errors), np.ceil(np.percentile(errors, 95)*1000), direct.sum(), np.floor(span*1000),
        np.ceil(gap*1000))]


def measure(row, points, roof_count, terrain=False):
    x, z, y, nx, nz, width = row[-1]
    local = points.copy()
    dx, dz = points[:, 0]-x, points[:, 1]-z
    local[:, 0] = dx*nz-dz*nx
    local[:, 1] = dx*nx+dz*nz
    local[:, 2] -= y
    why, result = score(local, width, y-row[3]*.1, roof_count)
    # A single flight line has little angular spread. Consider it only
    # when separate strips at the ground and slab both show open air.
    if terrain and not result and why in ('coverage', 'parallel', 'few'):
        return intersecting(local, width, y-row[3]*.1, roof_count)
    return why, result


def survey(file, pending, stats, terrain=False):
    """Keep all nearby strikes and split returns in the larger direction fit."""
    if not pending:
        return
    xz = np.array([row[-1][:2] for row, _ in pending])
    origin = xz.min(axis=0)-54
    bins = ((xz-origin)/6).astype(int)
    nearby = np.zeros(bins.max(axis=0)+10, np.uint8)
    for i, j in bins:
        nearby[i-8:i+9, j-8:j+9] |= 1
        nearby[i-1:i+2, j-1:j+2] |= 2
    parts = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as fp:
        for q in fp.chunk_iterator(160000):
            x = np.asarray(q.x)-1756000
            z = 5919600-np.asarray(q.y)
            i = ((x-origin[0])/6).astype(int)
            j = ((z-origin[1])/6).astype(int)
            cells = nearby[np.clip(i, 0, nearby.shape[0]-1), np.clip(j, 0, nearby.shape[1]-1)]
            keep = (cells == 3) | ((cells != 0) & (np.asarray(q.number_of_returns) > 1))
            if keep.any():
                data = ('classification', 'return_number', 'number_of_returns', 'point_source_id',
                        'gps_time', 'scan_angle', 'scanner_channel')
                parts.append(np.column_stack([x[keep], z[keep], np.asarray(q.z)[keep],
                                             *[np.asarray(q[k])[keep] for k in data]]))
    if not parts:
        return
    points = np.vstack(parts)
    del parts
    index = cKDTree(points[:, :2])
    for (row, roof_count), centre in zip(pending, xz):
        group = points[index.query_ball_point(centre, 42)]
        reason, score = measure(row, group, roof_count, terrain)
        stats['rays_'+reason] += 1
        if score:
            yield [row, score]
