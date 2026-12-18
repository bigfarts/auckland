"""Estimate the broad growth period of each Auckland neighbourhood.

    python -B scripts/auckland/architecture-epochs.py /path/to/cache

Uses only public built-up area rasters, sampled at five dates. An individual
building can be considerably newer or older than its surroundings. The map
is for small-scale architectural details, never a date on a particular
address. No property, title or valuation records are read.

European Commission, Joint Research Centre. Pesaresi & Politis (2023).
GHS-BUILT-S R2023A, https://doi.org/10.2905/9F06F36F-4B11-47EC-ABB0-4F8B7B1D72EA
© European Union 1995–2026, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
"""
from argparse import ArgumentParser
from base64 import b64decode, b64encode
import gzip
import json
from pathlib import Path
import zipfile

import cv2
import numpy as np
from pyproj import Transformer
from rasterio.io import MemoryFile
from rasterio.windows import Window
import requests

from common import E, N, SPAN

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'src/auckland/architecture-epochs-data.js'
URL = 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_BUILT_S_GLOBE_R2023A/'
YEARS = (1975, 1990, 2000, 2010, 2020)
STEP = 100
SIDE = SPAN // STEP


def cells():
    guide = ROOT / 'Auckland-data' / 'guide.js'
    data = json.loads(gzip.decompress(b64decode(guide.read_bytes().split(b'"')[3])))
    keys = sorted(data['cells'])
    xs, zs = np.asarray(keys).T
    west, north = int(xs.min() * SIDE), int(zs.min() * SIDE)
    width, height = (int(xs.max()) + 1) * SIDE - west, (int(zs.max()) + 1) * SIDE - north
    # A kilometre beyond the city limits keeps smoothing continuous right
    # up to the last parcel. No inland mask is needed for the source data.
    x, z = np.meshgrid(west + np.arange(-10, width + 10) + .5,
                       north + np.arange(-10, height + 10) + .5)
    xy = Transformer.from_crs(2193, 'ESRI:54009', always_xy=True)
    return keys, west, north, xy.transform(E + STEP * x, N - STEP * z)


def tile(cache, year):
    name = f'GHS_BUILT_S_E{year}_GLOBE_R2023A_54009_100'
    member = f'{name}_V1_0_R14_C34'
    path = cache / f'built{year}.zip'
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        response = requests.get(f'{URL}{name}/V1-0/tiles/{member}.zip', timeout=90)
        response.raise_for_status()
        path.write_bytes(response.content)
    with zipfile.ZipFile(path) as source:
        return MemoryFile(source.read(member + '.tif'))


def surface(cache, year, x, y):
    with tile(cache, year) as src, src.open() as grid:
        if grid.crs.to_string() != 'ESRI:54009':
            raise ValueError('Expected a World Mollweide raster')
        a, c = grid.index(x.min(), y.max())
        d, f = grid.index(x.max(), y.min())
        a, c = a - 2, c - 2
        window = Window(c, a, f - c + 3, d - a + 3)
        if a < 0 or c < 0 or d + 3 > grid.height or f + 3 > grid.width:
            raise ValueError('The requested region exceeds R14 C34')
        data = grid.read(1, window=window, masked=True).filled(0)
        transform = grid.window_transform(window)
        u = ((x - transform.c) / transform.a - .5).astype('float32')
        v = ((y - transform.f) / transform.e - .5).astype('float32')
        # The Mollweide map at 175°E is skewed relative to a street grid.
        # Do the neighbourhood averaging in NZTM, in physical metres.
        return cv2.remap(data.astype('float32'), u, v, cv2.INTER_LINEAR)


def periods(cache, points):
    stack = []
    for year in YEARS:
        area = surface(cache, year, *points)
        close = cv2.GaussianBlur(area, (9, 9), 1.12)
        broad = cv2.GaussianBlur(area, (19, 19), 2.76)
        stack.append(.15 * area + .51 * close + .34 * broad)
    # Use a majority of the 2020 footprint. A single early roof or a late
    # infill terrace will not alone change the architectural context.
    observed = stack[-1]
    period = (1 + np.argmax(np.asarray(stack) >= observed * .56, axis=0)).astype('uint8')
    # Separate low-density settlement from urban streets. Very low levels
    # give too little evidence to infer a useful date.
    period[observed < 925] += 5
    period[observed < 162] = 0
    return period[10:-10, 10:-10]


def encode(code):
    # Each record describes a constant run in one 12 x 12 sheet. Skip
    # pages with no evidence. Long runs are split into groups of 16.
    source = code.ravel()
    edges = np.flatnonzero(np.r_[True, source[1:] != source[:-1], True])
    counts = np.diff(edges)
    out = bytearray()
    for k, count in zip(edges, counts):
        q = int(source[k])
        while count > 16:
            out.append(q | 240)
            count -= 16
        out.append(q | ((int(count) - 1) << 4))
    decoded = bytes(v & 15 for v in out for j in range((v >> 4) + 1))
    if decoded != code.tobytes():
        raise AssertionError('Round-trip mismatch')
    return b64encode(out).decode('ascii')


def build(cache, dest):
    keys, west, north, points = cells()
    age = periods(cache, points)
    index = {}
    counts = np.zeros(11, dtype='int64')
    for i, j in keys:
        l, a = i * SIDE - west, j * SIDE - north
        mask = age[a:a + SIDE, l:l + SIDE]
        counts += np.bincount(mask.ravel(), minlength=len(counts))
        if mask.max():
            index[f'{i}_{j}'] = encode(mask)
    text = '// Derived from GHS-BUILT-S. See scripts/auckland/architecture-epochs.py.\n'
    text += 'export const epochs=' + json.dumps(index, separators=(',', ':')) + '\n'
    dest.write_text(text)
    print(len(index), 'sheets', len(text), 'characters')
    print('Bins by class', counts.tolist())


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--dest', type=Path, default=DEST)
    options = parser.parse_args()
    cv2.setNumThreads(1)
    build(options.cache, options.dest)
