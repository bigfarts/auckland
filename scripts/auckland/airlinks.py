"""Verify the mapped bridge uses and local roof samples. Read-only."""
import argparse
import json
import math
from pathlib import Path
from subprocess import check_output

import numpy as np
import rasterio
import shapely as sh


def sites():
    module = Path(__file__).resolve().parents[2] / 'src/auckland/architecture-airlink-data.js'
    script = f"import {{airlinkPages}} from '{module.as_uri()}';console.log(JSON.stringify(airlinkPages))"
    data = json.loads(check_output(['node', '--input-type=module', '-e', script]))
    for key, page in data.items():
        i, j = map(int, key.split('_'))
        for site in page['sites']:
            fid, ring = site['source'][:2]
            xy = np.array(ring).reshape(-1, 2) * .1 + [1200 * i, 1200 * j]
            yield -fid, site, sh.Polygon(xy)


def surface(root, site, outline):
    # Interior NZTM metre cells. Avoid combining adjacent roof and street
    # returns at the edge of a thin span. Keep all heights in NZVD2016.
    left, top, right, bottom = outline.bounds
    assert 0 < left < right < 4800
    row = 1 + math.floor((top + 26400) / 7200)
    name = f'BA32_10000_{row:02}01.tiff'
    X, Z = np.meshgrid(np.arange(math.floor(left), math.ceil(right)) + .5,
                       np.arange(math.floor(top), math.ceil(bottom)) + .5)
    mask = sh.contains_xy(outline.buffer(-.29), X, Z)

    def values(layer):
        with rasterio.open(root / layer / name) as ds:
            assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
            j, i = ds.index(1756000 + X[0, 0], 5919600 - Z[0, 0])
            box = rasterio.windows.Window(i, j, X.shape[1], X.shape[0])
            return ds.read(1, window=box, masked=True).filled(np.nan)[mask]

    dem, dsm = values('dem'), values('dsm')
    seen = np.isfinite(dem) & np.isfinite(dsm)
    if site.get('partial'):
        # A void in the cached surface leaves only the west abutment.
        # Keep the map rating conservative, even with a fuller cache.
        assert seen.sum() >= 7
        assert np.count_nonzero(np.abs(dsm[seen] - site['top']) < .12) >= 6
    else:
        assert seen.sum() > 9 and seen.sum() >= .9 * mask.sum()
    peak = np.median(dsm[seen])
    assert abs(peak - site['top']) < .21
    return name, seen.sum(), np.median(dem[seen]), peak


def check_tags(pbf, links):
    import osmium
    paths = {k for site, _ in links.values() for k, _ in site.get('walk', [])}
    wanted = paths | set(links)

    class Review(osmium.SimpleHandler):
        def way(self, way):
            if way.id not in wanted:
                return
            tags = way.tags
            assert tags['layer'] == '1'
            if way.id in paths:
                assert tags['highway'] == 'footway' and tags['bridge'] in ('covered', 'yes')
            else:
                site, _ = links[way.id]
                assert tags['man_made'] == 'bridge' and tags['building'] == 'yes'
                if site['skin'] == 'glass':
                    assert tags['building:material'] == 'glass'
                if site['skin'] == 'beam':
                    assert tags['bridge:structure'] == 'beam'
                if site.get('walk') and site['skin'] == 'covered':
                    assert tags['bridge'] == 'covered'
            wanted.remove(way.id)

    Review().apply_file(str(pbf))
    assert not wanted, wanted
    print('Confirmed bridge ways', len(links), 'and mapped walks', len(paths))


def galway(file, links):
    import laspy
    surveys = [878087448, 878087449]
    hits = {fid: [] for fid in surveys}
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as source:
        for data in source.chunk_iterator(240000):
            x = np.asarray(data.x) - 1756000
            z = 5919600 - np.asarray(data.y)
            h = np.asarray(data.z)
            for fid in surveys:
                site, outline = links[fid]
                select = sh.contains_xy(outline.buffer(-.34), x, z)
                hits[fid].append(h[select])
    for fid in surveys:
        site, _ = links[fid]
        y = np.concatenate(hits[fid])
        high = y[np.abs(y - site['top']) < .23]
        low = y[(y > 3.25) & (y < 3.78)]
        assert len(high) > 170 and len(low) > 18
        print(fid, 'Galway Street', 'low', len(low), np.median(low), 'high', len(high), np.median(high))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('elevation', type=Path)
    parser.add_argument('--osm', type=Path, help='December 2026 NZ extract, requires osmium')
    parser.add_argument('--laser', type=Path, help='BA32_3504.laz, requires laspy and lazrs')
    args = parser.parse_args()
    links = {fid: (site, outline) for fid, site, outline in sites()}
    for fid, (site, outline) in links.items():
        name, count, ground, peak = surface(args.elevation, site, outline)
        print(fid, name, count, f'{ground:.2f}', f'{peak:.2f}')
    if args.osm:
        check_tags(args.osm, links)
    if args.laser:
        galway(args.laser, links)
