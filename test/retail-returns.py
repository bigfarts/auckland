"""Check the Walmsley Road registration against the detail tile and optional 2024 laser pair."""
import json
from pathlib import Path
import subprocess
import sys

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
from loading_surfaces import classify, heights, photo

# Exercise the production anchors. Don't keep a second version of the polygons here.
rows = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import {district} from './test/district.mjs'
import {shopReturns} from './src/auckland/streetscape-shop-returns.js'
console.log(JSON.stringify(shopReturns(district().get('3_8'),'3_8')))
"""]))


def cells(polygon, resolution):
    lo, top = np.floor(polygon.min(axis=0) / resolution).astype(int)
    hi, bottom = np.ceil(polygon.max(axis=0) / resolution).astype(int)
    indices = [(i, j) for i in range(top, bottom) for j in range(lo, hi)
               if cv2.pointPolygonTest(polygon, ((j + .5) * resolution, (i + .5) * resolution), False) > 0]
    return tuple(np.array(indices).T)


assert [r['finish'] for r in rows] == [-1, 1, -1, 1, 1]
rgb = photo('3_8')
surface = heights('3_8', Path(sys.argv[1]))[1] if len(sys.argv) > 1 else None
# Areas in square metres and 1 m laser cell counts for each full outline.
# The lighter inset intentionally overlaps the east court.
expected = [(608.98, 610, 547), (337.94, 339, 292), (130.09, 131, 105),
            (766.96, 770, 667), (585.52, 589, 367)]
for row, (area, count, low) in zip(rows, expected):
    ring = np.array(row['p'], np.float32).reshape(-1, 2)
    assert abs(cv2.contourArea(ring) - area) < .02
    j, i = cells(ring, .6)
    pixels = rgb[j, i]
    lum, neutral, planted = classify(pixels[:, None])
    # The east aisle includes parked vehicles in both acquisitions.
    aisle = row is rows[-1]
    assert neutral.mean() > (.93 if aisle else .95) and planted.mean() < .005
    assert (np.median(lum) >= 140) == (row['finish'] < 0)
    print(round(area, 2), len(pixels), int(neutral.sum()), int(planted.sum()), float(np.median(lum)))
    if surface is not None:
        samples = surface[cells(ring, 1)]
        assert len(samples) == count and (samples < .42).sum() == low
        assert abs(np.median(samples)) < (.025 if aisle else .015)
        ground = surface[(6*j + 3)//10, (6*i + 3)//10] < .42
        assert ground.mean() > .60 and neutral[ground].mean() > .96
        if aisle:
            assert ground.sum() == 1020 and neutral[ground].sum() == 1003
            assert not planted[ground].any()
        print(len(samples), int((samples < .42).sum()), round(float(np.median(samples)), 3))
