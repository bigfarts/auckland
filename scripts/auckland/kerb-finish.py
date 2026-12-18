"""Estimate the long sections of older bluestone kerb around Auckland.

python3 scripts/auckland/kerb-finish.py /path/to/survey/cache [--source=overlay.json] [--check]

The city has no per-kerb material in the packed survey. Use the relevant
Auckland Council character areas and adjacent established isthmus streets,
then screen for pale replacement concrete using the local radiometry of
the kerb and road. These are neighbourhood estimates, never an inventory.
Crossings, driveways and the channel are handled separately at render time.

Uses geography from architecture-character.py, GHS-BUILT-S epochs from
architecture-epochs.py and the matching 60 cm orthophoto pages. See
public/credits.txt for sources and limitations.
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict
import json
from pathlib import Path
import runpy

import cv2
import numpy as np
import shapely as sh

from forecourt_survey import objects, project, tiles

here = Path(__file__).resolve().parent
dest = project / 'src/auckland/streetscape-bluestone.js'
span = 1200


def development():
    # Already urban by 1975. Only use this as a filter in the fringe of
    # the old residential districts. New subdivisions retain concrete.
    text = (project / 'src/auckland/architecture-epochs-data.js').read_text()
    grid = {}
    for key, code in json.loads(text.split('epochs=')[1]).items():
        values = np.frombuffer(base64.b64decode(code), 'u1')
        age = np.repeat(values & 15, (values >> 4) + 1)
        grid[key] = (age == 1) | (age == 6)
    return grid


def districts(source):
    survey = runpy.run_path(str(here / 'architecture-character.py'))
    survey['areas'](source)  # Download if missing and validate the NZTM overlay.
    raw = json.loads(source.read_bytes())
    nearby, isthmus = [], []
    # Schedule 15 identifies surviving kerbing in the early commercial
    # centres and bungalow precincts. For the two old isthmus residential
    # types require corroborating photographic evidence as well.
    for feature in raw['features']:
        kind = feature['attributes']['TYPE']
        if kind not in {2, 3, 4, 7, 9, 10, 11, 12, 13, 14, 20, 21, 27, 34, 35, 38, 41, 44, 45, 46, 47}:
            continue
        edges = sh.MultiLineString(feature['geometry']['rings'])
        geometry = sh.make_valid(sh.build_area(edges))
        if kind in (2, 3, 4):
            isthmus.append(geometry)
        else:
            nearby.append(geometry)
    def mask(areas, radius):
        shape = sh.union_all(sh.buffer(areas, radius, quad_segs=20))
        sh.prepare(shape)
        return shape
    return mask(nearby, 18), (mask(isthmus, 18), mask(isthmus, 2100))


def road_pixels(sheet, established):
    # Probe both sides of named, low-speed roads. Keep a whole road way
    # together, merging the two sides and cuts at survey sheet boundaries.
    rows = []
    for osm, k, width, _, flags, speed, name, path in sheet['r']:
        if not name or k < 3 or k > 8 or flags & 94 or speed > 60:
            continue
        if width < 460 or width > 1840 or not flags & 128:
            continue
        points = np.reshape(path, (-1, 2)) * .05
        delta = np.diff(points, axis=0)
        length = np.linalg.norm(delta, axis=1)
        cumulative = np.r_[0., np.cumsum(length)]
        at = np.arange(.55, cumulative[-1], 1.12)
        if not len(at):
            continue
        j = np.searchsorted(cumulative, at, side='right') - 1
        axis = delta[j] / length[j, None]
        centre = points[j] + axis * (at - cumulative[j])[:, None]
        normal = axis[:, ::-1] * [1., -1.]
        for sign in (1, -1):
            out = normal * sign
            edge = centre + out * (width * .005)
            keep = ((edge > 3.1) & (edge < span - 3.1)).all(axis=1)
            x, z = edge[keep].T
            index = (x // 100 + (z // 100) * 12).astype(int)
            if len(x):
                rows.append(np.column_stack((x, z, out[keep], np.full(len(x), osm),
                                             established[index] & (k >= 5))))
    return np.concatenate(rows) if rows else None


def projection(path):
    data = base64.b64decode(path.read_bytes().split(b'"')[3])
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    return image[1:-1, 1:-1, ::-1]


def candidates(key, image, established, local, district):
    i, j = map(int, key.split('_'))
    x0, z0 = i * span, j * span
    X, Y = 1756000 + x0, 5919600 - z0
    tile = sh.box(X, Y - span, X + span, Y)
    centre, fringe = district
    if not (sh.intersects(local, tile) or sh.intersects(fringe, tile)):
        return
    rows = road_pixels(objects(tiles / (key + '.js')), established)
    if rows is None:
        return
    x, z, nx, nz, osm, old = rows.T
    e, n = X + x, Y - z
    historic = np.zeros(len(x), 'u1')
    historic[sh.contains_xy(fringe, e, n)] = 1
    historic[old == 0] = 0
    historic[sh.contains_xy(centre, e, n)] = 2
    historic[sh.contains_xy(local, e, n)] = 3
    if not historic.any():
        return
    a = projection(image)
    if len(a) < 1900:
        return
    offset = np.linspace(-3., 1.2, 15)
    u = (x[:, None] + nx[:, None] * offset) * len(a) / span - .5
    v = (z[:, None] + nz[:, None] * offset) * len(a) / span - .5
    # OpenCV's remap accepts fewer than 32,767 rows per call.
    rgb = np.concatenate([cv2.remap(a, u[k:k+16000].astype('f4'),
                                    v[k:k+16000].astype('f4'), cv2.INTER_LINEAR)
                          for k in range(0, len(u), 16000)])
    r, g, b = rgb.astype('f4').transpose(2, 0, 1)
    value = .223 * r + .672 * g + .105 * b
    road = np.median(value[:, 1:6], axis=1)
    kerb = value[:, 7:14].max(axis=1)
    # Exclude deep shade, bright vehicles, paint and trees. Compare the
    # kerb with its adjacent pavement on the same flight strip.
    clear = (road >= 64) & (road <= 155) & (np.ptp(value[:, 1:6], axis=1) < 29)
    clear &= (np.abs(r[:, 1:6] - g[:, 1:6]).max(axis=1) < 18)
    clear &= (np.abs(b[:, 1:6] - g[:, 1:6]).max(axis=1) < 20) & (kerb < 202)
    evidence = np.stack([historic, clear, kerb - road, road], axis=1)
    order = np.argsort(osm, kind='stable')
    for ix in np.split(order, np.flatnonzero(np.diff(osm[order])) + 1):
        yield int(osm[ix[0]]), evidence[ix]


def select(ways):
    stone = set()
    for osm, records in ways.items():
        hist, usable, contrast, road = np.concatenate(records).T
        if np.mean(hist > 0) < .75:
            continue
        keep = usable > 0
        if keep.sum() < max(14, .19 * len(usable)):
            continue
        area = np.median(hist)
        low, high = np.percentile(contrast[keep], (35, 72))
        # Lower the tolerance outside an established character precinct.
        # Bright replacement pours take priority even on older streets.
        if area == 3:
            accept = low < 32 and high < 56
        elif area >= 2:
            accept = low < 26 and high < 49
        else:
            # On older residential streets, renewed roadway binder can
            # increase the contrast at an otherwise dark kerb. Also
            # bound the absolute brightness of the kerb itself.
            level = np.median(road[keep])
            accept = (low < 25 and high < 49 and level < 126 and
                      level + low < 130 and level + high < 154)
        if accept:
            stone.add(osm)
    return stone


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    grid = development()
    local, district = districts(args.source or args.root / 'char-area.json')
    ways = defaultdict(list)
    n = 0
    for image in sorted((project / 'Auckland-data/detail').glob('*.js')):
        if image.stem not in grid:
            continue
        for osm, rows in candidates(image.stem, image, grid[image.stem], local, district):
            ways[osm].append(rows)
            n += len(rows)
    accepted = select(ways)
    encode = runpy.run_path(str(here / 'path-finish.py'))['encode']
    text = ("// Estimated from kerb-finish.py and the Auckland Council character overlay.\n"
            "// Delta-coded OpenStreetMap way IDs.\n"
            f"export default '{encode(accepted)}'\n")
    print(f'{len(accepted):,} probable bluestone ways, {len(ways):,} roads and {n:,} sample positions')
    if args.check:
        if dest.read_text() != text:
            raise SystemExit('Stale kerb survey')
    else:
        dest.write_text(text)


if __name__ == '__main__':
    main()
