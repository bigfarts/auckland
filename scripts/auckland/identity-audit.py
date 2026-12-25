"""Check archived storey counts, heights and labels against their source ways.

Rows are the compressed JSONL produced by identity-rows.mjs. Ways are
building_ways.py output. The scan is read-only and never relabels a
building on the basis of an inferred association.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import re

import numpy as np
import shapely as sh


def metric(text):
    value = re.match(r'^\s*(\d+(?:\.\d+)?)', str(text))
    return float(value[1]) if value else 0


def lines(file):
    with gzip.open(file) as stream:
        yield from map(json.loads, stream)


def samples(root, plan):
    """Paired interior returns in 2024 NZVD2016 metres, indexed by NZTM."""
    import rasterio

    left, top, right, bottom = plan.bounds
    x, z = np.meshgrid(np.arange(math.floor(left), math.ceil(right)) + .5,
                       np.arange(math.floor(top), math.ceil(bottom)) + .5)
    mask = sh.contains_xy(plan.buffer(-.43), x, z)
    origin = (1756000 + x[0, 0], 5919600 - z[0, 0])
    # BA32 spans 24 km east of the city origin and 36 km north/south.
    # Only use this filename where the entire plan is on this sheet.
    if left < 0 or right >= 24000 or top < -26400 or bottom >= 9600:
        return
    row, col = int((top + 26400) // 7200) + 1, int(left // 4800) + 1
    name = f'BA32_10000_{row:02}{col:02}.tiff'

    def layer(kind):
        with rasterio.open(root / kind / name) as ds:
            assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
            j, i = ds.index(*origin)
            box = rasterio.windows.Window(i, j, x.shape[1], x.shape[0])
            return ds.read(1, window=box, masked=True, boundless=True).filled(np.nan)[mask]

    ground, surface = layer('dem'), layer('dsm')
    valid = np.isfinite(surface) & np.isfinite(ground)
    if not valid.any():
        return
    quantiles = lambda v: np.round(np.percentile(v[valid], [20, 50, 80]), 2).tolist()
    return dict(tile=name, n=int(valid.sum()), surface=quantiles(surface),
                terrain=quantiles(ground), height=quantiles(surface - ground))


def changes(plan, way, r):
    tags = way[2]
    shared = plan.intersection(way[1]).area
    iou = shared / (plan.area + way[1].area - shared)
    gap = plan.hausdorff_distance(way[1])
    if iou < .93 or gap > .39:
        return None
    fields = []
    if tags['building'] == 'roof' and r[6] not in (11, 13):
        fields.append('roof')
    if tags.get('name', '')[:70] != r[9]:
        fields.append('name')
    count = int(metric(tags.get('building:levels')))
    if count and r[7] != count:
        fields.append('storeys')
    return fields


def audit(args):
    stats = Counter()
    ids = {-r[0] for _, rows in lines(args.rows) for r in rows if -9e10 < r[0] < 0}
    donors, exact = [], {}
    for way, ring, tags in lines(args.ways):
        stats['ways'] += 1
        if len(ring) < 4 or tags.get('building', 'no') == 'no':
            continue
        donor = any(k in tags for k in ('name', 'height', 'building:levels'))
        if not donor and way not in ids:
            continue
        polygon = sh.Polygon([(x - 1756000, 5919600 - z) for x, z in ring])
        if not polygon.is_valid or polygon.area < 1:
            continue
        entry = way, polygon, tags
        if way in ids:
            exact[way] = entry
        if donor:
            donors.append(entry)
    tree = sh.STRtree([q[1] for q in donors])
    stats.update(originals=len(ids), matching_ids=len(exact), donors=len(donors))
    disjoint, conflicts = [], []
    for key, rows in lines(args.rows):
        stats['pages'] += 1
        stats['plans'] += len(rows)
        if not rows:
            continue
        i, j = map(int, key.split('_'))
        origin = np.array([1200 * i, 1200 * j])

        def polygon(r):
            def ring(p):
                return np.array(p).reshape(-1, 2) * .1 + origin
            return sh.Polygon(ring(r[1]), [ring(h) for h in r[11] or []])

        # Reproduce the historic raster centre. The published rings have
        # already been simplified and rounded to decimetres.
        rect = np.rint(np.array([[min(p[::2]), min(p[1::2]), max(p[::2]), max(p[1::2])]
                                for _, p, *_ in rows]) * .1 - .5)
        centres = rect[:, :2] + (rect[:, 2:] - rect[:, :2] + 1) // 2 + origin
        potential = defaultdict(list)
        pairs = tree.query(sh.points(centres), predicate='dwithin', distance=.1)
        for ordinal, index in zip(*pairs):
            potential[ordinal].append(donors[index])
        for ordinal, r in enumerate(rows):
            fid = r[0]
            own = exact.get(-fid)
            if not own and ordinal not in potential:
                continue
            plan = polygon(r)
            if not plan.is_valid or plan.area < 1:
                continue
            if own:
                fields = changes(plan, own, r)
                if fields is not None:
                    stats['same_plan'] += 1
                if fields:
                    stats.update(fields)
                    conflicts.append(dict(page=key, id=fid, check=fields, source=own[2],
                                          archived=r[6:10], area=round(plan.area, 2)))
            for way, other, tags in potential[ordinal]:
                if way == -fid or not .22 < other.area / plan.area < 4.1:
                    continue
                fields = []
                if r[9] and r[9] == tags.get('name', '')[:70]:
                    fields.append('name')
                if r[7] == int(metric(tags.get('building:levels'))):
                    fields.append('levels')
                if r[4] == r[3] == round(10 * metric(tags.get('height'))):
                    fields.append('height')
                if not fields:
                    continue
                shared = plan.intersection(other).area
                fraction = shared / min(plan.area, other.area)
                if fraction >= .10:
                    continue
                hosts = [(p.intersection(other).area / other.area, row[0]) for row in rows
                         if row[0] != fid and (p := polygon(row)).is_valid and p.intersects(other)]
                cover, host = max(hosts, default=(0, None))
                record = dict(page=key, id=fid, fields=fields, donor=way, host=host,
                              host_share=round(cover, 4), overlap=round(fraction, 4))
                if args.survey:
                    record.update(recipient=samples(args.survey, plan), source=samples(args.survey, other))
                disjoint.append(record)
    return dict(summary=dict(stats, disjoint=len(disjoint)), disjoint=disjoint, same_plan_checks=conflicts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('rows', type=Path)
    parser.add_argument('ways', type=Path)
    parser.add_argument('--survey', type=Path)
    print(json.dumps(audit(parser.parse_args()), ensure_ascii=False, indent=2))
