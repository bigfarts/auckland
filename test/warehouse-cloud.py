"""Compare frozen stepped plans against classified 2024 laser returns."""

import json
from pathlib import Path
import sys
import laspy
import numpy as np
import shapely as sh

rows, steps, cloud = map(Path, sys.argv[1:])
plans = {
    r[0]: (np.array(key.split('_'), int) * 1200, r)
    for key, page in json.loads(steps.read_text()).items()
    for r in page
}
archive = {r[0]: r for _, page in map(json.loads, rows.open()) for r in page if r[0] in plans}
with laspy.open(cloud, laz_backend=laspy.LazBackend.Lazrs) as src:
    a, b, _ = src.header.mins
    c, d, _ = src.header.maxs
    bounds = sh.box(a - 1756000, 5919600 - d, c - 1756000, 5919600 - b)
    points = src.read()
keep = (points.classification == 6) & (points.number_of_returns == 1)
xy = np.c_[np.array(points.x)[keep] - 1756000, 5919600 - np.array(points.y)[keep]]
height = np.array(points.z)[keep]
for ident, (origin, (_, lo, hi, rings, stamp)) in plans.items():
    r = archive[ident]
    assert stamp == r[8]
    poly = sh.Polygon(np.reshape(r[1], (-1, 2)) * 0.1 + origin)
    if not bounds.contains(poly):
        continue
    inside = sh.contains_xy(poly.buffer(-0.48), *xy.T)
    local = xy[inside] - origin
    h = height[inside] - r[2] * 0.1
    if not len(h):
        continue
    planes = np.array(r[12])
    old = 0.1 * r[3] + 0.1 * (r[4] - r[3]) * (local @ planes[:, :2].T + planes[:, 2]).min(1).clip(0, 1)
    high = np.zeros(len(h), bool)
    for ring in rings:
        high |= sh.contains_xy(sh.Polygon(np.reshape(ring, (-1, 2)) * 0.1), *local.T)
    assert min(high.sum(), (~high).sum()) >= 100
    new = np.where(high, hi, lo) * 0.1
    print(
        ident,
        len(h),
        'upper',
        high.sum(),
        'lower',
        (~high).sum(),
        'MAE',
        abs(old - h).mean(),
        abs(new - h).mean(),
    )
