"""Recheck the finite plaza review against the original Auckland surveys."""
from argparse import ArgumentParser
from pathlib import Path
import gzip
import json
import math

import numpy as np
from PIL import Image
import rasterio as rio
import shapely as sh

from garage_chips import key_at
from open_ground import signature
from open_paving import IMAGERY, iso, outlines, sheet


def outline(row, feature):
    key, ident, stamp, sig, way, digest, source, modified, error = row[:9]
    attrs = feature['attributes']
    assert not attrs['name'] and attrs['use_'] == 'Unknown'
    assert attrs['capture_source_name'] == 'Auckland 0.075m Urban Aerial Photos (2017)'
    assert iso(attrs['capture_source_to']) == '2017-05-06'
    assert iso(attrs['last_modified']) == modified < '2024'
    rings = feature['geometry']['rings']
    assert len(rings) == 1
    survey = sh.Polygon((np.asarray(rings[0]) - [1756000, 5919600]) * [1, -1])
    page = sheet(key)
    r = next(r for r in page['b'] if r[0] == ident)
    assert ident > 0 and r[3:] == sig and signature([r[2], len(r[1]), *r[1]]) == stamp
    offset = np.array(list(map(int, key.split('_')))) * 1200

    def path(q, scale):
        return np.array(q).reshape(-1, 2) * scale + offset

    plan = sh.Polygon(path(r[1], .1))
    assert plan.is_valid and survey.is_valid and plan.area > 8
    # Two rounded outlines have simplified arcs. Check the whole ring
    # and area overlap as well as the immutable archive signature.
    assert round(sh.hausdorff_distance(plan, survey) * 1000) == error <= 160
    assert plan.intersection(survey).area >= .94 * plan.union(survey).area
    assert all(plan.distance(sh.Point(q[:2] + offset)) > .79 for q in page.get('d', []))
    if way:
        link = next(q for q in page['r'] if q[0] == way and q[1] == 11 and not q[4] & 14
                    and signature([q[1], q[2], q[4], len(q[7]), *q[7]]) == digest)
        assert source == 0 and sh.LineString(path(link[7], .05)).distance(plan) < 2
    else:
        area = next(q for q in page['a'] if q[0] == source and len(q) == 3
                    and signature([q[0], len(q[2]), *q[2]]) == digest)
        pad = sh.Polygon(path(area[2], .1))
        assert source in (3, 7) and pad.is_valid and pad.contains(plan.centroid)
        assert pad.intersection(plan).area > .5 * plan.area
        if row[16] != 'open':
            assert area[1] == 'Civic Car Park'
    return plan


def elevations(root, row, plan):
    west, north, east, south = plan.bounds
    x, z = math.floor(west) - 15, math.floor(north) - 15
    w, h = math.ceil(east) + 15 - x, math.ceil(south) + 15 - z
    layers = []
    for layer in ('dem', 'dsm'):
        with rio.open(root / layer / (row[9] + '.tiff')) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            j, i = src.index(1756000.5 + x, 5919599.5 - z)
            a = src.read(1, window=rio.windows.Window(i, j, w, h), masked=True)
            assert a.shape == (h, w) and not a.mask.any() and np.isfinite(a).all()
            layers.append(a.data)
    dz, dx = np.indices((h, w))
    height = layers[1] - layers[0]

    def mask(p):
        return sh.contains_xy(p, dx + x + .5, dz + z + .5)

    around = mask(plan.buffer(15)) & ~mask(plan.buffer(2.4))
    inside = height[mask(plan)]
    assert row[11:16] == [
        inside.size, (abs(inside) < .35).sum(), (inside > 1.6).sum(), (inside > 2.25).sum(),
        (height[around] > 2.25).sum(),
    ]


def imagery(work, row, plan):
    # Native, unresampled imagery. The circular marquee and its service
    # wing cross the edge of BA32_1000_3603. Inspect both sides together.
    name = work / (str(row[1]) + '.png')
    assert row[10] == key_at(plan.centroid.x, plan.centroid.y, 1000)
    west, north, east, south = plan.bounds
    x, z = math.floor(west / .075) - 60, math.floor(north / .075) - 60
    w, h = math.ceil(east / .075) + 60 - x, math.ceil(south / .075) + 60 - z
    if not name.exists():
        rgb = np.zeros((h, w, 3), dtype=np.uint8)
        b = 0
        while b < h:
            a = 0
            while a < w:
                u, v = (x + a + .5) * .075, (z + b + .5) * .075
                key = key_at(u, v, 1000)
                with rio.open('/vsicurl/' + IMAGERY + key + '.tiff') as src:
                    assert src.res == (.075, .075) and src.crs.to_epsg() == 2193
                    j, i = src.index(1756000 + u, 5919600 - v)
                    dw, dh = min(src.width - i, w - a), min(src.height - j, h - b)
                    assert 0 <= i and 0 <= j and dw > 0 and dh > 0
                    chip = src.read((1, 2, 3), window=rio.windows.Window(i, j, dw, dh))
                    rgb[b:b+dh, a:a+dw] = chip.transpose(1, 2, 0)
                a += dw
            b += dh
        Image.fromarray(rgb).save(name)
    rgb = np.asarray(Image.open(name))
    assert rgb.shape == (h, w, 3)
    j, i = np.indices((h, w))
    inside = sh.contains_xy(plan, (x + i + .5) * .075, (z + j + .5) * .075)
    assert rgb[inside].max(axis=1).min() > 0


def buildings(source, plans, rows):
    tree = sh.STRtree(plans)
    occupied = set()
    with gzip.open(source) as stream:
        for line in stream:
            way, ring, tags = json.loads(line)
            if tags.get('building') == 'no':
                continue
            x, y = zip(*ring)
            bounds = sh.box(min(x) - 1756000.61, 5919599.39 - max(y),
                            max(x) - 1755999.39, 5919600.61 - min(y))
            nearby = tree.query(bounds)
            if not len(nearby):
                continue
            feature = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
            if not feature.is_valid:
                feature = sh.make_valid(feature)
            for i in nearby:
                plan, row = plans[i], rows[i]
                if row[16] == 'cafe' and row[18] == way:
                    assert tags.get('amenity') == 'cafe' and tags.get('building') == 'container'
                    assert tags.get('name') == row[17]
                    assert plan.intersection(feature).area >= 30
                    occupied.add(row[1])
                else:
                    gap = plan.distance(feature)
                    # Two open paths pass beside a separate canopy.
                    assert gap >= .61 or (tags.get('building') == 'roof' and gap > .45), (way, row[1])
    assert occupied == {r[1] for r in rows if r[16] == 'cafe'}


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('ways', type=Path)
    parser.add_argument('--images', action='store_true', help='retrieve native colour chips for visual inspection')
    args = parser.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    records = json.loads(Path(__file__).with_name('plaza-review.json').read_text())
    features = outlines(args.work, records)
    plans = []
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='1'):
        for row in records:
            p = outline(row, features[row[1]])
            elevations(args.survey, row, p)
            if args.images:
                imagery(args.work, row, p)
            plans.append(p)
            print(row[1], row[17], row[11:16])
    buildings(args.ways, plans, records)
    print(len(plans), 'reviewed outlines')
