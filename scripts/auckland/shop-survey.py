"""Recheck each selected shop on the frozen OSM, LINZ and 2024 height sources."""
from argparse import ArgumentParser
from pathlib import Path
import json
import math
import subprocess

import numpy as np
import osmium
from pyproj import Transformer
import rasterio as rio
import shapely as sh

from garage_chips import key_at


# Negative references identify ways. Positive references identify nodes.
# No trading name enters either the comparison or the new sign inventory.
EVIDENCE = {
    4032730: [(13704668605, 'amenity', 'restaurant'), (-30375131, 'landuse', 'retail')],
    4032731: [(-30375131, 'landuse', 'retail')],
    4032732: [(13704668405, 'amenity', 'restaurant'), (-30375131, 'landuse', 'retail')],
    3765459: [(-507531958, 'building', 'retail'), (-52063005, 'landuse', 'retail')],
    3765460: [(-507531958, 'building', 'retail'), (-52063005, 'landuse', 'retail')],
    4007445: [(13715301602, 'shop', 'jewelry')],
    4007448: [(13715301801, 'shop', 'clothes')],
    3818519: [(8386800217, 'amenity', 'fast_food')],
    3818522: [(7775033121, 'shop', 'florist')],
    5359636: [(14021087201, 'shop', 'hearing_aids'), (14021084903, 'shop', 'confectionery')],
    -159210640401: [(14195602207, 'amenity', 'restaurant'), (14195602208, 'shop', 'bed')],
    -1348635923: [(-1348635923, 'building', 'retail'), (6807415374, 'amenity', 'fast_food')],
    -1187972439: [(-1187972439, 'building', 'retail'), (10123427728, 'amenity', 'fast_food'),
                  (-729275960, 'landuse', 'retail')],
    3739716: [(-339071019, 'shop', 'florist')],
    -713210238: [(-713210238, 'amenity', 'cafe'), (-353564346, 'landuse', 'commercial')],
    4187879: [(4339357968, 'shop', 'convenience')],
    3865836: [(-339663554, 'shop', 'convenience')],
}


def mapped(source):
    convert = Transformer.from_crs(4326, 2193, always_xy=True)
    selected = {i for rows in EVIDENCE.values() for i, _, _ in rows}
    refs = {i for i in selected if i > 0}
    ways, points, tags = {}, {}, {}
    keys = ['level', 'access', 'shop', 'amenity', 'building', 'landuse', 'addr:street', 'addr:housenumber']
    ids = {-i for i in selected if i < 0}
    for way in osmium.FileProcessor(source, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(ids)):
        assert way.is_closed()
        path = [node.ref for node in way.nodes]
        ways[-way.id] = path
        refs.update(path)
        tags[-way.id] = {k: way.tags.get(k) for k in keys}
    for node in osmium.FileProcessor(source, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
        x, y = convert.transform(node.location.lon, node.location.lat)
        points[node.id] = [x - 1756000, 5919600 - y]
        if node.id in selected:
            tags[node.id] = {k: node.tags.get(k) for k in keys}
    features = {i: sh.Point(points[i]) for i in selected if i > 0}
    features.update({i: sh.Polygon([points[k] for k in path]) for i, path in ways.items()})
    assert selected == features.keys()
    return features, tags


def current():
    # Use the runtime ring order and sheet owner, including survey overlays.
    query = """
import {district} from './test/district.mjs'
import {observedShops,shopSurvey} from './src/auckland/architecture-shop-survey.js'
import {corners,edges} from './src/auckland/roofs.js'
const {world,area}=district(),out=[]
for(const q of observedShops()){
  const [x,z]=q.use[3]
  area(x,z,170)
  const m=[...world.houses(x,z,64)].find(h=>h.id===q.id)
  if(!m||shopSurvey(m.r)!==q)throw Error('Changed record '+q.id)
  const path=corners(m.r[1],m.s),e=edges(path)[q.edge]
  const addresses=[]
  for(const s of world.tiles.values())for(const [a,b,n,street]of s.d||[])
    if(Math.hypot(a+s.x-m.x,b+s.z-m.z)<44)addresses.push([a+s.x,b+s.z,n,street])
  out.push([q.id,path,e,q.inset,q.depth,q.deck,m.r[2]*.1,addresses])
}
console.log(JSON.stringify(out))
"""
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', query]))


def check_uses(fid, plan, addresses, features, tags):
    for ref, field, value in EVIDENCE[fid]:
        p, t = features[ref], tags[ref]
        assert p.is_valid and t[field] == value
        assert t['access'] not in ('private', 'no') and t['level'] in (None, '0')
        if field == 'landuse':
            assert p.contains(plan.centroid)
        elif ref < 0:
            overlap = p.intersection(plan).area
            assert overlap >= .8 * plan.area
            # Both Rosebank plots share one explicitly mapped retail block.
            if ref != -507531958:
                assert overlap >= .89 * p.area
        else:
            assert p.distance(plan) < .1
        if ref > 0 and fid in (4032732, 4007445, 4007448, 3818519, 3818522, 5359636):
            number = t['addr:housenumber'].split('/')[-1]
            assert any(number == n and street == t['addr:street'] and
                       plan.distance(sh.Point(x, z)) < .1 for x, z, n, street in addresses)
    if fid == 4032731:
        assert any(n == '702' and street == 'Dominion Road' and plan.contains(sh.Point(x, z))
                   for x, z, n, street in addresses)


def profile(root, plan, e, inset, projection, level, base):
    west, north, east, south = plan.bounds
    left, top = math.floor(west) - 7, math.floor(north) - 7
    w, h = math.ceil(east) - left + 7, math.ceil(south) - top + 7
    key = key_at(plan.centroid.x, plan.centroid.y)
    layers = []
    for layer in ('dem', 'dsm'):
        with rio.open(root / layer / (key + '.tiff')) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            row, col = src.index(1756000.5 + left, 5919599.5 - top)
            # The unused padding at Rosebank crosses the tile boundary.
            arr = src.read(1, window=rio.windows.Window(col, row, w, h), masked=True, boundless=True)
            layers.append(arr.filled(np.nan))
    ground, roof = layers
    j, i = np.indices((h, w))
    x, z = i + left + .5, j + top + .5
    inside = sh.contains_xy(plan, x, z)
    assert np.isfinite((roof - ground)[inside]).all()
    supported = int(((roof - ground)[inside] > 2.25).sum())
    assert supported >= .9 * inside.sum()
    print(' ', key, supported, 'of', int(inside.sum()), 'above 2.25 m')
    if not projection:
        return 0
    u, v = x - e['cx'], z - e['cz']
    along = u * e['nz'] - v * e['nx']
    outward = u * e['nx'] + v * e['nz'] + inset
    strip = abs(along) < .5 * e['w'] - .1
    over = strip & (outward >= 0) & (outward <= projection)
    after = strip & (outward < 0) & (outward > -2.2)
    before = strip & (outward > projection) & (outward < projection + 1.8)
    assert np.isfinite((roof - ground)[over | before | after]).all()
    altitude = roof[over] - base
    median = np.median(altitude)
    rise = np.median(roof[after] - base) - median
    assert altitude.size >= 6 and abs(level - median) <= .25
    assert (abs(altitude - level) < .65).mean() > .55
    assert rise > 1.32 and np.median((roof - ground)[before]) < .5
    print(' ', altitude.size, 'cover cells', round(median, 2), 'median,', round(rise, 2), 'step up')
    return altitude.size


def main(pbf, survey):
    features, tags = mapped(pbf)
    checked, count = {}, 0
    for fid, path, edge, inset, reach, deck, base, addresses in current():
        print(fid)
        plan = sh.Polygon(path)
        assert plan.is_valid
        check_uses(fid, plan, addresses, features, tags)
        checked[fid] = plan
        count += profile(survey, plan, edge, inset, reach, deck, base)
    assert checked.keys() == EVIDENCE.keys()
    # No reliable tenant point for this middle shop. Check its party walls
    # against the independently tagged ends of the same covered row.
    for end in (4032730, 4032732):
        assert checked[4032731].intersection(checked[end]).length > 11
    print(len(checked), 'verified plans and', count, 'cover cells')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('pbf', type=Path)
    parser.add_argument('survey', type=Path)
    args = parser.parse_args()
    main(args.pbf, args.survey)
