"""Replay open roof associations, co-located paths and LiDAR fits offline.

Run with the matching OSM building way export (JSON lines, NZTM2000),
the output directory of street-surveys.py, and the two CBD LAZ files in
a directory. See pedestrian-covers.md for sources and interpretation.
"""
import gzip
import json
from pathlib import Path
from subprocess import check_output
import sys

import laspy
import numpy as np
import rasterio
import shapely as sh


root = Path(__file__).resolve().parents[2]
code = """
import {district} from './test/district.mjs'
import {pedestrianPages} from './src/auckland/architecture-pedestrian-covers.js'
import {identitySite,identityTop} from './src/auckland/architecture-identity.js'
import {pathBounds} from './src/auckland/world.js'
const {world,get,area}=district(),out=[]
for(const [key,p] of Object.entries(pedestrianPages)){
  const s=get(key)
  for(const {source:[id]} of p.sites){
    const r=s.b.find(q=>q[0]===id),site=identitySite(r)
    const {x,z,a,b,c,d}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,210)
    const grid=[],lines=[]
    for(let X=Math.floor(a)+.5;X<c;X++)for(let Z=Math.floor(b)+.5;Z<d;Z++)
      grid.push([X,Z,identityTop(site,X,Z)])
    for(const w of world.segments(x,z,150))if(w.k===12&&!(w.flags&6))
      lines.push([w.id,w.ax,w.az,w.ax+w.tx*w.len,w.az+w.tz*w.len])
    out.push({key,id,grid,lines,ring:r[1]})
  }
}
console.log(JSON.stringify(out))
"""
sites = json.loads(check_output(['node', '--input-type=module', '-e', code], cwd=root))
tiles = {
    '-10_1': 'BA31_10000_0403', '-9_1': 'BA31_10000_0403',
    '-1_-11': 'BA31_10000_0205', '0_-6': 'BA32_10000_0301',
    '0_-7': 'BA32_10000_0301', '1_-7': 'BA32_10000_0301',
    '1_-2': 'BA32_10000_0401', '1_-1': 'BA32_10000_0401',
    '2_13': 'BB32_10000_0101', '7_2': 'BA32_10000_0502',
    '10_15': 'BB32_10000_0203', '20_27': 'BB33_10000_0401',
}
links = {3991495: 1525405463, 4174583: 965489552, 4174584: 965489553, 3784051: 968673914}
ids = {links.get(s['id'], -s['id']) for s in sites}
with gzip.open(sys.argv[1]) as f:
    ways = {key: (ring, tags) for key, ring, tags in map(json.loads, f) if key in ids}


def sample(key, layer, x, z):
    with rasterio.open(Path(sys.argv[2]) / layer / (tiles[key] + '.tiff')) as ds:
        assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
        return np.array([p[0] for p in ds.sample(zip(x+1756000, 5919600-z))])


def check_site(s):
    key, fid = s['key'], s['id']
    ring = np.reshape(s['ring'], (-1, 2)) * .1 + np.array(key.split('_'), int) * 1200
    p = sh.Polygon(ring)
    way = links.get(fid, -fid)
    path, tags = ways[way]
    match = sh.Polygon([(x-1756000, 5919600-y) for x, y in path])
    ratio = p.intersection(match).area / max(p.area, match.area)
    shelter = tags.get('amenity') == 'shelter'
    assert tags.get('building') == 'roof' or shelter
    assert int(tags['layer']) >= 1 and ratio >= (.72 if shelter else .83)
    paths = {}
    for wid, x, z, u, v in s['lines']:
        path = sh.LineString([(x, z), (u, v)]).intersection(p)
        if path.length:
            paths.setdefault(wid, []).append(path)
    # Segment copies on adjacent sheets can differ by a few ULPs.
    length = sh.union_all([seg for group in paths.values() for seg in group], grid_size=.001).length
    assert length > 7
    x, z, height = np.array(s['grid']).T
    hit = sh.contains_xy(p.buffer(-.41), x, z)
    x, z = x[hit], z[hit]
    ground, dsm = [sample(key, layer, x, z) for layer in ('dem', 'dsm')]
    assert min(ground.min(), dsm.min()) > -1
    error = np.abs(dsm-height[hit])
    support = (error < .26) & (dsm-ground > 1.72)
    n = int(support.sum())
    if fid != -1105449393:
        assert n >= .45 * len(x)
    print(fid, way, 'overlap', round(ratio, 3), 'paths', sorted(paths), 'm', round(length, 2),
          'cells', n, '/', len(x), 'median err', round(float(np.median(error)), 3))
    return p, length, n, len(x)


def check_cloud(tile, profiles):
    # Measure the height bands directly, retaining unclassified returns.
    # The Gore Street corner has few roof-height samples across the
    # canopy in the interpolated DSM and in classified buildings.
    totals = {fid: np.zeros(len(heights), int) for fid, heights in profiles.items()}
    path = Path(sys.argv[3]) / (tile + '.laz')
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as stream:
        for part in stream.chunk_iterator(220000):
            x = np.asarray(part.x)-1756000
            z = 5919600-np.asarray(part.y)
            for fid, heights in profiles.items():
                hit = sh.contains_xy(plans[fid].buffer(-.38), x, z)
                y = np.asarray(part.z)[hit]
                for i, h in enumerate(heights):
                    totals[fid][i] += int((np.abs(y-h) < .10).sum())
    for fid, counts in totals.items():
        print(fid, tile, list(zip(profiles[fid], counts.tolist())))
        assert min(counts) >= 25


plans, metres, supported, cells = {}, 0, 0, 0
for row in sites:
    poly, span, good, count = check_site(row)
    plans[row['id']] = poly
    metres += span
    supported += good
    cells += count
assert 650 < metres < 670 and supported >= 1175
print('sites', len(plans), 'm²', round(sum(p.area for p in plans.values()), 2),
      'footway m', round(metres, 2), 'DSM support', supported, '/', cells)
check_cloud('BA32_3604', {-1105449393: [7.07], -653473374: [6.72, 7.18, 7.50, 8.24]})
check_cloud('BA32_3504', {-355457404: [7.22, 7.98]})
