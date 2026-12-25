"""Replay the archived and rebuilt surfaces described in village-wings.md."""
from importlib import import_module
from pathlib import Path
from subprocess import check_output
import json
import sys

import laspy
import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[2]
mesh = import_module('mesh-sample')
project = import_module('village-roof')
survey = Path(sys.argv[1])
sample = mesh.readings(survey, mesh.tiles(survey))


def node(code, data=None):
    return json.loads(check_output(['node', '--input-type=module', '-e', code],
                                    input=json.dumps(data).encode(), cwd=root))


site = node("""
import {spanPages} from './src/auckland/architecture-span-data.js'
import {countedPlan} from './src/auckland/architecture-counted-floors.js'
import {surfaceFacets} from './src/auckland/architecture-roof-survey.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const [key,page]=Object.entries(spanPages).find(([key,g])=>g.sites.some(s=>s.village))
const site=page.sites.find(s=>s.village)
const {vertices,faces,axis:[c,t]}=site.village
const roof=surfaceFacets({x:0,z:0},vertices,faces,c,t)
const steps=roof.steps.map(e=>[[e.x,e.z],[e.u,e.v]])
console.log(JSON.stringify({...site,key,steps,previous:structureStamp(site.source),
  current:structureStamp(countedPlan(site))}))
""")
r = site['source']
sheet = np.asarray(list(map(int, site['key'].split('_'))))*1200
assert all(v == site[k] for k, v in project.sections(r).items())


def ring(path):
    return np.asarray(path).reshape(-1, 2)*.1


new = sh.Polygon(ring(r[1]), list(map(ring, r[11])))
print('LINZ', r[0], 'area', new.area)
parts = []
assert len(sys.argv) == 4
for file in sys.argv[2:4]:
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as src:
        for block in src.chunk_iterator(200000):
            x = np.asarray(block.x) - 1756000 - sheet[0]
            z = 5919600 - np.asarray(block.y) - sheet[1]
            near = (x > 890) & (x < 1107) & (z > 105) & (z < 380)
            if not near.any():
                continue
            parts.append(np.column_stack([x[near], z[near],
                          np.asarray(block.z)[near],
                          np.asarray(block.classification)[near],
                          np.asarray(block.number_of_returns)[near],
                          np.asarray(block.point_source_id)[near]]))
rows = np.vstack(parts)
x, z, y, cl, n, line = rows.T
hold = line == 2392
drop = sh.Polygon(ring(r[1])[65:73])
under = sh.contains_xy(drop.buffer(-.28), x, z)
for label, mask in [('fit', line == 2492), ('reserved', hold)]:
    ground = mask & under & (cl == 2)
    print('Canopy', label, sum(ground), 'ground, median', np.median(y[ground]))
    assert sum(ground) > 100 and 35.49 < np.median(y[ground]) < 35.69
# Use all single building returns on the reserved line, including
# incidental wall and parapet hits. No model-dependent height filter.
core = new.buffer(-.65)
check = hold & (cl == 6) & (n == 1) & sh.contains_xy(core, x, z)
laser = np.column_stack((x[check]-.5, z[check]-.5, np.rint(y[check]*1000)))
left, top, right, bottom = map(int, new.bounds)
grid = np.mgrid[left:right+1, top:bottom+1].reshape(2, -1).T
pts = grid[sh.contains_xy(core, *(grid+.5).T)]
probes = sample(site['key'], pts) + laser.tolist()
count = len(probes)


def compare(before):
    # Delete the compact registration before either reader is loaded.
    disable = """
import {spanPages} from './src/auckland/architecture-span-data.js'
const page=spanPages['5_3']
page.sites=page.sites.filter(s=>!s.village)
"""
    queries = [dict(key=site['key'], id=r[0], probes=probes[i:i+32000],
                    interior=min(32000, len(probes)-i),
                    stamp=site['previous' if before else 'current'])
               for i in range(0, len(probes), 32000)]
    return node((disable if before else '') + """
import {readFileSync} from 'node:fs'
const {district}=await import('./test/district.mjs')
const {measureSheet}=await import('./scripts/auckland/mesh-heights.mjs')
const queries=JSON.parse(readFileSync(0,'utf8'))
const rows=measureSheet(district(),queries)
console.log(JSON.stringify({excluded:rows.flatMap(r=>r.excluded),levels:rows.flatMap(r=>r.levels)}))
""", queries)


former, revised = compare(True), compare(False)
assert not former['excluded'] and not revised['excluded']
surface = np.array([q[2] for q in probes], dtype=float)[:, None]*.001
a, b = (np.array(row['levels'], dtype=float)*.001 for row in (former, revised))
assert np.all(np.isfinite(a)) and np.all(np.isfinite(b))
for label, region in [('DSM', slice(len(pts))), ('Laser 2392', slice(len(pts), count))]:
    earlier, now = np.abs(a-surface)[region], np.abs(b-surface)[region]
    print(label, len(now), 'MAE street, block, packed', np.round(earlier.mean(0), 3),
          'to', np.round(now.mean(0), 3), 'p50,95', np.round(np.percentile(now, [50, 95], axis=0), 3))
    print('Mesh differences', np.round(np.percentile(np.abs(b[:, 0]-b[:, 2])[region], [90, 95, 99, 100]), 3))

    assert np.max(now.mean(0)) < (.75 if label == 'DSM' else .9)
    assert np.min(earlier.mean(0)) > 2.
    assert np.max(np.median(now, axis=0)) < .08
    assert np.quantile(np.abs(b[:, 0]-b[:, 2])[region], .99) < .115
    print('Worse >10cm', np.sum(now > earlier+.1, axis=0), 'better >10cm', np.sum(earlier > now+.1, axis=0))

shift = np.abs(b[:, 0] - b[:, 2]) > .15
points = sh.points(np.asarray([p[:2] for p in probes])[shift]+.5)
gap = sh.distance(sh.MultiLineString(site['steps']), points)
print('Packed roof steps', int(sum(shift[:len(pts)])), int(sum(shift[len(pts):])),
      'maximum plan offset', np.max(gap, initial=0))
assert np.max(gap, initial=0) < .05
assert np.max(np.abs(b[:, 0]-b[:, 1])) < .25

# Retain the individual setbacks where the outline and laser eave differ
# in this comparison, including the low and vertical edge observations.
north = sh.Polygon(ring(r[1])[78:102])
north_pts = sh.contains_xy(north, *(np.asarray([q[:2] for q in probes])+.5).T)
for label, section in [('North DSM', slice(len(pts))), ('North laser', slice(len(pts), count))]:
    mask = north_pts[section]
    print(label, sum(mask), 'walking MAE', abs(a-surface)[section][mask, 0].mean(),
          'to', abs(b-surface)[section][mask, 0].mean())
