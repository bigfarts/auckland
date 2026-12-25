"""Measure apparently isolated generated panels on clear ground."""

import json
import math
from pathlib import Path
from argparse import ArgumentParser
from itertools import groupby

import numpy as np
import rasterio as rio
from drive_sides import tiles, palette


def project(row, origin, step):
    x = (row['ax'] + row['bx']) * 0.5 - origin[0]
    z = (row['az'] + row['bz']) * 0.5 - origin[1]
    dx = row['bx'] - row['ax']
    dz = row['bz'] - row['az']
    width = math.hypot(dx, dz)
    span = int(3 / step) + 1
    u, v = math.floor(x / step), math.floor(z / step)
    j, i = np.mgrid[v - span : v + span + 1, u - span : u + span + 1].reshape(2, -1)
    X = (i + 0.5) * step - x
    Z = (j + 0.5) * step - z
    along = (X * dx + Z * dz) / width
    across = (Z * dx - X * dz) / width
    return i, j, np.abs(along) - width * 0.5, across


def measure(q, origin, ortho, surface, terrain):
    i, j, u, v = project(q, origin, 1.0)
    mask = (u < 0.66) & (np.abs(v) < 1.14)
    if mask.sum() < 4 or min(i) < 0 or min(j) < 0 or max(i) >= 1200 or max(j) >= 1200:
        return
    roof = surface[j[mask], i[mask]]
    ground = terrain[j[mask], i[mask]]
    if np.min(ground) < -30 or np.min(roof) < -30 or not np.isfinite(roof - ground).all():
        return
    height = roof - ground
    rise = np.ptp(ground)
    i, j, u, v = project(q, origin, 0.6)
    blue, green, red = ortho[1 + j, 1 + i].astype('f4').T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    swatch = (2 * green - blue - red) / (light + 1)
    centre = (u < 0.2) & (np.abs(v) < 0.49)
    left = (u < 0.2) & (v < -0.49) & (v > -1.2)
    right = (u < 0.2) & (v > 0.49) & (v < 1.2)
    region = centre | left | right
    if centre.sum() < 2 or min(left.sum(), right.sum()) < 2 or np.min(light[region]) <= 1:
        return
    ordinary = np.median(light[region])
    contrast = np.max(np.abs(light[centre] - ordinary)) / ordinary
    delta = abs(np.median(light[left]) - np.median(light[right])) / ordinary
    spread = np.ptp(swatch[region])
    shade = np.min(light[region]) / ordinary
    near = swatch[region]
    return [
        round(float(v), 3)
        for v in (
            mask.sum(),
            np.min(height),
            np.max(height),
            rise,
            centre.sum(),
            region.sum(),
            ordinary,
            contrast,
            delta,
            spread,
            shade,
            np.median(near),
        )
    ]


def check(rows, base):
    atlas = tiles(base)
    for key, items in groupby(map(json.loads, rows.open()), lambda q: q['key']):
        if key not in atlas:
            continue
        origin = np.array(key.split('_'), int) * 1200

        def raster(name):
            with rio.open(base / name / atlas[key]) as ds:
                assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
                return ds.read(
                    1,
                    window=rio.windows.Window(
                        1756000 + origin[0] - ds.bounds.left,
                        origin[1] + ds.bounds.top - 5919600,
                        1200,
                        1200,
                    ),
                )

        surface, terrain = raster('dsm'), raster('dem')
        ortho = palette.read_page(key, 1)
        for q in items:
            data = measure(q, origin, ortho, surface, terrain)
            if data:
                print(json.dumps(dict(q, measure=data), separators=(',', ':')))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    check(args.rows, args.source)
