"""Measure parking roofs independently of the rooms below the main roof.

Replay the reviewed subset and optionally count broad, unreviewed candidates.
Only the existing filtered OSM ways and public surveys are needed. See open-bays.md.
"""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import base64
import gzip
import json
import math
import re

import numpy as np
import rasterio as rio
import shapely as sh
from replacement_sites import photo, tiles

SOURCE = Path('Auckland-data')
HERE = Path(__file__).with_suffix('.json')


def outlines(path):
    with gzip.open(path) as f:
        for line in f:
            if b'carport' not in line:
                continue
            way, ring, tags = json.loads(line)
            if tags.get('building') != 'carport' or len(ring) < 4 or ring[0] != ring[-1]:
                continue
            p = sh.Polygon([(x-1756000, 5919600-z) for x, z in ring])
            if p.is_valid and 7.5 < p.area < 325:
                yield way, p


def inventory(pages, ways):
    # Positive-use labels only. An ordinary roof, garage or parking
    # space does not imply an open-sided structure.
    source = Path('src/auckland/architecture-service-plan.js').read_text()
    section = source.split("register('carport',[")[1].split("])")[0]
    active = set(map(int, re.findall(r'-?\d+', section)))
    tree = sh.STRtree(list(ways.values()))
    biggest = {}
    with open(pages) as f:
        for line in f:
            key, rows = json.loads(line)
            x, z = [int(i)*1200 for i in key.split('_')]
            if not len(tree.query(sh.box(x-32, z-32, x+1232, z+1232))):
                continue
            for row in rows:
                a, d = row[8][::2], row[8][1::2]
                box = sh.box(x+min(a)*.1, z+min(d)*.1, x+max(a)*.1, z+max(d)*.1)
                for k in tree.query(box):
                    q = tree.geometries[k]
                    p = sh.Polygon(np.array(row[8]).reshape(-1, 2)*.1 + [x, z])
                    if not p.is_valid:
                        continue
                    area = p.intersection(q).area
                    coverage = area/q.area
                    if coverage < .06 or (k in biggest and coverage <= biggest[k][0]):
                        continue
                    score = area/(p.area + q.area - area)
                    status = 'other'
                    if row[0] in active:
                        status = 'existing'
                    elif row[2] == 9 and score > .74:
                        status = 'outbuilding'
                    elif row[2] in (1, 2) and coverage > .72 and area/p.area < .43:
                        status = 'part of home'
                    biggest[k] = coverage, status
    print('Small mapped carports', len(ways), Counter(t for _, t in biggest.values()),
          'unmatched', len(ways) - len(biggest))


def edges(row, clip):
    p = np.asarray(row[1]).reshape(-1, 2)*.1
    if sh.is_ccw(sh.Polygon(p).exterior):
        p = p[::-1]
    if not clip:
        assert row[6] == 9 and len(p) == 4
        return p
    k, a, b = clip
    assert row[6] in (1, 2) and 0 < k < len(p)-2
    left = p[k] + (p[k-1]-p[k])*(a*.0001)
    right = p[k+1] + (p[k+2]-p[k+1])*(b*.0001)
    part = np.array([left, p[k], p[k+1], right])
    solid = sh.Polygon(np.vstack([p[:k], left, right, p[k+2:]]))
    assert solid.is_valid and solid.area > 48
    assert abs(solid.area + sh.Polygon(part).area - sh.Polygon(p).area) < .001
    return part


def sample(shape, margin, step):
    a, b, c, d = shape.bounds
    x, z = np.meshgrid(np.arange(math.floor(a/step), math.ceil(c/step)),
                       np.arange(math.floor(b/step), math.ceil(d/step)))
    u, v = (x+.5)*step, (z+.5)*step
    mask = sh.contains_xy(shape.buffer(-margin), u, v)
    return x[mask], z[mask], u[mask], v[mask]


def measure(surveys, lookup, ways, record):
    ident, key, way, lane, _, end, clip = record
    i, j = map(int, key.split('_'))
    offset = np.array([i, j])*1200
    packet = (SOURCE/'sheets'/(key+'.js')).read_bytes()
    raw = gzip.decompress(base64.b64decode(packet.split(b'"')[3]))
    sheet = json.loads(raw[-int.from_bytes(raw[16:20], 'little'):])
    row = next(r for r in sheet['b'] if r[0] == ident)
    assert row[7] == 1 and not any(row[9:12])
    ring = edges(row, clip)
    shape = sh.Polygon(ring)
    tag = sh.Polygon(np.array(ways[way].exterior.coords) - offset)
    ratio = shape.intersection(tag).area/shape.union(tag).area
    assert ratio > .76 and shape.area > 12
    # Count nearby points, never retain an address string. Check both
    # sides of a sheet boundary for a freestanding carport.
    for ax in (-1, 0, 1):
        for az in (-1, 0, 1):
            shift = np.array([ax, az])*1200
            if sh.box(*shift, *(shift+1200)).distance(shape) > .75:
                continue
            page = SOURCE/'sheets'/f'{i+ax}_{j+az}.js'
            data = gzip.decompress(base64.b64decode(page.read_bytes().split(b'"')[3]))
            addresses = json.loads(data[-int.from_bytes(data[16:20], 'little'):]).get('d', [])
            assert all(shape.distance(sh.Point(shift + [x, z])) > .73 for x, z, *_ in addresses)
    route = next(q for q in sheet['r'] if q[0] == lane)
    assert route[1] == 21 and not route[4] & 6
    centre = (ring[end]+ring[(end+1) % 4])*.5
    clearance = sh.LineString(np.array(route[7]).reshape(-1, 2)*.05).distance(sh.Point(centre))
    assert clearance < 1.12

    x, z, u, v = sample(shape, .435, 1)
    assert len(x) >= 10
    values = []
    for folder in ('dsm', 'dem'):
        with rio.open(surveys/folder/lookup[key]) as ds:
            ox = 1756000 + offset[0] - int(ds.bounds.left)
            oz = int(ds.bounds.top) - 5919600 + offset[1]
            block = ds.read(1, window=rio.windows.Window(ox, oz, 1200, 1200))
            values.append(block[z, x].astype(float) - row[2]*.1)
    roof, ground = values
    assert 2.18 < np.median(roof-ground) < 3.35
    A = np.column_stack([np.ones_like(u), u-ring[0, 0], v-ring[0, 1]])
    check = (x+2*z) % 4 == 2
    assert check.sum() >= 2
    trial = np.linalg.lstsq(A[~check], roof[~check], rcond=None)[0]
    error = np.abs(A[check] @ trial - roof[check])
    assert max(error) < .17
    plane = np.linalg.lstsq(A, roof, rcond=None)[0]
    assert np.min(A @ plane - ground) > 1.96 and np.linalg.norm(plane[1:]) < .14
    assert np.quantile(abs(A @ plane - roof), .94) < .19
    controls = np.column_stack((x, z, np.rint(roof*1000))).astype(int).tolist()
    x, z, _, _ = sample(shape, .53, .6)
    rgb = np.rint(np.median(photo(key)[z+1, x+1], axis=0))
    r, g, b = (min(203, math.floor(v*.97-8.5)) for v in rgb)
    print(ident, 'overlap', round(ratio, 3), 'approach', round(clearance, 2),
          'pixels', len(A), 'check', len(error), 'worst', round(max(error), 3))
    return [ident, np.rint(plane*1000).astype(int).tolist(), r*65536+g*256+b, controls]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    parser.add_argument('ways', type=Path)
    parser.add_argument('result', type=Path)
    parser.add_argument('--inventory', type=Path)
    options = parser.parse_args()
    ways = dict(outlines(options.ways))
    if options.inventory:
        inventory(options.inventory, ways)
    layers = tiles(options.survey)
    fitted = [measure(options.survey, layers, ways, row) for row in json.loads(HERE.read_text())]
    options.result.write_text(json.dumps(fitted)+'\n')
