"""Replay location, source and vertical checks in counted-floors.md."""
from importlib import import_module
from pathlib import Path
from subprocess import check_output
import gzip
import json
import sys

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[2]
mesh = import_module('mesh-sample')
survey = Path(sys.argv[2])
sample = mesh.readings(survey, mesh.tiles(survey))


def node(code, data=None):
    return json.loads(check_output(['node', '--input-type=module', '-e', code],
                                    input=json.dumps(data).encode(), cwd=root))


pages = node("""
import {countedPages} from './src/auckland/architecture-counted-floors.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const rows=[]
for(const [key,{sites}] of Object.entries(countedPages))
  for(const {source:r,kind} of sites)rows.push({key,id:r[0],r,kind,stamp:structureStamp(r)})
console.log(JSON.stringify(rows))
""")
ids = {q['id'] for q in pages}
with gzip.open(sys.argv[1]) as stream:
    ways = {-way: (path, tags) for way, path, tags in map(json.loads, stream) if -way in ids}

queries = []
for q in pages:
    fid = q['id']
    r, kind = q.pop('r'), q.pop('kind')
    sheet = np.array(list(map(int, q['key'].split('_')))) * 1200
    plan = sh.Polygon(np.array(r[1]).reshape(-1, 2) * .1)
    path, tags = ways[fid]
    mapped = sh.Polygon(np.array([(x - 1756000, 5919600 - y) for x, y in path]) - sheet)
    iou = plan.intersection(mapped).area / plan.union(mapped).area
    assert iou >= .975 and plan.hausdorff_distance(mapped) < .12
    levels = int(tags['building:levels'])
    assert levels in ((4, 6) if kind == 3 else (2,))
    x, y, u, v = map(int, plan.bounds)
    grid = np.mgrid[x:u+1, y:v+1].reshape(2, -1).T
    pts = grid[sh.contains_xy(plan.buffer(-.57), *(grid+.5).T)]
    probes = sample(q['key'], pts)
    height = np.array(probes, dtype=float)[:, 2:] * .001
    assert np.all(np.isfinite(height))
    relief = height[:, 0] - height[:, 1]
    assert np.median(relief) >= (11 if kind == 3 else 5.4)
    print(fid, 'IoU %.4f' % iou, 'mapped levels', levels, 'cells', len(pts),
          'above ground p10,50,90', np.round(np.percentile(relief, [10, 50, 90]), 2))
    queries.append(dict(q, probes=probes, interior=len(pts)))


def compare(before):
    # Each process loads fresh archives. Clear only this set of registrations
    # before importing either the sheet loader or the packed reader.
    disable = """
import {countedPages} from './src/auckland/architecture-counted-floors.js'
for(const key of Object.keys(countedPages))delete countedPages[key]
"""
    answer = node((disable if before else '') + """
import {readFileSync} from 'node:fs'
const {district}=await import('./test/district.mjs')
const {measureSheet}=await import('./scripts/auckland/mesh-heights.mjs')
const atlas=district(),records=[]
const queries=JSON.parse(readFileSync(0,'utf8'))
for(const key of new Set(queries.map(v=>v.key)))
  records.push(...measureSheet(atlas,queries.filter(v=>v.key===key)))
console.log(JSON.stringify(records))
""", queries)
    return {r['id']: r for r in answer}


previous = compare(True)
current = compare(False)
pairs = []
for q in queries:
    fid = q['id']
    old, new = previous[fid], current[fid]
    assert not old['excluded'] and not new['excluded']
    h = np.array(q['probes'])[:, 2:3] * .001
    a, b = (np.array(row['levels'], dtype=float) * .001 for row in (old, new))
    assert np.all(np.isfinite(a)) and np.all(np.isfinite(b))
    prior, now = np.abs(a-h), np.abs(b-h)
    print(fid, 'MAE (street, block, packed)', np.round(prior.mean(0), 3),
          'to', np.round(now.mean(0), 3))
    if old['kind'] == 9:
        assert np.max(np.abs(a-b)) < .001
    else:
        assert (now.mean(0) < prior.mean(0) - .12).all()
        assert np.quantile(np.abs(b[:, 0]-b[:, 2]), .99) < .25
        pairs.append((prior, now))
for version in zip(*pairs):
    cells = np.concatenate(version)
    print('Apartments', len(cells), np.round(cells.mean(0), 3))

# The 10A host overlapped an older generated plan. Validate the two old
# records against their whole surface, nearby survivors and the named way.
context = node("""
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const b=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/2_-6.js','utf8').split('"')[3],'base64'))
const {b:rows,r,d}=JSON.parse(b.subarray(-b.readUInt32LE(16)))
console.log(JSON.stringify([rows.filter(q=>[3902377,3902379,-714977551,-816877009,-908367741].includes(q[0])),
  r.find(a=>a[0]===816877008),d]))
""")
plans = {r[0]: sh.Polygon(np.array(r[1]).reshape(-1, 2)*.1) for r in context[0]}
road = sh.LineString(np.array(context[1][7]).reshape(-1, 2) * .05)
assert context[1][6] == 'Tuaone Court'
assert road.intersection(plans[3902379]).length > 10
for fid in (3902377, 3902379):
    plan = plans[fid]
    assert not any(plan.contains(sh.Point(v[:2])) for v in context[2])
    current = sh.union_all([p for k, p in plans.items() if k < 0])
    assert current.intersection(plan).area > 5
    x, y, u, v = map(int, plan.bounds)
    grid = np.mgrid[x:u+1, y:v+1].reshape(2, -1).T
    pts = grid[sh.contains_xy(plan, *(grid+.5).T)]
    height = np.array(sample('2_-6', pts), dtype=float)[:, 2:]
    assert np.all(np.isfinite(height))
    delta = (height[:, 0]-height[:, 1]) * .001
    assert len(delta) >= 55 and np.quantile(np.abs(delta), .6) < .3
    outside = ~sh.contains_xy(current.buffer(.35), *(pts+.5).T)
    assert np.mean(delta[outside] > 1.9) < .2
    print(fid, 'open ground', np.count_nonzero(np.abs(delta) < .3), '/', len(delta))
