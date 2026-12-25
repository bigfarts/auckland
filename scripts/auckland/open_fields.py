"""Replay the review of unchanged, freestanding LINZ plans on open ground.

Run from the project root with the preceding active-plan inventory.
Results of --candidates require visual review. No brightness or height
test here classifies a building as removed.
"""
from argparse import ArgumentParser
from collections import defaultdict
import gzip
from hashlib import sha256
import json
import math
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely as sh
from shapely.ops import nearest_points

from open_ground import signature
from open_paving import iso, sheet
from replacement_sites import photo, tiles

OBSERVATIONS = Path(__file__).with_name('open-fields.json')


def xy(key, path, scale=.1):
    return np.asarray(path).reshape(-1, 2) * scale + np.asarray(key.split('_'), int) * 1200


def context(key, page, p, venues=False):
    # A route has to continue out both sides. A terminal driveway or
    # building approach is not evidence of a clear through route.
    paths = []
    for q in page['r']:
        if q[4] & 14 or len(q[7]) < 4 or q[1] not in (*range(1, 14), 21):
            continue
        line = sh.LineString(xy(key, q[7], .05))
        if not p.intersects(line):
            continue
        if min(p.distance(sh.Point(line.coords[j])) for j in (0, -1)) <= 1.33:
            continue
        depth = p.buffer(-.50).intersection(line).length
        if depth > 2:
            paths.append((depth, q[0], signature([q[1], q[2], q[4], len(q[7]), *q[7]])))
    if paths:
        return [*max(paths)[1:], 0]
    pads = []
    for q in page['a']:
        if len(q) != 3 or q[0] not in (3, 4, 7) or len(q[2]) < 6:
            continue
        area = sh.Polygon(xy(key, q[2]))
        if area.is_valid and area.contains(p.centroid):
            overlap = area.intersection(p).area / p.area
            if overlap > (.75 if venues else .85):
                pads.append((overlap, signature([q[0], len(q[2]), *q[2]]), q[0]))
    if pads:
        return [0, *max(pads)[1:]]


def kerb(key, page, p):
    # The through centreline may only clip the corner of an obsolete
    # footprint on the planting strip between a cycleway and a road.
    roads, paths = [], []
    for q in page['r']:
        if q[4] & 14 or len(q[7]) < 4 or q[1] not in (4, 5, 6, 11):
            continue
        line = sh.LineString(xy(key, q[7], .05))
        if q[1] == 11:
            if 1.4 < line.distance(p) < 3 and line.intersection(p.buffer(4)).length > 9:
                paths.append(line)
        elif line.intersection(p).length >= 4 and not line.intersects(p.buffer(-.5)):
            half = q[2] * .005
            if p.intersection(line.buffer(half)).area > p.area * .20:
                roads.append((q, line))
    if len(roads) == len(paths) == 1:
        q, line = roads[0]
        digest = signature([q[1], q[2], q[4], len(q[7]), *q[7]])
        return [q[0], digest, 0], line.buffer(q[2]*.005)


def adjacent_pages(p, margin):
    x, z, u, v = p.bounds
    for i in range(math.floor((x-margin)/1200), math.floor((u+margin)/1200)+1):
        for j in range(math.floor((z-margin)/1200), math.floor((v+margin)/1200)+1):
            yield f'{i}_{j}'


def venue_aerial(p):
    # A former pitch-side plan crosses a page seam. Read both pages
    # instead of treating a clipped chip as a complete photograph.
    digest = sha256()
    i, j, k, l = p.bounds
    for key in adjacent_pages(p, 0):
        image = photo(key)
        if image is None:
            return
        x, z = np.asarray(key.split('_'), int)*1200
        a, b = max(1, math.floor((i-x)/.6)), max(1, math.floor((j-z)/.6))
        c, d = min(2001, math.ceil((k-x)/.6)+2), min(2001, math.ceil((l-z)/.6)+2)
        if a >= c or b >= d or image[b:d, a:c].max(axis=2).min() < 8:
            return
        digest.update(Path('Auckland-data/detail', key+'.js').read_bytes())
    return digest.hexdigest()


def candidates(folder, observations, clusters=False, commons=False, venues=False):
    active = defaultdict(list)
    for key, r, a, m in json.loads((folder / 'empty.json').read_bytes()):
        if observations is not None and r[0] not in observations:
            continue
        if r[0] <= 0 or r[2] not in ((1, 3, 9) if venues else (1, 9)) or r[6] or r[7] or r[9]:
            continue
        if not m or m[2:4] != [1014, 2017] or m[4] > 2024 or m[-2] > 8 or m[-1] < 9690:
            continue
        if a[2] == a[3] and a[3] >= 15:
            if venues:
                # Reproduce the residual screen against the archive base.
                # A low median can suggest a review, never establish removal.
                if a[15] - r[3] * 10 < 50 and a[4] < .22 * a[3]:
                    active[key].append((r, a[4]))
            elif not a[4] or commons and a[4] <= .04 * a[3]:
                active[key].append((r, a[4]))
    for key, rows in active.items():
        page = sheet(key)
        buildings = {q[0]: q for q in page['b']}
        origin = np.asarray(key.split('_'), int) * 1200
        addresses = sh.STRtree([sh.Point(origin + d[:2]) for d in page.get('d', [])])
        for r, raised in rows:
            q = buildings.get(r[0])
            if not q:
                continue
            if q[3:] not in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1]):
                if not venues or q[3:] != [32, 50, 0, 3, 1, 1]:
                    continue
            if q[6] != r[2] or signature([q[2], len(q[1]), *q[1]]) != r[1]:
                continue
            p = sh.Polygon(xy(key, r[8]))
            if not p.is_valid or not p.equals(sh.Polygon(xy(key, q[1]))):
                continue
            x, z = origin
            if not sh.box(x+3, z+3, x+1197, z+1197).covers(p):
                if not venues or not sh.box(x-3, z-3, x+1203, z+1203).covers(p):
                    continue
                if any(p.distance(sh.Point(xy(adj, d[:2], 1)[0])) <= 1.25
                       for adj in adjacent_pages(p, 1.25) if adj != key for d in sheet(adj).get('d', [])):
                    continue
            if not clusters and not commons and len(addresses.query(p, predicate='dwithin', distance=1.25)):
                continue
            if raised and not venues:
                edge = kerb(key, page, p)
                if not edge:
                    continue
                use = edge[0]
            else:
                use = context(key, page, p, venues)
            if use and (not clusters or use[2] in (3, 4)):
                yield [key, *r[:3], *use[:2]], p, use[2]


def check_neighbours(plans, sites, clusters=False, connected=False):
    # Check adjoining pages too. A centroid or address alone cannot rule out
    # another building extending into a former footprint.
    index = sh.STRtree([p.buffer(1.25) for row, p, area in sites])
    occupied = set()
    by_key = {row[0]: [] for row, p, area in sites}
    expected = {row[1]: row for row, p, area in sites}
    # The connected survey can include the kerb, path and grass in
    # the same row. Every member still has to pass all other checks.
    group = 0 if connected else 5
    cohort = {row[1]: row[group] for row, p, area in sites} if clusters else {}
    for key, rows in map(json.loads, plans.open()):
        if not rows:
            continue
        if key in by_key:
            by_key[key] = rows
        x, z = np.asarray(key.split('_'), int) * 1200
        bounds = []
        for q in rows:
            if q[0] in expected:
                old = expected.pop(q[0])
                assert old[:4] == [key, *q[:3]] and not (q[6] or q[7] or q[9])
            u, v = q[8][::2], q[8][1::2]
            bounds.append((min(u), min(v), max(u), max(v)))
        a, b, c, d = np.asarray(bounds).T * .1
        for j, k in index.query(sh.box(a+x, b+z, c+x, d+z)).T:
            q = rows[j]
            row, plan, _ = sites[k]
            if q[0] == row[1] or cohort.get(q[0]) == row[group]:
                continue
            if plan.distance(sh.Polygon(xy(key, q[8]))) <= (.60 if clusters else 1.25):
                occupied.add(k)
    assert not expected, 'The active pages and low-return inventory disagree'
    return [s for k, s in enumerate(sites) if k not in occupied], by_key


def mapped_structures(ways, sites):
    # The December extract includes parts, garages and tagged building roofs.
    index = sh.STRtree([p.buffer(1.25) for row, p, area in sites])
    occupied = set()
    with gzip.open(ways) as stream:
        for line in stream:
            way, ring, tags = json.loads(line)
            x, y = zip(*ring)
            nearby = index.query(sh.box(min(x)-1756000, 5919600-max(y), max(x)-1756000, 5919600-min(y)))
            if len(nearby):
                q = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
                for k in nearby:
                    if not q.is_valid or sites[k][1].distance(q) <= 1.25:
                        occupied.add(k)
    return [s for k, s in enumerate(sites) if k not in occupied]


def history(snapshot, sites):
    want = {row[1]: p for row, p, area in sites}
    data = {}
    for file in sorted(snapshot.glob('*.json.gz')):
        with gzip.open(file) as stream:
            for feature in json.load(stream):
                a = feature['attributes']
                ident = a['building_id']
                if ident not in want:
                    continue
                if a['capture_source_id'] != 1014 or iso(a['capture_source_to']) != '2017-05-06':
                    continue
                rings = feature['geometry']['rings']
                date = iso(a['last_modified'])
                if len(rings) != 1 or not '2017-05-06' <= date < '2025':
                    continue
                original = sh.Polygon((np.asarray(rings[0]) - [1756000, 5919600]) * [1, -1])
                gap = sh.hausdorff_distance(original, want[ident], densify=.25)
                if original.is_valid and gap <= .075:
                    assert ident not in data
                    data[ident] = [date, round(1000 * gap)]
    return data


def measurements(key, p, rows, dem, dsm, reach=60, lane=None, venue=None):
    pad = 8 if venue else reach + 7
    x0, z0, x1, z1 = p.bounds
    x, z = math.floor(x0)-pad, math.floor(z0)-pad
    w, h = math.ceil(x1)-x+pad, math.ceil(z1)-z+pad
    col, row = x+1756000-round(dsm.bounds.left), z-5919600+round(dsm.bounds.top)
    clip = rio.windows.Window(col, row, w, h)
    top, ground = (src.read(1, window=clip, boundless=True, fill_value=-9999) for src in (dsm, dem))
    ok = (top > -30) & (ground > -30) & np.isfinite(ground) & np.isfinite(top)
    above = abs(top-ground)
    dz, dx = np.indices(above.shape)
    u, v = dx+x, dz+z

    def mask(q):
        return sh.contains_xy(q, u+.5, v+.5)

    if not ok[mask(p.buffer(7))].all():
        return
    outer = mask(p.buffer(.83))
    full = mask(p)
    core = mask(p.buffer(-.49))
    hold = core & ((u + 3*v) % 5 == 0)
    fit = core & ~hold
    if full.sum() < 15 or fit.sum() < 5 or hold.sum() < 2:
        return
    if ground[full].min() < .2 or np.percentile(np.hypot(*np.gradient(ground))[outer], 99) > (.55 if venue else .35):
        return
    if (top-ground)[full].min() < -.31:
        return
    extra = []
    if venue:
        # Cars, small plantings and field fixtures can interrupt an
        # otherwise open surface. Reject higher or extensive clusters.
        flat = above <= .35
        tall = int((above[full] > 2.25).sum())
        parked = venue == 'parking'
        if (above[outer].max() > 5 or above[full].max() > 4.5 or
                tall > min(2, math.ceil(full.sum() / 250)) or (above[core] > 2.25).sum() > 1 or
                flat[full].mean() < (.65 if parked else .88) or
                flat[core].mean() < (.63 if parked else .88) or
                flat[hold].mean() < (.58 if parked else .80)):
            return
        extra = [int(flat[m].sum()) for m in (full, core, hold)] + [tall]
    elif lane is None:
        if above[full].max() > .35 or above[outer].max() > .49:
            return
    else:
        # Allow sparse planted returns only outside the traffic lane.
        # At least 92% of the plan and all inset checks stay within 10 cm.
        carriageway = full & mask(lane)
        if (above[outer].max() > 1.8 or above[hold].max() > .10 or
                (above[full] > .10).mean() > .08 or carriageway.sum() < 10 or
                above[carriageway].max() > .35):
            return
    # Flatness might be bad data. Independently check a real standing
    # neighbour linked to this site by an uninterrupted survey strip.
    candidates = []
    for r in rows:
        if r[9] or r[2] not in (1, 2, 3, 4, 5, 6, 7, 8, 10):
            continue
        q = sh.Polygon(xy(key, r[8]))
        distance = p.distance(q)
        if 1.25 < distance <= reach and 30 <= q.area <= 6000 and q.is_valid:
            candidates.append((distance, r[0], r[1], q))
    nearby = mask(p.buffer(reach+3)) if not venue else None
    for distance, neighbour, stamp, q in sorted(candidates):
        if venue:
            line = sh.LineString(nearest_points(p, q)).buffer(2.1)
            # Large parks can span a substantial part of a sheet. Read
            # only the rectangle containing the witness and survey strip.
            ix, iz, jx, jz = sh.total_bounds([line, q])
            sx, sz = math.floor(ix), math.floor(iz)
            box = rio.windows.Window(col+sx-x, row+sz-z, math.ceil(jx)-sx, math.ceil(jz)-sz)
            a, b = (s.read(1, window=box, boundless=True, fill_value=-9999) for s in (dsm, dem))
            vv, uu = np.ogrid[:a.shape[0], :a.shape[1]]
            xx, zz = uu+sx+.5, vv+sz+.5
            check = sh.contains_xy(q.buffer(-.64), xx, zz)
            clear = (a > -30) & (b > -30) & np.isfinite(a) & np.isfinite(b)
            if not clear[check | sh.contains_xy(line, xx, zz)].all():
                continue
            high = int(((a-b)[check] > 2.25).sum())
        else:
            check = mask(q.buffer(-.64)) & nearby
            if not ok[check].all():
                continue
            high = int(((top-ground)[check] > 2.25).sum())
        count = int(check.sum())
        if count < 17 or high < .90 * count:
            continue
        if not venue and not ok[mask(sh.LineString(nearest_points(p, q)).buffer(2.1))].all():
            continue

        def peak(a):
            return round(1000 * float(above[a].max()))

        inside = [int(full.sum()), int(fit.sum()), int(hold.sum()), high, peak(full)]
        controls = [peak(outer), neighbour, stamp, count, round(100*distance), peak(hold)]
        return inside, controls + extra


def turf(p, rgb, x, z, left, top):
    # Match the full former roof and a surrounding strip to the continuous
    # turf seen in the photographs. The spectral check can only veto a site.
    v, u = np.indices(rgb.shape[:2])
    keep = sh.contains_xy(p.buffer(.83), x + (u+left-.5)*.6, z + (v+top-.5)*.6)
    if keep.sum() < 18:
        return
    r, g, b = rgb[keep].astype(float).T
    green = (g > b*1.14) & (g > r*.97) & (g > 67) & (g < 188)
    light = (r+g+b)/3
    if green.mean() >= .90 and np.ptp(light) <= 75 and light.std() <= 14:
        return [int(green.sum()), len(g), round(np.ptp(light)), round(light.std())]


def mapped_uses(pbf, sites, reviewed, venues=False):
    """Cross-check the reviewed uses against the December OSM snapshot."""
    import osmium
    from pyproj import Transformer

    def select(kind, ids):
        return osmium.FileProcessor(pbf, kind).with_filter(osmium.filter.IdFilter(ids))

    requested = {r[1]: r[23] for r in reviewed}
    wanted = set(requested.values())
    ways = {}
    for w in select(osmium.osm.WAY, wanted):
        ways[w.id] = (w.version, w.timestamp.strftime('%Y-%m-%d'), dict(w.tags), [n.ref for n in w.nodes])
    assert set(ways) == wanted
    needed = {i for *_, nodes in ways.values() for i in nodes}
    coords = {n.id: (n.location.lon, n.location.lat) for n in select(osmium.osm.NODE, needed)}
    tr = Transformer.from_crs(4326, 2193, always_xy=True)
    uses = {}
    for row, p, area in sites:
        ident, route = row[1], row[4]
        way = requested[ident]
        version, date, tags, nodes = ways[way]
        lon, lat = zip(*(coords[n] for n in nodes))
        x, y = tr.transform(lon, lat)
        ring = np.column_stack((np.asarray(x)-1756000, 5919600-np.asarray(y))).round(2)
        if route and (not venues or way == route):
            use = tags['highway']
            assert route == way and (use == 'footway' if venues else use in ('service', 'cycleway', 'tertiary'))
            margin = use == 'tertiary'
            clip = p if margin else p.buffer(-.5)
            measure = round(100 * sh.LineString(ring).intersection(clip).length)
            assert measure >= 400 if margin else measure > 200
        else:
            q = sh.Polygon(ring)
            assert nodes[0] == nodes[-1] and q.is_valid and q.contains(p.centroid)
            use = tags.get('leisure') or tags.get('landuse') or tags.get('amenity')
            if venues:
                assert use in ('park', 'pitch', 'parking')
            if route:
                assert venues and use in ('parking', 'park')
            else:
                assert use in {3: ('park', 'grass'), 4: ('pitch',), 7: ('parking',)}[area]
            measure = round(10000 * q.intersection(p).area / p.area)
            assert measure >= (7500 if venues else 9600)
        uses[ident] = [way, version, date, use, measure]
    return uses


def audit(args):
    file = OBSERVATIONS.with_name('open-infields.json') if args.clusters else OBSERVATIONS
    if args.commons:
        file = OBSERVATIONS.with_name('open-commons.json')
    if args.venues:
        file = OBSERVATIONS.with_name('open-venues.json')
    reviewed = None if args.candidates else json.loads(file.read_bytes())
    labels = None if reviewed is None else {r[1]: r[15] for r in reviewed}
    if args.venues and not reviewed:
        raise ValueError('Venue replay requires identified map uses from the visual review.')
    sites = list(candidates(args.atlas, labels, args.clusters, bool(args.commons), bool(args.venues)))
    if args.clusters:
        already = {r[1] for r in json.loads(OBSERVATIONS.read_bytes())}
        sites = [q for q in sites if q[0][1] not in already]
    pbf = args.commons or args.venues
    sites, pages = check_neighbours(args.atlas/'pages.jsonl', sites, args.clusters or bool(pbf), bool(pbf))
    sites = mapped_structures(args.ways, sites)
    uses = mapped_uses(pbf, sites, reviewed, bool(args.venues)) if pbf and reviewed else {}
    dates = history(args.snapshot, sites)
    grid = tiles(args.survey)
    result = []
    for row, p, area in sites:
        key, ident = row[:2]
        if ident not in dates:
            continue
        tile = grid[key]
        margin = kerb(key, sheet(key), p) if args.commons and row[4] else None
        lane = margin[1] if margin and margin[0][0] == row[4] else None
        with rio.open(args.survey/'dem'/tile) as dem, rio.open(args.survey/'dsm'/tile) as dsm:
            assert dem.transform == dsm.transform and dem.res == (1, 1) and dsm.crs.to_epsg() == 2193
            reach = 750 if args.venues else 130 if args.commons else 120 if args.clusters else 60
            venue = uses[ident][3] if args.venues else None
            scan = measurements(key, p, pages[key], dem, dsm, reach, lane, venue)
        if not scan or args.clusters and scan[1][0] > 75:
            continue
        if args.commons and lane is None and scan[1][0] > 100:
            continue
        if args.venues:
            digest = venue_aerial(p)
            if not digest:
                continue
        else:
            rgb = photo(key)
            if rgb is None:
                continue
            x, z = np.asarray(key.split('_'), int) * 1200
            i, j, k, l = p.bounds
            # Raw 60 cm urban aerial data, with one apron pixel at either end.
            left, top = math.floor((i-x)/.6), math.floor((j-z)/.6)
            patch = rgb[top:math.ceil((l-z)/.6)+2, left:math.ceil((k-x)/.6)+2]
            if patch.max(axis=2).min() < 8:
                continue
            digest = sha256(Path('Auckland-data/detail', key+'.js').read_bytes()).hexdigest()
        inside, controls = scan
        label = '' if labels is None else labels[ident]
        if args.clusters:
            data = rgb[top-3:math.ceil((l-z)/.6)+5, left-3:math.ceil((k-x)/.6)+5]
            test = turf(p, data, x, z, left-3, top-3)
            if not test:
                continue
            controls += test
        if args.venues:
            controls[6:6] = uses[ident]
        elif args.commons:
            controls += uses.get(ident, [])
        result.append([*row, *dates[ident], tile[:-5], digest, *inside, label, area, *controls])
    if args.clusters:
        groups = defaultdict(list)
        for row in result:
            groups[(row[0], row[5])].append(row)
        result = [row for group in groups.values() if len(group) >= 2 for row in group]
    result.sort(key=lambda r: r[:2])
    if args.candidates:
        args.candidates.write_text(json.dumps(result))
    else:
        assert result == json.loads(file.read_bytes())
    print(len(result), 'plans,', sum(r[10] for r in result), '1 m samples,', sum(r[12] for r in result), 'control samples')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ('atlas', 'snapshot', 'survey', 'ways'):
        parser.add_argument(name, type=Path)
    parser.add_argument('--candidates', type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--clusters', action='store_true')
    mode.add_argument('--commons', type=Path, metavar='NZ_OSM_PBF')
    mode.add_argument('--venues', type=Path, metavar='NZ_OSM_PBF')
    audit(parser.parse_args())
