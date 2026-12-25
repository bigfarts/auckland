"""Flag high positive roof residuals, then check for inherited storeys.

Use matching pre-edit mesh-report.py, outline-rows.mjs and
building_ways.py outputs. --clouds optionally reproduces the fitted
Customs St roof from two 2024 LAZ tiles. No scene data is modified.
"""
import argparse
import csv
import gzip
import json
from pathlib import Path

import numpy as np
import shapely as sh


def plans(report, pages):
    selected = {}
    with report.open() as f:
        for r in csv.DictReader(f):
            if (r['family'] == 'tall' and r['origin'] == 'LINZ'
                    and r['supported'] == 'True' and r['landmark'] == '0'
                    and r['profile'] == 'modelled' and float(r['bias']) >= 12):
                selected[int(r['id'])] = r
    wanted = {v['key'] for v in selected.values()}
    current = {}
    with pages.open() as f:
        for key, rows in map(json.loads, f):
            if key not in wanted:
                continue
            ox, oz = np.array(key.split('_'), int) * 1200
            def trace(ring):
                return np.array(ring).reshape(-1, 2) * .1 + [ox, oz]
            for fid, stamp, *_, exterior, holes in rows:
                if fid not in selected:
                    continue
                if selected[fid]['key'] != key or int(selected[fid]['stamp']) != stamp:
                    raise ValueError(f'Stale plan {fid}')
                current[fid] = sh.Polygon(trace(exterior), list(map(trace, holes or [])))
    if selected.keys() != current.keys():
        raise ValueError('Missing source plan')
    return selected, current


def matches(plans, source):
    out = {k: [] for k in plans}
    if not out:
        return out
    ids = list(plans)
    polygons = list(plans.values())
    tree = sh.STRtree(polygons)
    l, t, r, b = sh.total_bounds(polygons)
    with gzip.open(source) as f:
        for way, ring, tags in map(json.loads, f):
            if len(ring) < 4:
                continue
            # Skip only ways whose whole projected envelope is disjoint.
            if (all(p[0] < 1756000+l for p in ring) or all(p[0] > 1756000+r for p in ring)
                    or all(p[1] < 5919600-b for p in ring) or all(p[1] > 5919600-t for p in ring)):
                continue
            site = sh.Polygon((np.array(ring)-[1756000, 5919600])*[1, -1])
            if not site.is_valid or not site.area:
                continue
            for i in tree.query(site):
                p = polygons[i]
                if not p.is_valid or not p.area:
                    continue
                area = p.intersection(site).area
                if area < .12 * min(p.area, site.area):
                    continue
                out[ids[i]].append(dict(way=way, fraction=round(area/p.area, 3),
                                       share=round(area/site.area, 3),
                                       levels=tags.get('building:levels')))
    return out


def customs(directory, plan):
    import laspy
    points = []
    for suffix in ['3504', '3604']:
        f = directory / f'CL2_BA32_2024_1000_{suffix}.laz'
        if not f.is_file():
            f = directory / f'BA32_{suffix}.laz'
        with laspy.open(f, laz_backend=laspy.LazBackend.Lazrs) as file:
            core = plan.buffer(-.4)
            for q in file.chunk_iterator(200000):
                x = np.asarray(q.x) - 1756000
                z = 5919600 - np.asarray(q.y)
                m = (np.asarray(q.classification) == 6) & sh.contains_xy(core, x, z)
                if m.any():
                    points.append(np.c_[x[m], z[m], np.asarray(q.z)[m]])
    x, z, y = np.vstack(points).T
    dx, dz = x-1681.6, z+1226.5
    along = -.346014*dx+.938229*dz
    upper = (y > 18) & (y < 20)
    basis = np.c_[np.ones(len(y)), dx, dz][upper]
    plane = np.linalg.lstsq(basis, y[upper], rcond=None)[0]
    error = abs(basis@plane-y[upper])
    print('Customs class 6', len(y), 'above 25 m', int((y > 25).sum()))
    for a, b in [(0, 2.1), (2.6, 11.9), (12.5, 19.7), (20.4, 29.5)]:
        ys = y[(along > a) & (along < b)]
        print('along', a, b, 'n', len(ys), 'median', round(float(np.median(ys)), 3))
    print('Upper returns', len(error), 'plane', plane.round(6), 'abs p50/p90',
          np.percentile(error, [50, 90]).round(4))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for path in ('report', 'pages', 'ways'):
        parser.add_argument(path, type=Path)
    parser.add_argument('--clouds', type=Path)
    args = parser.parse_args()
    rows, current = plans(args.report, args.pages)
    overlap = matches(current, args.ways)
    for fid, r in sorted(rows.items(), key=lambda p: -float(p[1]['bias'])):
        inherited = (int(r['style']) == 0 and int(r['wall']) == int(r['peak'])
                     and int(r['wall']) == round(int(r['storeys'])*31.3))
        print(r['key'], fid, 'bias', round(float(r['bias']), 2),
              'floor-derived' if inherited else 'other', json.dumps(overlap[fid]))
    if args.clouds:
        customs(args.clouds, current[3972874])


if __name__ == '__main__':
    main()
