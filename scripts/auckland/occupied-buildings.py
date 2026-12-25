"""Replay location, source and vertical checks in occupied-buildings.md."""
from importlib import import_module
from pathlib import Path
from subprocess import check_output
import gzip
import json
import sys
import re

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[2]
mesh = import_module('mesh-sample')
survey = Path(sys.argv[2])
sample = mesh.readings(survey, mesh.tiles(survey))


def node(code, data=None):
    return json.loads(check_output(['node', '--input-type=module', '-e', code],
                                    input=json.dumps(data).encode(), cwd=root))


# Work from the original uncorrected archive. This produces candidates,
# never an automatic land-use assignment.
plans = node("""
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathBounds,within} from './src/auckland/world-math.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const rows=[]
for(const page of readdirSync('Auckland-data/sheets')){
  const key=page.slice(0,-3)
  if(!page.endsWith('.js')||key==='0_-1'||key==='0_12')continue
  const b=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+page,'utf8').split('"')[3],'base64'))
  const s=JSON.parse(b.subarray(-b.readUInt32LE(16)))
  for(const r of s.b){
    if(r[6]!==6||r[3]<60||r[3]>245)continue
    const {a,b,c,d}=pathBounds(r[1],.1),groups=new Map()
    let count=0,common=0
    for(const [x,z,number,street] of s.d||[]){
      if(a>x||b>z||c<x||d<z||!within(r[1],x,z,.1)||r[11]?.some(h=>within(h,x,z,.1)))continue
      count++
      if(!number||!street)continue
      const label=number+' '+street
      groups.set(label,1+(groups.get(label)||0))
      common=Math.max(common,groups.get(label))
    }
    rows.push({key,id:r[0],r,count,common,stamp:structureStamp(r)})
  }
}
console.log(JSON.stringify(rows))
""")
ids = node("""
import {occupiedPages} from './src/auckland/architecture-occupied-data.js'
console.log(JSON.stringify(Object.values(occupiedPages).flatMap(v=>v.sites.map(s=>s.source[0]))))
""")

# Check use tags on overlapping OSM ways, filtering out numeric floor
# assignments handled in counted-floors.py. No address text is needed.
uses = re.compile(rb'apartments?|residential|retire|hospital|hotel|lodge|motel|'
                  rb'care.home|social_facility|Ivan Ward Centre|village', re.I)
mapped = {}
with gzip.open(sys.argv[1]) as stream:
    for line in stream:
        if not uses.search(line[line.rfind(b',{')+1:]):
            continue
        way, path, tags = json.loads(line)
        if 'building:levels' in tags or 'building:part' in tags:
            continue
        if tags.get('building') in (None, 'construction', 'no', 'roof') or len(path) < 4:
            continue
        p = sh.Polygon([(x - 1756000, 5919600 - y) for x, y in path])
        if p.is_valid:
            mapped[way] = p
ways = list(mapped)
tree = sh.STRtree(list(mapped.values()))
queries = []
print('Candidates', len(plans), 'with six or more addresses', sum(q['count'] >= 6 for q in plans))
for q in sorted(plans, key=lambda q: (-q['common'], -q['count'], q['id'])):
    key, fid, r = q['key'], q['id'], q.pop('r')
    sheet = np.array(list(map(int, key.split('_')))) * 1200
    holes = r[11] if len(r) > 11 else []
    rings = [np.array(h).reshape(-1, 2)*.1 for h in [r[1], *holes]]
    plan = sh.Polygon(rings[0], rings[1:])
    if not plan.is_valid:
        continue
    global_plan = sh.Polygon(rings[0]+sheet, [v+sheet for v in rings[1:]])
    matches = []
    for idx in tree.query(global_plan, predicate='intersects'):
        w = ways[idx]
        iou = mapped[w].intersection(global_plan).area / mapped[w].union(global_plan).area
        if iou >= .81:
            matches.append((w, round(iou, 4)))
    suggested = matches or q['common'] >= 3 or q['count'] >= 6
    if '--suggest' in sys.argv and suggested:
        print('Check', key, fid, 'common', q['common'], 'inside', q['count'], 'OSM', matches)
    if fid not in ids:
        continue
    assert suggested, fid
    x, y, u, v = map(int, plan.bounds)
    grid = np.mgrid[x:u+1, y:v+1].reshape(2, -1).T
    pts = grid[sh.contains_xy(plan.buffer(-.57), *(grid+.5).T)]
    pts = pts[::max(1, int(np.ceil(len(pts)/3000)))]
    probes = sample(key, pts)
    height = np.array(probes, dtype=float)[:, 2:] * .001
    relief = height[:, 0] - height[:, 1]
    assert np.isfinite(relief).mean() >= .98
    assert np.nanmedian(relief) >= 5.3
    print(fid, 'OSM', matches, 'addresses', q['count'], 'common', q['common'],
          'above ground p10,50,90', np.round(np.nanpercentile(relief, [10, 50, 90]), 2))
    queries.append(dict(q, probes=probes, interior=len(pts)))
assert len(queries) == len(ids) == 22


def compare(before):
    # Each process loads fresh archives. Clear only this set of registrations
    # before importing either the sheet loader or the packed reader.
    disable = """
import {occupiedPages} from './src/auckland/architecture-occupied-data.js'
for(const key of Object.keys(occupiedPages))delete occupiedPages[key]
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
total = changed = 0
for q in queries:
    fid = q['id']
    old, new = previous[fid], current[fid]
    assert old['kind'] == 6 and new['kind'] == 3
    h = np.array(q['probes'], dtype=float)[:, 2:3] * .001
    a, b = (np.array(row['levels'], dtype=float) * .001 for row in (old, new))
    mask = np.isfinite(h[:, 0])
    mask[old['excluded'] + new['excluded']] = False
    total += len(h)
    assert np.all(np.isfinite(a[mask])) and np.all(np.isfinite(b[mask])), fid
    assert mask.mean() > .93
    a, b, h = a[mask], b[mask], h[mask]
    prior, now = np.abs(a-h), np.abs(b-h)
    print(fid, 'MAE (street, block, packed)', np.round(prior.mean(0), 3),
          'to', np.round(now.mean(0), 3))
    assert (now.mean(0) <= prior.mean(0) + .01).all()
    changed += (np.max(np.abs(a-b), axis=1) > .25).sum()
    pairs.append((prior, now))
for version in zip(*pairs):
    cells = np.concatenate(version)
    print('Matched cells', len(cells), 'of', total, np.round(cells.mean(0), 4))
print('Changes > 25 cm in any view', changed)
assert changed < .005*len(cells)
