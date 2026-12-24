"""Taper small measured displacements back to fixed nodes. Deflect the
published seal locally, preserving its unmodified fillets and holes."""

import numpy as np
import shapely as shp
from shoulder_kerbs import stamp, sealed


def smooth(x):
    q = np.clip(x, 0, 1)
    return q * q * (3 - 2 * q)


def curve(r, fixed, spans):
    path = np.reshape(r[7], (-1, 2)) * 0.05
    d = np.diff(path, axis=0)
    lengths = np.linalg.norm(d, axis=1)
    u = d / lengths[:, None]
    angles = (u[:-1] * u[1:]).sum(axis=1)
    locks = sorted(set(fixed).union(np.flatnonzero(angles < 0.93) + 1))
    dist = np.r_[0.0, lengths.cumsum()]
    pins = dist[locks]

    # Keep the alignment at returns and turning heads, including the
    # shared coordinates of any crossing or intersecting service.
    def movement(at):
        # Taper over 18 m and average corroborating intervals. No
        # extension of a local shift more than five metres either way.
        weight = np.zeros_like(at)
        amount = np.zeros_like(at)
        for a, b, d in spans:
            w = smooth((np.minimum(at - a, b - at) + 5) / 18)
            weight += w
            amount += w * np.clip(d, -0.87, 0.87)
        i = (np.searchsorted(pins, at, side="right") - 1).clip(0, len(pins) - 2)
        gap = np.minimum(at - pins[i], pins[i + 1] - at)
        trust = smooth((gap - 4.0) / 17.0) * (pins[i + 1] - pins[i] >= 43.0)
        return amount / np.maximum(1.0, weight) * trust

    extra = []
    for a, b in zip(dist, dist[1:]):
        if b - a < 8:
            continue
        steps = np.linspace(a, b, int(np.ceil((b - a) / 6.0)) + 1)
        delta = movement(steps)
        # Do not subdivide unchanged sections. The graph retains all
        # original nodes and gains only the bends needed by the ramp.
        for i in range(1, len(steps) - 1):
            if np.max(abs(delta[i - 1 : i + 2] - delta[i])) > 0.018:
                extra.append(steps[i])
    at = np.sort(np.r_[dist, extra])
    target = movement(at)
    x = np.stack([np.interp(at, dist, v) for v in path.T], axis=1)
    v = np.diff(x, axis=0)
    direction = v / np.linalg.norm(v, axis=1)[:, None]
    tangent = np.vstack([direction[0], direction[1:] + direction[:-1], direction[-1]])
    normal = tangent[:, ::-1] * [1, -1] / np.maximum(0.01, np.linalg.norm(tangent, axis=1))[:, None]
    new = np.rint(20 * (x + normal * target[:, None])).astype("i4")
    motion = new * 0.05 - x
    if spans and max(np.linalg.norm(motion, axis=1)) < 0.29:
        return
    q = np.diff(new, axis=0)
    if (q == 0).all(axis=1).any() or not shp.LineString(new).is_simple:
        return
    theta = np.arctan2(q[:, 1], q[:, 0]) - np.arctan2(v[:, 1], v[:, 0])
    if np.min(np.cos(theta)) < 0.997 or np.max(abs(np.sin(np.diff(theta))), initial=0.0) > 0.079:
        return
    return shp.LineString(path), at, motion, new.reshape(-1).tolist()


def deformed(axis, at, motion, radius, dr, coords):
    original = shp.LineString(coords)
    # Subdivide long straight sections at both ends of the transition.
    q = shp.get_coordinates(shp.segmentize(original, 1.25))
    station = shp.line_locate_point(axis, shp.points(q))
    center = shp.get_coordinates(shp.line_interpolate_point(axis, station))
    gap = q - center
    d = np.linalg.norm(gap, axis=1)
    # An adjoining road may leave a broad radius. Return to its archived
    # shape well before that road's straight section starts.
    w = smooth((radius + 1.84 - d) / 1.69)
    delta = np.stack([np.interp(station, at, v) for v in motion.T], axis=1)
    delta += gap * (dr / np.maximum(0.01, d))[:, None]
    if np.max(w * np.linalg.norm(delta, axis=1)) < 0.012:
        return
    q = q + w[:, None] * delta
    path = shp.simplify(shp.LineString(q), 0.018, preserve_topology=False)
    if path.is_empty:
        return
    revised = np.rint(shp.get_coordinates(path) * 50).astype("i4")
    return revised.reshape(-1).tolist()


def splices(axis, at, motion, radius, dr, values):
    p = np.reshape(values, (-1, 2)) * 0.02
    edges = shp.linestrings(np.stack([p[:-1], p[1:]], axis=1))
    active = shp.dwithin(edges, axis, radius + 1.9)
    if not dr:
        xy = shp.get_coordinates(shp.line_interpolate_point(axis, at))
        moving = np.linalg.norm(motion, axis=1) > 0.001
        footprint = shp.MultiLineString(
            np.stack([xy[:-1], xy[1:]], axis=1)[moving[:-1] | moving[1:]].tolist()
        )
        active &= shp.dwithin(edges, footprint, radius + 2.3)
    runs = np.flatnonzero(np.diff(np.r_[False, active, False]))
    edits = []
    for a, b in runs.reshape(-1, 2):
        change = deformed(axis, at, motion, radius, dr, p[a : b + 1])
        if not change:
            continue
        # Do not re-emit or round an unchanged anchor just because the
        # containing straight edge passes through the edited area.
        while a <= b and change[:2] == values[2 * a : 2 * a + 2]:
            a += 1
            change = change[2:]
        while b >= a and change[-2:] == values[2 * b : 2 * b + 2]:
            b -= 1
            change = change[:-2]
        if b >= a or change:
            # This proposal must be a full sheet interior edit. Even
            # extended mask aprons receive the original collar verbatim.
            if any(v < 900 or v > 59100 for v in change + values[2 * a : 2 * (b + 1)]):
                raise ValueError("Seal edit reached the protected 18 m collar")
            edits.append([int(a), int(b - a + 1), change])
    return edits[::-1]


def reshape(page, r, fixed, spans, width):
    line = curve(r, fixed, spans)
    if line is None:
        return
    axis, at, motion, new = line
    radius = r[2] * 0.005
    dr = (width - r[2]) * 0.005
    source = list(map(sealed, page["c"]))
    owners = [i for i, p in enumerate(source) if p.covers(axis)]
    if len(owners) != 1:
        return
    a = owners[0]
    if not source[a].is_valid:
        return
    rings = []
    edits = []
    for b, values in enumerate(page["c"][a]):
        runs = splices(axis, at, motion, radius, dr, values)
        replay = list(values)
        if runs:
            for index, n, coords in runs:
                replay[index * 2 : (index + n) * 2] = coords
            edits.append([a, b, len(values), stamp(values), runs])
        if replay[:2] != replay[-2:]:
            return
        rings.append(replay)
    obj = sealed(rings)
    if not edits or not obj.is_valid or len(obj.interiors) != len(source[a].interiors):
        return
    if any(p.intersects(obj) for i, p in enumerate(source) if i != a):
        return
    if not obj.covers(shp.LineString(np.reshape(new, (-1, 2)) * 0.05)):
        return
    return new, edits, obj
