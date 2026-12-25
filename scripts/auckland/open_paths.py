"""Check retired outbuildings against the ground, route, aerial and plan surveys.
Run from the repository root as described in open-paths.md.
"""
from argparse import ArgumentParser
import json
import math
from pathlib import Path

import numpy as np
import osmium
import rasterio as rio
import shapely as sh

from open_ground import buildings, image, outlines, plan, sheet, signature


def crossing(row, poly):
    key, _, _, _, way, stamp = row[:6]
    origin = np.array(list(map(int, key.split('_')))) * 1200
    road = next(
        r for r in sheet(key)['r']
        if r[0] == way and signature([r[1], r[2], r[4], len(r[7]), *r[7]]) == stamp
    )
    assert road[1] == row[18] and not road[4] & 14
    line = sh.LineString(np.array(road[7]).reshape(-1, 2) * 0.05 + origin)
    cut = line.intersection(poly.buffer(-0.53))
    assert cut.geom_type == 'LineString' and cut.length >= 1.8
    return line, round(1000 * cut.length)


def check_ways(file, records):
    pending = {r[4]: r for r in records}
    ways = osmium.FileProcessor(str(file), osmium.osm.WAY)
    for way in ways.with_filter(osmium.filter.IdFilter(list(pending))):
        row = pending.pop(way.id)
        code, version, date, use = row[18:22]
        assert way.version == version and str(way.timestamp)[:10] == date >= '2018'
        assert not any(k in way.tags for k in ('covered', 'bridge', 'building', 'tunnel', 'indoor'))
        assert way.tags.get('access') != 'private'
        road = way.tags['highway']
        if code == 21:
            assert road == 'service' and way.tags['service'] == use in ('parking_aisle', 'driveway')
        else:
            assert road == use == {9: 'service', 12: 'footway'}[code]
    assert not pending


def samples(survey, tile, poly, line):
    # Cell centres in the viewer's east/south grid. Keep metre indices
    # stable across tile boundaries when identifying the control subset.
    l, t, r, b = poly.bounds
    x, z = math.floor(l) - 23, math.floor(t) - 23
    w, h = math.ceil(r) - x + 23, math.ceil(b) - z + 23
    data = []
    for layer in ('dem', 'dsm'):
        with rio.open(survey / layer / (tile + '.tiff')) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            j, k = src.index(1756000 + x + 0.5, 5919600 - z - 0.5)
            a = src.read(1, window=rio.windows.Window(k, j, w, h))
            assert a.shape == (h, w) and np.isfinite(a).all() and a.min() > -30
            data.append(a)
    above = data[1] - data[0]
    dz, dx = np.indices(above.shape)

    def inside(p):
        return sh.contains_xy(p, dx + x + 0.5, dz + z + 0.5)

    def maximum(mask):
        return round(1000 * float(abs(above[mask]).max()))

    outline = inside(poly)
    core = inside(poly.buffer(-0.49))
    hold = core & ((dx + x + 3 * (dz + z)) % 5 == 0)
    surrounding = inside(poly.buffer(22)) & ~inside(poly.buffer(2.4))
    high = (above[surrounding] > 2.23).sum()
    across = inside(line.buffer(0.82)) & inside(poly.buffer(1.92))
    low = (abs(above[outline]) <= 0.35).sum()
    assert outline.sum() >= 15 and (core & ~hold).sum() >= 5 and hold.sum() >= 2
    assert low >= outline.sum() - 1 and maximum(outline) <= 2230 and high >= 14
    assert maximum(core) <= 175 and across.sum() >= 9 and maximum(across) <= 100
    return list(map(int, (
        outline.sum(), (core & ~hold).sum(), hold.sum(), high, maximum(outline),
        maximum(core), low, maximum(hold), across.sum(), maximum(across),
    )))


def main():
    parser = ArgumentParser(description=__doc__)
    for key in ('work', 'survey', 'ways', 'pbf'):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    records = json.loads(Path(__file__).with_name('open-paths.json').read_text())
    check_ways(args.pbf, records)
    features = outlines(args.work, records)
    plans = []
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30', GDAL_HTTP_MAX_RETRY='1'):
        for row in records:
            assert row[3] == 9 and row[4] > 0 and row[16] == 0
            poly = plan(row, features[row[1]])
            line, depth = crossing(row, poly)
            assert depth == row[22]
            stats = samples(args.survey, row[8], poly, line)
            assert stats == row[10:15] + row[17:18] + row[23:27]
            image(args.work, row, poly, radius=row[27])
            print(row[1], row[15], 'core', row[17], 'mm, route', row[26], 'mm')
            plans.append(poly)
    buildings(args.ways, plans)
    print(len(plans), 'confirmed plans')


if __name__ == '__main__':
    main()
