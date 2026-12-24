"""Check parking surface cutouts and rebuild the small worker table.
See parking-cutouts.md. Operates on the existing street sheets and a
Geofabrik extract. Optional --photos retrieves only two aerial windows.
"""

from argparse import ArgumentParser
from collections import defaultdict
import json
import math
from pathlib import Path

import numpy as np
import osmium
from pyproj import Transformer
import rasterio as rio
import shapely as sh

from common import origin, localize
from open_paving import IMAGERY, sheet
from open_ground import signature
from replacement_sites import photo, tiles
from vectors import qpath


def source(file, records):
    ids = sorted(row[0] for rows in records.values() for row in rows)
    assert len(ids) == len(set(ids))
    ways = {}
    for item in osmium.FileProcessor(file, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(ids)):
        assert item.is_closed() and item.tags.get('building', 'no') == 'no'
        ways[item.id] = ([n.ref for n in item.nodes], dict(item.tags))
    wanted = sorted({n for path, _ in ways.values() for n in path})
    nodes = {}
    for item in osmium.FileProcessor(file, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(wanted)):
        nodes[item.id] = (item.location.lon, item.location.lat)
    projection = Transformer.from_crs(4326, 2193, always_xy=True)
    for ident in ids:
        path, tags = ways[ident]
        x, y = projection.transform(*zip(*(nodes[n] for n in path)))
        yield ident, (tags, np.round(np.rint(np.column_stack((x, y)) * 20) * 0.05, 2).tolist())


def offset(key):
    return np.array(list(map(int, key.split('_')))) * 1200


def area(key, index, stamp, kind, ring=None):
    r = sheet(key)['a'][index]
    assert len(r) == 3 and r[0] == kind and signature([kind, len(r[2]), *r[2]]) == stamp
    if ring is not None:
        assert qpath(localize(ring, *origin(*map(int, key.split('_'))))) == r[2]
    polygon = sh.Polygon(np.reshape(r[2], (-1, 2)) * 0.1 + offset(key))
    assert polygon.is_valid and not polygon.is_empty
    return polygon


def clear(key, index, poly):
    """Keep mapped parking spaces and building or vehicle footprints intact."""
    page = sheet(key)

    def points(path, scale):
        return np.reshape(path, (-1, 2)) * scale + offset(key)

    for i, q in enumerate(page['a']):
        if i != index and q[0] == 7 and len(q[2]) >= 6:
            assert sh.Polygon(points(q[2], 0.1)).distance(poly) >= 0.04
    for q in page['b']:
        if len(q[1]) >= 6:
            assert sh.Polygon(points(q[1], 0.1)).distance(poly) >= 0.26
    for q in page['r']:
        if not q[4] & 6 and q[1] in (*range(1, 12), 16, 21) and len(q[7]) >= 4:
            assert sh.LineString(points(q[7], 0.05)).distance(poly) >= q[2] * 0.005


def heights(poly, tile, survey):
    l, t, r, b = poly.bounds
    x, z = math.floor(l) - 1, math.floor(t) - 1
    w, h = math.ceil(r) - x + 1, math.ceil(b) - z + 1
    data = []
    for section in ('dem', 'dsm'):
        with rio.open(survey / section / tile) as src:
            j, k = src.index(x + 1756000 + 0.5, 5919600 - z - 0.5)
            a = src.read(1, window=rio.windows.Window(k, j, w, h))
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193 and a.shape == (h, w) and a.min() > -30
            data.append(a)
    j, i = np.indices((h, w))
    inside = sh.contains_xy(poly, x + i + 0.5, z + j + 0.5)
    v = (data[1] - data[0])[inside]
    return [len(v), int((v <= 0.55).sum()), int((v > 2.1).sum())]


def colour(poly, img, u, v, step):
    def inside(rad):
        return sh.contains_xy(poly.buffer(rad), u, v)

    r, g, b = img.astype('i4').transpose(2, 0, 1)
    score = 2 * g - r - b
    green = (g >= r - 10) & (g >= b + 7) & (score >= 11) & (g >= 25)

    def count(mask):
        return [int(mask.sum()), int(green[mask].sum()), float(np.median(score[mask]))]

    if step == 0.075:
        return [count(inside(-0.4)), count(inside(1.33) & ~inside(0.4))]
    x = np.rint((u - 0.3) / 0.6).astype('i4')
    z = np.rint((v - 0.3) / 0.6).astype('i4')
    core = inside(-0.31)
    outer = inside(2.1) & ~inside(0.71)
    assert img[core | outer].max(axis=1).min() >= 6
    # The check pixels take part in selection, so these counts only
    # describe the reviewed sample.
    hold = (x + 3 * z) % 5 == 0
    return [count(core & ~hold), count(core & hold), count(outer)]


def island_colour(poly, key):
    l, t, r, b = poly.bounds
    x, z = math.floor((l - 4) / 0.6), math.floor((t - 4) / 0.6)
    w, h = math.ceil((r + 4) / 0.6) - x, math.ceil((b + 4) / 0.6) - z
    j, i = np.indices((h, w))
    xi, zi = offset(key) // 1200
    crop = photo(key)[z - zi * 2000 + 1 : z - zi * 2000 + h + 1, x - xi * 2000 + 1 : x - xi * 2000 + w + 1]
    assert crop.shape == (h, w, 3)
    return colour(poly, crop, i * 0.6 + x * 0.6 + 0.3, j * 0.6 + z * 0.6 + 0.3, 0.6)


def deck_colour(polys, tile, window, work):
    file = work / (tile + '.npz')
    if not file.exists():
        x, z, w, h = window
        with rio.open('/vsicurl/' + IMAGERY + tile + '.tiff') as src:
            assert src.res == (0.075, 0.075) and src.crs.to_epsg() == 2193
            j, k = src.index(x + 1756000, 5919600 - z)
            win = rio.windows.Window(k, j, math.ceil(w / 0.075), math.ceil(h / 0.075))
            image = src.read((1, 2, 3), window=win).transpose(1, 2, 0)
            assert image.shape == (win.height, win.width, 3)
            left, _, _, top = src.window_bounds(win)
            np.savez_compressed(file, image=image, x=left - 1756000, z=5919600 - top)
    with np.load(file) as data:
        image = data['image']
        j, i = np.indices(image.shape[:2])
        u, v = data['x'] + (i + 0.5) * 0.075, data['z'] + (j + 0.5) * 0.075
        return [colour(p, image, u, v, 0.075) for p in polys]


def verify(records, args):
    survey = tiles(args.survey)
    members = dict(source(args.pbf, records))
    groups = defaultdict(dict)
    grass = deck = 0
    for ident, kind, copies, metres, counts, check in records['islands']:
        tags, ring = members[ident]
        assert kind in ('garden', 'grass') and kind in (tags.get('landuse'), tags.get('leisure'))
        owner = None
        for key, outer, digest, index, stamp in copies:
            lot = area(key, outer, digest, 7)
            p = area(key, index, stamp, 3, ring)
            assert (
                round(p.area, 2) == metres and lot.contains_properly(p) and lot.exterior.distance(p) >= 0.15
            )
            if owner is None:
                owner = p
            else:
                assert sh.hausdorff_distance(p, owner) < 1e-6
            clear(key, outer, p)
            groups[key].setdefault(outer, [outer, digest, []])[2].append([index, stamp])
        key = copies[0][0]
        assert heights(owner, survey[key], args.survey) == check and check[1] >= max(0.08 * check[0], 3)
        assert island_colour(owner, key) == counts
        (n, inside, score), (m, control, _), (r, outer, base) = counts
        assert n + m >= 12 and m >= 2 and r >= 25
        assert (
            inside >= 0.65 * n
            and control >= 0.55 * m
            and score >= max(14, base + 8)
            and inside / n >= outer / r + 0.22
        )
        grass += metres
    for ident, tile, copies, finish, guard, paths, window, counts in records['decks']:
        tags, ring = members[ident]
        assert tags.get('parking') == 'underground' and int(tags['layer']) < 0
        polys = [sh.Polygon(np.reshape(path, (-1, 2)) * 0.1) for path in paths]
        assert len(counts) == len(polys) and sh.MultiPolygon(polys).is_valid
        for key, index, stamp in copies:
            lot = area(key, index, stamp, 7, ring)
            assert all(p.is_valid and p.difference(lot).area < 1e-6 for p in polys)
            if guard:
                visible = area(key, *guard, 7)
                assert all(p.intersection(visible).area < 1e-6 for p in polys)
            local = [(np.reshape(path, (-1, 2)) - offset(key) * 10).ravel().tolist() for path in paths]
            assert index not in groups[key]
            groups[key][index] = [index, stamp, local, finish, guard]
        if args.photos:
            assert deck_colour(polys, tile, window, args.photos) == counts
        for (n, green, score), (m, outside, base) in counts:
            assert green / n >= 0.63 and score >= base + 8 and green / n >= outside / m + 0.2
        deck += sum(p.area for p in polys)
    print(len(groups), 'sheets', round(grass, 2), 'm² in lots', round(deck, 2), 'm² on decks')
    return {key: list(entries.values()) for key, entries in sorted(groups.items())}


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    parser.add_argument('pbf', type=Path)
    parser.add_argument('--photos', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    if args.photos:
        args.photos.mkdir(exist_ok=True, parents=True)
    records = json.loads(Path(__file__).with_name('parking-cutouts.json').read_text())
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30'):
        data = verify(records, args)
    lines = [
        '  ' + json.dumps(key) + ':' + json.dumps(value, separators=(',', ':'))
        for key, value in data.items()
    ]
    text = (
        '// From scripts/auckland/parking_cutouts.py. © OpenStreetMap contributors, Auckland Council and LINZ.\nexport default {\n'
        + ',\n'.join(lines)
        + '\n}\n'
    )
    path = Path('src/auckland/parking-cutout-data.js')
    if args.check:
        assert text == path.read_text()
    else:
        path.write_text(text)
