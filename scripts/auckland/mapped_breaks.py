"""Detached OSM houses with measured roof breaks along closely spaced sides.

Use the pre-addition inventory and dated source files in mapped-breaks.md.
"""
from argparse import ArgumentParser
from collections import Counter
import gzip
from itertools import groupby
import json
import math
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh

from infill_fit import objects
from replacement_sites import analyse, asmask, bucket, candidates, load, polygon, polygons, tiles
from residual_homes import verify


def pairs(q, p, top, ground, x, z, image, collar):
    # An open collar alone can be misleading in a close subdivision.
    # Pair each optical edge with a LiDAR transect normal to the same
    # wall. Bin by the four compass directions of the building so that
    # a high-contrast front edge cannot mask a continuous rear roof.
    ring = np.asarray(p.exterior.coords)
    if not p.exterior.is_ccw:
        ring = ring[::-1]
    vectors = np.diff(ring, axis=0)
    axis = vectors[np.linalg.norm(vectors, axis=1).argmax()]
    angle = math.atan2(axis[1], axis[0])
    sides, lengths, samples, normals = [], [], [], []
    for a, b in zip(ring, ring[1:]):
        length = np.linalg.norm(b - a)
        if length < 1.1:
            continue
        normal = (b - a)[::-1] * [1, -1] / length
        ray = math.atan2(normal[1], normal[0])
        count = math.ceil(length / .69)
        sides.extend([round((ray - angle) / (math.pi * .5)) % 4] * count)
        lengths.extend([length / count] * count)
        samples.append(np.linspace(a, b, 2 + count)[1:-1])
        normals.extend([normal] * count)
    if not samples:
        return False
    points, normal = np.vstack(samples), np.asarray(normals)
    inside, outside = points - .94 * normal, points + 1.06 * normal
    valid = asmask(p, *inside.T) & ~asmask(p, *outside.T)

    def observe(pos):
        u, v = np.floor(pos - [x, z]).astype(int).T
        a = top[v, u]
        return a, a - ground[v, u]

    def colour(pos):
        u, v = np.floor(pos / .6).astype(int).T + 1
        return image[v, u].astype(float)

    # The metre raster can straddle the verge of both neighbouring roofs.
    # Accept a distinct low return within 1.86 m before the next roof.
    surface, height = observe(inside)
    step = np.zeros(len(valid), dtype=bool)
    for d in (.67, 1.06, 1.46, 1.86):
        low, clearance = observe(points + normal * d)
        step |= valid & (surface - low > 1.4) & (height > 2.25) & (clearance < 2.21)
    optical = valid & (np.mean(np.abs(colour(inside) - colour(outside)), axis=1) > 17)
    valid_length = np.asarray(lengths) * valid

    def fraction(mask, sector=True):
        weight = valid_length * sector
        return round(1000 * float(weight[mask].sum() / max(.001, weight.sum())))

    weakest = min(fraction(step, np.asarray(sides) == k) for k in range(4))
    share, contrast, both = fraction(step), fraction(optical), fraction(step & optical)
    q['edges'] = [round(float(collar) * 1000), share, contrast, both, weakest]
    return share >= 500 and contrast >= 620 and both >= 400 and weakest >= 140


def observe(work, survey, selection):
    grid = tiles(survey)
    rows = []
    for path in sorted((work / 'ways').glob('*.json.gz')):
        key = path.name.split('.')[0]
        if key not in grid or selection and key not in selection:
            continue
        for q in candidates(key, work):
            if q['old'] or q['addr'] != 1 or q['new'][0][2] not in ('yes', 'house', 'detached'):
                continue
            if selection and -q['new'][0][0] not in selection[key]:
                continue
            rows.append(q)
    rows.sort(key=lambda q: (grid[q['key']], q['key']))
    declined = Counter()
    for name, records in groupby(rows, key=lambda q: grid[q['key']]):
        with rasterio.open(survey / 'dem' / name) as dem, rasterio.open(survey / 'dsm' / name) as dsm:
            assert dem.transform == dsm.transform and dem.crs == dsm.crs
            for q in records:
                reason = analyse(q, dem, dsm, work, edge_test=pairs)
                if reason:
                    declined[reason] += 1
                    continue
                _, _, _, held, error, count = q['heights'][0]
                if count != 1 or error > held * 330 or q['rows'][0][6] != 1:
                    declined['fit'] += 1
                    continue
                q['row'] = q['rows'][0]
                yield q
    print('Candidate count', len(rows), 'excluded', declined)


def clearance(work, q):
    key, row = q['key'], q['row']
    data = load(work / 'sources' / (key + '.json.gz'))
    raw = objects(tuple(map(int, key.split('_'))))
    p = polygon(row)
    address = [r for r in raw['d'] if p.contains(sh.Point(*r[:2]))]
    if len(address) != 1 or not all(address[0][2:4]):
        return False
    x, z = address[0][:2]
    # Use the same residential zone, road, path, pole, wall and street
    # parcel exclusions as the independent aerial fits.
    candidate = dict(address=[int(x), int(z)], score=1, ring=row[1], roof=[*row[2:5], row[8]], tone=row[5])
    _, blocked = next(verify(data, key, [candidate]))
    if blocked:
        return False
    q['address'] = [x, z]
    return True


def conflicts(work, ways, sites):
    # Veto every archived and active plan, including across sheets,
    # removed buildings and earlier inferred footprints. Cross-check
    # the full source ways too, including properties outside the set
    # of eligible houses. Do not use the same ID twice.
    def regional(q):
        offset = [int(a) * 1200 for a in q['key'].split('_')]
        return sh.Polygon(np.asarray(q['row'][1]).reshape(-1, 2) * .1 + offset)

    shapes = [regional(q) for q in sites]
    tree = sh.STRtree(shapes)
    ids = {q['row'][0]: n for n, q in enumerate(sites)}
    assert len(ids) == len(sites)
    rejected = set()
    for path in sorted((work / 'sources').glob('*.json.gz')):
        key = tuple(map(int, path.name.split('.')[0].split('_')))
        offset = np.array(key) * 1200
        for plans in (load(path)['buildings'], objects(key)['b']):
            if not plans:
                continue
            rejected.update(ids[r[0]] for r in plans if r[0] in ids)
            areas = sh.transform(polygons(plans), lambda xy: xy + offset)
            _, hits = tree.query(areas, predicate='dwithin', distance=1.12)
            rejected.update(hits)

    # The way reader uses 5 cm NZTM coordinates. Test the full polygons,
    # even if an unrounded way crosses an ownership or sheet boundary.
    nztm = sh.STRtree([sh.transform(p, lambda xy: xy * [1, -1] + [1756000, 5919600]) for p in shapes])
    seen = Counter()
    with gzip.open(ways) as source:
        for line in source:
            fid, ring, _ = json.loads(line)
            if -fid in ids:
                seen[-fid] += 1
                q = sites[ids[-fid]]
                i, j = [int(k)*12000 for k in q['key'].split('_')]
                path = [v for x, y in ring[:-1]
                        for v in (round((x - 1756000) * 10) - i, round((5919600 - y) * 10) - j)]
                if path != q['row'][1] or ring[0] != ring[-1]:
                    raise ValueError('Stale OSM cache at way ' + str(fid))
            p = sh.Polygon(ring)
            for i in nztm.query(p, predicate='dwithin', distance=1.06):
                if sites[i]['row'][0] != -fid:
                    rejected.add(i)
    for n, p in enumerate(shapes):
        if seen[sites[n]['row'][0]] != 1 or len(tree.query(p, predicate='dwithin', distance=1.12)) != 1:
            rejected.add(n)
    return rejected


def survey_sites(args):
    work = args.work
    if not (work / 'ways').exists():
        bucket(work, args.ways)
    selection = {}
    if args.review:
        for key, fid, *_ in json.loads(args.review.read_text()):
            selection.setdefault(key, set()).add(fid)
    fits = list(observe(work, args.survey, selection))
    sites = [q for q in fits if clearance(work, q)]
    rejected = conflicts(work, args.ways, sites)
    kept = [q for n, q in enumerate(sites) if n not in rejected]
    if selection:
        assert {q['row'][0] for q in kept} == set.union(*selection.values()), 'Review changed'
    print('Surveyed', len(fits), 'access clear', len(sites), 'eligible', len(kept))
    (work / 'neighbours-proposals.json').write_text(json.dumps(kept, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('work', type=Path)
    cli.add_argument('survey', type=Path)
    cli.add_argument('ways', type=Path)
    cli.add_argument('--review', type=Path)
    survey_sites(cli.parse_args())
