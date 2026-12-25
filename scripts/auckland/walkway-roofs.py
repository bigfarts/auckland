"""Replay the survey fit for open covered paths.

python3 scripts/auckland/walkway-roofs.py ways.gz DEM_DSM_DIRECTORY
The two elevation folders, dem and dsm, contain NZTM2000, 1 m TIFFs.
"""
import gzip
import json
from pathlib import Path
from subprocess import check_output
import sys

import numpy as np
import rasterio
from scipy.optimize import least_squares
import shapely as sh


root = Path(__file__).resolve().parents[2]
tiles = {'-4_4': 'BA31_10000_0505', '2_13': 'BB32_10000_0101',
         '9_13': 'BB32_10000_0103'}
read_sites = """
import {identityPages} from './src/auckland/architecture-identity-data.js'
console.log(JSON.stringify(Object.entries(identityPages).flatMap(([k,p]) =>
  p.sites.filter(s => s.posts).map(s => [k,s]))))
"""
heights = """
import {readFileSync} from 'node:fs'
import {identitySite,identityTop} from './src/auckland/architecture-identity.js'
import {openingHeight,corners,edges} from './src/auckland/roofs.js'
import {district} from './test/district.mjs'
import {pathBounds} from './src/auckland/world.js'
const [key,id,pts]=JSON.parse(readFileSync(0))
const s=district().get(key)
const site=identitySite(s.b.find(r=>r[0]===id)),r=site.source
const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
const old=openingHeight(m,edges(corners(r[1],s)))
console.log(JSON.stringify(pts.map(([x,z])=>[r[2]*.1+old(x,z),identityTop(site,x,z)])))
"""


def node(code, data=None):
    return json.loads(check_output(['node', '--single-threaded', '--input-type=module',
                                    '-e', code], cwd=root, input=json.dumps(data).encode()))


def grid(p, inset):
    a, b, c, d = p.bounds
    x, z = np.meshgrid(np.arange(np.floor(a), np.ceil(c))+.5,
                       np.arange(np.floor(b), np.ceil(d))+.5)
    mask = sh.contains_xy(p.buffer(-inset), x, z)
    return np.column_stack((x[mask], z[mask]))


def sample(file, pts):
    with rasterio.open(file) as ds:
        assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
        return np.array([v[0] for v in ds.sample(
            (1756000+x, 5919600-z) for x, z in pts)])


def cross(v, w):
    return v[..., 0]*w[..., 1] - v[..., 1]*w[..., 0]


def section(pts, a, b, c, d):
    # Invert the bilinear map of one surveyed quadrilateral. s crosses
    # the roof, t runs along it. Only use cells within the four edges.
    x, f, g, h = pts-a, b-a, c-a, a+d-b-c
    s, t = np.zeros(len(x)), np.zeros(len(x))
    for _ in range(8):
        ds, dt = f+np.outer(t, h), g+np.outer(s, h)
        residual = x-np.outer(s, f)-np.outer(t, g)-np.outer(s*t, h)
        s += cross(residual, dt)/cross(ds, dt)
        t += cross(ds, residual)/cross(ds, dt)
    return s, t


def vault(corners, controls, pts, surface, ground, train):
    def at(index):
        i = int(index)
        if index == i:
            return corners[i]
        return corners[i]+(index-i)*(corners[i+1]-corners[i])

    spans = [(at(i), at(j)) for i, j, *_ in controls]
    n = len(spans)
    basis = np.zeros((len(pts), 3*n))
    claimed = np.zeros(len(pts), dtype=int)
    for i in range(n-1):
        s, t = section(pts, *spans[i], *spans[i+1])
        use = (s >= 0) & (s <= 1) & (t >= 0) & (t <= 1)
        claimed[use] += 1
        # Interpolate both edge heights and the camber independently.
        for j, w in [(i, 1-t), (i+1, t)]:
            basis[use, 3*j] = ((1-s)*w)[use]
            basis[use, 3*j+1] = (s*w)[use]
            basis[use, 3*j+2] = (4*s*(1-s)*w)[use]
    assert np.all(claimed == 1)
    if all(s[4] == 0 for s in controls):
        # On the shorter roofs the path turns through several angles.
        # Solve for one fall across its width. The display raises the
        # footway above terrain, so constrain the open low edge.
        sides = basis.reshape(len(pts), n, 3).sum(axis=1)[:, :2]
        fit = least_squares(lambda v: (sides@v-surface)[train],
                            [7.8, 8.01], bounds=(max(ground)+2.05, np.inf),
                            loss='soft_l1', f_scale=.042)
        assert np.all(np.rint(fit.x*100) == np.asarray(controls)[:, 2:4])
        return
    # Near the elbow, the 1 m grid blends beyond the eaves. Avoid
    # extrapolating very low edge heights from a few mixed cells.
    fit = least_squares(lambda v: (basis@v-surface)[train],
                        np.tile([11.1, 11.1, .83], n),
                        bounds=(np.tile([10.23, 10.23, .25], n),
                                np.tile([12., 12., 1.74], n)),
                        loss='soft_l1', f_scale=.07)
    assert np.array_equal(np.rint(fit.x.reshape(-1, 3)*100),
                          np.asarray(controls)[:, 2:])


sites = node(read_sites)
wanted = {-site['source'][0] for _, site in sites}
with gzip.open(sys.argv[1]) as data:
    ways = {fid: (ring, tags) for fid, ring, tags in map(json.loads, data)
            if fid in wanted}

for key, site in sites:
    row = site['source']
    assert row[6] == 1 and not any(row[9:12])
    origin = np.array(list(map(int, key.split('_'))))*1200
    corners = np.array(row[1]).reshape(-1, 2)*.1+origin
    p = sh.Polygon(corners)
    way, tags = ways[-row[0]]
    q = sh.Polygon([(x-1756000, 5919600-z) for x, z in way])
    assert tags['building'] == 'roof' and tags['layer'] == '1'
    iou = p.intersection(q).area/p.union(q).area
    assert iou > (.965 if site.get("depth") else .975) and p.hausdorff_distance(q) < .08
    pts = grid(p, .23 if site.get('depth') else .43)
    ground, surface = [sample(Path(sys.argv[2])/layer/(tiles[key]+'.tiff'), pts)
                       for layer in ('dem', 'dsm')]
    print(row[0], 'IoU', round(iou, 4), 'cells', len(pts), 'P10, median and P90',
          np.round(np.percentile(surface, [10, 50, 90]), 3))
    if not site.get('vault'):
        assert round(float(np.median(surface))*10) == site['level']
        assert np.percentile(abs(surface-site['level']/10), 90) < .20
        continue
    train = (pts[:, 0]*2+pts[:, 1]*4).astype(int) % 5 != 0
    vault(corners, site['vault'], pts, surface, ground, train)
    old, new = np.array(node(heights, [key, row[0], pts.tolist()])).T
    err = [np.percentile(abs(surface-height)[~train], [50, 90]) for height in (old, new)]
    print('fit', int(train.sum()), 'held out', int((~train).sum()),
          'old and new median and P90 error', np.round(err, 3))
    if site.get('depth'):
        assert err[1][0] < .07 and min(new-ground) > 2.08
        continue
    assert err[1][0] < .08 and err[1][1] < .42 and min(new-ground) > 2.83
