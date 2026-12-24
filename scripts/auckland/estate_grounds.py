"""Recheck former house and garage sites using independently captured surfaces.

Requires the active outline export before this review, closed building ways,
the 2024 metre grids, LINZ source outlines and the native aerial cache. See
estate-grounds.md. This check never chooses removals from height alone.
"""
from argparse import ArgumentParser
from hashlib import sha256
from importlib import import_module
from pathlib import Path
import gzip
import json
import math

import cv2
import numpy as np
import rasterio as rio
import shapely as sh

from open_ground import signature
from open_paving import iso, outlines, sheet

alignment = import_module("plan-alignment")
records = Path(__file__).with_name('estate-grounds.json')


def read_active(plans, wanted):
    active = {}
    for key, rows in map(json.loads, plans.open()):
        if key in wanted:
            active[key] = {r[0]: r for r in rows}
    return active


def geometry(item, rows, feature):
    key, ident, stamp, kind, owner, digest = item[:6]
    old, kept = rows[ident], rows[owner]
    assert old[:3] == [ident, stamp, kind] and kept[:2] == [owner, digest]
    assert ident > 0 and kind in (1, 9) and kept[2] in (1, 2, 3)
    assert not any(old[k] for k in (6, 7, 9)) and not kept[9]
    origin = np.asarray(key.split('_'), int) * 1200

    def polygon(path):
        return sh.Polygon(np.asarray(path).reshape(-1, 2) * .1 + origin)

    page = sheet(key)
    source = next(r for r in page['b'] if r[0] == ident)
    assert source[3:] in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1])
    former, house = polygon(old[8]), polygon(kept[8])
    assert former.is_valid and house.is_valid and polygon(source[1]).equals(former)
    assert all(former.distance(sh.Point(origin + d[:2])) > .79 for d in page.get('d', []))
    assert former.distance(house) <= 24 and house.area > 35

    date, gap = check_history(ident, feature, former)
    return former, house, date, gap


def check_history(ident, feature, former):
    fields = feature['attributes']
    assert fields['building_id'] == ident and not fields['name'] and fields['use_'] == 'Unknown'
    assert fields['capture_source_name'] == 'Auckland 0.075m Urban Aerial Photos (2017)'
    assert iso(fields['capture_source_to']) == '2017-05-06'
    date = iso(fields['last_modified'])
    assert '2017-05-06' <= date < '2025'
    ring, = feature['geometry']['rings']
    historic = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
    gap = round(1000 * sh.hausdorff_distance(historic, former, densify=.25))
    assert historic.is_valid and gap <= 75
    return date, gap


def check_buildings(file, sites):
    # Include shelters, building parts and unnamed ways as possible conflicts.
    # The only permitted neighbour within 70 cm is the separately retained
    # measured dwelling. The OSM ring must also agree with the walking plan.
    index = sh.STRtree([p for _, p, _ in sites])
    interest = {r[20] for r, _, _ in sites}
    found = {}
    for line in gzip.open(file):
        way, ring, tags = json.loads(line)
        if tags.get('building') == 'no':
            continue
        x, y = zip(*ring)
        extent = sh.box(min(x) - 1756000.71, 5919599.29 - max(y),
                        max(x) - 1755999.29, 5919600.71 - min(y))
        close = index.query(extent)
        if not len(close) and way not in interest:
            continue
        plan = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
        if way in interest:
            assert plan.is_valid and way not in found
            assert tags.get('building') in {'apartments', 'house', 'detached', 'residential',
                                            'semidetached_house', 'terrace', 'yes'}
            assert not any(k in tags for k in ('name', 'amenity', 'shop', 'building:part', 'construction'))
            found[way] = plan
        for i in close:
            row, old, _ = sites[i]
            assert way == row[20] or old.distance(plan) >= .70, (row[1], way)
    for row, _, house in sites:
        way = row[20]
        assert row[4] > 0 or row[4] == -way
        assert sh.hausdorff_distance(house, found[way], densify=.25) <= .08, way


def crossings(key, old):
    # A way can have more than one clip on the same sheet. Sign the
    # specific road polyline, width, class and layer flags for each walk.
    origin = np.asarray(key.split('_'), int) * 1200
    result = []
    for road in sheet(key)['r']:
        path = road[7]
        if road[4] & 14 or len(path) < 4 or road[1] not in (*range(1, 15), 21):
            continue
        route = sh.LineString(np.reshape(path, (-1, 2)) * .05 + origin)
        if min(old.distance(sh.Point(route.coords[i])) for i in (0, -1)) <= 1.5:
            continue
        if route.intersection(old.buffer(-.50)).length < 2:
            continue
        digest = signature([road[1], road[2], road[4], len(path), *path])
        result.append([road[0], digest])
    return result


def samples(folder, tile, bounds):
    a, b, c, d = bounds
    x, z = math.floor(a) - 2, math.floor(b) - 2
    w, h = math.ceil(c) - x + 3, math.ceil(d) - z + 3
    pair = []
    for layer in ('dem', 'dsm'):
        with rio.open(folder / layer / (tile + '.tiff')) as f:
            assert f.res == (1, 1) and f.crs.to_epsg() == 2193
            row, col = f.index(1756000 + x + .5, 5919600 - z - .5)
            assert np.allclose(f.xy(row, col), (1756000 + x + .5, 5919600 - z - .5), rtol=0, atol=.001)
            data = f.read(1, window=rio.windows.Window(col, row, w, h), masked=True)
            assert data.shape == (h, w) and not np.any(data.mask)
            assert np.isfinite(data).all() and data.min() > -30
            pair.append(data.data)
    heights = pair[1] - pair[0]
    v, u = np.indices(heights.shape)
    return heights, x + u, z + v


def survey(folder, tile, old, house, paths):
    heights, u, v = samples(folder, tile, old.union(house).bounds)

    def inside(g):
        return sh.contains_xy(g, u + .5, v + .5)

    # An abutting terrace can occupy a sliver of the former garage.
    # Keep and test that roof, also accounting for its half-pixel edge.
    roof = inside(house.buffer(-.72))
    high = int((heights[roof] > 2.15).sum())
    assert roof.sum() >= 14 and high >= roof.sum() * .89
    outline = inside(old)
    clear = outline & ~inside(house.buffer(.50))
    core = inside(old.buffer(-.49)) & clear
    hold = core & ((u + 3 * v) % 5 == 0)
    guard = inside(old.buffer(.46)) & ~outline & ~inside(house.buffer(.50))
    assert outline.sum() >= 15 and clear.sum() >= .80 * outline.sum()
    assert hold.sum() >= 2 and (core & ~hold).sum() >= 5 and guard.any()
    low = int((abs(heights[clear]) <= .35).sum())
    maximum = round(1000 * float(abs(heights[clear]).max()))
    edge = round(1000 * float(abs(heights[guard]).max()))
    # Some later drives contain parked vehicles and planters. In all
    # cases the 7.5 cm photograph must also show the former pad in the open.
    assert low >= .78 * clear.sum() and maximum <= 2150
    if edge > 2150:
        # Allow one cell outside the old boundary only where an actual
        # through path is also verified. Reject rows of elevated cells.
        peak = guard & (abs(heights) > .35)
        assert paths and edge <= 4000 and peak.sum() == 1 and guard.sum() >= 20
        point = sh.Point(float(u[peak][0] + .5), float(v[peak][0] + .5))
        assert old.distance(point) >= .40
    return [int(v) for v in (outline.sum(), (core & ~hold).sum(), hold.sum(), high, maximum,
                            edge, low, roof.sum(), clear.sum())]


def native(reader, work, key, old):
    ij = list(map(int, key.split('_')))
    raw = [old[0], old[8]]
    digest = sha256()
    for name, col, row in alignment.chips(ij, raw, np.zeros(2)):
        offset, count = reader.layout(name)[row * 13 + col]
        digest.update(reader.read(name, offset, count))
    rgb, ring = alignment.raw(reader, ij, raw, np.zeros(2))
    j, i = np.indices(rgb.shape[:2])
    inside = sh.contains_xy(sh.Polygon(ring), i, j)
    assert inside.sum() > 1500 and rgb[inside].max(axis=1).min() >= 8
    # Write an unobscured local window for manual review. A dark roof
    # cannot be ruled out by the brightness or the laser grid alone.
    assert cv2.imwrite(str(work / (str(old[0]) + '.png')), rgb[:, :, ::-1])
    return digest.hexdigest()


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    for name in ('plans', 'survey', 'ways', 'work'):
        cli.add_argument(name, type=Path)
    cli.add_argument('--download-bytes', type=int, default=0)
    args = cli.parse_args()
    cv2.setNumThreads(1)
    args.work.mkdir(parents=True, exist_ok=True)
    review = json.loads(records.read_text())
    active = read_active(args.plans, {r[0] for r in review})
    history = outlines(args.work, review)
    reader = alignment.api.Native(args.work / 'native', args.download_bytes)
    sites = []
    for r in review:
        key, ident = r[:2]
        old, kept, date, gap = geometry(r, active[key], history[ident])
        assert [date, gap] == r[6:8]
        paths = crossings(key, old)
        assert paths == r[22]
        actual = survey(args.survey, r[8], old, kept, paths)
        assert actual == r[10:15] + r[17:20] + [r[21]], ident
        assert native(reader, args.work, key, active[key][ident]) == r[9], ident
        sites.append((r, old, kept))
    check_buildings(args.ways, sites)
    print(len(sites), 'reviewed former outlines')
