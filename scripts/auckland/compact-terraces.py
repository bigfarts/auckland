"""Replay the OSM, adjoining-wall and metre-grid checks in building-identity.md."""
from pathlib import Path
import gzip
import json
from subprocess import check_output
import sys

import numpy as np
import rasterio as rio
import shapely as sh


root = Path(__file__).resolve().parents[2]


def node(code, data=None):
    src = """
import {terracePages} from './src/auckland/architecture-compact-terraces.js'
import {corners,edges,openingHeight} from './src/auckland/roofs.js'
import {district} from './test/district.mjs'
import {readFileSync} from 'node:fs'
const s=district().get('-9_5')
const sites=terracePages['-9_5'].sites
""" + code
    output = check_output(['node', '--input-type=module', '-e', src],
                          cwd=root, input=json.dumps(data).encode())
    return json.loads(output)


def polygon(path):
    return sh.Polygon(np.array(path).reshape(-1, 2) * .1 + [-10800, 6000])


def sample(layer, x, z):
    with rio.open(Path(sys.argv[2]) / layer / 'BA31_10000_0503.tiff') as ds:
        assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
        return np.array([v[0] for v in ds.sample(zip(1756000 + x, 5919600 - z))])


rows, ids = node("""
console.log(JSON.stringify([s.b.map(r=>[r[0],r[1],r[6]]),sites.map(q=>q.source[0])]))
""")
plans = {fid: polygon(ring) for fid, ring, kind in rows if kind == 2}
with gzip.open(sys.argv[1]) as stream:
    ways = {way: (path, tags) for way, path, tags in map(json.loads, stream) if -way in ids}

grids = []
for fid in ids:
    plan = plans[fid]
    path, tags = ways[-fid]
    assert tags['building'] == 'terrace' and tags['building:levels'] == '2'
    mapped = sh.Polygon([(x - 1756000, 5919600 - y) for x, y in path])
    iou = plan.intersection(mapped).area / plan.union(mapped).area
    assert iou > .93 and plan.hausdorff_distance(mapped) < .39
    adjacent = [other for k, other in plans.items() if k != fid and plan.distance(other) < .15]
    assert max(plan.boundary.intersection(other.boundary.buffer(.15)).length
               for other in adjacent) > 7
    assert all(plan.intersection(q).area < .2 for q in adjacent)
    left, top, right, bottom = plan.bounds
    x, z = np.meshgrid(np.arange(np.floor(left), np.ceil(right)) + .5,
                       np.arange(np.floor(top), np.ceil(bottom)) + .5)
    mask = sh.contains_xy(plan.buffer(-.44), x, z)
    x, z = x[mask], z[mask]
    ground, surface = sample('dem', x, z), sample('dsm', x, z)
    assert len(x) >= 18 and np.all((surface - ground > 5) & (surface - ground < 9))
    grids.append(np.column_stack((x, z, surface)).tolist())
    print(fid, 'IoU %.4f' % iou, len(x), 'median height %.2f m' % np.median(surface - ground))

results = node("""
const grids=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(sites.map(({source},i)=>{
  const r=s.b.find(q=>q[0]===source[0]),lines=edges(corners(r[1],s))
  const sample=row=>{
    const fit=openingHeight({id:r[0],r:row,s},lines)
    return grids[i].map(([x,z,h])=>Math.abs(h-row[2]*.1-fit(x,z)))
  }
  return [sample(source),sample(r)]
})))
""", grids)
for fid, (before, after) in zip(ids, results):
    print(fid, 'mean absolute profile error %.3f to %.3f m' % (np.mean(before), np.mean(after)))
    assert np.mean(after) < .20 and np.mean(after) <= np.mean(before) + .001
mean = [np.mean(np.concatenate(samples)) for samples in zip(*results)]
print('Combined %.3f to %.3f m' % tuple(mean))
assert mean[1] < mean[0] * .62
