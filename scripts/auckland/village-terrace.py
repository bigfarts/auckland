"""Recheck both outside masks and compare the actual meshes with the survey.

Usage and limits in village-wings.md. Inputs are never modified.
"""
from pathlib import Path
from subprocess import check_output
import json
import sys

import laspy
import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[2]


def node(script, data=None):
    return json.loads(check_output(['node', '--input-type=module', '-e', script],
                                    input=json.dumps(data).encode(), cwd=root))


context = node("""
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {spanPages} from './src/auckland/architecture-span-data.js'
import {countedPlan} from './src/auckland/architecture-counted-floors.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const page=spanPages['5_3']
const site=page.sites.find(q=>q.terrace)
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/5_3.js','utf8').split('"')[3],'base64'))
const rows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
const shed=rows.find(q=>q[0]===3970141)
console.log(JSON.stringify({site,shed,before:structureStamp(site.source),
                            after:structureStamp(countedPlan(site))}))
""")
site = context['site']
deck = site['terrace']
c, t = deck['axis']
datum = site['source'][2]*.1+.30
archive = sh.Polygon(np.asarray(site['source'][1]).reshape(-1, 2)*.1)
out = sh.Polygon(np.asarray(site['outline']).reshape(-1, 2)*.1)
old = sh.Polygon(np.asarray(context['shed'][1]).reshape(-1, 2)*.1)
assert out.is_valid and old.disjoint(out) and out.contains(archive)
print('Area', *(round(g.area, 2) for g in [archive, out, old]))

parts = []
with laspy.open(sys.argv[1], laz_backend=laspy.LazBackend.Lazrs) as src:
    for block in src.chunk_iterator(200000):
        x = np.asarray(block.x) - 1762000
        z = 5916000 - np.asarray(block.y)
        near = (x > 955) & (x < 1005) & (z > 240) & (z < 300)
        if near.any():
            parts.append(np.column_stack([x[near], z[near],
                          np.asarray(block.z)[near],
                          np.asarray(block.classification)[near],
                          np.asarray(block.point_source_id)[near],
                          np.asarray(block.number_of_returns)[near]]))

rows = np.vstack(parts)
x, z, height, cl, line, n = rows.T
u, v = ((rows[:, :2]-deck['origin']) @ [[c, -t], [t, c]]).T
y = height-datum
common = sh.contains_xy(archive.buffer(-.35), x, z)
inside = sh.contains_xy(out.buffer(-.35), x, z)
garage = sh.contains_xy(old.buffer(-.35), x, z)
assert not (common & ~inside).any()
# Each transverse cap rises above the handrail. Fit the interval
# across the four cap centroids instead of snapping each post to a ray.
caps = (np.abs(v-deck['front']) < .60) & (y > 6.82) & (y < 7.22)
actual = [u[caps & (abs(u-p) < 1.2)].mean() for p in [26, 32, 38.5, 44.5]]
axis = np.arange(len(actual))
fit = np.polyval(np.polyfit(axis, actual, 1), axis)
assert np.max(abs(fit-deck['piers'])) < .01
for f in [2492, 2392]:
    scan = line == f
    ground = scan & garage & (cl == 2)
    print('Old garage', f, int(sum(garage & scan)), 'returns', int(sum(ground)),
          'ground', np.round(np.median(height[ground]), 3), 'max', np.max(height[scan & garage]))
    assert sum(ground) > 140 and not (scan & garage & (cl == 6)).any()
    assert np.max(y[scan & garage]) < 1.3
    front = scan & (u > 25) & (u < 46) & (np.abs(v-deck['front']) < .6)
    low = front & (y > 2.28) & (y < 2.93)
    slab = inside & scan & (cl == 6) & (n == 1)
    print('Gallery', f, int(sum(low)), np.round(np.quantile(y[low], [.1, .5, .9]), 3),
          'deck', int(sum(slab)), np.round(np.quantile(y[slab], [.1, .5, .9]), 3))
    assert sum(low) >= 25 and abs(np.quantile(y[low], .9)-deck['middle']) < .13
    assert sum(slab) > 6*out.area and abs(np.median(y[slab])-deck['deck']) < .04
    for station in deck['piers']:
        cap = front & (abs(u-station) < .92) & (y > 6.82) & (y < 7.22)
        centre = np.median(np.column_stack([u, v, y])[cap], axis=0)
        print('Cap', f, station, int(sum(cap)), np.round(centre, 3))
        assert sum(cap) >= 4
        assert abs(centre[0]-station) < .25 and abs(centre[1]-deck['front']) < .21
        assert abs(centre[2]-deck['deck']-1.254) < .1


def compare(mask, stamp):
    # For the former surface, suppress the new site before either
    # walking or packed readers see the compact registrations.
    disable = """
import {spanPages} from './src/auckland/architecture-span-data.js'
const page=spanPages['5_3']
page.sites=page.sites.filter(q=>!q.terrace)
"""
    probes = np.stack([x[mask]-.5, z[mask]-.5, np.rint(height[mask]*1000)], axis=1)
    query = dict(key='5_3', id=site['source'][0], stamp=context[stamp],
                 probes=probes.tolist(), interior=len(probes))
    row = node((disable if stamp == 'before' else '') + """
import {readFileSync} from 'node:fs'
const {district}=await import('./test/district.mjs')
const {measureSheet}=await import('./scripts/auckland/mesh-heights.mjs')
console.log(JSON.stringify(measureSheet(district(), [JSON.parse(readFileSync(0,'utf8'))])[0]))
""", query)
    assert not row['excluded']
    actual = np.asarray(row['levels'], dtype=float)*.001
    assert np.all(np.isfinite(actual))
    error = np.abs(actual-height[mask, None])
    print(stamp, len(actual), 'near, block, packed MAE', np.round(error.mean(0), 3),
          'p50', np.round(np.median(error, axis=0), 3), 'faces', row['faces'])
    return error


single = (cl == 6) & (n == 1)
a = compare(single & common, 'before')
b = compare(single & common, 'after')
full = compare(single & inside, 'after')
print('Change over 10 cm', (a > b+.1).sum(0), 'better', (a+.1 < b).sum(0), 'worse')
assert np.all(b.mean(0) < a.mean(0))
assert np.max(full.mean(0)) < .18
assert np.max(np.median(full, axis=0)) < .06
