"""Optional source audit after generating the roof corrections with --work.

  python test/architecture-eaves.py WORK [--tiles TILES.txt]

TILES contains one local LINZ Auckland 2024 LAZ path per line, NZTM2000,
NZVD2016. The raster solver never reads these classified point records.
The two products can come from the same flight. Average per building to
prevent a large commercial roof from outweighing a whole street.
"""
from argparse import ArgumentParser
from collections import defaultdict
from functools import lru_cache
import json
from pathlib import Path

import numpy as np
import shapely as sh


def class6(path):
    import laspy
    selection = laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs,
                    decompression_selection=selection) as source:
        chunks = []
        for batch in source.chunk_iterator(1 << 20):
            points = batch[np.asarray(batch.classification) == 6]
            if len(points):
                chunks.append(np.column_stack([np.asarray(points.x) - 1756000,
                                               5919600 - np.asarray(points.y),
                                               np.asarray(points.z)]))
        if chunks:
            return np.vstack(chunks).T


def blocks(files):
    import laspy
    boxes = {}
    for name in files:
        with laspy.open(name, laz_backend=laspy.LazBackend.Lazrs) as source:
            h = source.header
            a, b = h.mins[:2]
            c, d = h.maxs[:2]
            key = tuple(np.rint([a - 1756000, 5919600 - d, c - 1756000, 5919600 - b]))
            if key not in boxes or boxes[key][0] < h.point_count:
                boxes[key] = h.point_count, name
    return boxes


def sample(points, poly, model, fit):
    x, z, y = points
    left, top, right, bottom = poly.bounds
    hit = (x > left) & (z > top) & (x < right) & (z < bottom)
    x, z, y = x[hit], z[hit], y[hit]
    inside = sh.contains_xy(poly, x, z)
    if inside.sum() < max(50, 1.4 * poly.area):
        return
    x, z, y = x[inside], z[inside], y[inside] - model['base']
    inner = sh.contains_xy(poly.buffer(-.65), x, z)
    if inner.sum() < 23 or (~inner).sum() < 13:
        return
    f = np.clip(np.minimum.reduce([a * x + b * z + c for a, b, c in model['planes']]), 0, 1)
    old = np.abs(y - model['wall'] - (model['peak'] - model['wall']) * f)
    new = np.abs(y - .1 * (fit['wall'] + (fit['peak'] - fit['wall']) * f))
    return [len(x), old.mean(), new.mean(), old[~inner].mean(), new[~inner].mean(),
            np.median(old[inner]), np.median(new[inner])]


def audit(work, fits, tiles):
    @lru_cache(8)
    def catalogue(page):
        rows = json.loads((work / 'plates' / (page + '.json')).read_bytes())
        return {m['id']: m for m in rows}

    seen, results = set(), []
    for bounds, (_, path) in sorted(tiles.items()):
        left, top, right, bottom = bounds
        boundary = sh.box(left + .5, top + .5, right - .5, bottom - .5)
        points = None
        for fit in fits:
            if fit['id'] in seen or not (left < fit['x'] < right and top < fit['z'] < bottom):
                continue
            model = catalogue(fit['key'])[fit['id']]
            poly = sh.Polygon(model['ring'])
            if not boundary.contains(poly):
                continue
            if points is None:
                points = class6(path)
                if points is None:
                    break
            trial = sample(points, poly, model, fit)
            if trial:
                results.append(trial)
                seen.add(fit['id'])
    if not results:
        raise ValueError('No full building coverage in the supplied laser flights')
    n, before, after, rim0, rim1, core0, core1 = np.asarray(results).T
    print('Laser buildings, points, improved', len(before), int(n.sum()), int((after < before).sum()))
    print('Whole roof mean absolute error in metres', before.mean(), after.mean())
    print('Outer 65 cm mean absolute error in metres', rim0.mean(), rim1.mean())
    print('Core median absolute error in metres', core0.mean(), core1.mean())
    if len(results) >= 20:
        assert after.mean() < before.mean() and rim1.mean() < rim0.mean() and core1.mean() < core0.mean()


def report(fits):
    counts = defaultdict(int)
    ids = set()
    for f in fits:
        assert f['id'] not in ids and f['form'] in range(4)
        assert f['n'] >= 16 and 3 <= f['check'] < f['n']
        assert f['after'] <= .813 * f['before'] + .001
        assert f['before'] - f['after'] >= .066 - 1e-8
        assert f['wall'] >= 21 and f['peak'] >= f['wall']
        assert f['form'] or f['wall'] == f['peak']
        counts[f['kind']] += 1
        ids.add(f['id'])
    print('Buildings, pages, by use', len(fits), len({q['key'] for q in fits}), dict(counts))
    print('Held-out 1 m cells', sum(q['check'] for q in fits))
    print('Mean held-out absolute error capped at 1.37 m',
          np.mean([q['before'] for q in fits]), np.mean([q['after'] for q in fits]))


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('work', type=Path)
    cli.add_argument('--tiles', type=Path)
    args = cli.parse_args()
    fits = json.loads((args.work / 'accepted.json').read_bytes())
    report(fits)
    if args.tiles:
        names = [q.strip() for q in args.tiles.read_text().splitlines() if q.strip()]
        audit(args.work, fits, blocks(names))
