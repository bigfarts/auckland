"""Compare the inferred cross-strip against direct laser returns.

Inspect the original point spacing on a separate pass. The grid and
the returns use the same acquisition date. Retain only
the resulting counts. The original cloud stays outside the checkout.
"""

from pathlib import Path
from argparse import ArgumentParser
import json
import numpy as np
from shutter_points import cloud, catalogue, get_dem


def check(site, points, ground):
    q = site['q']
    x, z, nx, nz, w = q['edge']
    x0, z0 = np.array(site['key'].split('_'), int) * 1200
    u, v, h, k = points.T
    i = np.floor(x - x0 + nz * u + nx * v).astype(int)
    j = np.floor(z - z0 - nx * u + nz * v).astype(int)
    dem = ground[j, i]
    above = h - dem
    proper = (k != 7) & (k != 18) & (dem > -10)
    centre, slope = site['evidence']['span'][-2:]
    zone = (
        proper
        & (abs(u) < w * 0.5 + 0.29)
        & (v > 1.31)
        & (v < 4.95)
        & (abs(v - centre - slope * u) < 1.15)
    )
    low = zone & (above > 0.4) & (above < 2.35) & (k != 2)
    near = zone & (above < 0.3)
    shrub = low & (k >= 3) & (k <= 5)
    across = np.sort(u[low].clip(-0.5 * w, 0.5 * w))
    gap = np.diff(np.r_[-0.5 * w, across, 0.5 * w]).max()
    return [
        int(zone.sum()),
        int(low.sum()),
        int(shrub.sum()),
        int(near.sum()),
        int((low & (above < 1.6)).sum()),
        int((zone & (above >= 2.35)).sum()),
        round(float(gap), 3),
    ]


def assess(clouds, sites, survey):
    by_id = {q['q']['id']: q for q in sites}
    for tile, x, z, w, d in catalogue(clouds):
        rows = []
        for item in sites:
            q = item['q']
            a, b = q['edge'][:2]
            if x + 9 <= a < x + w - 9 and z + 9 <= b < z + d - 9:
                rows.append(q)
        if not rows:
            continue
        cache = {}
        for q, points in cloud(clouds[tile], rows):
            item = by_id[q['id']]
            key = item['key']
            if key not in cache:
                cache[key] = get_dem(survey, np.array(key.split('_'), int) * 1200)
            yield [tile, q['id'], check(item, points, cache[key])]


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument("proposed", type=Path)
    p.add_argument("survey", type=Path)
    p.add_argument("tiles", nargs="+", type=Path)
    a = p.parse_args()
    cases = json.loads(a.proposed.read_text())
    clouds = {f.stem: f for f in a.tiles}
    for row in assess(clouds, cases, a.survey):
        print(json.dumps(row))
