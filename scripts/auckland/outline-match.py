"""Compare active survey plans by building ID to NZ Building Outlines.

The 2D agreement measure includes inner courtyards. A missing or invalid
source ring remains untested. No inferred footprint is validated by a
nearby feature's ID.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
import json
from pathlib import Path

import numpy as np
import shapely as sh


def plan_lookup(file):
    plans, repeated = {}, set()
    for key, rows in map(json.loads, file.open()):
        i, j = map(int, key.split('_'))
        for r in rows:
            fid, stamp = r[:2]
            if fid <= 0:
                continue
            if fid in plans:
                repeated.add(fid)
            # Store one compact row per site during the regional join.
            plans[fid] = (i, j, stamp, json.dumps([r[8], *(r[9] or [])], separators=(',', ':')))
    for fid in repeated:
        plans.pop(fid)
    return plans, repeated


def viewer(entry):
    i, j, _, rings = entry
    points = [np.asarray(r, dtype=float).reshape(-1, 2) * .1 + [1200*i, 1200*j]
              for r in json.loads(rings)]
    if any(len(a) < 3 for a in points):
        return None
    return sh.Polygon(points[0], points[1:])


def source(rings):
    # Esri exterior rings are clockwise in easting/northing. Reflection
    # into the local south-positive frame reverses that orientation.
    if not rings:
        return None
    exterior, holes = [], []
    for ring in rings:
        if len(ring) < 4:
            return None
        q = np.asarray(ring)[:, :2] - [1756000, 5919600]
        q[:, 1] *= -1
        if sh.is_ccw(sh.LinearRing(q)):
            exterior.append(q)
        else:
            holes.append(q)
    if len(exterior) == 1:
        return sh.Polygon(exterior[0], holes)
    if not exterior or holes:
        return None
    return sh.MultiPolygon([sh.Polygon(r) for r in exterior])


def measure(pairs, ids=None):
    a, b = (np.asarray(items, dtype=object) for items in zip(*pairs))
    area, other = sh.area(a), sh.area(b)
    # This comparison reports invalid source geometry. A broken walking
    # plan is a separate error and must never be published as a LINZ fault.
    errors = np.flatnonzero(~sh.is_valid(a) | ~(area > 0))
    if errors.size:
        i = int(errors[0])
        fid = ids[i][0] if ids is not None else i
        raise ValueError(f'Invalid viewer outline {fid} ({sh.is_valid_reason(a[i])})')
    valid = sh.is_valid(b) & (other > 0)
    out = np.full((len(a), 5), -1, dtype=np.int64)
    a, b, area, other = (v[valid] for v in (a, b, area, other))
    common = sh.area(sh.intersection(a, b))
    distance = sh.hausdorff_distance(a, b)
    # Recheck the less similar outlines along segments, including
    # concave returns whose end vertices can coincide across versions.
    review = (distance > .19) | (common < .98*np.maximum(area, other))
    if review.any():
        distance[review] = sh.hausdorff_distance(a[review], b[review], densify=.25)
    total = area + other - common
    out[valid] = np.rint(np.c_[area*100, other*100, (total-common)*100, distance*100, common/total*10000])
    return out.tolist()


def year(timestamp):
    return datetime.fromtimestamp(timestamp/1000, timezone.utc).year if timestamp else 0


def match(args):
    lookup, repeated = plan_lookup(args.plans)
    manifest = json.loads((args.snapshot / 'snapshot.json').read_text())
    counts = Counter(repeated=len(repeated), positive=len(lookup))
    print(counts)
    with args.output.open('w') as out:
        for page, path in enumerate(sorted(args.snapshot.glob('*.json.gz'))):
            with gzip.open(path) as file:
                records = json.load(file)
            pairs, ids = [], []
            for feature in records:
                attrs = feature['attributes']
                fid = attrs['building_id']
                counts['records'] += 1
                entry = lookup.pop(fid, None)
                if entry is None:
                    counts['no_unique_viewer_id'] += 1
                    continue
                original = source(feature.get('geometry', {}).get('rings'))
                ids.append([fid, entry[2], attrs.get('capture_source_id') or 0,
                            year(attrs.get('capture_source_to')), year(attrs.get('last_modified'))])
                pairs.append((viewer(entry), original))
            if pairs:
                for key, result in zip(ids, measure(pairs, ids)):
                    if result[0] < 0:
                        counts['invalid'] += 1
                    else:
                        counts['measured'] += 1
                        if result[3] <= 30 and result[4] >= 9500:
                            counts['close'] += 1
                    out.write(json.dumps(key+result, separators=(',', ':'))+'\n')
            if page % 30 == 0:
                print(page, counts)
    if counts['records'] != manifest['count']:
        raise ValueError('Incomplete source snapshot')
    counts['no_source_id'] = len(lookup)
    print(counts)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('plans', 'snapshot', 'output'):
        parser.add_argument(key, type=Path)
    match(parser.parse_args())
