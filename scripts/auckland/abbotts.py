"""Replay the archived and rebuilt surfaces described in abbotts.md."""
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
project = import_module('abbotts-roof')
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
const [key,page]=Object.entries(spanPages).find(([key,g])=>g.sites.some(s=>s.courts))
const site=page.sites.find(s=>s.courts)
const {vertices,faces,axis:[c,t]}=site.courts
const roof=surfaceFacets({x:0,z:0},vertices,faces,c,t)
const steps=roof.steps.map(e=>[[e.x,e.z],[e.u,e.v]])
console.log(JSON.stringify({...site,key,steps,previous:structureStamp(site.source),
  current:structureStamp(countedPlan(site))}))
""")
r = site['source']
sheet = np.asarray(list(map(int, site['key'].split('_'))))*1200
assert all(v == site[k] for k, v in project.sections(r).items())


def ring(path):
    return sh.Polygon(np.asarray(path).reshape(-1, 2)*.1)


new, old = ring(site['outline']), ring(r[1])
assert old.contains(new)
print('LINZ', r[0], 'area', old.area, 'to', new.area)
parts = []
with laspy.open(sys.argv[2], laz_backend=laspy.LazBackend.Lazrs) as src:
    for block in src.chunk_iterator(200000):
        x = np.asarray(block.x) - 1756000 - sheet[0]
        z = 5919600 - np.asarray(block.y) - sheet[1]
        near = (x>735) & (x<1059) & (z>329) & (z<446)
        if not near.any():
            continue
        parts.append(np.column_stack([x[near], z[near],
                      np.asarray(block.z)[near],
                      np.asarray(block.classification)[near],
                      np.asarray(block.number_of_returns)[near],
                      np.asarray(block.point_source_id)[near]]))
rows = np.vstack(parts)
x, z, y, cl, n, line = rows.T
released = old.difference(new)
trim = sh.contains_xy(released, x, z) & (x > 1000)
hold = line == 2392
for label, mask in [('fit', trim & ~hold), ('reserved', trim & hold)]:
    assert sum(mask & (cl == 2)) > 85
    assert sum(mask & (cl == 6) & (y > 45)) <= 2
    print('Eastern corner', label, sum(mask & (cl == 2)), 'ground',
          sum(mask & (cl == 6) & (y > 45)), 'high building')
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
covers = released.intersection(sh.box(780, 335, 970, 420))
under = sh.contains_xy(covers.buffer(-.15), x, z)
for label, mask in [('fit', under & ~hold), ('reserved', under & hold)]:
    print('Approaches', label, sum(mask & (cl == 2)), 'ground', sum(mask & (cl == 6)), 'building')
    assert sum(mask & (cl == 2)) > 5
    high = mask & (cl == 6) & (y > 40.45)
    assert np.all(sh.distance(new, sh.points(x[high], z[high])) < .35)
    print('Upper eave returns', sum(high))
hoods = hold & (cl == 6) & (n == 1) & under
print('Approaches', covers.area, 'm² of pavement,', sum(hoods), 'controls')
probes.extend(np.column_stack((x[hoods]-.5, z[hoods]-.5, np.rint(y[hoods]*1000))).tolist())


def compare(before):
    # Delete the compact registration before either reader is loaded.
    disable = """
import {spanPages} from './src/auckland/architecture-span-data.js'
delete spanPages['5_3']
"""
    queries = [dict(key=site['key'], id=r[0], probes=probes, interior=len(probes),
                    stamp=site['previous' if before else 'current'])]
    return node((disable if before else '') + """
import {readFileSync} from 'node:fs'
const {district}=await import('./test/district.mjs')
const {measureSheet}=await import('./scripts/auckland/mesh-heights.mjs')
const queries=JSON.parse(readFileSync(0,'utf8'))
const [row]=measureSheet(district(),queries)
console.log(JSON.stringify(row))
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

    assert np.max(now.mean(0)) < (.28 if label == 'DSM' else .57)
    assert np.min(earlier.mean(0)) > 3.
    assert np.quantile(abs(b[:, 0]-b[:, 2])[region], .99) < .11

# Adjacent points on two different levels can be many metres apart
# vertically. The packed stream rounds horizontal coordinates to 1/32 m.
print('Approach MAE street, block, packed', np.abs(b-surface)[count:].mean(0))
hood_error = np.abs(b-surface)[count:]
print('Hood median, p90', np.percentile(hood_error, [50, 90], axis=0))
assert np.max(hood_error.mean(0)) < .6
assert np.max(np.percentile(hood_error, 90, axis=0)) < .5
shift = np.abs(b[:, 0] - b[:, 2]) > .15
assert not shift[count:].any()
points = sh.points(np.asarray([p[:2] for p in probes])[shift]+.5)
gap = sh.distance(sh.MultiLineString(site['steps']), points)
print('Packed roof steps', int(sum(shift[:len(pts)])), int(sum(shift[len(pts):])),
      'maximum plan offset', np.max(gap, initial=0))
assert np.max(gap, initial=0) <= .023
assert np.max(np.abs(b[:, 0]-b[:, 1])) < .15
