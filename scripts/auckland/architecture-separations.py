"""Recover distinct buildings straddling a path in a merged outline.

Read the OSM snapshot alongside classified NZTM2000 flight tiles. Each
accepted building and cut edge must already exist in the map. Never
generate a doorway or choose a new route to get through a building.
"""

from argparse import ArgumentParser
from collections import defaultdict
from functools import lru_cache
from importlib import import_module
from itertools import combinations
from pathlib import Path
import gzip
import json
import math
import numpy as np
import shapely as sh
from shapely.ops import split
from scipy.spatial import cKDTree

recovery = import_module('architecture-replacements')
source = recovery.source


def observed_sites(ways, coverage):
    # The same institution can have two or more independently mapped
    # blocks on either side of a real public footway or staircase.
    schools = {'school', 'kindergarten', 'university', 'college', 'hospital', 'community_centre'}
    grounds, blocks = [], {}
    for line in gzip.open(ways, 'rb'):
        if b'"building":' not in line and b'"amenity":' not in line:
            continue
        way, pts, tags = json.loads(line)
        site = tags.get('amenity') in schools
        building = tags.get('building') in schools | {'sports_hall', 'public', 'civic'}
        if not (building or site) or len(pts) < 4 or pts[0] != pts[-1]:
            continue
        p = sh.Polygon([(round(x - 1756000, 2), round(5919600 - z, 2)) for x, z in pts])
        if not p.is_valid or not coverage.intersects(p):
            continue
        if site:
            grounds.append(p)
        if building and p.area > 170 and coverage.contains(p.buffer(1.8)):
            blocks[way] = p
    parcels = sh.STRtree(grounds)
    group = defaultdict(dict)
    for way, p in blocks.items():
        sites = parcels.query(p, predicate='within')
        if len(sites) == 1:
            group[sites[0]][way] = p
    for index, plans in group.items():
        if len(plans) >= 3:
            yield grounds[index], plans


@lru_cache(maxsize=8)
def footpaths(key):
    xz = np.asarray(key) * 1200
    for_page = []
    for road in source.records(key)['r']:
        if road[1] in (12, 14) and len(road[7]) >= 4:
            path = sh.LineString(np.asarray(road[7]).reshape(-1, 2) * 0.05 + xz)
            for_page.append((road[0], path))
    return for_page


def intersections(ground, plans, coverage):
    # Match a blocked through route and two separately observed buildings.
    # Keep the older main hall on the other side of the measured end wall.
    layer = list(recovery.archived(ground, sh.union_all(list(plans.values()))))
    ids = {r[0] for _, r, _ in layer}
    missed = {k: p for k, p in plans.items() if -k not in ids}
    for key, row, old in layer:
        if row[0] <= 0 or row[6] != 7 or any(row[10:]) or old.area < 600 or not coverage.contains(old):
            continue
        if not ground.contains(old.representative_point()):
            continue
        wings = {k: p for k, p in missed.items() if old.intersection(p).area >= 0.27 * p.area}
        for path_id, path in footpaths(key):
            segment = path.intersection(old)
            if segment.length < 3 or segment.geom_type != 'LineString':
                continue
            nearby = [(k, p) for k, p in wings.items() if 1.0 < segment.distance(p) < 8.0]
            for pair in combinations(nearby, 2):
                (_, a), (_, b) = pair
                if (
                    a.distance(b) < 3
                    or a.distance(b) > 16
                    or segment.distance(sh.LineString([a.centroid, b.centroid])) > 1
                ):
                    continue
                if old.intersection(a.union(b)).area > 0.46 * old.area:
                    continue
                fixed = [
                    p
                    for p in plans.values()
                    if p.intersection(old).area > 0.32 * old.area and not p.intersects(a.union(b))
                ]
                if fixed:
                    yield key, row, old, path_id, path, segment, pair, fixed, layer


def loaded(inputs, shapes):
    focus = sh.union_all(shapes).envelope.buffer(5)
    clouds = [recovery.load_cloud(path, focus) for path, extent in inputs if focus.intersects(extent)]
    return np.concatenate(clouds)


def supporting_roof(cloud, p, fraction=0.87):
    core = p.buffer(-0.44)
    q = recovery.within(cloud, core)
    return len(q) > 5 * core.area and (q[:, 3] == 6).mean() >= fraction


def clear_width(cloud, passage):
    # A missing roof on its own is insufficient. Confirm an unobstructed
    # strip, with positive ground hits along the full mapped segment.
    strip = passage.buffer(0.88)
    t = recovery.within(cloud, strip)
    ground = t[t[:, 3] == 2]
    if len(ground) < strip.area * 4 or np.any(t[:, 3] == 6) or len(ground) < len(t) * 0.8:
        return False
    axis = sh.line_interpolate_point(passage, np.arange(0, passage.length, 0.3))
    return np.max(cKDTree(ground[:, :2]).query(sh.get_coordinates(axis))[0]) < 0.7


def partition(key, old, neighbours, pair, path, cloud):
    # Extend an actual mapped return wall only when it cleanly separates
    # the two newly observed volumes from the retained shell.
    wings = sh.union_all([p for _, p in pair])
    options = []
    for keeper in neighbours:
        edges = list(keeper.exterior.coords)
        for first, last in zip(edges, edges[1:]):
            direction = np.subtract(last, first)
            width = np.linalg.norm(direction)
            if width < 3 or not old.intersects(sh.LineString([first, last])):
                continue
            direction *= (old.length + 1) / width
            parts = sh.get_parts(split(old, sh.LineString([first - direction, last + direction])))
            if len(parts) != 2:
                continue
            keep, drop = sorted(parts, key=lambda p: p.intersection(wings).area)
            if keep.area < 0.52 * old.area or keep.intersects(wings) or keep.distance(path) < 1:
                continue
            q = recovery.snap(keep, key)
            if q is None or not supporting_roof(cloud, q, 0.89):
                continue
            # Roof edges can project beyond the wall and over part of a
            # footway. Beyond those eaves the discarded links must be clear.
            free = (drop - wings.buffer(1.35)).buffer(-0.32)
            pts = recovery.within(cloud, free)
            if free.area < 25 or len(pts) < free.area * 4:
                continue
            if (pts[:, 3] == 2).mean() < 0.78 or (pts[:, 3] == 6).mean() > 0.037:
                continue
            options.append(q)
    if options:
        return max(options, key=lambda g: g.area)


def profile(cloud, shape, level=None):
    # The lower envelope can include a thin walkway canopy. Use the
    # upper deck for storey inference and leave stepped roof edges to
    # the survey renderer.
    if level is None:
        border = recovery.within(cloud, shape.buffer(1.3) - shape)
        ground = border[border[:, 3] == 2, 2]
        if len(ground) < shape.length * 2 or np.ptp(np.percentile(ground, [10, 90])) > 1.6:
            return
        level = round(np.median(ground) * 10)
    pts = recovery.within(cloud, shape.buffer(-0.39))
    y = pts[pts[:, 3] == 6, 2]
    if len(y) < shape.area * 4:
        return
    cap = y[np.abs(y - np.median(y)) < 2.24]
    if len(cap) < len(y) * 0.78:
        return
    eave, peak = [round(t * 10) - level for t in np.percentile(cap, [4, 98])]
    if not 25 <= eave <= 170:
        return
    form = 2 if peak - eave > 11 else 3 if peak - eave >= 5 else 0
    return [level, eave, peak, 7, max(1, round(eave / 38)), form]


def recover(case, inputs):
    key, row, old, path_id, path, segment, pair, fixed, rows = case
    union = sh.union_all([p for _, p in pair])
    conflict = [(q, r, p) for q, r, p in rows if r[0] != row[0] and p.intersection(union).area > 0.25]
    if len(conflict) != 1:
        return
    page, r, obsolete = conflict[0]
    if (
        page != key
        or r[0] <= 0
        or r[6] != row[6]
        or len(r) < 10
        or len(row) < 10
        or r[9] != row[9]
        or any(r[10:])
    ):
        return
    cloud = loaded(inputs, [old, union, obsolete])
    if not clear_width(cloud, segment):
        return
    keep = partition(key, old, fixed, pair, path, cloud)
    if keep is None:
        return

    # The stale crossing can project over a third, correctly mapped
    # building. Accept such a junction only with grade evidence everywhere
    # else and a distinct roof over that neighbouring outline.
    backed = [
        g
        for _, t, g in rows
        if -100_000_000_000 < t[0] < 0 and g.intersects(obsolete) and supporting_roof(cloud, g)
    ]
    if not recovery.removable(cloud, obsolete, union.union(sh.union_all(backed))):
        return
    primary, secondary = sorted(pair, key=lambda t: t[1].intersection(obsolete).area, reverse=True)
    if primary[1].intersection(obsolete).area < 0.12 * obsolete.area or secondary[1].intersects(
        obsolete
    ):
        return
    new = [recovery.snap(p, key) for _, p in (primary, secondary)]
    if any(
        p is None or p.distance(path) < 1.2 or p.intersects(keep) or not supporting_roof(cloud, p, 0.92)
        for p in new
    ):
        return
    for g in new:
        cx, cz = g.envelope.centroid.coords[0]
        if (math.floor(cx / 1200), math.floor(cz / 1200)) != key:
            return
        if any(g.intersection(p).area > 0.25 for q, t, p in rows if t[0] not in (row[0], r[0])):
            return
    main = profile(cloud, new[0], r[2])
    side = profile(cloud, new[1])
    if not main or not side:
        return

    def shape(p):
        return source.outline(p.exterior.coords, key)

    part = [-secondary[0], shape(new[1]), *side]
    return [
        [row[0], row[1], shape(keep), path_id, 'through path', None, [part]],
        [r[0], r[1], shape(new[0]), primary[0], 'replacement', main[1:]],
    ]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('flights', nargs='+', type=Path)
    parser.add_argument('--merge', type=Path)
    args = parser.parse_args()
    known = json.loads(args.merge.read_text()) if args.merge else {}
    occupied = {edit[0] for changes in known.values() for edit in changes}
    inputs = [(path, recovery.bounds(path)) for path in sorted(args.flights)]
    # Adjacent flight cuts can end a millimetre short of each other.
    cover = sh.union_all([b.buffer(0.005) for _, b in inputs]).buffer(-0.005)
    for ground, plans in observed_sites(args.cache / 'ways.gz', cover):
        for case in intersections(ground, plans, cover):
            edits = recover(case, inputs)
            if not edits or any(r[0] in occupied for r in edits):
                continue
            page = '%s_%s' % case[0]
            known.setdefault(page, []).extend(edits)
            occupied.update(r[0] for r in edits)
            print(page, case[3], [(e[0], e[4]) for e in edits])
    args.output.write_text(json.dumps(known, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
