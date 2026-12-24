"""Audit positive LINZ IDs absent from the active outline comparison.

One JSON line per omitted polygon. Fields are id, centroid sheet, removal
rules, source area in 0.01 m², fraction covered by the union of active plans
in 0.01%, intersecting records, outline-laser cells or null, centroid x and z
in regional cm, capture source ID, capture year, change year, exterior and
holes in local dm. Intersections list [id, kind, coverage, IoU] in 0.01%.
An empty rule list is unresolved. The command never changes the survey.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import importlib.util
from itertools import groupby
import json
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import rasterio
import shapely as sh

from replacement_sites import tiles


def module(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + '.py'))
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


match = module('outline-match')
laser = module('outline-laser')


def missing(snapshot, matched):
    lookup = {json.loads(line)[0] for line in matched.open()}
    count = 0
    for source in sorted(snapshot.glob('*.json.gz')):
        with gzip.open(source) as rows:
            for feature in json.load(rows):
                count += 1
                attrs = feature['attributes']
                fid = attrs['building_id']
                if fid in lookup:
                    lookup.remove(fid)
                    continue
                p = match.source(feature.get('geometry', {}).get('rings'))
                if p is None or p.geom_type != 'Polygon' or not p.is_valid or not p.area:
                    raise ValueError(f'Unmeasurable omitted outline {fid}')
                x, z = p.centroid.coords[0]
                i, j = math.floor(x / 1200), math.floor(z / 1200)
                key = f'{i}_{j}'

                def dm(ring):
                    pts = np.asarray(ring.coords)[:-1] - [i * 1200, j * 1200]
                    return np.rint(pts * 10).astype(int).ravel().tolist()

                p = sh.orient_polygons(p, exterior_cw=True)
                yield p, [fid, key, [], round(p.area * 100), 0, [], None, round(x * 100), round(z * 100),
                          attrs.get('capture_source_id') or 0, match.year(attrs.get('capture_source_to')),
                          match.year(attrs.get('last_modified')), dm(p.exterior), [dm(h) for h in p.interiors]]
    if lookup or count != json.loads((snapshot / 'snapshot.json').read_text())['count']:
        raise ValueError('Incomplete or mismatched input')


def coverage(plans, polygons, records):
    # Search the real bounding boxes of all active plans, including those
    # whose centroids fall in a neighbouring page. Preserve courtyards.
    index = sh.STRtree(polygons)
    common = defaultdict(list)
    pages = set()
    for key, rows in map(json.loads, plans.open()):
        pages.add(key)
        if not rows:
            continue
        x, z = (int(k) * 1200 for k in key.split('_'))
        limits = []
        for row in rows:
            u, v = row[8][::2], row[8][1::2]
            limits.append([min(u), min(v), max(u), max(v)])
        a, b, c, d = np.array(limits).T * .1
        source, target = index.query(sh.box(a+x, b+z, c+x, d+z))
        for i, j in zip(source, target):
            r = rows[i]
            rings = [np.asarray(h).reshape(-1, 2) * .1 + [x, z] for h in [r[8], *(r[9] or [])]]
            p, q = sh.Polygon(rings[0], rings[1:]), polygons[j]
            if not p.is_valid:
                p = sh.make_valid(p)
            if not q.intersects(p):
                continue
            part = q.intersection(p)
            area = part.area
            common[j].append(part)
            records[j][5].append([r[0], r[2], round(10000 * area / q.area),
                                  round(10000 * area / (p.area + q.area - area))])
    for i, parts in common.items():
        records[i][4] = round(10000 * sh.union_all(parts).area / polygons[i].area)
        records[i][5].sort(key=lambda a: (-a[2], a[0]))
    return pages


def explain(records):
    query = defaultdict(list)
    for record in records:
        query[record[1]].append(record[0])
    script = Path(__file__).with_suffix('.mjs')
    rules = json.loads(subprocess.check_output(['node', script], input=json.dumps(query).encode()))
    for record in records:
        record[2] = rules.get(str(record[0]), [])


def measure(survey, records, kernel):
    grid = tiles(survey)
    tile = lambda r: grid.get(r[1], '')
    for name, items in groupby(sorted(records, key=tile), key=tile):
        if not name:
            continue
        with rasterio.open(survey / 'dem' / name) as dem, rasterio.open(survey / 'dsm' / name) as dsm:
            assert dem.transform == dsm.transform and dem.crs == dsm.crs
            for r in items:
                x, z = (int(k) * 1200 for k in r[1].split('_'))
                u, v = r[12][::2], r[12][1::2]
                left, top = min(u)//10 - 6, min(v)//10 - 6
                w, h = math.ceil(max(u)*.1) - left + 6, math.ceil(max(v)*.1) - top + 6
                j, i = dem.index(1756000 + x + left + .5, 5919600 - z - top - .5)
                window = rasterio.windows.Window(i, j, w, h)
                height, ground = (ds.read(1, window=window, boundless=True, fill_value=-9999, out_dtype='float32')
                                  for ds in (dsm, dem))
                plan = [r[0]] + [None]*7 + r[12:]
                r[6] = laser.measure(kernel, height, ground, -left, -top, [plan])[0].tolist()


def support(r):
    m = r[6]
    if not m or m[0] < 15 or m[1] < .9 * m[0]:
        return 'unproven'
    return 'low' if m[2] < .22 * m[1] else 'sparse' if m[2] < .8 * m[1] else 'raised'


def audit(args):
    items = list(missing(args.snapshot, args.matched))
    if not items:
        args.output.write_text('')
        return
    polygons, records = zip(*items)
    pages = coverage(args.plans, polygons, records)
    explain(records)
    with TemporaryDirectory() as tmp:
        measure(args.survey, records, laser.compile_kernel(tmp))
    with args.output.open('w') as out:
        for record in records:
            out.write(json.dumps(record, separators=(',', ':')) + '\n')
    print('Absent IDs', len(records), 'outside pages', sum(r[1] not in pages for r in records))
    print('Archive rules', Counter('+'.join(r[2]) or 'unknown' for r in records))
    print('Intersecting', sum(bool(r[5]) for r in records), 'at least 80% covered', sum(r[4] >= 8000 for r in records))
    print('Isolated elevations', Counter(support(r) for r in records if not r[5]))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('plans', 'matched', 'snapshot', 'survey', 'output'):
        parser.add_argument(key, type=Path)
    audit(parser.parse_args())
