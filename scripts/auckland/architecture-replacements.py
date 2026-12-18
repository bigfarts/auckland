"""Restore mapped replacement buildings supported by dense flight returns.

Only scan civic parcels where separate dated outlines obscure a newer
OSM building. Use NZTM2000 LAS/LAZ in NZVD2016. The archive and the
historical AKV2 files are read-only. Run this optional pass after the
other reconciliation scans and before architecture-registration.mjs.
"""

from argparse import ArgumentParser
from collections import defaultdict
from functools import lru_cache
from importlib import import_module
from pathlib import Path
import gzip
import json
import math
import laspy
import numpy as np
from scipy.spatial import cKDTree
import shapely as sh

source = import_module('architecture-reconcile')


def bounds(path):
    with laspy.open(path) as reader:
        west, south, _ = reader.header.mins
        east, north, _ = reader.header.maxs
        return sh.box(west - 1756000, 5919600 - north, east - 1756000, 5919600 - south)


def properties(ways, tiles):
    grounds = []
    roofs = []
    # Use the same city polygon extraction as the base map. Search
    # before the proximity filter used when merging LINZ and OSM.
    kinds = {'school', 'college', 'university', 'hospital', 'kindergarten', 'community_centre'}
    for line in gzip.open(ways, 'rb'):
        if b'"amenity":' not in line and b'"building":' not in line:
            continue
        fid, points, tags = json.loads(line)
        if len(points) < 4 or points[0] != points[-1]:
            continue
        institution = tags.get('amenity') in kinds
        if not institution and tags.get('building') not in kinds | {'civic', 'public', 'sports_hall'}:
            continue
        p = sh.Polygon([(round(x - 1756000, 2), round(5919600 - z, 2)) for x, z in points])
        if not p.is_valid:
            continue
        if institution:
            grounds.append(p)
        if not tags.get('building') or not 240 <= p.area < 6400:
            continue
        with np.errstate(invalid='ignore', divide='ignore'):
            if sh.oriented_envelope(p).area > p.area * 1.04:
                continue
        near = p.buffer(4)
        if len(tiles.query(near, predicate='within')):
            roofs.append((fid, p))

    tree = sh.STRtree(grounds)
    for fid, p in roofs:
        owners = tree.query(p, predicate='within')
        if len(owners) == 1 and p.area < grounds[owners[0]].area * 0.76:
            yield fid, p, grounds[owners[0]]


@lru_cache(maxsize=8)
def outlines(key):
    if not (source.data / 'sheets' / ('%s_%s.js' % key)).exists():
        return []
    result = []
    for row in source.records(key)['b']:
        if len(row[1]) >= 6:
            p = source.polygon(key, row)
            if p.is_valid:
                result.append((key, row, p))
    return result


def archived(ground, plan):
    site = ground.intersection(plan.buffer(85))
    x, z, u, v = site.buffer(60).bounds
    for i in range(math.floor(x / 1200), math.floor(u / 1200) + 1):
        for j in range(math.floor(z / 1200), math.floor(v / 1200) + 1):
            for key, row, p in outlines((i, j)):
                if p.intersects(site):
                    yield key, row, p


def candidates(ways, paths):
    files = sorted(paths)
    tiles = sh.STRtree([bounds(p) for p in files])
    for way, plan, ground in properties(ways, tiles):
        rows = list(archived(ground, plan))
        if any(r[0] == -way for _, r, p in rows):
            continue
        # A second footprint approximating a single intact roof is a
        # normal duplicate. Require clear turnover of distinct plans.
        overlap = {r[0]: p.intersection(plan).area for _, r, p in rows if p.intersects(plan)}
        if len(overlap) < 2 or max(overlap.values()) > 0.60 * plan.area:
            continue
        displaced = [
            (q, r, p)
            for q, r, p in rows
            if r[0] > 0
            and r[6] in (3, 4, 5, 6, 7, 8)
            and not any(r[10:])
            and p.area > 180
            and 0.05 * p.area < overlap.get(r[0], 0) < 0.60 * p.area
        ]
        if len(displaced) < 2:
            continue
        owner = max(displaced, key=lambda a: overlap[a[1][0]])
        if overlap[owner[1][0]] < 0.09 * plan.area:
            continue
        focus = sh.union_all([plan] + [p for _, _, p in displaced])
        coverage = tiles.query(focus.buffer(4), predicate='within')
        if len(coverage):
            yield files[int(min(coverage))], way, plan, ground, rows, owner


def edge_fit(u, v, lo, hi, left, max_gap=3.6):
    # A nearby wall or a lower connecting roof can bias a single bin. Estimate
    # each outer arris from one extremum per narrow cross section, then
    # solve a penalised one-dimensional change-point problem to retain
    # broad setbacks and discard narrow projections.
    bins = np.linspace(lo + 0.28, hi - 0.28, round((hi - lo - 0.56) * 2) + 1)
    idx = np.searchsorted(bins, v, side='right') - 1
    valid = (idx >= 0) & (idx < len(bins) - 1)
    n = len(bins) - 1
    sign = -1 if left else 1
    ends = np.full(n, -np.inf)
    np.maximum.at(ends, idx[valid], sign * u[valid])
    ends[~np.isfinite(ends)] = np.nan
    if n < 12 or np.isnan(ends).mean() > 0.06:
        return
    ends *= sign
    centres = (bins[:-1] + bins[1:]) / 2
    missing = np.isnan(ends)
    ends[missing] = np.interp(centres[missing], centres[~missing], ends[~missing])
    # Penalise each additional break by the equivalent of several m of
    # systematic wall error. Cap the contribution from a nearby wing.
    cuts = np.arange(-max_gap, max_gap + 0.01, 0.04)
    cost = np.minimum(1.18, np.abs(cuts - ends[:, None]))
    cumulative = np.vstack([np.zeros(len(cuts)), np.cumsum(cost, axis=0)])
    score = np.full(n + 1, np.inf)
    score[0] = 0
    link = [None] * (n + 1)
    for end in range(7, n + 1):
        local = cumulative[end] - cumulative[: end - 6]
        best = np.argmin(local, axis=1)
        candidate = score[: end - 6] + local[np.arange(len(local)), best]
        start = int(np.argmin(candidate))
        score[end] = candidate[start] + 5.2
        link[end] = (start, np.median(ends[start:end]))
    result = []
    end = n
    while end > 0:
        start, y = link[end]
        level = y + sign * 0.105
        if abs(level) > max_gap - 0.07:
            return
        result.append((round(float(level), 3), bins[start] if start else lo, bins[end] if end < n else hi))
        end = start
    return result[::-1]


def basis(p):
    # Choose a reproducible directed long axis for both opposing facades.
    with np.errstate(invalid='ignore', divide='ignore'):
        rect = np.asarray(sh.oriented_envelope(p).exterior.coords)
    if rect.shape != (5, 2) or not np.isfinite(rect).all():
        return
    sides = np.diff(rect, axis=0)
    av = sides[np.argmax(np.sum(sides * sides, axis=1))]
    av /= np.linalg.norm(av)
    if av[1] < 0 or (not av[1] and av[0] < 0):
        av *= -1
    rot = np.array([av[::-1] * [1, -1], av])
    lo, hi = np.min(rect @ rot.T, axis=0), np.max(rect @ rot.T, axis=0)
    w, l = hi - lo
    return lo @ rot, rot, w, l


def refined(p, cloud):
    if not p.is_valid or p.interiors or p.area < 240:
        return
    frame = basis(p)
    if frame is None:
        return
    base, rot, w, l = frame
    if w * l > p.area * 1.04 or min(w, l) < 7 or l > 250:
        return
    xy = cloud[:, :2]
    u, v = ((xy - base) @ rot.T).T
    top = cloud[:, 3] == 6
    core = top & (u > 0.65) & (u < w - 0.65) & (v > 0.65) & (v < l - 0.65)
    if np.sum(core) < p.area * 4:
        return
    low, high = np.percentile(cloud[core, 2], [7, 94])
    if high - low > 4.3:
        return
    valid = top & (cloud[:, 2] > low - 0.61) & (cloud[:, 2] < high + 0.63)
    # Work within the region shared by the two prior map sources.
    steps = []
    for a, b, span, length in [(u, v, w, l), (v, u, l, w)]:
        pair = []
        for left in (True, False):
            here = 0 if left else span
            select = valid & (np.abs(a - here) < 3.6)
            edge = edge_fit(a[select] - here, b[select], 0, length, left)
            if edge is None:
                return
            pair.append([(h + here, x, y) for h, x, y in edge])
        steps.extend(pair)

    # Meet orthogonal edges at a common corner. Both sides may step back.
    def points(side, lo, hi):
        return [(h, x) for h, a, b in side for x in (lo if a == 0 else a, hi if b == side[-1][2] else b)]

    west, east, north, south = steps
    top = points(north, west[0][0], east[0][0])
    right = points(east, north[-1][0], south[-1][0])
    bottom = points(south, west[-1][0], east[-1][0])
    left = points(west, north[0][0], south[0][0])
    ring = (
        [(x, y) for y, x in top[:-1]]
        + right[:-1]
        + [(x, y) for y, x in reversed(bottom[1:])]
        + list(reversed(left[1:]))
    )
    plan = sh.Polygon(np.array(ring) @ rot + base)
    if not plan.is_valid or p.intersection(plan).area < p.area * 0.857:
        return
    return plan


def load_cloud(path, focus):
    x, z, u, v = focus.bounds
    chunks = []
    with laspy.open(path) as reader:
        for r in reader.chunk_iterator(500000):
            east = np.asarray(r.x) - 1756000
            south = 5919600 - np.asarray(r.y)
            use = (east > x) & (east < u) & (south > z) & (south < v)
            chunks.append(
                np.column_stack(
                    (east[use], south[use], np.asarray(r.z)[use], np.asarray(r.classification)[use])
                ).astype('f')
            )
    return np.concatenate(chunks) if chunks else np.empty((0, 4))


def within(cloud, plan):
    return cloud[sh.contains_xy(plan, cloud[:, 0], cloud[:, 1])]


def heights(cloud, p, base):
    # Reject grade returns and parapet outliers. The archived grade
    # remains unchanged, even on a steeply graded frontage.
    hits = within(cloud, p.buffer(-0.25))
    y = hits[hits[:, 3] == 6, 2]
    if len(y) < p.area * 4 or len(y) < len(hits) * 0.83:
        return
    med = np.median(y)
    deck = y[(y > med - 3.45) & (y < med + 3.45)]
    if len(deck) < len(y) * 0.84:
        return
    lo, hi = np.percentile(deck, [1, 99])
    if not 2.5 < lo - base * 0.1 < 32:
        return
    eave, peak = round(lo * 10) - base, round(hi * 10) - base
    style = 2
    if peak - eave < 10:
        eave = peak = round(med * 10) - base
        style = 0
    return [eave, peak, max(1, round(eave / 38)), style]


def snap(p, key):
    if p.is_empty or p.geom_type != 'Polygon' or p.interiors or not p.is_valid:
        return
    q = source.polygon(key, [0, source.outline(p.exterior.coords, key)])
    if q.is_valid and q.minimum_clearance > 0.35:
        return q if q.exterior.is_ccw else sh.reverse(q)


def absent(cloud, p):
    # Eliminate a zero-colour fallback only on continuous bare ground,
    # including along its former walls. The flight needs actual terrain
    # returns in every region, rather than just missing roof returns.
    q = p.buffer(-0.3)
    if q.area < 6:
        return False
    all_hits = within(cloud, q)
    floor = all_hits[all_hits[:, 3] == 2]
    if len(floor) < max(q.area * 5, len(all_hits) * 0.81) or np.any(all_hits[:, 3] == 6):
        return False
    x, z, u, v = p.bounds
    grid = np.mgrid[x:u:0.9, z:v:0.9].reshape(2, -1).T
    grid = grid[sh.contains_xy(q, *grid.T)]
    if not len(grid) or np.max(cKDTree(floor[:, :2]).query(grid)[0]) > 1.33:
        return False
    coords = np.column_stack((floor[:, :2] - [x, z], np.ones(len(floor))))
    plane = np.linalg.lstsq(coords, floor[:, 2], rcond=None)[0]
    return np.percentile(np.abs(coords @ plane - floor[:, 2]), 98) < 0.38


def removable(cloud, p, covered):
    # A few awnings or returns against a facade cannot prove the
    # continued presence of a large former wing. Check the exposed
    # residue for both real ground and unexplained built coverage.
    remnant = p - covered
    if remnant.area < 0.012 * p.area:
        return True
    q = remnant.buffer(-0.67)
    if q.area < 5:
        return remnant.area < 0.16 * p.area
    t = within(cloud, q)
    floor = t[t[:, 3] == 2]
    bld = t[t[:, 3] == 6]
    if len(floor) < max(q.area * 4, 0.62 * len(t)):
        return False
    if not len(bld):
        return True
    nearby = cKDTree(floor[:, :2]).query(bld[:, :2])[1]
    above = bld[:, 2] - floor[nearby, 2] > 1.65
    return above.sum() <= 0.022 * len(floor)


def connector(key, r, p, measured, active, cloud):
    # A separate lower volume between a pair of roofs may be the
    # only surviving part of a smaller overlapping archive footprint.
    residue = p - active
    if residue.area < 12 or residue.area > 0.68 * p.area:
        return
    core = within(cloud, residue.buffer(-0.34))
    points = core[core[:, 3] == 6]
    if len(points) < max(residue.area * 3, len(core) * 0.91):
        return
    height = np.median(points[:, 2])
    if not 2.55 < height - 0.1 * r[2] < 6:
        return
    around = within(cloud, p.buffer(4) - active)
    low = around[(around[:, 3] == 6) & (np.abs(around[:, 2] - height) < 0.71)]
    if len(low) < len(points):
        return
    tree = cKDTree(low[:, :2])
    dense = low[tree.query_ball_point(low[:, :2], 0.59, return_length=True) >= 4]
    hull = sh.MultiPoint(dense[:, :2]).convex_hull
    if hull.area < 12 or len(dense) < hull.area * 4.8:
        return
    shape = hull.simplify(0.28).buffer(0.34, join_style='mitre') - active.buffer(0.095)
    q = snap(shape.simplify(0.36), key)
    if q is None or q.intersects(active) or q.distance(measured) > 0.42 or q.area > p.area:
        return
    return q


def submit(path, way, plan, ground, rows, owner):
    bounds0 = bounds(path).buffer(-1.5)
    cloud = load_cloud(path, ground.buffer(5).intersection(bounds0))
    key, row, old = owner
    # Protect intact new mapped footprints. Their walls can touch the
    # replacement but returns must never be borrowed from the next roof.
    fixed = []
    protected = set()
    for _, r, p in rows:
        if -100_000_000_000 < r[0] < 0 and bounds0.contains(p) and p.area > 80:
            t = within(cloud, p.buffer(-0.34))
            if len(t) > p.area * 4 and np.mean(t[:, 3] == 6) > 0.84:
                fixed.append(p)
                protected.add(r[0])
    cover = sh.union_all(fixed)
    active = cloud[~sh.contains_xy(cover.buffer(0.37), *cloud[:, :2].T)]
    remeasured = refined(plan, active)
    if remeasured is None:
        return
    fitted = snap(remeasured, key)
    if fitted is None or fitted.intersects(cover) or fitted.area > 1.235 * plan.area:
        return

    # Ensure registration stays on the same page. Small corners may
    # cross a boundary, but the centre must still own the same sheet.
    cx, cz = fitted.envelope.centroid.coords[0]
    if (math.floor(cx / 1200), math.floor(cz / 1200)) != key:
        return
    if fitted.intersection(ground).area < fitted.area * 0.99:
        return

    def support(p):
        t = within(active, p)
        return int(((t[:, 3] == 6) & (t[:, 2] > row[2] * 0.1 + 2.4)).sum())

    if support(fitted) < 0.985 * support(plan):
        return
    extent = cover.union(fitted)
    if not removable(cloud, old, extent):
        return
    profile = heights(active, fitted, row[2])
    if not profile:
        return
    changes = []

    def change(q, r, reason, revised=None, levels=None):
        edits = [r[0], r[1], None, way, reason]
        if revised is not None:
            wall, ridge, count, kind = levels
            edits[2] = source.outline(revised.exterior.coords, q)
            edits.append([wall, ridge, row[6], count, kind])
        changes.append(('%s_%s' % q, edits))

    change(key, row, 'replacement', fitted, profile)
    title = row[9] if len(row) > 9 else ''
    for q, r, p in rows:
        if row[0] == r[0] or r[0] in protected:
            continue
        overlap = p.intersection(fitted).area
        if (
            not bounds0.contains(p)
            or any(r[10:])
            or not ground.contains(p.representative_point())
            or r[6] in (11, 12, 13)
        ):
            if overlap > 1:
                return
            continue
        same = title and len(r) > 9 and title == r[9]
        inferred = r[0] < -100_000_000_000
        if not same and not inferred:
            if overlap > 1:
                return
            continue
        if r[5] == 0 and 10 < p.area < 1800 and absent(cloud, p):
            change(q, r, 'ground')
        elif overlap < 1:
            if p.difference(cover).area < 0.01 * p.area:
                change(q, r, 'enclosed')
        elif removable(cloud, p, extent):
            if inferred and p.intersection(fitted).area < 0.78 * p.area:
                return
            change(q, r, 'superseded')
        elif same and p.intersection(cover).area > 4:
            link = connector(q, r, p, fitted, extent, cloud)
            levels = heights(cloud, link, r[2]) if link is not None else None
            if not levels:
                return
            change(q, r, 'link', link, levels)
        else:
            return
    # A link can expand to the full measured connector only when there
    # is room. Check every retained and refitted footprint after snapping.
    revised = {r[0]: r for _, r in changes}
    retained = [p for q, r, p in rows if r[0] not in revised]
    for q, r, _ in rows:
        edit = revised.get(r[0])
        if edit is None or edit[2] is None:
            continue
        after = source.polygon(q, [edit[0], edit[2]])
        if any(after.intersection(g).area > 0.25 for g in retained):
            return
        retained.append(after)
    return changes


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='City cache containing ways.gz')
    parser.add_argument('out', type=Path)
    parser.add_argument('clouds', nargs='+', type=Path)
    parser.add_argument('--merge', type=Path, help='Prior combined.json')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    merged = json.loads(args.merge.read_text()) if args.merge else {}
    prior = {r[0] for entries in merged.values() for r in entries}
    added = defaultdict(list)
    for proposal in candidates(args.cache / 'ways.gz', args.clouds):
        path, way, *_ = proposal
        edits = submit(*proposal)
        if not edits:
            continue
        if any(r[0] in prior for _, r in edits):
            print('Skipped overlap with a prior correction', way)
            continue
        for sheet, r in edits:
            added[sheet].append(r)
            merged.setdefault(sheet, []).append(r)
            prior.add(r[0])
        print(path.name, way, [(r[0], r[4]) for _, r in edits])
    for name, value in [('replacement-edits', added), ('combined', merged)]:
        (args.out / (name + '.json')).write_text(json.dumps(value, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
