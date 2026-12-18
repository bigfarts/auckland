"""Join OSM entrance observations to unambiguous measured exterior walls.

Run after osm.py and the regional pack. The ordinary feature cache omits
nodes whose only tag is entrance, so read those from the same source PBF.

    python -B scripts/auckland/architecture-entrances.py CACHE [--audit FILE]

The output stores signed survey-edge indices and positions along them. No
names, addresses, access rights or full paths are required by the viewer.
"""
from argparse import ArgumentParser
from base64 import b64decode
from collections import Counter, defaultdict
import gzip
import json
from math import floor, hypot
from pathlib import Path
import struct

import numpy as np
import osmium
from pyproj import Transformer
import shapely as sh

from common import E, N, SPAN

PROJECT = Path(__file__).resolve().parents[2]
SHEETS = PROJECT / 'Auckland-data' / 'sheets'
DEST = PROJECT / 'src' / 'auckland' / 'architecture-entrance-data.js'
# Only the first four roles are actual entrance observations.
ROLES = {'main': 4, 'home': 3, 'shop': 2, 'yes': 1, 'apartments': 3}
WALK = 0


def structure_stamp(row):
    """Match architecture-plan-stamp.js, including any light wells."""
    h = (2166136261 ^ row[2]) * 16777619 & 0xffffffff
    holes = row[11] if len(row) > 11 and row[11] else []
    for ring in [row[1], *holes]:
        for value in (len(ring), *ring):
            h = (h ^ value) * 16777619 & 0xffffffff
    return h


def entrances(cache):
    # A mapped emergency or service door must never become a main entrance
    # merely because a private path ends at that point.
    project = Transformer.from_crs(4326, 2193, always_xy=True)
    all_doors = []
    nodes = osmium.FileProcessor(cache / 'nz.osm.pbf', osmium.osm.NODE)
    for node in nodes.with_filter(osmium.filter.KeyFilter('entrance', 'door')):
        x, y = project.transform(node.location.lon, node.location.lat)
        x, z = x-E, N-y
        all_doors.append((x, z))
        tags = node.tags
        role = ROLES.get(tags.get('entrance'))
        if not role or tags.get('level', '0') not in ('0', 'ground'):
            continue
        if tags.get('indoor') == 'yes' or tags.get('access') == 'no':
            continue
        yield x, z, role, None
    yield from private_walks(cache, all_doors)


def private_walks(cache, all_doors):
    # Use only a dangling end of a private walking link. A path crossing
    # the wall or branching into other paths is insufficient evidence.
    counts = Counter()
    walks = []
    with gzip.open(cache / 'ways.gz') as stream:
        for line in stream:
            if b'"highway"' not in line:
                continue
            _, path, tags = json.loads(line)
            counts.update(map(tuple, path))
            if tags.get('highway') not in ('footway', 'steps') or len(path) < 2:
                continue
            if tags.get('access') != 'private' or tags.get('footway') or tags.get('area') == 'yes':
                continue
            if tags.get('bridge') or tags.get('tunnel') or tags.get('layer', '0') != '0':
                continue
            walks.append(path)
    doors = sh.STRtree(sh.points(all_doors))
    for walk in walks:
        for path in (walk, walk[::-1]):
            x, y = path[0]
            if counts[x, y] != 1:
                continue
            tip = sh.Point(x-E, N-y)
            if len(doors.query(tip, predicate='dwithin', distance=1.2)):
                continue
            for u, v in path[1:]:
                length = hypot(u-x, v-y)
                if length < 1.24:
                    continue
                if length <= 9.5:
                    yield tip.x, tip.y, WALK, ((u-x)/length, (y-v)/length)
                break


def survey(key):
    source = SHEETS / f'{key}.js'
    if not source.exists():
        return []
    blob = gzip.decompress(b64decode(source.read_bytes().split(b'"')[3]))
    size, = struct.unpack_from('<I', blob, 16)
    return [r for r in json.loads(blob[-size:])['b'] if len(r[1]) >= 6 and r[6] not in (11, 13)]


def project_edge(ring, point):
    # Keep both distances. Near a corner the second edge may be nearly
    # as close to the point, even with no second building in the search.
    step = np.roll(ring, -1, axis=0) - ring
    length = np.linalg.norm(step, axis=1)
    delta = point - ring
    ratio = np.clip(np.sum(delta * step, axis=1) / np.maximum(length, .001)**2, 0, 1)
    error = np.linalg.norm(delta - ratio[:, None] * step, axis=1)
    i, j = np.argsort(error)[:2]
    sign = -1 if sh.is_ccw(sh.LinearRing(ring)) else 1
    dx, dz = step[i] * sign / max(.001, length[i])
    jamb = length[i] * min(ratio[i], 1-ratio[i])
    return error[i], error[j], jamb, (-dz, dx), sign * (int(i)+1), round(10000*ratio[i])


def matches(records):
    # Match across sheet seams. Keep all nearby structure classes in the
    # index, including civic sites, so their doors cannot migrate to a home.
    cells = defaultdict(list)
    for k, (x, z, *_) in enumerate(records):
        for i in range(floor((x-156)/SPAN), floor((x+156)/SPAN)+1):
            for j in range(floor((z-156)/SPAN), floor((z+156)/SPAN)+1):
                cells[i, j].append(k)
    candidates = defaultdict(list)
    for (i, j), points in cells.items():
        key = f'{i}_{j}'
        buildings = survey(key)
        if not buildings:
            continue
        xy = np.array([records[k][:2] for k in points]) - [i*SPAN, j*SPAN]
        rings = [np.array(r[1], dtype=float).reshape(-1, 2)*.1 for r in buildings]
        indices = np.repeat(np.arange(len(rings)), list(map(len, rings)))
        tree = sh.STRtree(sh.linearrings(np.concatenate(rings), indices=indices))
        for a, b in tree.query(sh.points(xy), predicate='dwithin', distance=1.5).T:
            edge = project_edge(rings[b], xy[a])
            candidates[points[a]].append((edge, key, buildings[b]))

    for k, options in candidates.items():
        x, z, role, walk = records[k]
        options.sort(key=lambda v: v[0][0])
        (error, other, jamb, normal, edge, along), key, row = options[0]
        if error > (.47 if walk else .71) or jamb < .8 or other-error < .43:
            continue
        if len(options) > 1 and options[1][0][0]-error < .49:
            continue
        if row[0] < -100_000_000_000 or row[6] not in (1, 2, 3, 4, 5):
            continue  # no inferred DSM-only cores
        if walk and (row[6] not in (1, 2) or np.dot(normal, walk) < .72):
            continue
        yield row[0], structure_stamp(row), [edge, along, role], [key, row[6], x, z, error]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--audit', type=Path)
    args = parser.parse_args()
    grouped = defaultdict(list)
    for fid, stamp, anchor, report in matches(list(entrances(args.cache))):
        grouped[fid].append((stamp, anchor, report))

    out = [
        '// OpenStreetMap contributors (ODbL), Geofabrik NZ. Generated by architecture-entrances.py.',
        '// FID -> [plan stamp, signed 1-based edge, fraction × 10000, role, ...].',
        'export default new Map(['
    ]
    counts = Counter()
    audit = []
    for fid, sites in sorted(grouped.items()):
        # An unnamed private link is weaker evidence than a mapped door.
        # Do not infer several residences from ambiguous walk terminals.
        explicit = [s for s in sites if s[1][2] != WALK]
        if not explicit and len(sites) != 1:
            continue
        values = [sites[0][0]]
        for stamp, anchor, report in sorted(explicit or sites):
            values.extend(anchor)
            counts[anchor[2]] += 1
            audit.append([fid, *anchor, *report])
        out.append(f'  [{fid},[{",".join(map(str, values))}]],')
    out.append('])')
    DEST.write_text('\n'.join(out)+'\n')
    if args.audit:
        args.audit.write_text(json.dumps(audit)+'\n')
    print(dict(counts), 'openings on', len(out)-4, 'buildings')


if __name__ == '__main__':
    main()
