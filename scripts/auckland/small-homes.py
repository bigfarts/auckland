"""Replay the address, land, plan and roof checks described in small-homes.md."""

import argparse
import base64
from collections import Counter
import gzip
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import rasterio as rio
import shapely as sh

from replacement_sites import photo, tiles


root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('ways', type=Path)
parser.add_argument('parcels', type=Path)
parser.add_argument('survey', type=Path)
args = parser.parse_args()


def plans(samples=None):
    script = """
import {readFileSync} from 'node:fs'
import {smallHomePages} from './src/auckland/architecture-small-homes.js'
import {countedPlan} from './src/auckland/architecture-counted-floors.js'
import {corners,edges,openingHeight} from './src/auckland/roofs.js'
const cells=JSON.parse(readFileSync(0,'utf8'))
const results={}
for(const [key,{sites}] of Object.entries(smallHomePages)){
  if(!cells){results[key]=sites;continue}
  const [i,j]=key.split('_').map(Number),s={i,j,x:i*1200,z:j*1200}
  for(const site of sites){
    const id=site.source[0]
    const source=site.source,rows=[source,countedPlan(site)]
    // Low-wall candidates for a compact pair of addressed party walls.
    if(source[3]===52&&site.kind===2&&site.levels===2&&source[12]?.length===6)
      for(let wall=52;wall<=62;wall++)rows.push(countedPlan({...site,wall}))
    results[id]=rows.map(r=>{
      const roof=openingHeight({id,r,s},edges(corners(r[1],s)))
      return cells[id].map(([x,z,h])=>Math.abs(roof(x+s.x,z+s.z)-h))
    })
  }
}
console.log(JSON.stringify(results))
"""
    return json.loads(check_output(['node', '--input-type=module', '-e', script],
                                   cwd=root, input=json.dumps(samples).encode()))


def parcels(key, origin):
    data = gzip.decompress((args.parcels / (key + '.gz')).read_bytes())
    start = 0
    while start < len(data):
        n = int.from_bytes(data[start:start+2], 'little')
        xy = np.frombuffer(data, '<i4', count=2*n, offset=start+2)
        start += 2 + 8*n
        if n >= 3:
            lot = sh.Polygon(xy.reshape(-1, 2)*.01 - origin)
            if lot.is_valid:
                yield lot


def polygon(r):
    return sh.Polygon(np.array(r[1]).reshape(-1, 2)*.1)


def sole_plan(p, lots, addresses, others):
    lot = [q for q in lots if q.contains(p.centroid)]
    if len(lot) != 1:
        return False
    q, = lot
    return (44 <= q.area <= 350 and p.intersection(q).area >= .86*p.area
            and sh.contains(q, addresses).sum() == 1
            and all(q.intersection(b).area < 12 for b in others))


def party_plan(p, street, addresses, rows, others):
    mates = []
    for r, q in others:
        if r[6] not in (1, 2) or r[3] < 46 or r[4] < 55 or p.distance(q) > .3:
            continue
        if p.boundary.intersection(q.boundary.buffer(.3)).length < 4.45:
            continue
        labels = [rows[k][3] for k in np.flatnonzero(sh.contains(q, addresses))]
        if labels == [street]:
            mates.append(q)
    return len(mates) >= 2


def inside(p, spacing):
    x, z, a, b = p.bounds
    xs, zs = np.meshgrid(np.arange(np.floor(x/spacing), np.ceil(a/spacing))+.5,
                         np.arange(np.floor(z/spacing), np.ceil(b/spacing))+.5)
    ok = sh.contains_xy(p, xs*spacing, zs*spacing)
    return xs[ok]*spacing, zs[ok]*spacing


def outside(p, r, neighbours, grid):
    # Reject surfaces continuing outside the stored ring on several
    # sides, unless a mapped neighbour occupies those cells.
    walls = sh.union_all([q.buffer(.67) for q in neighbours if p.distance(q) < 4.5])
    a = np.array(p.exterior.coords)
    sides = []
    for left, right in zip(a, a[1:]):
        length = np.linalg.norm(right-left)
        if length < 2.3:
            continue
        u = (right-left)/length
        v = np.array([u[1], -u[0]])
        if p.contains(sh.Point((left+right)*.5+.04*v)):
            v *= -1
        t = np.linspace(.4, length-.4, round(length*2))
        edge = left + t[:, None]*u
        x, z = (edge[None, :] + np.array([1.45, 2.45, 3.45])[:, None, None]*v).T
        ground, top = grid[z.astype(int), x.astype(int)].T
        assert np.minimum(ground, top).min() > -1000
        known = sh.contains_xy(walls, x, z).T
        higher = ((top-ground >= 4.5) & (top <= .1*(r[2]+r[4])+1.5) & ~known)
        extension = higher[0] & higher[1]
        assert np.mean(extension & higher[2]) < .8
        sides.append(np.mean(extension))
    assert sum(k >= .5 for k in sides) <= 1


def axis(path, bearing):
    xy = np.asarray(path, dtype=float).reshape(-1, 2)*.1
    angle = np.pi*bearing/720
    c, s = np.cos(angle), np.sin(angle)
    matrix = np.array([[c, -s], [s, c]])
    return ((xy-xy.min(axis=0)) @ matrix).T, xy.min(axis=0), matrix


def check_fit(site, group, p, x, z, h):
    # An adjacent measured gable transfers its position relative to the
    # centre of the span. None of the target heights determine this fit.
    data = site.get('fitted')
    if not data:
        return
    r = site['source']
    a, grade, rise, left, right, station = data
    (u, v), origin, transform = axis(r[1], a)
    if r[8] == 2 and site.get('roof', 2) == 2:
        mates = [q['source'] for q in group if len(q['source']) == 13 and
                 polygon(q['source']).boundary.intersection(p.boundary).length > 6]
        assert len(mates) == 1
        old, = mates
        old_axis, old_grade, old_rise, start, end, ridge = old[12]
        assert (a, grade, left, right) == (old_axis, old_grade, start, end)
        assert old[3]+old_rise == site['wall']+rise
        (_, ov), _, _ = axis(old[1], a)
        assert station == round(ridge+5*(max(v)+min(v)-max(ov)-min(ov)))
    else:
        # Alternate metre centres were used for the mono pitch.
        fit = ((x.astype(int)+z.astype(int)) % 2 == 0)
        offset = ((np.column_stack((x, z))-origin) @ transform)[:, 1]
        assert station in (round(v.min()*10), round(v.max()*10))
        matrix = np.column_stack((np.ones(len(x)), -np.abs(offset-.1*station)))
        peak, slope = np.linalg.lstsq(matrix[fit], h[fit], rcond=None)[0]
        assert (round(10*peak), round(100*slope)) == (site['wall']+rise, grade)
        predicted = matrix @ [round(10*peak)*.1, round(100*slope)*.01]
        error = np.abs(predicted[~fit]-h[~fit])
        print(r[0], len(error), 'unused mono samples, MAE %.3f m' % error.mean())
        assert error.mean() < .16
    assert site['wall']+rise == site['peak']


records = plans()
ids = {-q['source'][0] for page in records.values() for q in page if -10**11 < q['source'][0] < 0}
with gzip.open(args.ways) as stream:
    ways = {fid: (ring, tags) for fid, ring, tags in map(json.loads, stream) if fid in ids}
assert ways.keys() == ids
sheets = tiles(args.survey)
counts = Counter()
paired = set()
samples = {}
for key, homes in records.items():
    origin = np.array([int(i)*1200 for i in key.split('_')])
    lots = list(parcels(key, origin))
    raw = (root / 'Auckland-data' / 'sheets' / (key + '.js')).read_bytes()
    sheet = gzip.decompress(base64.b64decode(raw.split(b'"')[3]))
    obj = json.loads(sheet[-int.from_bytes(sheet[16:20], 'little'):])
    zone = np.frombuffer(sheet, 'u1', count=90000, offset=20+301*301*2).reshape(300, 300)
    addresses = sh.points([r[:2] for r in obj['d']])
    buildings = [(r, polygon(r)) for r in obj['b'] if len(r[1]) >= 6]
    layers = []
    for kind in ('dem', 'dsm'):
        with rio.open(args.survey / kind / sheets[key]) as ds:
            assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
            window = rio.windows.Window(1756000 + origin[0] - int(ds.bounds.left),
                                        int(ds.bounds.top) - 5919600 + origin[1], 1200, 1200)
            layers.append(ds.read(1, window=window))
    grid = np.stack(layers, axis=-1).astype(float)
    image = photo(key)
    for site in homes:
        r = site['source']
        fid = r[0]
        assert r[6:8] == [9, 1] and r[:9] in [q[:9] for q in obj['b']]
        p = polygon(r)
        assert 26 <= p.area < 48
        i, = np.flatnonzero(sh.contains(p, addresses))
        assert p.boundary.distance(addresses[i]) > .3
        assert zone[int(p.centroid.y//4), int(p.centroid.x//4)] == 16
        near = [(a, q) for a, q in buildings if a[0] != fid and q.is_valid and q.distance(p) < 40]
        others = [q for a, q in near]
        assert all(p.intersection(q).area < .36 for q in others)
        mapped = -fid in ways
        if mapped:
            ring, tags = ways[-fid]
            model = sh.Polygon([(u-1756000-origin[0], 5919600-v-origin[1]) for u, v in ring])
            assert tags['building'] in ('terrace', 'house', 'apartments')
            assert p.intersection(model).area / p.union(model).area > .97
        if sole_plan(p, lots, addresses, others):
            counts['single parcel'] += 1
        elif mapped:
            counts['mapped housing'] += 1
        else:
            assert party_plan(p, obj['d'][i][3], addresses, obj['d'], near)
            counts['party walls'] += 1
            paired.add(fid)
        u, v = inside(p.buffer(-.55), .6)
        rgb = image[(v/.6).astype(int)+1, (u/.6).astype(int)+1].astype(float)
        red, green, blue = rgb.T
        assert len(rgb) and np.mean((green-red > 6) & (green-blue > 5)) < .08
        x, z = inside(p.buffer(-.42), 1)
        ground, top = grid[z.astype(int), x.astype(int)].T
        assert len(x) >= 18 and np.minimum(ground, top).min() > -1000
        assert np.ptp(np.percentile(ground, [5, 95])) < .75
        assert np.percentile(top-ground, 5) > 5.1
        median = np.median(top-ground)
        assert (5.45 < median < 7.4 if site['levels'] == 2 else 8.05 < median < 9.8)
        h = top-.1*r[2]
        outside(p, r, others, grid)
        check_fit(site, homes, p, x, z, h)
        samples[fid] = np.column_stack([x, z, h]).tolist()

profiles = plans(samples)
errors = []
for group in records.values():
    for site in group:
        fid = site['source'][0]
        measured = np.asarray(profiles[str(fid)])
        errors.append(measured[:2])
        before, after = measured[:2]
        assert after.mean() <= .22 and after.mean() <= before.mean()+.001
        assert np.percentile(after, 95) < .68
        if fid in paired:
            train = np.array([int(x+z) % 2 == 0 for x, z, _ in samples[fid]])
            wall = 52 + measured[2:, train].mean(axis=1).argmin()
            assert site['wall'] == wall
            assert after[~train].mean() < before[~train].mean()-.026
            print(fid, 'held-out eave MAE %.3f to %.3f m' %
                  (before[~train].mean(), after[~train].mean()))
        if site.get('fitted'):
            print(fid, 'MAE %.3f to %.3f m, maximum residual %.3f m' %
                  (before.mean(), after.mean(), after.max()))
            assert after.mean() < before.mean()*.6
before, after = np.concatenate(errors, axis=1)
assert len(errors) == 16 and after.mean() < before.mean()
print(counts)
print(len(after), 'interior cells, MAE %.3f to %.3f m' % (before.mean(), after.mean()))
