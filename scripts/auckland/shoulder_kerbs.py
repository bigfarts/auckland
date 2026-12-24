"""Conservative widening from repeated kerb returns and paired shoulder paint."""

from difflib import SequenceMatcher

import numpy as np
from shapely.geometry import Polygon, LineString
from shapely.ops import substring


def kerb(samples):
    # Search beyond the expected cycle paint, only where a repeated bright
    # edge separates neutral asphalt from a warmer bank or a paved walk.
    g = np.median(samples[:, :, 1], axis=0)
    c = np.median(samples[:, :, 0].astype("f4") - samples[:, :, 2], axis=0)
    i = np.arange(36, 54)
    road = (g[i - 2] + g[i - 3] + g[i - 4]) / 3
    lift = g[i] - road
    change = c[i + 3] - c[i - 4]
    score = lift + np.minimum(23, change) * 1.26
    valid = (
        (lift >= 14)
        & (change >= 6)
        & (c[i - 4] < 8)
        & (c[i + 3] >= 4)
        & (road > 62)
        & (road < 175)
    )
    if not np.any(valid):
        return
    peak = i[np.argmax(np.where(valid, score, -1))]
    return peak * 0.15


def estimate(strip, lines, r, clips):
    # Only inferred footpaths, no detached collar, bridge or sharing with
    # another tile. Keep the road graph and side flags intact.
    if r[1] != 4 or r[4] & 896 != 896 or r[4] & 4096 or len(clips) != 1:
        return
    path = np.reshape(r[7], (-1, 2)) * 0.05
    if np.min(path) < 35 or np.max(path) > 1165:
        return
    # Require independent, simultaneous pairs of side stripes. No lane width
    # is inferred from a lone longitudinal marking or from a painted median.
    rails = np.zeros((len(strip), 2, 2))
    for line in lines:
        if line.kind != "white":
            continue
        d = line.offsets
        side = int(d[0] > 0)
        section = rails[line.start : line.end, side]
        section[:, 0] = np.minimum(
            np.where(section[:, 0] > 0, section[:, 0], np.inf), abs(d)
        )
        section[:, 1] = np.maximum(section[:, 1], abs(d))
    gap = rails[:, :, 1] - rails[:, :, 0]
    seen = np.all((gap >= 1.01) & (gap <= 2.12), axis=1)
    if seen.sum() < 65:
        return
    widths = rails[seen].sum(axis=1)
    lane, outer = np.median(widths, axis=0)
    if not (5.7 <= lane <= 7.5 and 8.6 <= outer <= 10.6):
        return
    # Use medians of independent 15 m bands, through intersections and
    # occlusion only when both physical kerbs can be distinguished.
    observations = []
    for a in range(0, len(strip) - 49, 50):
        left, right = [kerb(strip[a : a + 50, 57::s, :]) for s in [-1, 1]]
        if left is None or right is None:
            continue
        if abs(left - right) > 2.24:
            continue
        observations.append([left, right])
    if len(observations) < max(6, len(strip) / 245):
        return
    values = np.asarray(observations)
    spread = np.sum(values, axis=1)
    width = np.median(spread)
    if np.mean(abs(spread - width) < 0.52) < 0.76:
        return
    if not (
        3.01 < width - outer < 4.65 and width <= 14.3 and width >= r[2] * 0.01 + 1.45
    ):
        return
    return int(round(width * 100)), observations


def stamp(values, seed=0):
    h = seed
    for value in values:
        h = ((h ^ (int(value) & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
    return h


def ring(values):
    return np.reshape(values, (-1, 2)) * 0.02


def difference(old, new):
    original = list(map(tuple, old))
    coords = np.rint(np.asarray(new.coords) * 50).astype(int)
    updated = list(map(tuple, coords[:-1]))
    # Reuse every unaffected vertex, even when GEOS has chosen another
    # orientation or start vertex for the same exterior.
    if Polygon(original).exterior.is_ccw != new.is_ccw:
        updated.reverse()
    if original[0] not in updated:
        anchor = next((p for p in original if p in updated), None)
        if anchor is None:
            return
    else:
        anchor = original[0]
    at = updated.index(anchor)
    updated = updated[at:] + updated[:at] + [updated[at]]
    matcher = SequenceMatcher(None, original, updated, autojunk=False)
    edits = []
    for code, a, b, c, d in matcher.get_opcodes():
        if code == "equal":
            continue
        edits.append([a, b - a, [int(v) for p in updated[c:d] for v in p]])
    return edits[::-1]


def sealed(p):
    return Polygon(ring(p[0]), [ring(q) for q in p[1:]])


def widen(page, r, new):
    path = LineString(np.reshape(r[7], (-1, 2)) * 0.05)
    # Taper back to the adjacent profiles at either end, especially at
    # bridge abutments. Preserve separate path footprints and entrances.
    original_half = r[2] * 0.005
    half = new * 0.005
    pad = path.buffer(half, quad_segs=5)
    band = substring(path, 11, path.length - 11).buffer(half, quad_segs=5)
    for side in (0, 1):
        along = [path.interpolate(t if not side else path.length - t) for t in (0, 11)]
        join = (
            along[0]
            .buffer(original_half, quad_segs=5)
            .union(along[1].buffer(half, quad_segs=5))
            .convex_hull
        )
        band = band.union(join)
    pad = band.intersection(pad)
    for b in page["b"]:
        if (
            len(b[1]) >= 6
            and Polygon(np.reshape(b[1], (-1, 2)) * 0.1).distance(pad) < 0.64
        ):
            return
    source = list(map(sealed, page["c"]))
    touches = [i for i, p in enumerate(source) if p.intersects(pad)]
    if len(touches) != 1:
        return
    a = touches[0]
    base = source[a]
    if not base.is_valid:
        return
    # A mapped crossing on the existing carriageway is compatible.
    # Do not consume an adjoining footway to make a wider shoulder.
    addition = pad.difference(base)
    for q in page["r"]:
        if q[1] in (11, 12, 13) and not q[4] & 6 and len(q[7]) >= 4:
            foot = LineString(np.reshape(q[7], (-1, 2)) * 0.05)
            overlap = foot.intersection(addition.buffer(q[2] * 0.005)).length
            if overlap > 5 and not (overlap < 8 and foot.crosses(path)):
                return
    # Retain rounded returns at the side roads. Restrict edits to the
    # survey neighbourhood, leaving the full 8 m overlap strip unchanged.
    joint = base.intersection(pad.buffer(7)).union(pad)
    eased = (
        joint.buffer(1.64, quad_segs=4)
        .buffer(-1.64, quad_segs=4)
        .intersection(pad.buffer(2.3))
    )
    fresh = base.union(pad).union(eased)
    if fresh.geom_type != "Polygon" or len(fresh.interiors) != len(base.interiors):
        return
    if any(p.intersects(fresh) for i, p in enumerate(source) if i != a):
        return
    revised = []
    edits = []
    for b, values in enumerate(page["c"][a]):
        old = np.reshape(values, (-1, 2))
        if b == 0:
            found = fresh.exterior
        else:
            point = Polygon(old * 0.02).representative_point()
            matches = [q for q in fresh.interiors if Polygon(q).covers(point)]
            if len(matches) != 1:
                return
            found = matches[0]
        delta = difference(old, found)
        if delta is None:
            return
        replay = list(values)
        for i, n, coords in delta:
            replay[2 * i : 2 * (i + n)] = coords
        revised.append(replay)
        if delta:
            edits.append([a, b, len(values), stamp(values), delta])
    test = sealed(revised)
    if not edits or not test.is_valid:
        return
    if test.area - base.area < 0.58 * path.length * (new - r[2]) * 0.01:
        return
    if test.symmetric_difference(fresh).area > 0.04 * path.length:
        return
    digest = stamp([r[1], r[2], r[4] & 255, len(r[7]), *r[7]], 2166136261)
    return [r[0], digest, new, edits]
