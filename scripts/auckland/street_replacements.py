"""Replay visually reviewed street sites. See street-replacements.md for source inputs."""
from argparse import ArgumentParser
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import gzip
import io
import json
import math

import cv2
import numpy as np
import rasterio as rio
import shapely as sh
import tifffile

from estate_grounds import alignment, check_history, native
from open_ground import signature
from open_paving import outlines, sheet
from replacement_sites import TYPES, envelope, ridge
from street_openings import lidar, neighbours
from street_roofs import measured


class Aerial(alignment.api.Native):
    # First overview of the 7.5 cm 2024-25 Auckland urban imagery (LINZ 121752).
    @lru_cache(8)
    def layout(self, name):
        with tifffile.TiffFile(io.BytesIO(self.read(name, 0, 16384))) as t:
            page = t.pages[1]
            assert page.shape[:2] == (4800, 3200) and page.tilewidth == page.tilelength == 512
            return list(zip(page.dataoffsets, page.databytecounts))

    def window(self, extent, digest):
        left, top, right, bottom = extent.buffer(3).bounds
        x0, z0 = math.floor(left / .15), math.floor(top / .15)
        w, h = math.ceil(right / .15) - x0, math.ceil(bottom / .15) - z0
        image = np.zeros((h, w, 3), 'u1')
        checksum = sha256()
        tile = alignment.api.tile
        for key, x, z in sorted({tile(i, j) for i in (left, right) for j in (top, bottom)}):
            for j in range(max(0, math.floor((top-z)/76.8)), min(10, math.ceil((bottom-z)/76.8))):
                for i in range(max(0, math.floor((left-x)/76.8)), min(7, math.ceil((right-x)/76.8))):
                    offset, count = self.layout(key)[j*7+i]
                    raw = self.read(key, offset, count)
                    checksum.update(raw)
                    rgb = cv2.imdecode(np.frombuffer(raw, np.uint8), 1)[:, :, ::-1]
                    assert rgb.shape == (512, 512, 3)
                    u, v = round(x/.15) - x0 + i*512, round(z/.15) - z0 + j*512
                    a, b = max(0, -u), max(0, -v)
                    c, d = min(512, 3200-i*512, w-u), min(512, 4800-j*512, h-v)
                    image[v+b:v+d, u+a:u+c] = rgb[b:d, a:c]
        assert checksum.hexdigest() == digest and image.max(axis=2).min() > 0
        j, i = np.indices(image.shape[:2])
        return image, (x0 + .5 + i) * .15, (z0 + .5 + j) * .15


def elevations(folder, key, extent):
    left, top, right, bottom = extent.bounds
    x, z = math.floor(left)-6, math.floor(top)-6
    w, h = math.ceil(right)-x+7, math.ceil(bottom)-z+7
    surfaces = []
    for layer in ('dem', 'dsm'):
        with rio.open(folder / layer / key) as f:
            assert f.res == (1, 1) and f.crs.to_epsg() == 2193
            j, i = f.index(1756000 + x + .5, 5919600 - z - .5)
            a = f.read(1, window=rio.windows.Window(i, j, w, h), masked=True)
            assert a.shape == (h, w) and not np.any(a.mask) and a.min() > -30 and np.isfinite(a).all()
            surfaces.append(a.data)
    j, i = np.indices((h, w))
    return x + i + .5, z + j + .5, *surfaces


def buildings(filename, wanted, vacant):
    # Require an independent closed way for each replacement. A newer
    # occupied site precludes an open-ground disposition. A verified
    # adjacent house can share the edge of a retired outline.
    active = {}
    cleared = [q[0] for q in vacant]
    nearby = [[] for _ in cleared]
    tree = sh.STRtree(cleared)
    for row in gzip.open(filename):
        fid, ring, tags = json.loads(row)
        if tags.get('building') == 'no':
            continue
        x, y = zip(*ring)
        bounds = sh.box(min(x)-1756001, 5919599-max(y), max(x)-1755999, 5919601-min(y))
        indices = tree.query(bounds)
        if len(indices):
            p = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
            for i in indices:
                nearby[i].append((fid, p, tags))
        if fid not in wanted:
            continue
        assert fid not in active and tags['building'] in TYPES
        assert not any(t in tags for t in ('amenity', 'name', 'shop', 'construction', 'building:part'))
        assert ring[-1] == ring[0] and 5 <= len(ring) <= 50
        xy = (np.asarray(ring[:-1]) - [1756000, 5919600]) * [1, -1]
        active[fid] = xy, tags['building']
    for (old, line, owners), others in zip(vacant, nearby):
        if owners is None:
            assert all(p.distance(old) > .8 for _, p, _ in others)
        else:
            assert neighbours(old, line, others) == owners
    assert set(active) == wanted
    return active


def prior(key, ids):
    origin = np.asarray(key.split('_'), int) * 1200
    rows = {r[0]: r for r in sheet(key)['b']}
    result = []
    for fid in ids:
        r = rows[fid]
        assert len(r) == 9
        p = sh.Polygon(np.reshape(r[1], (-1, 2)) * .1 + origin)
        assert p.is_valid
        result.append((p, r + [signature([r[2], len(r[1]), *r[1]])]))
    return result


def check_routes(page, guard, old, new, origin):
    target = None
    for road in page['r']:
        way, kind, width, _, flags, _, name, path = road[:8]
        if flags & 14 or len(path) < 4:
            continue
        line = sh.LineString(np.reshape(path, (-1, 2)) * .05 + origin)
        if way == guard[0] and signature([kind, width, flags, len(path), *path]) == guard[1]:
            assert name and target is None and old.distance(line) < .22
            target = line
        if new.is_empty:
            continue
        if kind <= 8:
            assert line.distance(new) >= width * .005 - .14
        if kind in (9, 21):
            assert line.distance(new) >= .26
        if kind in (10, 11, 12, 13, 14, 17):
            assert new.buffer(-.23).intersection(line).length <= 1.1
    assert target is not None
    return target


def shortened_boundary(feature, old, r, origin):
    # Reproduce the original buildings.py exterior simplification before
    # measuring the 75 mm agreement threshold on curved source outlines.
    ring, = feature['geometry']['rings']
    xy = (np.asarray(ring) - [1756000, 5919600]) * [1, -1]
    source = sh.Polygon(xy)
    assert source.is_valid and source.intersection(old).area > .99 * source.union(old).area
    gap = round(1000 * source.hausdorff_distance(old))
    assert 75 < gap <= 210
    reduced = cv2.approxPolyDP((xy[:-1] - origin).astype('f4'), .14, True)[:, 0]
    xyz = (reduced.astype(float) + origin) * [1, -1] + [1756000, 5919600]
    simplified = dict(feature, geometry=dict(rings=[xyz.tolist()]))
    date, chord = check_history(r[0], simplified, old)
    return [date, chord, gap]


def bridge_approach(check, page, origin, old, guard, line, x, z, depth, corridor):
    # The same approach can be clipped into two pages. The address is a
    # surveyed land point, on the adjoining page, outside the busway.
    key, stamp, deck, layer, address = check
    adjacent = sheet(key)
    offset = np.asarray(key.split('_'), int) * 1200

    def route(rows, offset, way, digest, raised):
        r, = [r for r in rows['r'] if r[0] == way and
              signature([r[1], r[2], r[4], len(r[7]), *r[7]]) == digest]
        assert r[6] and (r[4] & 14) == (2 if raised else 0)
        return sh.LineString(np.reshape(r[7], (-1, 2)) * .05 + offset)

    copy = route(adjacent, offset, guard[0], stamp, False)
    bridge = route(page, origin, deck, layer, True)
    assert line.equals_exact(copy, .001) and line.distance(bridge) < .001
    assert old.intersection(bridge).length > 4 and old.intersection(line).length > 70
    assert corridor.sum() > 130 and np.max(abs(depth[corridor])) < .05
    points = [r for r in adjacent['d'] if old.distance(sh.Point(offset + r[:2])) <= .8]
    assert sha256(json.dumps(points, separators=(',', ':')).encode()).hexdigest() == address
    record, = points
    pt = sh.Point(offset + record[:2])
    assert pt.distance(old.centroid) > 30 and pt.distance(line) > 10
    near = sh.contains_xy(pt.buffer(3), x, z)
    assert near.sum() >= 24 and np.max(abs(depth[near])) < .1
    # Separate the elevated span by connectivity to the exterior. No
    # isolated core comparable to an occupied building may be discarded.
    high = depth > 2.15
    inside = sh.contains_xy(old, x, z)
    count, labels = cv2.connectedComponents(high.astype('u1'))
    joined = np.bincount(labels[~inside], minlength=count)[labels] >= 100
    assert (inside & high & ~joined).sum() <= 8
    assert (inside & high & joined).sum() >= 130


def check_registration(detail, ident, shape, shift, ways, origin, survey, tile, reader):
    # High resolution photography is not a ground control point. Here
    # the mapped eaves coincide with the photograph, while the laser
    # places the roof several metres away. Require independent support
    # for the same translation around the site before accepting it.
    sites, expected = detail['controls'], detail['edges']
    assert len(sites) >= 9 and len(sites) == len(set(q[0] for q in sites))
    delta = np.asarray(shift) * .1
    unshifted = {}
    for way in [ident, *(q[0] for q in sites)]:
        xy = np.rint((ways[way][0]-origin)*10) * .1 + origin
        p = sh.Polygon(xy)
        assert p.is_valid and 50 < p.area < 110
        unshifted[way] = p
    assert len(unshifted) == len(sites)+1
    controls = [unshifted[q[0]] for q in sites]
    assert sh.union_all(controls).convex_hull.contains(shape.centroid)
    assert max(shape.distance(p) for p in controls) <= 40
    x, z, terrain, surface = elevations(survey, tile, sh.union_all(list(unshifted.values())).buffer(6))
    roof = surface - terrain > 2.15

    def coverage(ring, offset):
        inside = sh.contains_xy(ring, x-offset[0], z-offset[1])
        return int(inside.sum()), int((roof & inside).sum())

    for way, *counts in sites:
        a, b = coverage(unshifted[way], (0, 0))
        c, d = coverage(unshifted[way], delta)
        assert counts == [a, b, c, d]
        assert min(a, c) >= 50 and d/c > .97 and d/c > b/a + .12
    a, b = coverage(unshifted[ident], (0, 0))
    c, d = coverage(shape, (0, 0))
    assert b/a < .65 and d/c > .97
    # Compare the actual native photograph against the unshifted ring.
    # It provides evidence for the roof shape, colour and orientation.
    ring = np.rint((np.asarray(unshifted[ident].exterior.coords[:-1])-origin)*10).astype(int)
    page = (origin//1200).tolist()
    row = [ident, ring.ravel().tolist()]
    digest = sha256()
    for name, col, index in alignment.chips(page, row, delta):
        offset, count = reader.layout(name)[index*13+col]
        digest.update(reader.read(name, offset, count))
    assert digest.hexdigest() == detail['native']
    image, points = alignment.raw(reader, page, row, delta)
    strength = np.asarray(alignment.edges(image, points))
    assert len(strength) == 4 and np.min(strength[:, 0]) > .45
    assert np.rint(strength*10000).astype(int).tolist() == expected


def check_post(detail, old, line, depth, x, z, inside, strip, rgb, u, v):
    # Check a reviewed small plot with a single narrow upright. Keep the
    # connected neighbouring roof and reject other isolated high cells.
    assert old.area < 60 and old.intersection(line).length > 1
    assert old.intersection(line.buffer(2.2)).area > .28*old.area
    low, high = abs(depth) <= .35, depth > 2.15
    assert low[inside].mean() >= .5 and high[inside].mean() <= .07
    assert strip.sum() >= 8 and abs(depth[strip]).max() < .02
    n, labels = cv2.connectedComponents(high.astype('u1'))
    exterior = np.bincount(labels[~inside], minlength=n)
    small = inside & high & (exterior[labels] < 8)
    assert small.sum() == 2 and len(set(labels[small])) == 1
    assert np.min(depth[small]) >= 4.5 and np.ptp(depth[small]) > 1
    assert np.max(depth[small]) < 8
    samples = []
    for a, b, h in zip(x[small], z[small], depth[small]):
        near = (abs(u-a) < .5) & (abs(v-b) < .5)
        assert near.sum() >= 32 and np.median(rgb[near]) > 220
        samples.append([int(a), int(b), round(float(h)*1000)])
    assert samples == detail['post']


def fit_site(item, survey, imagery, features, ways):
    key, ids, mapped, shift, guard, tile, digest, photo, scores, route, checks, probes, dates, _ = item[:14]
    detail = item[14] if len(item) > 14 else None
    origin = np.asarray(key.split('_'), int) * 1200
    old_rows = prior(key, ids)
    extra = detail if isinstance(detail, dict) else {}
    approach = detail if isinstance(detail, list) else None
    if approach:
        (p, r), = old_rows
        assert not mapped and r[0] > 0 and r[5] == 0
        assert [shortened_boundary(features[r[0]], p, r, origin)] == dates
    else:
        assert [list(check_history(r[0], features[r[0]], p)) for p, r in old_rows if r[0] > 0] == dates
    if approach or 'native' in extra:
        (_, r), = old_rows
        reader = alignment.api.Native(imagery.path, imagery.remaining)
        digest7 = approach[0] if approach else extra['native']
        assert native(reader, imagery.path.parent, key, [r[0]] + [None]*7 + [r[1]]) == digest7
        if 'controls' not in extra:
            imagery.used += reader.used
            imagery.remaining -= reader.used
    old = sh.union_all([p for p, _ in old_rows])
    assert math.hypot(*shift) <= (38 if 'controls' in extra else 24) and photo
    paths, plans = [], []
    for fid in mapped:
        path = np.rint((ways[fid][0] - origin) * 10).astype('i4') + shift
        if 'adjacent' in extra:
            assert -55 < path[:, 0].min() < 0 and path[:, 0].max() < 120
            assert path[:, 1].min() > 60 and path[:, 1].max() < 11940
        else:
            assert path.min() > 60 and path.max() < 11940
        p = sh.Polygon(path * .1 + origin)
        assert p.is_valid and p.area > 33
        plans.append(p)
    # Independent decimetre rounding of a party-wall return can leave a
    # sliver. Insert the same existing corner on the adjacent edge within
    # half a grid diagonal, then require zero area shared by any two plans.
    for j, p in enumerate(plans):
        for i, other in enumerate(plans):
            if i != j and p.intersection(other).area > .0001:
                assert p.intersection(other).area <= .08
                p = sh.snap(p, other, .071)
        assert p.is_valid
        plans[j] = p
        pts = np.rint((np.asarray(p.exterior.coords[:-1]) - origin) * 10).astype('i4')
        paths.append(pts.ravel().tolist())
    new = sh.union_all(plans)
    assert abs(new.area - sum(p.area for p in plans)) < .0001
    if 'controls' in extra:
        assert 'native' in extra and extra['roof'] and len(mapped) == 1
        check_registration(extra, mapped[0], new, shift, ways, origin, survey, tile, reader)
        imagery.used += reader.used
        imagery.remaining -= reader.used
    extent = old.union(new)
    page = sheet(key)
    line = check_routes(page, guard, old, new, origin)
    addresses = [sh.Point(origin + a[:2]) for a in page.get('d', [])]
    if 'adjacent' in extra:
        # A mapped home straddles the western page edge. Check adjoining
        # archive plans, access, duplicate route geometry and addresses.
        other, stamp = extra['adjacent']
        delta = origin - [1200, 0]
        assert np.array_equal(np.asarray(other.split('_'), int)*1200, delta)
        assert new.centroid.x > origin[0]
        neighbour = sheet(other)
        duplicate = check_routes(neighbour, [guard[0], stamp], old, new, delta)
        assert duplicate.intersection(extent.buffer(3)).equals_exact(line.intersection(extent.buffer(3)), .001)
        for r in neighbour['b']:
            assert r[0] not in {-w for w in mapped}
            plan = sh.Polygon(np.reshape(r[1], (-1, 2)) * .1 + delta)
            assert plan.distance(new) > .8
        assert all(sh.Point(delta + r[:2]).distance(extent) > .8 for r in neighbour.get('d', []))
    for point in addresses:
        if point.distance(old) <= .8:
            assert not new.is_empty and point.distance(new) <= .79
    rgb, u, v = imagery.window(extent, digest)
    x, z, ground, top = elevations(survey, tile, extent)
    depth = top - ground
    high, low = depth > 2.15, abs(depth) <= .35
    # One fifth of cells are excluded from translation and height fitting.
    # These control cells are used during screening, not blind tests.
    control = (x.astype(int) + 3 * z.astype(int)) % 5 == 0

    def mask(poly):
        return sh.contains_xy(poly, x, z)

    start, inside = mask(old), mask(new)
    corridor = mask(line.buffer(1)) & start
    if 'strip' in extra:
        # Parked vehicles and crown returns affect the centre strip.
        # Retain that control and sample a parallel 1.3 m walking strip
        # inside the same mapped width. Require aerial and roof evidence.
        assert 'native' in extra and mapped and extra['strip'] == [
            int(corridor.sum()), int(low[corridor].sum()), round(float(depth[corridor].max())*1000)]
        assert corridor.sum() >= 18 and low[corridor].mean() >= .5 and depth[corridor].max() < 4.1
        side = line.offset_curve(1.5).buffer(.65, cap_style='flat')
        road, = [r for r in page['r'] if r[0] == guard[0]
                 and signature([r[1], r[2], r[4], len(r[7]), *r[7]]) == guard[1]]
        assert road[2] >= 440 and side.intersection(old).difference(line.buffer(2.2)).is_empty
        corridor = mask(side) & start
        assert corridor.sum() >= 12 and low[corridor].mean() >= .9 and depth[corridor].max() < 2
    if 'ground' in extra or 'post' in extra:
        (_, r), = old_rows
        assert 'native' in extra and 'adjacent' not in extra and 'strip' not in extra
        assert not mapped and r[3:-1] in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1])
        if 'post' in extra:
            check_post(extra, old, line, depth, x, z, start, corridor, rgb, u, v)
        else:
            assert lidar(survey, Path(tile).stem, old, line) == extra['ground']
            assert old.buffer(-.45).intersection(line).length >= (1.4 if r[6] == 9 else 4)
        assert low[corridor].all() and abs(depth[corridor]).max() < .05
    else:
        assert corridor.sum() >= 6 and low[corridor].mean() >= .8
    gap = 0 if new.is_empty else round(new.distance(line), 2)
    assert [gap, round(float(low[corridor].mean()), 3), int(corridor.sum())] == route
    if new.is_empty and 'ground' not in extra and 'post' not in extra:
        assert old.buffer(-.45).intersection(line).length > 4
        assert low[start].mean() > .75 and low[corridor].mean() > .9
        if approach and len(approach) > 1:
            assert old_rows[0][1][6] == 6 and low[start].mean() > .91 and high[start].mean() < .05
            bridge_approach(approach[1], page, origin, old, guard, line, x, z, depth, corridor)
        else:
            assert high[start].mean() < .01
    elif not new.is_empty:
        changed = inside ^ start
        assert scores == [int(np.count_nonzero(sample & changed & (high != pred)))
                          for sample in (~control, control) for pred in (start, inside)]
        a, b, c, d = scores
        assert a >= max(10, b*1.8) and c >= max(3, d*1.38) and a+c > max(16, (b+d)*2.1)
        assert high[inside].mean() > .795 and high[mask(new.buffer(-.65))].mean() > .925
        collar = mask(new.buffer(1.9)) & ~mask(new.buffer(.7))
        assert (~high[collar]).mean() > .24

    if 'controls' in extra:
        u, v = u+.1*shift[0], v+.1*shift[1]
    rows = []
    assert len(plans) == len(checks) == len(probes)
    for j, (fid, p, path) in enumerate(zip(mapped, plans, paths)):
        core = mask(p.buffer(-.84)) & high
        train = ~control[core]
        assert train.sum() >= 18 and (~train).sum() >= 4
        X, Z = x[core]-origin[0], z[core]-origin[1]
        basis = ridge(path, X, Z)
        loss, base, wall, peak, style, err = envelope(basis, top[core], train, ground[core])
        profile = None
        if extra.get('roof'):
            alternatives = measured(path, X, Z, top[core], ground[core], train)
            loss, base, wall, peak, style, err, profile = min(
                [(loss, base, wall, peak, style, err, None), *alternatives], key=lambda q: q[0])
            assert 24 <= wall <= 99 and peak <= 125
        assert loss < .45 and err[~train].mean() < .54 and np.quantile(err, .88) < 1
        samples = rgb[sh.contains_xy(p.buffer(-.91), u, v)].astype(float)
        green = (samples[:, 1] > samples[:, 0]*1.08) & (samples[:, 1] > samples[:, 2]*1.12)
        value = np.median(samples, axis=0).astype(int)
        tone = (np.mean(abs(samples-value), axis=1) < 37).mean()
        assert green.mean() < .055 and tone > .5 and 39 <= value.mean() <= 247
        if 'controls' in extra:
            assert profile and loss < .08 and err[~train].mean() < .1
        colour = int(value @ [65536, 256, 1])
        units = sum(p.contains(point) for point in addresses)
        levels = max(1, round(wall / 30.4))
        tag = ways[fid][1]
        party = any(i != j and p.distance(other) < .2 for i, other in enumerate(plans))
        kind = 2 if party or units > 1 or tag in ('terrace', 'houses', 'semidetached_house') else 1
        if tag in ('flats', 'apartments') or levels == 3 and units >= 3:
            kind = 3
        if old_rows[0][1][6] == 6:
            # A trimmed industrial hall still occupies its original site.
            assert not units and p.intersection(old).area > p.area*.95
            kind, levels = 6, 1
        else:
            assert np.ptp(ground[core]) < 2
        assert np.quantile(ground[core], .95) < (base+wall-17)*.1
        support = high[mask(p.buffer(-.56))].mean()
        held = np.where(~train)[0]
        assert checks[j] == [int(core.sum()), round(float(support)*1000), round(float(tone)*1000),
                             len(held), round(float(err[~train].sum())*1000), units]
        idx = held[np.linspace(0, len(held)-1, min(5, len(held)), dtype=int)]
        assert probes[j] == [[int(X[i]), int(Z[i]), round(float(top[core][i])*1000)] for i in idx]
        rows.append([-fid, path, int(base), int(wall), int(peak), colour, kind, levels, style])
        if profile:
            rows[-1].append(profile)
    areas = [round(old.intersection(new).area), round(new.difference(old).area), round(old.difference(new).area)]
    return dict(key=key, old=[r for _, r in old_rows], rows=rows, delta=areas, guard=guard)


def main():
    cli = ArgumentParser()
    cli.add_argument('work', type=Path)
    cli.add_argument('survey', type=Path)
    cli.add_argument('ways', type=Path)
    cli.add_argument('--download-bytes', type=int, default=0)
    args = cli.parse_args()
    records = json.loads(Path(__file__).with_name('street-replacements.json').read_text())
    imagery = Aerial(args.work / 'native', args.download_bytes)
    if not args.download_bytes and not (args.work / 'outlines.json').exists():
        raise FileNotFoundError('Missing LINZ source cache')
    features = outlines(args.work, [('', fid) for q in records for fid in q[1] if fid > 0])
    vacant = []
    for record in records:
        key, ids, mapped, _, guard = record[:5]
        if mapped:
            continue
        old = prior(key, ids)[0][0]
        line = check_routes(sheet(key), guard, old, sh.Polygon(), np.asarray(key.split('_'), int)*1200)
        owners = record[14]['owners'] if len(record) > 14 and isinstance(record[14], dict) else None
        vacant.append((old, line, owners))
    wanted = {fid for q in records for fid in q[2]}
    for q in records:
        if len(q) > 14 and isinstance(q[14], dict):
            wanted.update(way for way, *_ in q[14].get('controls', []))
    ways = buildings(args.ways, wanted, vacant)
    with rio.Env(GDAL_CACHEMAX=24000000):
        result = [fit_site(row, args.survey, imagery, features, ways) for row in records]
    (args.work / 'proposals.json').write_text(json.dumps(result))
    print(len(result), 'sites verified,', imagery.used, 'aerial bytes downloaded')


if __name__ == '__main__':
    main()
