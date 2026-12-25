"""Replay Long Bay jamb coordinates and the two ground-clearance bands.

Pass the parent of dsm/BA31_10000_0205.tiff. Image coordinates are
manual observations, so the replay does not require the original photos.
See retail-elevations.md for the source views, calibration and limitations.
"""
import json
from pathlib import Path
from subprocess import check_output
import sys

import numpy as np
import rasterio as rio
import shapely as sh

code = """
import {identityPages} from './src/auckland/architecture-identity-data.js'
import {shopWalls,coverSteps} from './src/auckland/architecture-retail-dimensions.js'
import {corners} from './src/auckland/architecture-rings.js'
const entry=identityPages['-1_-16'].sites.find(s=>s.addition?.[0]===-944458570)
const ring=row=>corners(row[1],{x:-1200,z:-19200})
console.log(JSON.stringify([ring(entry.source),ring(entry.addition),entry.level,
  coverSteps[entry.source[0]],shopWalls[entry.addition[0]]]))
"""
root = Path(__file__).resolve().parents[2]
cover, building, level, step, site = json.loads(check_output(
    ['node', '--input-type=module', '-e', code], cwd=root))
walls = np.array(building)
widths = np.linalg.norm(np.roll(walls, -1, axis=0) - walls, axis=1)

# Relative apparent vertical scales at each corner of a single wall.
# Interpolate inverse depth in image space to recover horizontal position.
errors = []
for k, left, right, near, far, jambs in [
    (0, 322, 756, 35.2, 12.17, [401, 430, 445, 470, 483, 504, 529, 611,
                              627, 638, 645, 654, 661, 670, 675, 683,
                              724, 730, 732, 737, 740, 745]),
    (3, 179, 322, 21.96, 35.2, [222, 305]),
    (1, 488, 768, 39.7, 26.3, [517, 685])
]:
    t = (np.array(jambs) - left) / (right - left)
    obs = widths[k] * far * t / ((1-t)*near + t*far)
    fit = np.array(site['edges'][k]['upper'])[:, :2].ravel()
    assert len(obs) == len(fit)
    errors.extend(np.abs(fit - obs))
    print('Wall', k, 'positions', obs.round(2))
assert len(errors) == 26 and max(errors) < .37
print('Jamb adjustment (m), median, max', np.round([np.median(errors), max(errors)], 3))

# Keep edges clear of returns shared by neighbouring walls.
polygon = sh.Polygon(cover)
a, b, c, d = polygon.bounds
x, z = np.meshgrid(np.arange(np.floor(a), np.ceil(c)) + .5,
                   np.arange(np.floor(b), np.ceil(d)) + .5)
valid = sh.contains_xy(polygon.buffer(-.43), x, z)
coords = np.column_stack([x[valid], z[valid]])
with rio.open(Path(sys.argv[1]) / 'dsm' / 'BA31_10000_0205.tiff') as ds:
    heights = np.array([value[0] for value in ds.sample(
        (1756000+x, 5919600-z) for x, z in coords)])
    assert np.all(np.isfinite(heights)) and np.all(heights != ds.nodata)
k = step['edge']
direction = np.subtract(cover[k+1], cover[k])
along = (coords - cover[k]) @ direction / np.linalg.norm(direction)
lower = along < step['along']
prediction = np.where(lower, step['lower'], step['upper'])
prior = level * .1
# Deterministic repeats on spatial subsets, including the transition.
# Both the cut and the adopted levels have seen the complete plan.
for mask in [lower, ~lower, np.ones(len(coords), dtype=bool)]:
    old = np.abs(heights[mask] - prior)
    new = np.abs(heights[mask] - prediction[mask])
    print('Cells', len(old), 'elevation, original MAE, revised MAE, p90 (m)',
          np.round([np.median(heights[mask]), old.mean(), new.mean(), np.percentile(new, 90)], 3))
    assert np.percentile(new, 90) < .18
assert len(coords) >= 75 and sum(lower) >= 20
assert np.mean(np.abs(heights - prediction)) < np.mean(np.abs(heights - prior)) * .42
print('Samples beside the break', np.round([along[lower].max(), along[~lower].min()], 2))
