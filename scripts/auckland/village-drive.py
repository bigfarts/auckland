"""Check the entrance drive against the two original point clouds and verticals.

See village-wings.md for source tiles, optional cache and limitations.
"""
import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import laspy
import numpy as np

args = argparse.ArgumentParser()
args.add_argument('laser', nargs=2)
args.add_argument('--cache', help='Local native imagery cache')
args.add_argument('--fetch', action='store_true', help='Read missing public image blocks')
opts = args.parse_args()
root = Path(__file__).resolve().parents[2]
records = json.loads(check_output(['node', '--input-type=module', '-e', """
import {district} from './test/district.mjs'
import {islandPalms} from './src/auckland/vegetation-island-palms.js'
import {villagePaint} from './src/auckland/architecture-village-drive.js'
const g={paints:[],save(){},restore(){},transform(a,b,c,d,x,z){this.origin=[x,z,a]},
  beginPath(){this.loop=[]},moveTo(x,z){this.loop.push([x,z])},
  lineTo(x,z){this.loop.at(-1).push(x,z)},closePath(){},fill(){},
  stroke(){this.paints.push(this.loop)}}
villagePaint(g,{tar:1,roadWhite:2,roadAmber:3},null,0,district().get('5_3'))
const palms=islandPalms.filter(([x,z])=>x>=6920&&x<6980&&z>=3840&&z<3865)
console.log(JSON.stringify({palms,paints:g.paints,origin:g.origin}))
"""], cwd=root))
assert len(records['palms']) == 5
x0, z0, step = records['origin']
assert np.allclose([x0, z0, step], [909.975, 222, .075], rtol=0)
parts = []
for path in opts.laser:
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        for b in src.chunk_iterator(200000):
            x = np.asarray(b.x)-1756000
            z = 5919600-np.asarray(b.y)
            m = (x > 6917) & (x < 6985) & (z > 3833) & (z < 3868)
            if m.any():
                parts.append(np.column_stack([x[m], z[m], np.asarray(b.z)[m],
                             np.asarray(b.classification)[m], np.asarray(b.point_source_id)[m]]))

x, z, y, cl, line = np.vstack(parts).T
for cell, row, h, form, rx, rz, *controls in records['palms']:
    d = np.hypot(x-cell-.5, z-row-.5)
    lo = np.median(y[(d < 4.5) & (cl == 2)])
    height = np.quantile(y[(d < 3.375) & (cl == 5)], .99) - lo
    assert abs(height-h*.2) < .76 and form == 'plume'
    top = (cl == 5) & (y > lo+.68*height) & (d < 4.125)
    assert sum(top) > 250
    cx, cz = np.median(x[top]), np.median(z[top])
    radius = np.quantile(np.hypot(x[top]-cx, z[top]-cz), .95)
    assert max(abs(radius-rx), abs(radius-rz)) < .018
    print('Crown', cell, row, sum(top), 'returns, height and radius',
          np.round([height, radius], 3))

    # Keep the existing stem cell if either flight line lacks a
    # compact vertical cluster. Never derive a trunk from noise hits.
    check = None
    for low in [.16, .34]:
        mask = (cl == 5) & (d < .975) & (y > lo+low*height) & (y < lo+.56*height)
        pair = []
        for source in [2392, 2492]:
            m = mask & (line == source)
            if sum(m) >= 2 and np.hypot(np.std(x[m]), np.std(z[m])) < .25:
                pair.append([np.median(x[m]), np.median(z[m])])
        if len(pair) == 2 and np.linalg.norm(np.subtract(*pair)) < .18:
            check = np.mean(pair, 0)
            break
    if check is None:
        assert not controls
        continue
    centre = np.array([cell+.5, row+.5])
    fit = np.r_[check-centre, np.array([cx, cz])-check]
    print('Shaft and crown offset', np.round(fit, 3))
    assert len(controls) == 4 and np.max(abs(fit-controls)) < .02

if opts.cache:
    # Use the full-resolution WebP blocks with no rescaling. The
    # markings all fall south of the boundary at row 240 in this frame.
    native = import_module('architecture-appearance').Native(opts.cache, 3500000 if opts.fetch else 0)
    image = np.hstack([native.chip('BA32_1000_4315', i, 0) for i in [5, 6]])
    red, green, blue = np.moveaxis(image.astype(float), 2, 0)
    for colour, segments in enumerate(records['paints']):
        plane = (red+green)/2-blue if colour else (red+2*green+blue)/4
        scores = []
        for a, b, c, d in segments:
            t = np.linspace(.07, .93, 51)
            m = np.hypot(d-b, c-a)

            def stroke(k):
                ix = a+(c-a)*t+k*(d-b)/m+2533-5*512
                iz = b+(d-b)*t-k*(c-a)/m-240
                assert np.min(ix) > 0 and np.min(iz) > 0
                return plane[iz.astype(int), ix.astype(int)]

            # A line should be brighter than its immediate neighbours.
            # The yellow control compares chroma instead of brightness.
            diff = [stroke(k)-(stroke(k-3)+stroke(k+3))/2 for k in np.arange(-1.5, 1.6, .25)]
            scores.append(np.max(np.mean(diff, axis=1)))
        print('Amber' if colour else 'White', len(segments), np.round(scores, 1))
        if colour:
            assert len(scores) == 2 and min(scores) > 10
        else:
            assert len(scores) == 25 and min(scores) > 5
            assert sum(v > 20 for v in scores) >= 24
