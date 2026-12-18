"""Survey school walks and outdoor staircases. No source pixels or returns ship.

    python3 scripts/auckland/school_grounds.py CITY MATCHES.json OUTPUT.js \
        --detail CROP.npy --tiles LIST.txt --outlines SURVEY.json

CITY contains the regular ways.gz and ortho60 cache. The optional detail
layer is H×W×RGB uint8 with {x0,z0,step} in an adjacent .json (outer NW
pixel corner). LIST contains local Auckland 2024 classified LAZ paths.
SURVEY.json holds optional repaired outlines keyed by FID, in local decimetres.
MATCHES rows begin [sheet key, FID, role] from the campus assignment.
All local x,z are NZTM easting minus 1756000, 5919600 minus northing.
Inputs are from the 2024 LINZ Auckland urban ortho and Auckland LiDAR,
used with OpenStreetMap school footprints, mapped routes and grass edges.
"""

import argparse
import cv2
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares

from forecourt_survey import catalog, objects, SPAN
from pathlib import Path
import gzip, json, math
from collections import defaultdict
import numpy as np
from shapely.geometry import LineString, Polygon, Point
from shapely.strtree import STRtree


def features(root, lookup):
    """Clip candidate axes to the mapped educational buildings.

    Do not assume that a campus contains any paving. Steps require their own
    mapped axis; unmarked aprons require an explicit concrete route.
    """
    stairs, lines, turf = [], [], []
    with gzip.open(root / 'ways.gz') as f:
        for raw in f:
            if b'"landuse":"grass"' in raw:
                dest = turf
            elif b'"highway":"steps"' in raw:
                dest = stairs
            elif (
                b'"highway":"service"' in raw or b'"highway":"footway"' in raw
            ) and b'"surface":"concrete' in raw:
                dest = lines
            else:
                continue
            uid, ring, tags = json.loads(raw)
            if (
                len(ring) < 2
                or tags.get('indoor') == 'yes'
                or tags.get('bridge')
                or tags.get('tunnel')
                or tags.get('layer', '0') not in ('0', '+0')
            ):
                continue
            if dest is turf and (len(ring) < 4 or ring[0] != ring[-1]):
                continue
            if dest is lines and (
                tags.get('surface') not in ('concrete', 'concrete:plates')
                or tags.get('access') in ('private', 'no')
                or tags.get('service') == 'parking_aisle'
            ):
                continue
            xy = np.round((np.asarray(ring) - [1756000, 5919600]) * [1, -1], 2)
            # Restrict branch walks to those actually reaching the building.
            line = LineString(xy)
            span = 4.2 if tags.get('highway') == 'footway' else 38.0
            if not len(lookup.query(line, predicate='dwithin', distance=span)):
                continue
            dest.append((uid, tags, xy))
    return stairs, lines, turf


def entrance_points(root):
    """Read the exact source nodes retained by the OSM extract."""
    import osmium
    import pyproj

    transformer = pyproj.Transformer.from_crs(4326, 2193, always_xy=True)
    out = []
    for n in osmium.FileProcessor(root / 'nz.osm.pbf', osmium.osm.NODE).with_filter(
        osmium.filter.KeyFilter('entrance')
    ):
        if n.tags.get('entrance') not in ('main', 'yes', 'secondary', 'public') or n.tags.get('access') in (
            'no',
            'private',
        ):
            continue
        if n.tags.get('level', '0') not in ('0', 'G', 'ground') or n.tags.get('indoor') == 'yes':
            continue
        x, y = transformer.transform(n.location.lon, n.location.lat)
        out.append([n.id, round(x - 1756000, 3), round(5919600 - y, 3), dict(n.tags)])
    return out


def match_nodes(points, blocks, ids, lookup):
    """Reject ambiguous walls, corners, steep returns and interior doors."""
    accepted = []
    for uid, x, z, tags in points:
        pt = Point(x, z)
        candidates = []
        for j in lookup.query(pt, predicate='dwithin', distance=1.32):
            face = blocks[j].exterior
            if face.distance(pt) > 1.32:
                continue
            ring = np.array(face.coords)
            for l, r in zip(ring, ring[1:]):
                u = r - l
                span = np.linalg.norm(u)
                if span < 1.94:
                    continue
                u = u / span
                d = ([x, z] - l) @ u
                if d < 0.67 or d > span - 0.67:
                    continue
                centre = l + d * u
                distance = np.linalg.norm(centre - [x, z])
                if distance > 1.32:
                    continue
                norm = np.array([u[1], -u[0]]) * (1 if face.is_ccw else -1)
                apron = Point(centre + norm * 0.98)
                if len(lookup.query(apron, predicate='dwithin', distance=0.51)):
                    continue
                try:
                    width = float(tags.get('width', ''))
                except ValueError:
                    width = (
                        1.84
                        if tags['entrance'] == 'main' or tags.get('door') in ('sliding', 'double')
                        else 1.18
                    )
                w = min(width, span * 0.9, 2 * (min(d, span - d) - 0.126))
                if not 0.8 <= w <= 3.68:
                    continue
                candidates.append((float(distance), ids[j], *centre, *norm, w))
        candidates.sort()
        if not candidates or len(candidates) > 1 and candidates[1][0] - candidates[0][0] < 0.38:
            continue
        _, fid, *item = candidates[0]
        accepted.append([uid, fid, *item])
    return accepted


def ground_estimate(root, x, z, nx, nz):
    from sample import layer

    for source, name, left, top, w, h in catalog(root)[math.floor(x / SPAN), math.floor(z / SPAN)]:
        if not source.startswith('part') or not (left + 2 < x < left + w - 2 and top + 2 < z < top + h - 2):
            continue
        data = layer(root / 'heights' / (name + '-' + source[-1] + '.npz'))
        if data is None:
            continue
        patch = data[1]
        a, b = (x + nx * 0.75 - left) * 0.5 - 0.5, (z + nz * 0.75 - top) * 0.5 - 0.5
        i, j = int(a), int(b)
        corners = patch[j : j + 2, i : i + 2].astype(np.float64) * 0.02
        if corners.shape != (2, 2) or np.min(corners) < 0.2 or np.ptp(corners) > 0.86:
            continue
        return float(np.array([1 + j - b, b - j]) @ corners @ np.array([1 + i - a, a - i]))


def projected_hints(root, points, openings, measured):
    doors = defaultdict(list)
    for uid, fid, x, z, nx, nz, width in points:
        if any(np.hypot(x - t[0], z - t[1]) < 2.24 for t in openings.get(fid, []) + doors[fid]):
            continue
        if uid in measured:
            height = measured[uid]
        else:
            height = ground_estimate(root, x, z, nx, nz)
        if height is not None:
            doors[fid].append(
                [
                    round(float(x), 3),
                    round(float(z), 3),
                    round(float(nx), 7),
                    round(float(nz), 7),
                    round(float(width), 3),
                    round(float(height), 3),
                ]
            )
    return {k: v for k, v in doors.items() if v}


def scan_files(files, tiles, points, detail, index):
    """Use only a small Class 2 neighbourhood or jamb search at each axis."""
    import laspy

    seen = set()
    flights = []
    openings = defaultdict(list)
    measured = {}
    for path in files:
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as source:
            xmin, ymin, _ = source.header.mins
            xmax, ymax, _ = source.header.maxs
            xb, xe = xmin - 1756000, xmax - 1756000
            zb, ze = 5919600 - ymax, 5919600 - ymin
            key = tuple(round(k) for k in (xb, zb, xe, ze))
            if key in seen:
                continue
            seen.add(key)
            boxes = {}
            pending = []
            for uid, tags, xy in tiles:
                if (
                    np.any(xy.min(axis=0) < [xb + 2, zb + 2])
                    or np.any(xy.max(axis=0) > [xe - 2, ze - 2])
                    or len(xy) != 2
                ):
                    continue
                boxes[uid] = (xy.min(axis=0) - 23, xy.max(axis=0) + 23)
                pending.append((uid, tags, xy))
            probe = []
            for uid, fid, x, z, nx, nz, width in points:
                if xb + 2 < x < xe - 2 and zb + 2 < z < ze - 2:
                    probe.append((uid, x, z, nx, nz))
                    boxes[-uid] = (np.array([x - 2, z - 2]), np.array([x + 2, z + 2]))
            if not boxes:
                continue
            # Bound memory independently of the total number of files.
            rows = defaultdict(list)
            for chunk in source.chunk_iterator(125000):
                x = np.asarray(chunk.x) - 1756000
                z = 5919600 - np.asarray(chunk.y)
                xx = x.min(), x.max()
                zz = z.min(), z.max()
                for uid, ((x0, z0), (x1, z1)) in boxes.items():
                    if x0 > xx[1] or x1 < xx[0] or z0 > zz[1] or z1 < zz[0]:
                        continue
                    matched = (x >= x0) & (x <= x1) & (z >= z0) & (z <= z1)
                    if np.any(matched):
                        cells = np.column_stack(
                            [x[matched], z[matched], chunk.z[matched], chunk.classification[matched]]
                        )
                        rows[uid].append(cells.astype('f4'))
            for uid, x, z, nx, nz in probe:
                if not rows[-uid]:
                    continue
                p = np.vstack(rows.pop(-uid))
                u = (p[:, 0] - x) * nx + (p[:, 1] - z) * nz
                v = (p[:, 1] - z) * nx - (p[:, 0] - x) * nz
                h = p[(u > 0.04) & (u < 1.12) & (abs(v) < 0.76) & (p[:, 3] == 2), 2]
                if len(h) >= 6 and np.ptp(np.percentile(h, [10, 90])) < 0.21:
                    measured[uid] = float(np.median(h))
            n = len(flights)
            for item in pending:
                uid = item[0]
                if not rows[uid]:
                    continue
                source_cloud = np.vstack(rows.pop(uid))
                plan = stairway(item, source_cloud, detail, *index)
                if plan:
                    flights.append(plan[0])
                    for fid, entry in plan[1]:
                        openings[fid].append(entry)
            print(
                path.name,
                len(pending),
                'axes,',
                len(flights) - n,
                'fit,',
                len(probe),
                'door samples',
                flush=True,
            )
    return flights, openings, measured


class Detail:
    def __init__(self, path):
        metadata = json.loads(path.with_suffix('.json').read_text())
        self.origin = np.array([metadata['x0'], metadata['z0']])
        self.step = metadata['step']
        self.rgb = np.load(path, mmap_mode='r')
        self.limit = self.origin + np.array(self.rgb.shape[:2][::-1]) * self.step

    def contains(self, lo, hi):
        return np.all(lo >= self.origin) and np.all(hi < self.limit)

    def sample(self, xy):
        col, row = np.moveaxis(np.floor((xy - self.origin) / self.step).astype(int), -1, 0)
        return self.rgb[row, col]


def runs(mask):
    edges = np.flatnonzero(np.diff(np.r_[False, mask, False]))
    return edges.reshape(-1, 2)


def profile(d, v, y, length, sparse=False):
    """Fit joined straight segments without moving either landing into a slope.

    Steps often extend beyond a centreline endpoint under an arcade. Treat
    mapped endpoints as search seeds rather than the surveyed bottom/top.
    """
    grid = np.arange(-1.8, length + 3.87, 0.12)
    z = np.full(len(grid), np.nan)
    for n, u in enumerate(grid):
        yy = y[(np.abs(d - u) < 0.137) & (np.abs(v) < 1.32)]
        if len(yy) >= (2 if sparse else 3):
            z[n] = np.median(yy)
    ok = np.isfinite(z)
    if sum(ok) < 22 or np.mean(ok[(grid >= 0) & (grid <= length)]) < 0.84:
        return
    interp = np.interp(grid, grid[ok], z[ok])
    slope = np.gradient(gaussian_filter1d(interp, 1.88), grid)
    # A genuine flight is steep, separated by flatter terraces, and
    # bracketed by enough measured points to recover both end levels.
    arms = []
    for lo, hi in runs(slope > 0.205):
        if grid[hi - 1] < 0 or grid[lo] > length or grid[hi - 1] - grid[lo] < 0.75:
            continue
        if lo < 4 or hi > len(grid) - 4 or not ok[lo - 3 : lo].any() or not ok[hi : hi + 4].any():
            continue
        if (interp[hi] - interp[lo]) < 0.41 or np.max(slope[lo:hi]) > 0.87:
            continue
        arms.extend((grid[lo] - 0.06, grid[hi] - 0.06))
    if not arms or np.min(np.diff(arms)) < 0.58:
        return
    arms = np.array(arms)
    knots = np.r_[arms[0] - 1.18, arms, arms[-1] + 1.18]
    use = ok & (grid > knots[0]) & (grid < knots[-1])
    if np.max(np.diff(grid[use])) > 0.54 or np.count_nonzero(use) < len(knots) * 3:
        return

    def loss(p):
        x, h = np.r_[knots[0], p[1 : len(knots) - 1], knots[-1]], p[len(knots) :]
        return np.interp(grid[use], x, h) - z[use]

    start = np.r_[knots, np.interp(knots, grid, interp)]
    margin = np.r_[np.full(len(knots), 0.26), np.full(len(knots), 0.25)]
    p = least_squares(loss, start, bounds=(start - margin, start + margin), loss='soft_l1', f_scale=0.024).x
    t, h = p[: len(knots)], p[len(knots) :]
    grade = np.diff(h) / np.diff(t)
    if (
        np.percentile(np.abs(loss(p)), 93) > 0.064
        or np.max(np.abs(grade[::2])) > 0.09
        or np.min(grade[1::2]) < 0.228
        or np.max(grade[1::2]) > 0.709
    ):
        return
    return t, h


def width(origin, axes, detail, a, b):
    # Estimate clear usable width across the central part of the flight.
    # Find the run touching the axis, not the bright wall beyond a planter.
    x = np.arange(-7.2, 7.21, 0.06)
    d = np.linspace(a + (b - a) * 0.27, a + (b - a) * 0.90, 17)
    uv = np.stack(np.meshgrid(x, d), axis=-1)[:, :, ::-1]
    p = detail.sample(origin + uv @ axes)
    neutral = (p.min(axis=-1) > 132) & (np.ptp(p, axis=-1) < 22)
    line = np.mean(neutral, axis=0) > 0.75
    line = cv2.morphologyEx(line.astype('u1')[None, :], cv2.MORPH_CLOSE, np.ones((1, 4), 'u1'))[0]
    for left, right in runs(line):
        if x[left] <= -0.51 and x[right - 1] >= 0.51 and left > 0 and right < len(x):
            return x[left], x[right - 1]


def transverse(d, v, y, a, b, y1, y2):
    ramp = (d - a) / (b - a)
    interval = (ramp >= 0.09) & (ramp <= 0.91)
    close = abs(y - (y1 + (y2 - y1) * ramp)) < 0.132
    grid = np.arange(-9, 9.01, 0.09)
    ok = np.zeros(len(grid), bool)
    for j, col in enumerate(grid):
        mask = interval & (abs(v - col) < 0.32)
        count = mask.sum()
        if count < 5 or (mask & close).sum() < count * 0.71:
            continue
        if np.ptp(ramp[mask & close]) > 0.42:
            ok[j] = True
    ok = cv2.morphologyEx(ok.astype('u1')[None, :], cv2.MORPH_CLOSE, np.ones((1, 5), 'u1'))[0]
    return [(round(float(grid[a]), 2), round(float(grid[b - 1]), 2)) for a, b in runs(ok) if b - a > 6]


def entries(ground, origin, axes, flights, blocks, block_ids, lookup):
    """Recover entrance centres from flanking wall returns.

    A gap alone can be shade, poor scan coverage or a through-window.
    Require a matching opening in jamb returns, walkable points at the
    top landing level AND measured lintel returns above the opening.
    """
    a, b, y, level, left, right, count = flights[-1]
    centre = origin + b * axes[0]
    nearby = lookup.query(Point(centre), predicate='dwithin', distance=2.45)
    if not len(nearby):
        return []
    index = min(nearby, key=lambda i: blocks[i].exterior.distance(Point(centre)))
    face = blocks[index].exterior
    if face.distance(Point(centre)) > 2.45:
        return []
    d, v = ((ground[:, :2] - origin) @ axes.T).T
    h = ground[:, 2]
    wall = np.flatnonzero(
        (d > b - 0.10) & (d < b + 1.07) & (h > level + 0.36) & (h < level + 2.54) & (abs(v) < 20)
    )
    wall = wall[np.argsort(v[wall])]
    doors = []
    for k in np.flatnonzero(np.diff(v[wall]) > 1.41):
        l, r = wall[k : k + 2]
        lo, hi = v[l], v[r]
        width = hi - lo
        if width > 6.5 or abs(d[l] - d[r]) > 0.76:
            continue
        t = 0.5 * (lo + hi)
        along = 0.5 * (d[l] + d[r])
        x, z = origin + np.array([along, t]) @ axes
        if face.distance(Point(x, z)) > 2.56:
            continue
        area = (v > lo + 0.12) & (v < hi - 0.12) & (abs(d - along) < 0.84)
        floor = area & (abs(h - level) < 0.15)
        lintel = area & (h > level + 2.2) & (h < level + 4.7)
        if np.count_nonzero(floor) < 8 or np.count_nonzero(lintel) < 7 or np.ptp(v[floor]) < width * 0.37:
            continue
        height = np.median(h[floor])
        doors.append((abs(t), int(block_ids[index]), [x, z, *(-axes[0]), width, height], lo, hi, along))
    doors.sort()
    if not doors or doors[0][0] > 1.04:
        return []
    return doors


def quantize(row):
    return [round(float(x), 3) if isinstance(x, (float, np.floating)) else x for x in row]


def flight_records(levels, tags, origin, axes, detail, d, v, h, offset=0.0, limits=None):
    t, heights = levels
    records = []
    for j in range(1, len(t) - 1, 2):
        a, b = t[j : j + 2]
        y, z = heights[j : j + 2]
        # The source rarely tags a count. Choose the integral number of
        # risers closest to the outdoor pitch at the measured endpoints.
        exact = tags.get('step_count', '')
        count = (
            int(exact)
            if len(t) == 4 and exact.isdigit()
            else min(round((z - y) / 0.151), int((b - a) / 0.241))
        )
        if count < 3 or not 0.239 <= (b - a) / count <= 0.54 or not 0.109 <= (z - y) / count <= 0.189:
            return
        bands = transverse(d, v - offset, h, a, b, y, z)
        edge = next(((l, r) for l, r in bands if l < -0.48 and r > 0.48 and abs(l + r) < 1.65), None)
        if not edge:
            return
        optical = width(origin + offset * axes[1], axes, detail, a, b) if detail else None
        if optical and np.max(np.abs(np.subtract(edge, optical))) < 0.93:
            edge = optical
        left, right = np.array(edge) + offset
        if limits and j == len(t) - 3:
            left = max(limits[0] + 0.024, left)
            right = min(limits[1] - 0.024, right)
        if right - left < 1.16:
            return
        records.append([a, b, y, z, left, right, count])
    return records


def edges(records, cloud):
    """Positive low returns estimate cheek heights at unrailed steps."""
    _, x, z, a, b, rail, sequences = records
    if rail:
        return
    axis = np.array([a - x, b - z]) / math.hypot(a - x, b - z)
    u, v = ((cloud[:, :2] - [x, z]) @ np.array([axis, [-axis[1], axis[0]]]).T).T
    for path in sequences:
        for run in path:
            lo, hi, low, high, left, right, count = run
            diff = cloud[:, 2] - (low + (high - low) * (u - lo) / (hi - lo))
            cheeks = []
            for side, sign in ((left, -1), (right, 1)):
                strip = (sign * (v - side) > -0.12) & (sign * (v - side) < 0.64) & (u > lo) & (u < hi)
                wall = strip & (diff > 0.15) & (diff < 0.73)
                if (
                    np.count_nonzero(wall) >= 6
                    and np.mean(wall[strip]) > 0.19
                    and np.percentile(diff[strip], 90) < 1.8
                ):
                    cheeks.append(round(float(np.median(diff[wall])), 3))
                else:
                    cheeks.append(0)
            if any(cheeks):
                run.append(cheeks)


def stairway(row, cloud, detail, blocks, block_ids, lookup):
    uid, tags, path = row
    if len(path) != 2 or tags.get('incline') not in ('up', 'down'):
        return
    lo, hi = path.min(axis=0) - 23, path.max(axis=0) + 23
    if detail and not detail.contains(lo, hi):
        detail = None
    take = np.all((cloud[:, :2] >= lo) & (cloud[:, :2] <= hi), axis=1)
    nearby = cloud[take]
    ground = nearby[nearby[:, 3] == 2]
    if len(ground) < 80:
        return
    origin, end = path if tags['incline'] == 'up' else path[::-1]
    length = np.linalg.norm(end - origin)
    if length < 2.35 or length > 26:
        return
    unit = (end - origin) / length
    axes = np.array([unit, [-unit[1], unit[0]]])
    d, v = ((ground[:, :2] - origin) @ axes.T).T
    h = ground[:, 2]
    levels = profile(d, v, h, length)
    if levels is None:
        return
    base = flight_records(levels, tags, origin, axes, detail, d, v, h)
    if not base:
        return
    approaches = [base]
    accepted = []
    for n, (_, fid, door, left, right, along) in enumerate(
        entries(nearby, origin, axes, base, blocks, block_ids, lookup)
    ):
        if n == 0:
            runs = base
        else:
            # Look for matching flights leading to separate openings
            # along the same surveyed wall. Do not duplicate the centre.
            offset = 0.5 * (left + right)
            if any(r[-1][4] < right and r[-1][5] > left for r in approaches):
                continue
            shifted = profile(d, v - offset, h, along)
            if shifted is None:
                shifted = profile(d, v - offset, h, along, sparse=True)
            if shifted is None:
                continue
            runs = flight_records(shifted, {}, origin, axes, detail, d, v, h, offset, (left, right))
            if not runs or abs(runs[-1][1] - along) > 0.69 or abs(runs[-1][3] - door[5]) > 0.115:
                continue
            approaches.append(runs)
        runs[-1][3] = door[5]
        accepted.append(
            (fid, quantize(door[:2]) + [round(float(x), 7) for x in door[2:4]] + quantize(door[4:]))
        )
    plan = [
        uid,
        *origin,
        *end,
        int(tags.get('handrail') == 'yes'),
        [[quantize(run) for run in sequence] for sequence in approaches],
    ]
    edges(plan, nearby)
    return plan, accepted


def building_index(keys, sheets):
    blocks, ids = [], []
    for key, fids in keys.items():
        x, z = np.array(list(map(int, key.split('_')))) * SPAN
        path = sheets / (key + '.js')
        if not path.exists():
            continue
        for uid, encoded, *_ in objects(path)['b']:
            if uid not in fids:
                continue
            ring = np.asarray(encoded).reshape(-1, 2) * 0.1 + [x, z]
            p = Polygon(ring)
            if p.area < 25 or not p.is_valid:
                continue
            blocks.append(p)
            ids.append(uid)
    return blocks, ids, STRtree(blocks)


def matches(path):
    keys = defaultdict(set)
    for key, fid, role, *_ in json.loads(path.read_bytes()):
        if role in ('school', 'college', 'library', 'university'):
            keys[key].add(fid)
    return keys


def publish(path, entries, hints, flights, aprons):
    """Store vector summaries only. Extra observation grids stay offline."""

    def compact(x):
        return json.dumps(x, separators=(',', ':'), allow_nan=False)

    lines = [
        '// Generated by scripts/auckland/school_grounds.py from OSM and LINZ.',
        '// [x,z,outwardX,outwardZ,openingWidth,thresholdNZVD] per building.',
        '// Only laser-supported open porticos have traversable entrance records.',
    ]
    for key, table in [('schoolEntries', entries), ('schoolDoorHints', hints)]:
        lines.append('export const ' + key + '={')
        for fid, rows in sorted(table.items()):
            lines.append('  ' + compact(str(fid)) + ':' + compact(rows) + ',')
        lines.append('}')
    lines.append('// OSM id, uphill axis, handrail, approaches. Each flight has')
    lines.append('// start, crest, low, high, left, right, count, optional cheek heights.')
    for key, rows in [('schoolFlights', flights), ('schoolAprons', aprons)]:
        if key == 'schoolAprons':
            lines.append('// Bounds in metres then even-odd rings relative to NW in 5 cm units.')
        lines.append('export const ' + key + '=[')
        lines.extend('  ' + compact(row) + ',' for row in sorted(rows))
        lines.append(']')
    path.write_text('\n'.join(lines) + '\n')


def main():
    from school_aprons import aprons, accepted_flights

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('city', type=Path)
    parser.add_argument('matches', type=Path, help='school and library footprint matches')
    parser.add_argument('output', type=Path)
    parser.add_argument('--sheets', type=Path, default=Path('Auckland-data/sheets'))
    parser.add_argument('--detail', type=Path, help='optional georeferenced local source RGB')
    parser.add_argument('--tiles', type=Path, help='text file with one local LAZ path per line')
    parser.add_argument('--outlines', type=Path, help='optional FID to reconciled survey outline JSON')
    cfg = parser.parse_args()
    detail = Detail(cfg.detail) if cfg.detail else None
    index = building_index(matches(cfg.matches), cfg.sheets)
    steps, lines, turf = features(cfg.city, index[2])
    points = match_nodes(entrance_points(cfg.city), *index)
    tiles = [] if cfg.tiles is None else [Path(p) for p in cfg.tiles.read_text().splitlines() if p.strip()]
    print(
        len(steps),
        'mapped steps,',
        len(lines),
        'concrete routes,',
        len(points),
        'door candidates',
        flush=True,
    )
    flights, openings, measured = scan_files(tiles, steps, points, detail, index)
    outlines = json.loads(cfg.outlines.read_bytes()) if cfg.outlines else None
    flights = accepted_flights(flights, cfg.sheets, openings, outlines)
    # If an old or overlapping footprint vetoed a walk, do not let its
    # arch void create a route into a solid wall.
    active = {}
    for fid, rows in openings.items():
        for row in rows:
            x, z, nx, nz, width, height = row
            for uid, a, b, q, r, rail, sequences in flights:
                u = (a - x) * nx + (b - z) * nz
                v = (x - a) * nz - (z - b) * nx
                if any(
                    abs(u - f[-1][1]) < 0.93
                    and f[-1][4] - 0.2 <= v <= f[-1][5] + 0.2
                    and abs(height - f[-1][3]) < 0.11
                    for f in sequences
                ):
                    active.setdefault(fid, []).append(row)
                    break
    hints = projected_hints(cfg.city, points, active, measured)
    masks = aprons(cfg.city, cfg.sheets, steps, lines, turf, detail)
    print(
        len(flights),
        'clear stair axes,',
        sum(map(len, active.values())),
        'openings,',
        sum(map(len, hints.values())),
        'door hints,',
        len(masks),
        'aprons',
    )
    publish(cfg.output, active, hints, flights, masks)


if __name__ == '__main__':
    main()
