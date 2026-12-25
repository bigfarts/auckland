"""Replay the visual review of inferred building returns across mapped paths.

Run from the project root with the preceding outline atlas, the Auckland 2024
DEM and DSM cache, the December building ways and the matching OSM extract.
Read only the reviewed 15 cm aerial windows. The default download budget is zero.
"""

from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

import cv2
import numpy as np
import osmium
from pyproj import Transformer
import rasterio as rio
import shapely as sh
import tifffile

from open_fields import mapped_structures, xy
from open_ground import signature
from open_paving import sheet
from replacement_sites import photo, tiles
from tree_recovery import api, dimensions, masks, measure, metrics

CHECKED = Path(__file__).with_name('path-crowns.json')


def paths(pbf, wanted):
    def select(kind, ids):
        return osmium.FileProcessor(pbf, kind).with_filter(osmium.filter.IdFilter(ids))

    ways = {}
    for w in select(osmium.osm.WAY, wanted):
        ways[w.id] = (w.version, w.timestamp.strftime('%Y-%m-%d'), dict(w.tags), [p.ref for p in w.nodes])
    assert set(ways) == wanted
    needed = {n for *_, nodes in ways.values() for n in nodes}
    loc = {n.id: (n.location.lon, n.location.lat) for n in select(osmium.osm.NODE, needed)}
    transform = Transformer.from_crs(4326, 2193, always_xy=True)
    for ident, (version, date, tags, nodes) in ways.items():
        assert not set(tags).intersection(('covered', 'tunnel', 'bridge', 'layer', 'indoor'))
        x, y = transform.transform(*zip(*(loc[n] for n in nodes)))
        coords = np.column_stack((np.asarray(x)-1756000, 5919600-np.asarray(y))).round(2)
        yield ident, (version, date, tags['highway'], sh.LineString(coords))


def crossing(p, line):
    assert min(p.distance(sh.Point(line.coords[j])) for j in (0, -1)) > .65
    length = line.intersection(p.buffer(-.49)).length
    assert length > 1.1
    return round(length*100)


def image(source, p):
    """First overview of the native 7.5 cm Auckland colour orthophotos."""
    left, top, right, bottom = p.bounds
    start = np.floor((np.array([left, top])-.3)/.15).astype(int)
    w, h = np.ceil((np.array([right, bottom])+.3)/.15).astype(int)-start
    origin = start*.15
    rgb = np.zeros((h, w, 3), dtype='u1')
    pages = {api.tile(*(origin+np.array([x, z]))) for x in (0, w*.15) for z in (0, h*.15)}
    for name, x, z in sorted(pages):
        with tifffile.TiffFile(BytesIO(source.read(name, 0, 16384))) as t:
            page = t.pages[1]
            assert page.shape[:2] == (4800, 3200) and page.tilewidth == page.tilelength == 512
            u, v = np.rint((origin-[x, z])/.15).astype(int)
            for j in range(max(0, v//512), min(v+h-1, 4799)//512+1):
                for i in range(max(0, u//512), min(u+w-1, 3199)//512+1):
                    k = 7*j+i
                    buf = source.read(name, page.dataoffsets[k], page.databytecounts[k])
                    tile = cv2.imdecode(np.frombuffer(buf, 'u1'), cv2.IMREAD_COLOR)
                    a, b = i*512-u, j*512-v
                    l, m, r, s = max(0, a), max(0, b), min(w, a+512), min(h, b+512)
                    rgb[m:s, l:r] = tile[m-b:s-b, l-a:r-a, ::-1]
    path = (np.asarray(p.exterior.coords[:-1])-origin)/.15
    v = metrics(rgb, path)
    assert v['coverage'] == 1 and v['grain'] > 5.15 and v['lines'] < .129
    assert v['quiet'] < .28 and v['blob'] < .07 and v['detail'] > 4.55 and v['chop'] > .27
    _, core = masks(path, rgb.shape[:2], 1)
    red, green, blue = rgb[core].astype(float).T
    leaf = (green > np.maximum(red, blue)).mean()
    assert leaf >= .68 and (green-(red+blue)*.5).mean() >= 5.8
    return rgb, [round(10000*leaf), round(100*v['grain']), round(10000*v['lines'])]


def crown(key, p, row, survey, tile, source):
    """Sample the metre grids in NZTM, preserving the measured tip and two radii."""
    path = np.asarray(p.exterior.coords[:-1])
    origin = np.asarray(key.split('_'), int)*1200
    lo = np.floor((path.min(axis=0)-17)/3).astype(int)*3
    hi = np.ceil((path.max(axis=0)+17)/3).astype(int)*3
    width, height = hi-lo
    assert min(lo-origin) >= 0 and max(hi-origin) <= 1200
    with rio.open(survey/'dem'/tile) as dem, rio.open(survey/'dsm'/tile) as dsm:
        assert dem.transform == dsm.transform and dem.res == (1, 1) and dsm.crs.to_epsg() == 2193
        j, i = dem.index(1756000+lo[0]+.5, 5919600-lo[1]-.5)
        window = rio.windows.Window(i, j, width, height)
        ground, top = (s.read(1, window=window, boundless=True, fill_value=-9999) for s in (dem, dsm))
    assert np.all(ground > -20) and np.all(top > -20)
    # The 60 cm archive has an apron of one pixel.
    u, v = np.rint((lo-origin)/.6).astype(int)+1
    rgb = photo(key)[v:v+height*5//3, u:u+width*5//3]
    data = path-lo, lo-origin, ground, top-ground, rgb
    m = measure(data)
    # Require curvature along both axes, with relief still present after
    # fitting that dome. A pitched roof can curve in one direction.
    assert m and m['n'] >= 14 and m['rough'] > .29 and m['resid'] > .19 and m['lap'] > .50
    assert m['smooth'] < .31 and m['flatfrac'] < .24 and m['dome'] > .011 and m['bend'] > .025
    assert m['peak'] > 5 and m['direction'] < .62 and 26 < m['bright'] < 175
    _, core = masks(path-lo, rgb.shape[:2], .6)
    red, green, blue = rgb[core].astype(float).T
    diff = green-np.maximum(red, blue)
    assert np.median(diff) > 2 and np.median(green-red) > 3
    assert (diff > 0).mean() > .63 and (diff > 3).mean() > .36
    fit = dimensions(tuple(map(int, key.split('_'))), data)
    assert p.buffer(-.23).contains(sh.Point(fit[:2]))
    detail, values = image(source, p)
    digest = sha256(json.dumps(row, separators=(',', ':')).encode())
    for item in (ground.astype('<f4'), top.astype('<f4'), rgb, detail):
        digest.update(item.tobytes())
    proof = [tile[:-5], int(m['n']), round(m['dome']*10000), round(m['resid']*1000),
             *values, digest.hexdigest()[:32]]
    return fit, proof


def main(args):
    approved = json.loads(CHECKED.read_text())
    wanted = {r[1] for r in approved}
    assert len(wanted) == len(approved)
    sites = []
    for key, ident, way, *_ in approved:
        s = sheet(key)
        r, = (t for t in s['b'] if t[0] == ident)
        assert ident < -100_000_000_000 and r[6] == 1 and len(r) == 9
        p = sh.Polygon(xy(key, r[1]))
        assert p.is_valid and min(np.ptp(np.asarray(p.exterior.coords), axis=0)) >= 3
        assert all(sh.Point(xy(key, d[:2], 1)[0]).distance(p) > 1.25 for d in s['d'])
        q, = (q for q in s['r'] if q[0] == way and len(q[7]) >= 4 and
              sh.LineString(xy(key, q[7], .05)).intersects(p))
        assert not q[4] & 14
        length = crossing(p, sh.LineString(xy(key, q[7], .05)))
        sites.append(([key, ident, way], p, (r, q[1], length)))
    assert len(mapped_structures(args.ways, sites)) == len(sites)
    mapped = dict(paths(args.pbf, {r[2] for r in approved}))
    originals = {}
    for key, rows in map(json.loads, (args.atlas/'pages.jsonl').open()):
        for r in rows:
            if r[0] in wanted:
                assert not r[7] and not r[9] and r[0] not in originals
                originals[r[0]] = (key, r[1])
    grid = tiles(args.survey)
    source = api.Native(args.native, args.fetch)
    results = []
    for row, p, (r, kind, length) in sites:
        key, ident, way = row
        assert originals[ident] == (key, signature([r[2], len(r[1]), *r[1]]))
        version, date, use, line = mapped[way]
        assert kind == {'footway': 12, 'cycleway': 11, 'service': 21}[use]
        current = crossing(p, line)
        fit, values = crown(key, p, r, args.survey, grid[key], source)
        results.append([[*row, version, date, use, length, current, *values], r, fit])
    assert [t[0] for t in results] == approved
    args.work.mkdir(exist_ok=True, parents=True)
    (args.work/'fit.json').write_text(json.dumps(results, separators=(',', ':')))
    print(len(results), 'crowns,', source.used, 'bytes fetched')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ('atlas', 'survey', 'ways', 'pbf', 'native', 'work'):
        parser.add_argument(name, type=Path)
    parser.add_argument('--fetch', type=int, default=0, help='Maximum additional aerial bytes')
    main(parser.parse_args())
