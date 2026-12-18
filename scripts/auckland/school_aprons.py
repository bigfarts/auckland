"""Recover sunlit concrete apron edges along school paths, in plan metres."""

from functools import lru_cache
import math
import cv2
import numpy as np
from shapely.geometry import Polygon, LineString, box
from shapely.strtree import STRtree

from forecourt_survey import catalog, image, SPAN, objects


@lru_cache(maxsize=8)
def roofs(path):
    if not path.exists():
        return [], STRtree([])
    i, j = map(int, path.stem.split('_'))
    records = []
    for fid, p, *_ in objects(path)['b']:
        if len(p) < 6:
            continue
        poly = Polygon(np.reshape(p, (-1, 2)) * 0.1 + [i * SPAN, j * SPAN])
        if poly.is_valid and poly.area > 3.6:
            records.append((fid, poly))
    return records, STRtree([poly for _, poly in records])


def buildings(sheets, bounds, outlines=None):
    """Surveyed outlines can reside on the adjacent sheet at an edge."""
    x0, z0, x1, z1 = bounds
    target = box(*bounds)
    for i in range(math.floor((x0 - 94) / SPAN), math.floor((x1 + 94) / SPAN) + 1):
        for j in range(math.floor((z0 - 94) / SPAN), math.floor((z1 + 94) / SPAN) + 1):
            records, index = roofs(sheets / f'{i}_{j}.js')
            for k in index.query(target):
                fid, visible = records[k]
                if outlines is not None and str(fid) in outlines:
                    replacement = outlines[str(fid)]
                    if not replacement:
                        continue
                    visible = Polygon(np.asarray(replacement).reshape(-1, 2) * 0.1 + [i * SPAN, j * SPAN])
                yield fid, visible


def clear_walk(path, sheets, doors, outlines=None):
    uid, x, z, a, b, rail, approaches = path
    direction = np.array([a - x, b - z]) / math.hypot(a - x, b - z)
    normal = np.array([-direction[1], direction[0]])
    centre = np.array([x, z])
    for runs in approaches:
        # A measured doorway allows only the supported top landing
        # under a portico, never a general cut through an occupied roof.
        pts = []
        for k, (low, high, _, _, left, right, *_) in enumerate(runs):
            offset = (left + right) * 0.5
            pts.extend(
                [centre + direction * d + normal * offset for d in [low - (1.29 if k == 0 else 0), high]]
            )
        pts.append(pts[-1] + 1.2 * direction)
        approach = LineString(pts).buffer(0.31, cap_style='flat')
        for fid, p in buildings(sheets, approach.bounds, outlines):
            overlap = p.intersection(approach)
            if overlap.is_empty:
                continue
            for cx, cz, nx, nz, w, _ in doors.get(str(fid), doors.get(fid, [])):
                if nx * direction[0] + nz * direction[1] > -0.97:
                    continue
                opening = LineString([[cx + nx * 2.54, cz + nz * 2.54], [cx - nx * 1.83, cz - nz * 1.83]])
                overlap = overlap.difference(opening.buffer(w * 0.5 - 0.07, cap_style='flat'))
            if not overlap.is_empty:
                return False
    return True


def fit_narrow_flights(path, sheets, outlines):
    """Project mapped exterior solids into the surveyed flight frame.

    When a roof or awning masks one edge, retain only a continuous band
    of measured pavement. Do not relocate the original centreline or cut
    through a wall. A registered portico instead uses the opening test.
    """
    from shapely.affinity import affine_transform

    uid, x, z, a, b, rail, paths = path
    if len(paths) != 1:
        return
    runs = paths[0]
    dx, dz = (np.array([a, b]) - [x, z]) / math.hypot(a - x, b - z)
    frame = [dx, dz, -dz, dx, -x * dx - z * dz, x * dz - z * dx]
    lo, hi = runs[0][0] - 1.29, runs[-1][1] + 1.2
    left, right = min(r[4] for r in runs), max(r[5] for r in runs)
    centre = [x, z]
    ring = Polygon(
        [
            centre + np.array([dx * u - dz * v, dz * u + dx * v])
            for u, v in ((lo, left), (lo, right), (hi, right), (hi, left))
        ]
    )
    footprint = box(lo, left - 0.095, hi, right + 0.095)
    for _, solid in buildings(sheets, ring.buffer(0.2).bounds, outlines):
        conflict = affine_transform(solid, frame).intersection(footprint)
        if conflict.is_empty:
            continue
        _, l, _, r = conflict.bounds
        if r < -0.34:
            left = max(left, r + 0.095)
        elif l > 0.34:
            right = min(right, l - 0.095)
        else:
            return
    for run in runs:
        run[4] = round(max(run[4], left), 3)
        run[5] = round(min(run[5], right), 3)
        if run[5] - run[4] < 1.24 + rail * 0.27:
            return
    return path


def join(a, b):
    """Two separately mapped stairways may share a short landing."""
    if len(a[6]) != 1 or len(b[6]) != 1 or a[5] != b[5]:
        return
    unit = lambda row: (np.asarray(row[3:5]) - row[1:3]) / math.hypot(row[3] - row[1], row[4] - row[2])
    axis = unit(a)
    other = unit(b)
    if axis @ other < 0.99987:
        return
    lateral = np.array([-axis[1], axis[0]])
    delta = np.array(b[1:3]) - a[1:3]
    distance = delta @ axis
    v = delta @ lateral
    one, two = a[6][0][-1], b[6][0][0]
    span = distance + two[0] - one[1]
    if not 0.9 <= span <= 2.4 or abs(v) > 0.14 or abs(two[2] - one[3]) > span * 0.065:
        return
    if min(one[5], two[5] + v) - max(one[4], two[4] + v) < 1.27:
        return
    slices = a[6][0][:]
    for segment in b[6][0]:
        shifted = segment.copy()
        sideways = v + 0.5 * (segment[0] + segment[1]) * (other @ lateral)
        for i in [0, 1]:
            shifted[i] = round(float(segment[i] + distance), 3)
        for i in [4, 5]:
            shifted[i] = round(float(segment[i] + sideways), 3)
        slices.append(shifted)
    return [*a[:6], [slices]]


def accepted_flights(rows, sheets, doors, outlines=None):
    from copy import deepcopy

    chosen = []
    for row in rows:
        if clear_walk(row, sheets, doors, outlines):
            chosen.append(row)
        else:
            band = fit_narrow_flights(deepcopy(row), sheets, outlines)
            if band and clear_walk(band, sheets, doors, outlines):
                chosen.append(band)
    changed = True
    while changed:
        changed = False
        for left in chosen:
            for right in chosen:
                if left is right:
                    continue
                merged = join(left, right)
                if merged and clear_walk(merged, sheets, doors, outlines):
                    chosen.remove(left)
                    chosen.remove(right)
                    chosen.append(merged)
                    changed = True
                    break
            if changed:
                break
    return chosen


def clusters(paths):
    geom = [LineString(p) for _, _, p in paths]
    index = STRtree(geom)
    seen = set()
    for n in range(len(paths)):
        if n in seen:
            continue
        group = []
        stack = [n]
        while stack:
            i = stack.pop()
            if i in seen:
                continue
            seen.add(i)
            group.append(paths[i])
            stack.extend(j for j in index.query(geom[i], predicate='dwithin', distance=15.0) if j not in seen)
        yield group


def sample(root, origin, step, shape, detail):
    rows, cols = shape
    lo = origin
    hi = origin + step * np.array([cols, rows])
    if detail:
        points = np.stack(np.meshgrid(np.arange(cols), np.arange(rows)), axis=-1)
        return detail.sample(origin + (points + 0.5) * step).astype(np.int16)
    x, z = origin[0] + (np.arange(cols) + 0.5) * step, origin[1] + (np.arange(rows) + 0.5) * step
    rgb = np.zeros((rows, cols, 3), np.int16)
    for i in range(int(lo[0] // SPAN), int(hi[0] // SPAN) + 1):
        for j in range(int(lo[1] // SPAN), int(hi[1] // SPAN) + 1):
            for src, name, left, top, w, h in catalog(root)[i, j]:
                if src != 'urban' or left >= hi[0] or top >= hi[1] or left + w <= lo[0] or top + h <= lo[1]:
                    continue
                tile = image(root / 'ortho60' / (name + '.webp'))
                if tile is None:
                    continue
                a = np.flatnonzero((x >= left) & (x < left + w))
                b = np.flatnonzero((z >= top) & (z < top + h))
                if not len(a) or not len(b):
                    continue
                u = ((x[a] - left) * tile.shape[1] / w).astype(int)
                v = ((z[b] - top) * tile.shape[0] / h).astype(int)
                rgb[np.ix_(b, a)] = tile[np.ix_(v, u)][..., ::-1]
    return rgb


def kernel(radius, step):
    n = 2 * max(1, round(radius / step)) + 1
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))


def court(root, sheets, paths, turf, lawns, detail, save=None):
    points = np.vstack([p for _, _, p in paths])
    low = points.min(axis=0) - 16
    high = points.max(axis=0) + 16
    if np.max(high - low) > 410:
        return []
    if detail and not detail.contains(low, high):
        detail = None
    step = 0.15 if detail else 0.30
    origin = np.floor(low / step) * step
    cols, rows = np.ceil((high - origin) / step).astype(int)
    outline = (rows, cols)
    seed = np.zeros(outline, np.uint8)
    original = np.zeros_like(seed)
    reach = np.zeros_like(seed)
    forbidden = np.zeros_like(seed)
    grid = lambda p: np.rint((np.asarray(p) - origin) / step - 0.5).astype(np.int32)
    for uid, tags, xy in paths:
        wide = tags.get('highway') == 'service'
        w = 3.81 if wide else 1.63
        radius = 12.2 if wide else 7.6
        line = grid(xy)
        cv2.polylines(seed, [line], False, 1, max(1, round((w - 0.72) / step)))
        cv2.polylines(original, [line], False, 1, max(1, round(w / step)))
        cv2.polylines(reach, [line], False, 1, max(1, round(2 * radius / step)))
    for _, p in buildings(sheets, [*origin, *high]):
        cv2.fillPoly(forbidden, [grid(p.exterior.coords)], 1)
        for hole in p.interiors:
            cv2.fillPoly(forbidden, [grid(hole.coords)], 0)
    # Keep the reported lawn boundaries even when shadow makes the turf
    # look grey. The imagery supplies the final sub-metre contact line.
    for k in lawns.query(box(*origin, *high)):
        _, _, p = turf[k]
        cv2.fillPoly(forbidden, [grid(p)], 1)
    rgb = sample(root, origin, step, outline, detail)
    red, green, blue = rgb.transpose(2, 0, 1)
    light = red * 0.222 + green * 0.683 + blue * 0.095
    neutral = np.ptp(rgb, axis=2) < 0.117 * light + 5
    turfTone = (green > 1.053 * red) & (green > 1.076 * blue)
    patio = (light > (132 if detail else 149)) & (light < 237) & neutral & ~turfTone
    # Retain only broad connected patches that overlap an independently
    # mapped route for several metres. Do not bridge dark beds or build
    # an apron from a collection of isolated car roofs.
    bright = patio & ~forbidden.astype(bool) & reach.astype(bool)
    hard = cv2.morphologyEx(bright.astype('u1'), cv2.MORPH_CLOSE, kernel(0.38, step))
    hard = cv2.morphologyEx(hard, cv2.MORPH_OPEN, kernel(0.48, step))
    hard[forbidden > 0] = 0
    count, components, stats, _ = cv2.connectedComponentsWithStats(hard)
    candidates = []
    for k in range(1, count):
        area = stats[k, cv2.CC_STAT_AREA] * step * step
        if area < 62:
            continue
        region = components == k
        hit = np.sum(region & (seed == 1)) * step * step
        added = np.sum(region & (original == 0)) * step * step
        if hit < 8.6 or added < 42.5 or area > hit * 13.7 or not np.mean(bright[region]) > 0.873:
            continue
        raw = region.astype('u1')
        roomy = cv2.erode(raw, kernel(1.98, step))
        if np.count_nonzero(roomy) * step * step < 4.36:
            continue
        candidates.append(k)
    if not candidates:
        return []
    mask = np.isin(components, candidates).astype(np.uint8)
    contours, tree = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    polygons = []
    for j, (_, _, first, parent) in enumerate(tree[0]):
        if parent != -1:
            continue
        rings = []
        for k in [j] + [q for q, record in enumerate(tree[0]) if record[3] == j]:
            if k != j and cv2.contourArea(contours[k]) * step * step < 0.95:
                continue
            ring = contours[k][:, 0, :] * step + origin + 0.5 * step
            # Source is quantised. Snap to five-centimetre survey units,
            # simplify topology once, and publish only the vector rings.
            rings.append(ring)
        polygon = Polygon(rings[0], rings[1:]).buffer(0).simplify(0.236 if detail else 0.52)
        if polygon.geom_type == 'MultiPolygon':
            polygon = max(polygon.geoms, key=lambda p: p.area)
        if polygon.is_empty or polygon.area < 60 or polygon.geom_type != 'Polygon':
            continue
        if save is not None:
            save(polygon, rgb, origin, step, paths)
        loc = np.floor(np.array(polygon.bounds[:2])).astype(int)
        result = []
        for ring in [polygon.exterior, *polygon.interiors]:
            encoded = np.round((np.asarray(ring.coords)[:-1] - loc) * 20).astype(int)
            if len(encoded) >= 3:
                result.append(encoded.ravel().tolist())
        if result:
            polygons.append([*loc.tolist(), *np.ceil(polygon.bounds[2:]).astype(int).tolist(), result])
    return polygons


def aprons(root, sheets, steps, lines, turf, detail, save=None):
    lawns = STRtree([Polygon(points) for _, _, points in turf])
    paths = [
        r
        for r in steps + lines
        if np.max(np.ptp(r[2], axis=0)) < 205 and r[1].get('footway') not in ('crossing', 'sidewalk')
    ]
    result = []
    for group in clusters(paths):
        result.extend(court(root, sheets, group, turf, lawns, detail, save))
    return result
