"""Replay location, source and vertical checks in civic-garden.md."""
from importlib import import_module
from pathlib import Path
from subprocess import check_output
import laspy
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


site = node("""
import {spanPages} from './src/auckland/architecture-span-data.js'
import {countedPlan} from './src/auckland/architecture-counted-floors.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const [key,group]=Object.entries(spanPages).find(([key,g])=>g.sites.some(s=>s.garden))
const site=group.sites.find(s=>s.garden)
console.log(JSON.stringify({...site,key,previous:structureStamp(site.source),
  current:structureStamp(countedPlan(site))}))
""")
r = site['source']
fid = r[0]
sheet = np.array(list(map(int, site['key'].split('_'))))*1200
origin = np.array(site['garden']['origin'][:2])
angle = site['garden']['origin'][2]
c, s = np.cos(angle), np.sin(angle)
axes = np.array([[c, -s], [s, c]])


def ring(path):
    return sh.Polygon(np.array(path).reshape(-1, 2)*.1)


new, old = ring(site['outline']), ring(r[1])
assert old.buffer(.001).contains(new)
with gzip.open(sys.argv[1]) as stream:
    path, tags = next((path, tags) for way, path, tags in map(json.loads, stream) if -way == fid)
    mapped = sh.Polygon(np.array([(x - 1756000, 5919600 - y) for x, y in path]) - sheet)
    assert old.hausdorff_distance(mapped) < .12
    print('OSM', tags.get('name'), 'old, revised area', old.area, new.area)

parts = []
with laspy.open(sys.argv[3], laz_backend=laspy.LazBackend.Lazrs) as src:
    for block in src.chunk_iterator(200000):
        x = np.asarray(block.x) - 1756000 - sheet[0]
        z = 5919600 - np.asarray(block.y) - sheet[1]
        inside = (x>70)&(x<135)&(z>11)&(z<65)
        if not inside.any():
            continue
        parts.append(np.column_stack([x[inside], z[inside],
                      np.asarray(block.z)[inside]-r[2]*.1,
                      np.asarray(block.classification)[inside],
                      np.asarray(block.number_of_returns)[inside]]))
rows = np.vstack(parts)
x, z, y, cl, n = rows.T
u, v = ((rows[:, :2] - origin) @ axes).T
prior = sh.contains_xy(old, x, z)
present = sh.contains_xy(new, x, z)
trim = prior & ~present
ground = cl == 2
roof = (n == 1) & (cl == 6) & (y > 11.8) & (y < 18.6)
print('Removed strip', sum(trim&ground), '/', sum(prior&ground),
      'ground, retained', sum(roof&present), '/', sum(roof&prior), 'single building returns')
assert sum(trim&ground) > .88*sum(prior&ground)
assert sum(roof&present) > .98*sum(roof&prior)
# Preserve the view into the middle and all three inward projections.
d = np.hypot(u-27.5, v-24.2)
a = np.degrees(np.arctan2(v-24.2, u-27.5))
sampled = np.isin(cl, [1, 5, 6]) & (n == 1) & (y > 11.8) & (y < 19)
for lo, hi, measured in [(0, 3.5, 12.4), (6.5, 7, 17.8), (7.5, 8, 16), (8, 8.5, 14.8)]:
    band = sampled & (d >= lo) & (d < hi) & (a <= 0)
    print('Radius', lo, hi, 'n', sum(band), 'median', round(np.median(y[band]), 2))
    assert sum(band) > 70 and abs(np.median(y[band]) - measured) < .28
for bearing in [-135, -90, -45]:
    spur = (cl == 6) & (y < 19) & (abs(a-bearing) < 14) & (d > 3.6) & (d < 4.7) & (y > 16)
    assert sum(spur) >= 10 and sum(spur & (n == 1)) >= 5 and abs(np.median(y[spur])-18.3) < .3

along = (52.6-u)*.516 + v*.856
across = (52.6-u)*.856 - v*.516
plant = sampled & (along>7.4) & (along<21.8) & (across>.35) & (across<5.85)
print('East box samples', sum(plant), 'median', round(np.median(y[plant]), 2))
assert sum(plant) > 600 and abs(np.median(y[plant])-17) < .15
bed = sh.Polygon(np.array(site['garden']['bed']).reshape(-1, 2)*.01)
q = (y>13.1)&(y<15)&(cl==5)&sh.contains_xy(bed.buffer(-.55), u, v)
clusters = []
for i in range(3,44,2):
    for j in range(3,22,2):
        idx = q & (u>=i) & (u<i+2) & (v>=j) & (v<j+2)
        if idx.sum() > 4:
            clusters.append([round(100*u[idx].mean()), round(100*v[idx].mean()),
                             round(100*np.quantile(y[idx], .9)-1264)])
assert clusters == site['garden']['crowns']
# A small dark strip inside the bed is a glazed arc. It had class 5
# hits too. Do not extend the inferred planting over that arc.
assert 422 < bed.area < 423 and bed.distance(sh.Point(27.5, 24.2)) > 10.6
west = (cl == 6) & (u < 21) & (y > 12.91) & (y < 14.3)
west &= sh.contains_xy(bed.buffer(-.33), u, v)
masses = []
for i in range(5, 21, 2):
    for j in range(3, 22, 2):
        idx = west & (u >= i) & (u < i+2) & (v >= j) & (v < j+2)
        if idx.sum() >= 5:
            masses.append([round(100*u[idx].mean()), round(100*v[idx].mean()),
                           round(100*np.quantile(y[idx], .9)-1264)])
assert masses == site['garden']['west']

if len(sys.argv) > 4:
    photos = import_module('architecture-appearance')
    native = photos.Native(sys.argv[4], download=1_400_000 if '--download' in sys.argv[5:] else 0)
    key = 'BA31_1000_4128'
    rgb = np.vstack([np.hstack([native.chip(key, i, j) for i in (8, 9)]) for j in (0, 1)])
    rows, cols = np.indices(rgb.shape[:2])
    left = np.asarray(photos.corner(key, 8, 0)) - sheet
    # Approximate roof lean over this deck only, from the edges,
    # cylindrical chamber and east box. Do not project other heights.
    xy = (np.column_stack((cols.ravel(), rows.ravel()))+.5)*.075 + left - [-3.4, 1.1]
    U, V = ((xy-origin) @ axes).T
    inside = sh.contains_xy(bed.buffer(-.53), U, V)
    U, V = U[inside], V[inside]
    values = rgb.reshape(-1, 3)[inside]
    soil = np.ones(len(U), dtype=bool)
    for x, z, h in clusters + masses:
        soil &= (U-.01*x)**2 + (V-.01*z)**2 > max(.48, h*.007)**2
    tones = []
    for i in range(6, 46, 4):
        for j in range(4, 24, 4):
            trial = soil & ((U-i)**2 + (V-j)**2 < 2.6**2)
            if trial.sum() < 570 or not bed.buffer(-.42).contains(sh.Point(i, j)):
                continue
            tone = np.rint(np.median(values[trial], axis=0)).astype(int).tolist()
            if tone[2] > tone[1]:
                continue  # blue skylight and dark service box
            tones.append([i, j, *tone])
    print('Bed samples', len(tones), 'western laser groups at crop pixels')
    px = (np.asarray(masses)[:, :2]*.01 @ axes.T + origin + [-3.4, 1.1] - left)/.075
    print(np.rint(px-[70, 0]).astype(int))
    assert tones == site['garden']['soil']

# Compare only rays available to both footprint versions.
x0, y0, x1, y1 = map(int, new.bounds)
grid = np.mgrid[x0:x1+1, y0:y1+1].reshape(2, -1).T
pts = grid[sh.contains_xy(new.buffer(-.65), *(grid+.5).T)]
probes = sample(site['key'], pts)


def compare(before):
    # Each process loads fresh archives. Clear only this set of registrations
    # before importing either the sheet loader or the packed reader.
    disable = """
import {spanPages} from './src/auckland/architecture-span-data.js'
for(const key of Object.keys(spanPages))delete spanPages[key]
"""
    queries = [dict(key=site['key'], id=fid, probes=probes, interior=len(pts),
                    stamp=site['previous' if before else 'current'])]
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


former, revised = compare(True)[fid], compare(False)[fid]
assert not former['excluded'] and not revised['excluded']
surface = np.array(probes, dtype=float)[:, 2:3]*.001
a, b = (np.array(row['levels'], dtype=float)*.001 for row in (former, revised))
assert np.all(np.isfinite(a)) and np.all(np.isfinite(b))
earlier, now = np.abs(a-surface), np.abs(b-surface)
print(len(pts), 'MAE street, block, packed', np.round(earlier.mean(0), 3), 'to', np.round(now.mean(0), 3),
      'p95', np.round(np.quantile(now, .95, axis=0), 3))
print('Mesh difference', np.round(np.percentile(np.abs(b[:, 0]-b[:, 2]), [90, 95, 99, 100]), 3))
assert np.max(now.mean(0)) < .75 and np.min(earlier.mean(0)) > 2
assert np.quantile(abs(b[:, 0]-b[:, 2]), .99) < .04
assert np.max(abs(b[:, 0]-b[:, 2])) < .25
