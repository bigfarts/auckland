"""Check public pavilion fits against their source and 2024 held-out surface cells."""
from argparse import ArgumentParser
from pathlib import Path
import gzip
import json
import math
import subprocess

import numpy as np
from PIL import Image
import rasterio as rio
import shapely as sh
from garage_chips import key_at
from open_paving import sheet
from plaza_survey import imagery


def heights(root, plan):
    x, z, u, v = plan.bounds
    key = key_at(x, z)
    a, b = math.floor(x) - 2, math.floor(z) - 2
    w, h = math.ceil(u) - a + 2, math.ceil(v) - b + 2
    data = []
    for layer in ('dem', 'dsm'):
        with rio.open(root / layer / (key + '.tiff')) as src:
            assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
            j, i = src.index(1756000.5 + a, 5919599.5 - b)
            raster = src.read(1, window=rio.windows.Window(i, j, w, h), masked=True)
            assert raster.shape == (h, w) and not raster.mask.any()
            data.append(raster.data)
    dz, dx = np.indices((h, w))
    east, south = a + dx + .5, b + dz + .5
    mask = sh.contains_xy(plan, east, south)
    return np.column_stack([east[mask], south[mask]]), data[0][mask], data[1][mask]


def photo(root, ident, plan):
    row = [None, ident] + [None] * 8 + [key_at(*plan.centroid.coords[0], 1000)]
    imagery(root, row, plan)
    rgb = np.asarray(Image.open(root / f'{ident}.png'))
    dz, dx = np.indices(rgb.shape[:2])
    west, north = plan.bounds[:2]
    x = (math.floor(west / .075) - 60 + dx + .5) * .075
    z = (math.floor(north / .075) - 60 + dz + .5) * .075
    inside = sh.contains_xy(plan, x, z)
    return rgb[inside], np.column_stack([x[inside], z[inside]])


def container(site, osm, p, points, above, images):
    r = site['r']
    ring, tags = osm[site['way']]
    assert tags['building'] == 'container' and tags['name'] == r[9] and tags['roof:colour'] == 'red'
    surveyed = sh.Polygon((np.array(ring) - [1756000, 5919600]) * [1, -1])
    assert p.hausdorff_distance(surveyed) < .08
    assert len(above) == 86 and above.min() > 3.16
    # Fit a clipped hip from the nominal gable axis. Hold every fifth
    # cell out of the ridge, pitch and elevation fit.
    corners = np.array(p.exterior.coords[:-1])
    dx, dz = corners[1] - corners[2]
    axis = round(math.atan2(dz, dx) * 720 / math.pi)
    angle = axis * math.pi / 720
    c, s = math.cos(angle), math.sin(angle)
    u, v = ((points - corners.min(axis=0)) @ np.array([[c, -s], [s, c]])).T
    fit = (points[:, 0] + 3 * points[:, 1]) % 5 != 2
    a, b, j = np.meshgrid(np.arange(47, 104, 2), np.arange(98, 145, 2), np.arange(-10, 14))
    keep = a + 4 <= b
    a, b, j = (values[keep].ravel() for values in (a, b, j))
    distance = np.maximum(np.maximum(a[:, None] * .1 - u[fit], u[fit] - b[:, None] * .1),
                          abs(v[fit] - j[:, None] * .1))
    best = (np.inf,)
    for slope in range(13, 35):
        levels = above[fit] + distance * (slope * .01)
        peak = np.round(np.mean(levels, axis=1), 1)
        error = np.mean(np.minimum((levels - peak[:, None]) ** 2, .35 ** 2), axis=1)
        i = np.argmin(error)
        if error[i] < best[0]:
            best = (error[i], slope, a[i], b[i], j[i], peak[i])
    _, slope, a, b, offset, peak = best
    assert [axis, slope, round(10 * peak) - r[3], a, b, offset] == r[12]
    predicted = peak - slope * .01 * np.maximum(np.maximum(a * .1 - u, u - b * .1), abs(v - offset * .1))
    residuals = abs(above[~fit] - predicted[~fit])
    assert residuals.size == 17 and np.median(residuals) < .065 and max(residuals) < .2
    if images:
        rgb, _ = images
        red, green, blue = rgb.T
        assert ((red > 145) & (red > 1.25 * green) & (red > 1.26 * blue)).mean() > .89
    print('Container', r[0], 'way', site['way'], 'median held-out error', round(np.median(residuals), 3))


def awning(site, osm, p, points, roof, images):
    r = site['r']
    assert len(points) == 124 and abs(p.area - 123) < .01
    # One venue lies behind the canvas and an unrelated long covered
    # walk runs along the east edge. Neither overlaps the new cover.
    for way in (28899360, 464283850):
        ring, tags = osm[way]
        nearby = sh.Polygon((np.array(ring) - [1756000, 5919600]) * [1, -1])
        assert nearby.is_valid and p.distance(nearby) > .5
    a, b, c, d = np.asarray(p.exterior.coords[:-1])
    assert np.allclose(b - a, c - d)
    inv = np.linalg.inv(np.vstack([b - a, d - a]))
    depth = ((points - a) @ inv)[:, 1]
    fit = (points[:, 0] + 3 * points[:, 1]) % 5 != 2
    # Joint fit of the two edge elevations, clipped against the
    # overhanging tree canopy. Test all cells, including tree returns.
    low, high = np.triu_indices(25, k=1)
    low, high = low + 55, high + 55
    slope = low[:, None] + (high - low)[:, None] * depth
    residuals = abs(roof - .1 * slope)
    i = np.argmin(np.mean(np.minimum(residuals[:, fit], .35) ** 2, axis=1))
    assert [low[i], high[i]] == [r[2] + r[3], r[2] + r[4]]
    err = residuals[i, ~fit]
    assert err.size == 25 and np.median(err) < .035 and (err < .3).sum() >= 23
    if images:
        rgb, pix = images
        along, depth = ((pix - a) @ inv).T
        folds = site['awning']['folds']
        keep = (along > .1) & (along < .96)

        def value(k):
            return np.median(rgb[keep & (abs(depth * folds - k) < .11)])

        light = [value(k + .08) for k in range(1, folds)]
        shade = [value(k + .58) for k in range(folds)]
        assert min(light) > 228 and max(shade) < 198 and min(shade) > 148
    print('Awning', r[0], 'median held-out error', round(np.median(err), 3), 'maximum', round(max(err), 2))


def verify(args):
    query = "import {pavilionPages} from './src/auckland/architecture-pavilion-data.js';console.log(JSON.stringify(pavilionPages))"
    pages = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', query]))
    ids = {site['way'] for page in pages.values() for site in page['sites'] if site.get('way')}
    ids.update((28899360, 464283850))
    with gzip.open(args.ways) as data:
        ways = {fid:(ring, tags) for fid, ring, tags in map(json.loads, data) if fid in ids}
    for key, page in pages.items():
        origin = np.array(list(map(int, key.split('_')))) * 1200
        for site in page['sites']:
            r = site['r']
            original = next(q for q in sheet(key)['b'] if q[0] == r[0])
            p = sh.Polygon(np.array(r[1]).reshape(-1, 2) * .1 + origin)
            old = sh.Polygon(np.array(original[1]).reshape(-1, 2) * .1 + origin)
            assert p.is_valid and p.intersection(old).area > 30
            points, ground, roof = heights(args.survey, p)
            assert (roof - ground > 2.25).all()
            images = photo(args.work, r[0], p) if args.images else None
            if 'container' in site:
                container(site, ways, p, points, roof - r[2] * .1, images)
            elif 'awning' in site:
                _, g, h = heights(args.survey, old)
                assert len(g) == 689 and (abs(h - g) < .35).sum() == 470 and (h - g > 2.25).sum() == 192
                awning(site, ways, p, points, roof, images)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('ways', type=Path)
    parser.add_argument('--images', action='store_true')
    options = parser.parse_args()
    options.work.mkdir(exist_ok=True, parents=True)
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='1'):
        verify(options)
