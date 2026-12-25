"""Check generated vehicle strips against occupied boundary intervals."""

from argparse import ArgumentParser
from pathlib import Path
from itertools import groupby
import json
import numpy as np
import rasterio as rio
from drive_sides import palette, tiles, locations


def crossing(q):
    """Signed overlap at the real guide, measured along the title line."""
    p = q.get('guide')
    if not p:
        return
    a, b, c, d, half, _ = q['p']
    dx, dz = c - a, d - b
    length = np.hypot(dx, dz)
    nx, nz = dx / length, dz / length
    tx, tz = p['tx'], p['tz']
    dot = nz * tx - nx * tz
    if abs(dot) < 0.83:
        return
    x, z = p['ax'] - a, p['az'] - b
    gate = (x * tz - z * tx) / -dot
    at = (z * nx - x * nz) / dot
    if at < 1.08 or at > p['length'] - 1.08 or gate < 2.3 or gate > length - 1.2:
        return
    profile = p.get('profile', {})
    front = p.get('frontHint') or p.get('crest') or 0
    h = p['height'] or ((front or profile.get('hint') or p.get('coping') or 0) & 63) * 0.04
    if h < 0.52 or profile.get('open'):
        return
    slots = [(0, p['length'])]
    if not (front or p['height'] or p.get('coping')) and profile.get('hint'):
        slots = profile['runs']
    elif front >> 8:
        slots = [(0, ((front >> 8) & 255) / 8), ((front >> 16) / 8, p['length'])]
    elif profile.get('runs'):
        return
    r = max(min(right - at, at - left) for left, right in slots)
    return float(gate), float(at), float(r), float(h)


def survey(origin, q, image, dem, dsm):
    hit = crossing(q)
    if not hit:
        return
    gate, at, r, h = hit
    g = q['g']
    width = min(g[5] * 0.5 - 0.14, q['p'][4] - 0.23)
    # locations() keeps grid centres disjoint in the two samples.
    p = locations(origin, q['p'], 4, 0.6, False)
    if p is None:
        return

    def measure(control):
        i, j, u, v, run = locations(origin, q['p'], 4, 0.6, control)
        blue, green, red = image[j + 1, i + 1].astype('f4').T
        solar = 0.24 * red + 0.63 * green + 0.13 * blue
        forest = (
            ((green - red > 3) & (green - blue > 5))
            | ((green - blue > 13) & (green - red > -4))
            | ((green - blue > 24) & (green - red > -9))
        )
        hard = (
            (~forest)
            & (np.ptp(np.stack([red, green, blue]), axis=0) < 24)
            & (solar > 46)
            & (solar < 232)
        )
        excess = (2 * green - red - blue) / (1 + solar)
        main = (abs(v) < width) & (u > 1.02) & (u < gate - 0.42)
        edge = (abs(v) < width) & (abs(u - gate) < 0.99)
        near = (abs(v) < width) & (u > 1.02) & (u < min(4.9, gate - 0.42))
        middle = main & (abs(v) < 0.76)
        outside = (abs(v) < width) & (u > gate + 0.45) & (u < run - 1)
        if not control and (solar[main | edge] <= 1).any():
            return

        def frac(mask, scope):
            return round(float(mask[scope].mean()), 3) if scope.any() else -1.0

        def quant(data, scope, q):
            return round(float(np.quantile(data[scope], q)), 3) if scope.any() else -1.0

        colour = [
            int(main.sum()),
            frac(forest, main),
            frac(hard, main),
            frac(forest, near),
            frac(hard, edge),
            frac(hard, outside),
            quant(excess, middle, 0.5),
            quant(excess, main, 0.25),
            quant(solar, main, 0.5),
        ]
        i, j, u, v, run = locations(origin, q['p'], 4, 1, control)
        h = dsm[j, i] - dem[j, i]
        ok = (dem[j, i] > -30) & (dsm[j, i] > -30) & np.isfinite(h)
        barrier = (abs(v) < width) & (abs(u - gate) < 1.16)
        base = (abs(v) < width) & (u > 1.13) & (u < gate - 1.22)
        roof = (abs(v) < width) & (u < -0.94) & (u > -3.44)
        if not ok[base | roof | barrier].all():
            return
        relief = [
            int(barrier.sum()),
            frac(h > 0.53, barrier),
            frac(h < 0.47, base),
            frac(h > 1.83, roof),
            quant(h, barrier, 0.5),
            quant(h, barrier, 0.9),
        ]
        return colour, relief

    fit, test = measure(False), measure(True)
    if fit and test:
        return [*[round(v, 3) for v in hit], *fit, *test]


def run(input, source):
    atlas = tiles(source)
    for key, rows in groupby(map(json.loads, input.open()), lambda q: q['key']):
        if key not in atlas:
            continue
        origin = np.array(key.split('_'), int) * 1200

        def raster(name):
            with rio.open(source / name / atlas[key]) as dataset:
                assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
                return dataset.read(
                    1,
                    window=rio.windows.Window(
                        1756000 + origin[0] - dataset.bounds.left,
                        origin[1] + dataset.bounds.top - 5919600,
                        1200,
                        1200,
                    ),
                )

        photo = palette.read_page(key, 1)
        if photo.shape[0] != 2002:
            continue
        dem, dsm = raster('dem'), raster('dsm')
        for q in rows:
            result = survey(origin, q, photo, dem, dsm)
            if result:
                print(json.dumps(dict(q, measure=result), separators=(',', ':')))


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('source', type=Path)
    args = parser.parse_args()
    run(args.rows, args.source)
