"""Replay location, source and vertical checks in roof-spans.md."""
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


def sections(r, grid):
    """Cylindrical shell in frame of the archived longest edge."""
    ring = np.array(r[1]).reshape(-1, 2) * .1
    edges = np.roll(ring, -1, axis=0) - ring
    unit = edges[np.argmax(np.linalg.norm(edges, axis=1))]
    c, s = np.sign(unit[0]) * unit / np.linalg.norm(unit)
    axes = np.array([[c, -s], [s, c]])
    origin = np.floor((ring @ axes).min(0)) @ axes.T
    uv = (ring - origin) @ axes
    outline = sh.Polygon(uv)
    u, v = (grid[:, :2]+.5-origin).dot(axes).T
    h = grid[:, 2]*.001
    training = ((u//7 + 2*(v//7)) % 3 != 0)
    # Fit just a common cylinder, without transverse tilt.
    design = np.stack([np.ones_like(u), u, u*u], axis=1)
    keep = training.copy()
    for margin in [2, .7, .3, .2, .2, .2]:
        fit = np.linalg.lstsq(design[keep], h[keep], rcond=None)[0]
        err = h - design @ fit
        keep = training & (abs(err) <= margin)
    print('Quadratic', fit, 'held out', sum(~training),
          'p50,95', np.round(np.percentile(abs(err[~training]), [50, 95]), 4))
    assert np.quantile(abs(err[~training]), .95) < .18
    crest = -fit[1]/(2*fit[2])

    def height(d):
        return fit[0]+d*(fit[1]+d*fit[2])

    vertices, faces, lookup = [], [], {}
    panels = []
    # Four metre chords put the midpoint of each face within six
    # millimetres of the continuous fit. Keep the curved end returns.
    cuts = np.arange(0, uv[:, 0].max()+4, 4)
    for lo, hi in zip(cuts[:-1], cuts[1:]):
        segment = outline.intersection(sh.box(lo, -1, hi, uv[:, 1].max()+1))
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(segment)):
            pts = np.array(sh.orient_polygons(tri, exterior_cw=True).exterior.coords[:3])
            triangle = []
            for u1, v1 in pts:
                x, z = [u1, v1] @ axes.T + origin
                p = (round(x*1000), round(z*1000), round(height(u1)*100))
                triangle.append(p)
            order = triangle.index(min(triangle))
            panels.append(triangle[order:]+triangle[:order])
    for triangle in sorted(panels):
        for point in triangle:
            if point not in lookup:
                lookup[point] = len(lookup)
                vertices.extend(point)
            faces.append(lookup[point])

    return {'vertices': vertices, 'faces': faces,
            'axis': [round(c, 7), round(s, 7)],
            'centre': [round(z, 4) for z in [crest, 18.7] @ axes.T + origin],
            'peak': round((height(crest)-r[2]*.1)*10)}

pages = node("""
import {spanPages} from './src/auckland/architecture-span-data.js'
import {structureStamp} from './src/auckland/architecture-plan-stamp.js'
const rows=[]
for(const [key,{sites}] of Object.entries(spanPages))
  for(const {source:r,arc} of sites)if(arc)rows.push({key,id:r[0],r,arc,stamp:structureStamp(r)})
console.log(JSON.stringify(rows))
""")
ids = {q['id'] for q in pages}
with gzip.open(sys.argv[1]) as stream:
    ways = {-way: (path, tags) for way, path, tags in map(json.loads, stream) if -way in ids}

queries = []
for q in pages:
    fid = q['id']
    r, arc = q.pop('r'), q.pop('arc')
    sheet = np.array(list(map(int, q['key'].split('_')))) * 1200
    plan = sh.Polygon(np.array(r[1]).reshape(-1, 2) * .1)
    path, tags = ways[fid]
    mapped = sh.Polygon(np.array([(x - 1756000, 5919600 - y) for x, y in path]) - sheet)
    iou = plan.intersection(mapped).area / plan.union(mapped).area
    assert iou >= .99 and plan.hausdorff_distance(mapped) < .12
    print(fid, 'IoU %.4f' % iou, tags.get('name'))
    x, y, u, v = map(int, plan.bounds)
    grid = np.mgrid[x:u+1, y:v+1].reshape(2, -1).T
    pts = grid[sh.contains_xy(plan.buffer(-.65), *(grid+.5).T)]
    probes = sample(q['key'], pts)
    fit = sections(r, np.array(probes))
    assert fit == arc
    queries.append(dict(q, probes=probes, interior=len(pts)))


def compare(before):
    # Each process loads fresh archives. Clear only this set of registrations
    # before importing either the sheet loader or the packed reader.
    disable = """
import {spanPages} from './src/auckland/architecture-span-data.js'
for(const key of Object.keys(spanPages))delete spanPages[key]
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
for q in queries:
    fid = q['id']
    old, new = previous[fid], current[fid]
    assert not old['excluded'] and not new['excluded']
    h = np.array(q['probes'], dtype=float)[:, 2:3] * .001
    a, b = (np.array(row['levels'], dtype=float) * .001 for row in (old, new))
    assert np.all(np.isfinite(a)) and np.all(np.isfinite(b))
    prior, now = np.abs(a-h), np.abs(b-h)
    print(fid, len(h), 'MAE (street, block, packed)', np.round(prior.mean(0), 4),
          'to', np.round(now.mean(0), 4), 'p95', np.round(np.percentile(now, 95, axis=0), 4))
    assert np.max(now.mean(0)) < .07 and np.min(prior.mean(0)) > 1
    assert np.quantile(np.abs(b[:, 0]-b[:, 2]), .99) < .04
