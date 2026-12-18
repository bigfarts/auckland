"""Reconcile coincident archived outlines using 2024 surface returns.

Run from the project root:
 python scripts/auckland/architecture-reconcile.py CACHE WORK
 node scripts/auckland/architecture-registration.mjs --changes=WORK/reconcile.json ...

The two outline sources meet in the archived 1.2 km sheets. A partial
intersection is a candidate, never sufficient evidence for a removal.
"""

from pathlib import Path
from collections import defaultdict, Counter
from argparse import ArgumentParser
import base64
import gzip
import json
import math
import struct
import cv2
import numpy as np
import shapely as sh
from sample import gather

data = Path('Auckland-data')
cv2.setNumThreads(1)


def records(key):
    i, j = key
    r = (data / 'sheets' / f'{i}_{j}.js').read_bytes()
    d = gzip.decompress(base64.b64decode(r.split(b'"')[3]))
    n = struct.unpack_from('<I', d, 16)[0]
    return json.loads(d[-n:])


def polygon(key, row):
    def ring(p):
        return np.asarray(p, dtype=float).reshape(-1, 2) * 0.1 + np.asarray(key) * 1200

    return sh.Polygon(ring(row[1]), [ring(h) for h in (row[11] if len(row) >= 12 else [])])


def eligible(row):
    if row[0] < -100_000_000_000 or len(row[1]) < 6 or row[6] in (11, 12, 13):
        return False
    line = row[1]
    return min(max(line[0::2]) - min(line[0::2]), max(line[1::2]) - min(line[1::2])) >= 28


def compare(old, new, pairs):
    if not old or not new:
        return
    tree = sh.STRtree([p for _, _, p in old])
    for q, b, p in new:
        if p.area < 46 or p.area > 11000 or not p.is_valid:
            continue
        for k in tree.query(p):
            t, a, u = old[k]
            if u.area <= 33 or len(u.exterior.coords) >= 280 or not u.is_valid:
                continue
            cover = p.intersection(u)
            if cover.area < 8 or cover.area / min(p.area, u.area) < 0.051:
                continue
            pairs[(a[0], b[0])] = [t, a, q, b, [round(v, 2) for v in (u.area, p.area, cover.area)]]


def street_candidates(key, rows):
    """Rectangles originally inferred entirely from a raised return.

    A canopy over a public walking route is often classified as a small
    multi-storey house. Only consider the inferred rectangles; a surveyed
    building in a green roof or tree shadow remains untouched.
    """
    homes = [
        r
        for r in rows['b']
        if r[0] < -100_000_000_000
        and len(r[1]) == 8
        and r[6] == 1
        and r[7] >= 2
        and 84 <= r[4] < 194
        and not any(r[9:])
    ]
    if not homes:
        return
    roads = [
        (sh.LineString(np.array(r[7]).reshape(-1, 2) * 0.05), r[2] / 200)
        for r in rows['r']
        if 3 <= r[1] <= 8 and len(r[7]) >= 4 and 425 <= r[2] <= 1900
    ]
    if not roads:
        return
    tree = sh.STRtree([r for r, _ in roads])
    for row in homes:
        p = polygon((0, 0), row)
        if not 38 <= p.area <= 109 or p.bounds[0] < 1 or p.bounds[1] < 1:
            continue
        for k in tree.query(p, predicate='dwithin', distance=12.1):
            road, half = roads[k]
            if p.distance(road) - half <= 2.5:
                yield [key, row]
                break


def scan():
    sheets = sorted(tuple(map(int, p.stem.split('_'))) for p in (data / 'sheets').glob('*.js'))
    # Record every intersected sheet, including a neighbour visited earlier
    # than its owner. Re-read only the seam pages at the end of the scan.
    peers, pairs, crowns = defaultdict(list), {}, []
    for key in sheets:
        rows = records(key)
        crowns.extend(street_candidates(key, rows))
        groups = [[], []]
        for row in rows['b']:
            if not eligible(row):
                continue
            p = polygon(key, row)
            record = (key, row, p)
            groups[row[0] < 0].append(record)
            xmin, zmin, xmax, zmax = p.bounds
            for i in range(math.floor(xmin / 1200), math.floor(xmax / 1200) + 1):
                for j in range(math.floor(zmin / 1200), math.floor(zmax / 1200) + 1):
                    if (i, j) != key:
                        peers[(i, j)].append(record)
        compare(*groups, pairs)
    for key in sorted(set(peers).intersection(sheets)):
        incoming = peers[key]
        extents = sh.STRtree([p for _, _, p in incoming])
        groups = [[], []]
        for record in incoming:
            groups[record[1][0] < 0].append(record)
        xmin, zmin, xmax, zmax = sh.total_bounds([p for _, _, p in incoming])
        i, j = key
        for row in records(key)['b']:
            if not eligible(row):
                continue
            xy = row[1]
            if max(xy[::2]) < (xmin - 1200 * i) * 10 or min(xy[::2]) > (xmax - 1200 * i) * 10:
                continue
            if max(xy[1::2]) < (zmin - 1200 * j) * 10 or min(xy[1::2]) > (zmax - 1200 * j) * 10:
                continue
            p = polygon(key, row)
            if len(extents.query(p)):
                groups[row[0] < 0].append((key, row, p))
        compare(*groups, pairs)
    return {'pairs': list(pairs.values()), 'crowns': crowns}


def outline(points, key):
    return np.rint((np.array(points)[:-1] - np.array(key) * 1200) * 10).astype(int).reshape(-1).tolist()


class Survey:
    def __init__(self, key):
        self.key = key
        self.x, self.z = np.array(key) * 1200
        dem, self.surface, self.colour = gather(cache, tuple(key))
        self.top = self.surface + cv2.resize(dem, self.surface.shape[::-1])
        self.aerial = None

    def sample(self, shape, shrink=0.0):
        if shrink:
            shape = shape.buffer(-shrink, join_style='mitre')
        if shape.is_empty:
            return np.empty((0, 7))
        x, z = self.x, self.z
        i, j, u, v = shape.bounds
        if i < x - 80 or j < z - 80 or u > x + 1280 or v > z + 1280:
            return np.empty((0, 7))
        X, Z = np.meshgrid(
            np.arange(math.floor(i), math.ceil(u)) + 0.5, np.arange(math.floor(j), math.ceil(v)) + 0.5
        )
        valid = sh.contains_xy(shape, X, Z)
        X, Z = X[valid], Z[valid]
        col = (X - x + 80).astype(int)
        row = (Z - z + 80).astype(int)
        if self.aerial is None:
            page = data / 'detail' / ('%s_%s.js' % tuple(self.key))
            self.aerial = False
            if page.exists():
                raw = base64.b64decode(page.read_bytes().split(b'"')[3])
                a = cv2.imdecode(np.frombuffer(raw, 'uint8'), 1)
                if a is not None and a.shape == (2002, 2002, 3):
                    self.aerial = a[:, :, ::-1]
        if self.aerial is not False and x < i and z < j and u < x + 1200 and v < z + 1200:
            rgb = self.aerial[1 + ((Z - z) / 0.6).astype(int), 1 + ((X - x) / 0.6).astype(int)]
        else:
            rgb = self.colour[row // 2, col // 2]
        return np.column_stack((X, Z, self.surface[row, col], self.top[row, col], rgb))


def foliage(p):
    r, g, b = p[:, 4:].T + 1
    return (g > r * 1.035) & (g > b * 1.09) & (g - b > 7)


def colour(m):
    return np.median(m[:, 4:], axis=0)


def evidence(a, b, s):
    """Both the mapped addition and the disputed pixels must show one
    continuous roof, distinguishable from the neighbouring old building."""
    m = s.sample(a - b, 0.4)
    p = s.sample(b - a, 0.4)
    q = s.sample(a & b, 0.3)
    if len(m) < 23 or len(p) < 30 or len(q) < 10:
        return

    def roof(m):
        return (m[:, 2] > 2.15) & ~foliage(m)

    x, y, z = roof(m), roof(p), roof(q)
    if y.mean() < 0.834 or z.mean() < 0.83:
        return
    old, new, contact = m[x], p[y], q[z]
    middle = np.median(contact[:, 3])
    dh = abs(middle - np.median(new[:, 3]))
    newRGB = float(np.linalg.norm(colour(contact) - colour(new)))
    if dh > 0.88 or newRGB > 31:
        return
    if min(np.mean(abs(p[:, 3] - middle) < 1.61), np.mean(abs(q[:, 3] - middle) < 1.61)) < 0.773:
        return
    # A dated structure may be gone entirely. Require both a clear
    # interior and evidence that no separate, roofed part survives.
    if (m[:, 2] < 1.6).mean() >= 0.759:
        core = s.sample(a - b.buffer(1.5), 0.81)
        if (
            len(core) >= 24
            and (core[:, 2] < 1.6).mean() >= 0.89
            and (core[:, 2] > 2.17).sum() <= min(8, 0.1 * len(core))
        ):
            return True, [
                round(float(v), 3) for v in (y.mean(), z.mean(), (core[:, 2] < 1.6).mean(), dh, newRGB)
            ]
    if np.sum(x) < 18:
        return
    da = abs(middle - np.median(old[:, 3]))
    oldRGB = float(np.linalg.norm(colour(contact) - colour(old)))
    if da < dh + 1 and oldRGB < newRGB + 29:
        return
    if da / 1.1 + oldRGB / 34 <= dh / 1.1 + newRGB / 34 + 0.65:
        return
    return False, [round(float(w), 3) for w in (y.mean(), z.mean(), da, dh, oldRGB, newRGB)]


def spurs(a):
    """Try only real return corners as a cut line. Bridging across an
    arbitrary interior would create a wall that neither source measured."""
    pts = list(a.exterior.coords)[:-1]

    def reflex(k):
        p, q, r = pts[k - 1], pts[k], pts[(k + 1) % len(pts)]
        area = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])
        return area < -0.04 if a.exterior.is_ccw else area > 0.04

    roots = [k for k in range(len(pts)) if reflex(k)]
    for i in roots:
        for j in roots:
            length = (j - i) % len(pts)
            if not 3 <= length <= min(len(pts) - 3, 12):
                continue
            part = (pts + pts)[i : i + length + 1]
            if not 2.5 <= math.dist(part[0], part[-1]) <= 26:
                continue
            p = sh.Polygon(part)
            if not p.is_valid or not 15 <= p.area <= 0.418 * a.area or not a.covers(p):
                continue
            if p.area < 0.68 * p.oriented_envelope.area:
                continue
            yield p


def alter(a, b, s, key):
    """Retire an unsupported projection all the way back to the measured
    re-entrant corners. If that evidence is missing, preserve the remaining
    wall and only remove the overlap itself, with 11 cm quantisation room."""
    candidates = []
    contact = a.intersection(b)
    for p in spurs(a):
        overlap = p.intersection(b).area
        if overlap < max(0.966 * contact.area, 0.674 * p.area):
            continue
        r = p - b
        if r.area > 0.039 * a.area:
            continue
        if r.area > 5:
            m = s.sample(r)
            if len(m) < 5:
                continue
            low = m[:, 2] < 1.6
            if low.mean() < 0.206 or (low | foliage(m)).mean() < 0.34:
                continue
        candidates.append(p)
    if candidates:
        changed = a - min(candidates, key=lambda p: p.area)
        if changed.geom_type != 'Polygon' or changed.interiors:
            return
        # Look for other, fully open spurs on the *same* replaced block.
        # The top of the dated return must now be below head height.
        for _ in range(3):
            best, score = None, 0
            for p in spurs(changed):
                m = s.sample(p, 0.31)
                if len(m) < 14 or (m[:, 2] < 1.6).mean() < 0.843:
                    continue
                gain = np.where(m[:, 2] < 1.6, 1, -4).sum()
                if gain > score:
                    best, score = p, gain
            if best is None:
                break
            changed = changed - best
            if changed.geom_type != 'Polygon' or changed.interiors:
                return
    else:
        changed = (a - b.buffer(0.11, join_style='mitre')).simplify(0.10, preserve_topology=True)
    if changed.geom_type != 'Polygon' or changed.is_empty or changed.interiors:
        return
    if changed.exterior.is_ccw != a.exterior.is_ccw:
        changed = sh.reverse(changed)
    points = outline(changed.exterior.coords, key)
    # Preserve the original corner index where possible. Keep rooftop
    # features tied to the source vertex order, including over sheet seams.
    anchor = outline(a.exterior.coords, key)
    pairs = list(zip(points[::2], points[1::2]))
    k = next((pairs.index(v) for v in zip(anchor[::2], anchor[1::2]) if v in pairs), 0)
    points = points[2 * k :] + points[: 2 * k]
    result = polygon(key, [0, points])
    if not result.is_valid or result.area < 0.514 * a.area:
        return
    if result.intersection(b).area > 0.018 or (result - a).area > 0.54:
        return
    if result.minimum_clearance < min(0.37, a.minimum_clearance - 0.002):
        return
    if (a - result).area - contact.area > max(0.124 * a.area, 0.83 * contact.area):
        return
    return points


def inferred(s, row):
    p = polygon(s.key, row)
    m = s.sample(p)
    if len(m) < 35 or foliage(m).mean() < 0.744 or s.aerial is False:
        return
    if np.percentile(m[:, 2], 20) < 5.1 or np.median(m[:, 2]) < 7.35:
        return
    spread = np.ptp(np.percentile(m[:, 3], [5, 95]))
    if spread < 1.45:
        return
    if colour(m)[1] < 42 or abs(colour(m)[1] - colour(m)[0]) < 8:
        return
    # The candidate canopy must continue into the immediate surroundings,
    # not end abruptly like eaves or a parapet.
    rim = s.sample(p.buffer(1.55, join_style='mitre') - p)
    if len(rim) < 20:
        return
    continuation = foliage(rim) & (rim[:, 2] > np.median(m[:, 2]) * 0.57)
    if continuation.mean() < 0.304:
        return
    return [
        round(float(v), 3) for v in (foliage(m).mean(), np.median(m[:, 2]), spread, continuation.mean())
    ]


def reconcile(groups):
    tasks = defaultdict(list)
    seen = Counter(a[0] for t, a, q, b, areas in groups['pairs'])
    for t, a, q, b, areas in groups['pairs']:
        if seen[a[0]] > 1 or any(a[10:]) or any(b[10:]) or areas[2] < 13 or areas[2] > 0.445 * areas[0]:
            continue
        tasks[tuple(t)].append((a, q, b, areas))
    for key, r in groups['crowns']:
        tasks[tuple(key)].append((r, None, None, None))
    print(
        'checking',
        sum(len(v) for v in tasks.values()),
        'candidates on',
        len(tasks),
        'sheets',
        flush=True,
    )
    result = defaultdict(list)
    for key in sorted(tasks):
        s = Survey(key)
        for row, other, obj, areas in tasks[key]:
            if not obj:
                score = inferred(s, row)
                if score:
                    result['%s_%s' % key].append([row[0], row[1], None, None, score])
                continue
            a, b = polygon(key, row), polygon(other, obj)
            score = evidence(a, b, s)
            if not score:
                continue
            vacant, score = score
            if vacant:
                result['%s_%s' % key].append([row[0], row[1], None, obj[0], score])
                continue
            next_ring = alter(a, b, s, key)
            if next_ring:
                # A trim must not leave an unmeasured remnant standing
                # over open paving, a garden or a much taller building.
                remnant = s.sample(polygon(key, [0, next_ring]), 0.31)
                if len(remnant) < 18:
                    continue
                live = (remnant[:, 2] > 2.04) & ~foliage(remnant)
                if live.mean() < 0.707:
                    continue
                heights = remnant[live, 3] - row[2] * 0.1
                if np.median(heights) > row[4] * 0.1 + 1.8:
                    continue
                score.append(round(float(live.mean()), 3))
                result['%s_%s' % key].append([row[0], row[1], next_ring, obj[0], score])
    return result


def main():
    parser = ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('work', type=Path)
    parser.add_argument('--reuse-scan', action='store_true')
    args = parser.parse_args()
    global cache
    cache = args.cache
    work = args.work
    work.mkdir(parents=True, exist_ok=True)
    ledger = work / 'candidates.json'
    if args.reuse_scan:
        groups = json.loads(ledger.read_text())
    else:
        groups = scan()
        ledger.write_text(json.dumps(groups, separators=(',', ':')))
    result = reconcile(groups)
    print(
        'retired inferred shapes',
        sum(1 for page in result.values() for r in page if not r[2] and r[0] < 0),
    )
    print('vacated lots', sum(1 for page in result.values() for r in page if not r[2] and r[0] > 0))
    print('refitted outlines', sum(1 for page in result.values() for r in page if r[2]))
    (work / 'reconcile.json').write_text(json.dumps(result, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
