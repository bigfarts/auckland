"""Replay the checks for roof-only ways and the recovered Long Bay site."""
import base64
import gzip
from io import BytesIO
import json
from pathlib import Path
from subprocess import check_output
import sys

import numpy as np
from PIL import Image
import rasterio as rio
from scipy.optimize import least_squares
import shapely as sh

root = Path(__file__).resolve().parents[2]
code = """
import {identityPages} from './src/auckland/architecture-identity-data.js'
const rows=Object.entries(identityPages).flatMap(([key,page])=>page.sites
  .filter(s=>s.adjacent||s.source[0]===-434946798)
  .map(s=>[key,s.source,s.level,s.addition]))
console.log(JSON.stringify(rows))
"""
rows = json.loads(check_output(['node', '--input-type=module', '-e', code], cwd=root))
tiles = {'-1_-16': 'BA31_10000_0205', '-1_-6': 'BA31_10000_0305',
         '0_0': 'BA32_10000_0401', '1_-1': 'BA32_10000_0401'}
ids = {-r[0] for key, source, _, extra in rows for r in [source, extra] if r}
with gzip.open(sys.argv[1]) as f:
    ways = {way: (path, tags) for way, path, tags in map(json.loads, f) if way in ids}


def polygon(r):
    pts = np.array(r[1]).reshape(-1, 2) * .1 + origin
    path, tags = ways[-r[0]]
    polygon = sh.Polygon(pts)
    linked = sh.Polygon([(x - 1756000, 5919600 - y) for x, y in path])
    iou = polygon.intersection(linked).area / polygon.union(linked).area
    assert iou >= .93 and polygon.hausdorff_distance(linked) < .39
    return polygon, tags


def grid(p, inset):
    a, b, c, d = p.bounds
    x, z = np.meshgrid(np.arange(np.floor(a), np.ceil(c)) + .5,
                       np.arange(np.floor(b), np.ceil(d)) + .5)
    return x, z, sh.contains_xy(p.buffer(-inset), x, z)


def sample(layer, x, z):
    with rio.open(Path(sys.argv[2]) / layer / (tiles[key] + '.tiff')) as ds:
        assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
        return np.array([v[0] for v in ds.sample(zip(1756000 + x, 5919600 - z))])


def roof_fit(row, p):
    x, z, inside = grid(p, .65)
    x, z = x[inside], z[inside]
    train = (x * 2 + z * 4).astype(int) % 5 != 0
    ground, top = sample('dem', x, z), sample('dsm', x, z)
    assert round(float(np.median(ground))*10) == row[2]
    angle = np.pi * row[12][0] / 720
    v = -(x - p.bounds[0]) * np.sin(angle) + (z - p.bounds[1]) * np.cos(angle)

    def model(params):
        k, l, a, b, s, t = params
        return np.maximum(a-s*abs(v-k), b-t*abs(v-l))

    fit = least_squares(lambda q: (model(q)-top)[train], [-10, -3, 30, 30, .74, .74],
                        loss='soft_l1', f_scale=.125).x
    s, a, _, _, k, t, b, _, _, l = row[12][1:]
    base = row[2] + row[3]
    expected = [k, l, a + base, b + base, s, t]
    scale = np.array([10]*4 + [100]*2)
    assert np.all(np.rint(fit * scale) == expected)
    held = np.abs(model(expected / scale) - top)[~train]
    print(row[0], 'fit', int(train.sum()), 'held out', len(held),
          'median and P90 error', np.round(np.percentile(held, [50, 90]), 3))
    assert len(held) > 85 and np.percentile(held, 90) < .21

    # The detail page stores a 0.6 m grid with a one-pixel border.
    raw = (root / 'Auckland-data/detail' / (key + '.js')).read_bytes().split(b'"')[3]
    image = np.asarray(Image.open(BytesIO(base64.b64decode(raw))))
    left, top, right, bottom = np.array(p.bounds) - np.tile(origin, 2)
    i, j = np.meshgrid(np.arange(int(left/.6), int(right/.6)+1),
                       np.arange(int(top/.6), int(bottom/.6)+1))
    inner = sh.contains_xy(p.buffer(-.9), origin[0]+(i+.5)*.6, origin[1]+(j+.5)*.6)
    r, g, b = np.median(image[j+1, i+1][inner], axis=0).astype(int)
    assert r*65536+g*256+b == row[5]


for key, source, level, extra in rows:
    origin = np.array(list(map(int, key.split('_'))))*1200
    p, tags = polygon(source)
    assert tags['building'] == 'roof' and tags['layer'] == '1'
    x, z, mask = grid(p, .43)
    heights = sample('dsm', x[mask], z[mask])
    print(source[0], len(heights), 'P10, median, P90',
          np.round(np.percentile(heights, [10, 50, 90]), 3))
    assert len(heights) >= 30 and abs(np.median(heights)-level/10) < .06
    if extra:
        host, use = polygon(extra)
        assert use['building'] == 'yes' and host.intersection(p).area < .01
        assert host.intersection(p).length > 50
        roof_fit(extra, host)
