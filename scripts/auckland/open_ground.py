"""Recheck reviewed open areas against the original plans, paths, 1 m survey,
7.5 cm photographs and an independent snapshot of closed building ways.
Run from project root as documented in open-paving.md.
"""

from argparse import ArgumentParser
from pathlib import Path
import gzip
import json
import math

import numpy as np
import rasterio as rio
import shapely as sh
from PIL import Image

from open_paving import IMAGERY, iso, outlines, sheet


def signature(words):
    value = 2166136261
    for word in words:
        value = ((value ^ word) * 16777619) & 0xFFFFFFFF
    return value


def plan(row, feature):
    key, ident, _, kind, way, digest, modified, error = row[:8]
    source = row[16]
    t = feature['attributes']
    assert not t['name'] and t['use_'] == 'Unknown'
    assert t['capture_source_name'] == 'Auckland 0.075m Urban Aerial Photos (2017)'
    assert iso(t['capture_source_to']) == '2017-05-06' and iso(t['last_modified']) == modified < '2025'
    rings = feature['geometry']['rings']
    assert len(rings) == 1
    historic = sh.Polygon((np.asarray(rings[0]) - [1756000, 5919600]) * [1, -1])
    page = sheet(key)
    r = next(r for r in page['b'] if r[0] == ident)
    assert ident > 0 and kind == r[6] and r[3:] in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1])
    origin = np.array(list(map(int, key.split('_')))) * 1200

    def points(path, scale):
        return np.asarray(path).reshape(-1, 2) * scale + origin

    poly = sh.Polygon(points(r[1], 0.1))
    assert poly.is_valid and historic.is_valid
    assert round(1000 * sh.hausdorff_distance(historic, poly)) == error <= 75
    assert all(poly.distance(sh.Point(np.array(d[:2]) + origin)) > 0.79 for d in page.get('d', []))
    if way:
        assert source == 0
        paths = [
            sh.LineString(points(p[7], 0.05))
            for p in page['r']
            if p[0] == way and not p[4] & 14 and signature([p[1], p[2], p[4], len(p[7]), *p[7]]) == digest
        ]
        assert any(
            poly.buffer(-0.53).intersection(line).length >= 1.8
            and min(poly.distance(sh.Point(line.coords[k])) for k in (0, -1)) >= 1.33
            for line in paths
        )
    else:
        assert source in (3, 4, 7)
        pads = [
            sh.Polygon(points(q[2], 0.1))
            for q in page['a']
            if q[0] == source and len(q) == 3 and signature([q[0], len(q[2]), *q[2]]) == digest
        ]
        assert any(
            p.is_valid and p.contains(poly.centroid) and poly.intersection(p).area >= 0.75 * poly.area
            for p in pads
        )
    return poly


def elevations(survey, row, poly):
    tile, _, count, fit, test, high, maximum, _, _, edge = row[8:]
    l, t, r, b = poly.bounds
    x, z = math.floor(l) - 24, math.floor(t) - 24
    w, h = math.ceil(r) - x + 25, math.ceil(b) - z + 25
    data = []
    for layer in ('dem', 'dsm'):
        with rio.open(survey / layer / (tile + '.tiff')) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            j, k = src.index(1756000 + x + 0.5, 5919600 - z - 0.5)
            a = src.read(1, window=rio.windows.Window(k, j, w, h))
            assert a.shape == (h, w) and np.isfinite(a).all() and a.min() > -30
            data.append(a)
    above = data[1] - data[0]
    dz, dx = np.indices(above.shape)

    def inside(p):
        return sh.contains_xy(p, dx + x + 0.5, dz + z + 0.5)

    outline = inside(poly)
    core = inside(poly.buffer(-0.49))
    hold = core & (((dx + x) + 3 * (dz + z)) % 5 == 0)
    guard = inside(poly.buffer(0.46)) & ~outline
    surrounding = inside(poly.buffer(22)) & ~inside(poly.buffer(2.4))
    assert outline.sum() == count >= 15 and (core & ~hold).sum() == fit >= 5 and hold.sum() == test >= 2
    assert (above[surrounding] > 2.23).sum() == high >= 14
    assert round(1000 * float(abs(above[outline]).max())) == maximum <= 350
    assert round(1000 * float(abs(above[guard]).max())) == edge <= 710


def image(work, row, poly, radius=None):
    # Preserve the complete local context for visual review. Pixel brightness
    # checks missing data only. Do not classify a dark roof as empty ground.
    name = work / (str(row[1]) + '.png')
    l, t, r, b = poly.bounds
    radius = radius or math.ceil(max(18, r - l + 8, b - t + 8) / 0.15)
    if not name.exists():
        with rio.open('/vsicurl/' + IMAGERY + row[9] + '.tiff') as src:
            assert src.res == (0.075, 0.075)
            j, k = src.index(1756000 + poly.centroid.x, 5919600 - poly.centroid.y)
            window = rio.windows.Window(k - radius, j - radius, 2 * radius, 2 * radius)
            rgb = src.read((1, 2, 3), window=window).transpose(1, 2, 0)
            assert rgb.shape == (2 * radius, 2 * radius, 3)
            Image.fromarray(rgb).save(name)
    rgb = np.asarray(Image.open(name))
    assert rgb.shape == (2 * radius, 2 * radius, 3)
    j, i = np.indices(rgb.shape[:2])
    core = sh.contains_xy(
        poly.buffer(-0.49),
        poly.centroid.x + (i + 0.5 - radius) * 0.075,
        poly.centroid.y + (j + 0.5 - radius) * 0.075,
    )
    assert core.sum() > 640 and rgb[core].max(axis=1).min() >= 8


def buildings(file, plans):
    tree = sh.STRtree(plans)
    with gzip.open(file) as f:
        for line in f:
            ident, ring, tags = json.loads(line)
            if tags.get('building') == 'no':
                continue
            x, y = zip(*ring)
            box = sh.box(
                min(x) - 1756000 - 0.61,
                5919600 - max(y) - 0.61,
                max(x) - 1756000 + 0.61,
                5919600 - min(y) + 0.61,
            )
            nearby = tree.query(box)
            if not len(nearby):
                continue
            poly = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
            if not poly.is_valid:
                poly = poly.buffer(0)
            assert all(plans[k].distance(poly) >= 0.61 for k in nearby), f'Nearby mapped way {ident}'


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('ways', type=Path)
    args = parser.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    records = json.loads(Path(__file__).with_name('open-ground.json').read_text())
    features = outlines(args.work, records)
    plans = []
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='1'):
        for row in records:
            p = plan(row, features[row[1]])
            elevations(args.survey, row, p)
            image(args.work, row, p)
            print(row[1], row[15], row[10], row[14])
            plans.append(p)
    buildings(args.ways, plans)
    print(len(plans), 'reviewed plans')
