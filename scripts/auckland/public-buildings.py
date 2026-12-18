"""Match mapped public buildings to the measured Auckland outlines.

Run after the survey pack and osm.py, e.g.
  python -B scripts/auckland/public-buildings.py /path/to/cache
Use --heritage with a cached ArcGIS query response to reproduce a snapshot.

Sources: OpenStreetMap contributors, via the Geofabrik NZ extract (ODbL).
Auckland Council, Plans and Places. Historic Heritage Overlay Extent of Place,
July 2026, CC BY 4.0. Only the resulting architectural style cue is kept.
https://www.arcgis.com/home/item.html?id=5af99fa3dcc04aa8a0c1dadecdd1a94e
https://creativecommons.org/licenses/by/4.0/
"""
from argparse import ArgumentParser
import base64
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import re
import struct

import osmium
from pyproj import Transformer
import requests
import shapely as shp

from common import E, N, SPAN

PROJECT = Path(__file__).resolve().parents[2]
SHEETS = PROJECT / 'Auckland-data' / 'sheets'
DEST = PROJECT / 'src' / 'auckland' / 'architecture-public-data.js'
HERITAGE = ('https://services1.arcgis.com/n4yPwebTjJCmXB6W/arcgis/rest/services/'
            'Historic_Heritage_Overlay_Extent_of_Place/FeatureServer/0/query')
TITLES = (
    'Church', 'Chapel', 'Synagogue', 'Public Hall', 'Library', 'Town Hall',
    'Theatre', 'Cinema', 'Meeting House', 'Marae', 'Council Chamber', 'Council Office',
    'Recreation', 'Pool', 'Pavilion', 'Gallery', 'Museum', 'Club Room', 'Clubroom',
    'Arts Centre', 'Memorial Hall', 'Community', 'Sports Centre', 'Fire Station', 'Courthouse')
GROUPS = {
    'library': {'library'},
    'hall': {'community_centre', 'social_centre', 'townhall'},
    'chapel': {'church', 'chapel', 'cathedral'},
    'gathering': {'place_of_worship', 'temple', 'mosque', 'synagogue', 'religious'},
    'recreation': {'sports_centre', 'sports_hall'},
    'arts': {'arts_centre', 'museum', 'gallery'},
    'theatre': {'theatre', 'cinema'},
    'station': {'fire_station'},
}
CLASS = {v: k for k, values in GROUPS.items() for v in values}
# A few way labels describe an entire campus or shopping centre. Keep those
# multi-tenant buildings in their dedicated renderers.
MIXED = re.compile(r'\b(?:apartments?|tower|university|mall|shopping|campus|'
                   r'(?:industrial|business) park|homestead|motel|hotel|'
                   r'former|historic house|chapel \(former\)|station car park)\b', re.I)
CHAPEL = re.compile(r'\b(?:cathedral|church|chapel|kirk|baptist|presbyterian|methodist|'
                    r'anglican|wesleyan|catholic|katorika|gospel hall)\b', re.I)
CIVIC = re.compile(r'\b(?:library|community|hall|club|association|townhall|memorial|'
                   r'whare pukapuka|pātaka kōrero|gathering|neighbourhood)\b', re.I)
ACTIVE = re.compile(r'\b(?:club|centre|swim|pool|recreation|sports?|stadium|gym|'
                    r'athletic|clubrooms?|pavilion|hall|aquatic)\b', re.I)


def heritage(path):
    if path:
        source = json.loads(path.read_bytes())
    else:
        where = ' OR '.join("UPPER(NAME) LIKE '%" + name.upper() + "%'" for name in TITLES)
        response = requests.get(HERITAGE, params=dict(f='json', outSR=2193,
                                outFields='NAME', where=where), timeout=45)
        response.raise_for_status()
        source = response.json()
    polygons = []
    for feature in source['features']:
        for ring in feature['geometry']['rings']:
            poly = shp.make_valid(shp.Polygon([(x - E, N - y) for x, y in ring]))
            if poly.area < 100000:
                polygons.append(poly)
    return shp.STRtree(polygons)


def door_nodes(root):
    projector = Transformer.from_crs(4326, 2193, always_xy=True)
    doors = []
    for node in osmium.FileProcessor(root / 'nz.osm.pbf', osmium.osm.NODE).with_filter(
            osmium.filter.KeyFilter('entrance')):
        tags = node.tags
        if tags['entrance'] not in ('main', 'yes', 'entrance'):
            continue
        if tags.get('access') in ('private', 'no', 'customers'):
            continue
        x, y = projector.transform(node.location.lon, node.location.lat)
        if abs(x - E) < 100000 and abs(N - y) < 100000:
            doors.append((x - E, N - y, 3 if tags['entrance'] == 'main' else 2))
    return doors


def mapping(root):
    groups = defaultdict(list)
    doors = door_nodes(root)
    for src in ('nodes', 'ways'):
        for raw in gzip.open(root / (src + '.gz'), 'rb'):
            if not any(tag in raw for tag in
                       (b'"amenity"', b'"building"', b'"leisure"', b'"tourism"', b'"highway"')):
                continue
            row = json.loads(raw)
            tags = row[-1]
            if tags.get('access') in ('private', 'no'):
                continue
            points = row[1] if src == 'ways' else [row[1:-1]]
            if src == 'ways' and tags.get('highway') in ('footway', 'path', 'pedestrian', 'steps'):
                if not tags.get('tunnel') and tags.get('access') != 'customers' and points[0] != points[-1]:
                    for x, y in (points[0], points[-1]):
                        doors.append((x - E, N - y, 1))
                continue
            use = next((CLASS[tags[k]] for k in ('amenity', 'tourism', 'leisure', 'building')
                        if tags.get(k) in CLASS), None)
            if not use:
                continue
            if len(points) == 1:
                shape = shp.Point(points[0][0] - E, N - points[0][1])
            elif len(points) >= 4 and points[0] == points[-1]:
                shape = shp.make_valid(shp.Polygon([(x - E, N - y) for x, y in points]))
                if not 40 <= shape.area <= 65000:
                    continue
            else:
                continue
            asset = ((src, row[0]), shape, use, tags)
            left, bottom, right, top = shape.bounds
            for a in range(math.floor((left - 45) / SPAN), math.floor((right + 45) / SPAN) + 1):
                for b in range(math.floor((bottom - 45) / SPAN), math.floor((top + 45) / SPAN) + 1):
                    groups[(a, b)].append(asset)
    entries = shp.STRtree(shp.points([(x, z) for x, z, _ in doors]) if doors else [])
    return groups, doors, entries

def candidates(groups):
    # Resolve all overlapping candidates together, including adjacent sheets.
    for (i, j), assets in groups.items():
        path = SHEETS / f'{i}_{j}.js'
        if not path.exists():
            continue
        data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
        length, = struct.unpack_from('<I', data, 16)
        footprints = json.loads(data[-length:])['b']
        x, z = i * SPAN, j * SPAN
        index = shp.STRtree([entry[1] for entry in assets])
        for r in footprints:
            fid, q, base, h, peak, colour, kind = r[:7]
            if kind in (9, 10, 11, 12, 13) or not 23 <= h <= 143:
                continue
            if len(q) < 6:
                continue
            points = [(x + u * .1, z + v * .1) for u, v in zip(q[::2], q[1::2])]
            a, b = zip(*points)
            ids = index.query(shp.box(min(a), min(b), max(a), max(b)))
            if not len(ids):
                continue
            shell = shp.make_valid(shp.Polygon(points))
            if not 51 < shell.area < 6800 or shell.geom_type != 'Polygon':
                continue
            title = (r[9] or '') if len(r) > 9 else ''
            if MIXED.search(title):
                continue
            for k in ids:
                key, shape, use, tags = assets[k]
                if len(r) > 10 and r[10] and (use not in ('library', 'hall') or len(r[10]) > 4):
                    continue
                name = tags.get('name', '')
                if MIXED.search(name):
                    continue
                if shape.area:
                    overlap = shp.area(shp.intersection(shape, shell))
                    coverage = overlap / shell.area
                    compact = overlap / shape.area
                    if coverage < .58 or compact < .04:
                        continue
                    score = min(coverage, compact) + .05 * coverage
                    if tags.get('building') not in (None, 'no', 'roof'):
                        score += .46
                else:
                    if not shell.contains(shape):
                        continue
                    score = .35
                if name and name.casefold() == title.casefold():
                    score += .41
                yield key, score, shell, fid, title, kind, use, tags


def choose_shells(groups):
    matches = defaultdict(list)
    for key, score, *fields in candidates(groups):
        matches[key].append((score, *fields))
    buildings = defaultdict(list)
    for slots in matches.values():
        slots.sort(key=lambda row: row[0], reverse=True)
        score, poly, fid, title, kind, use, tags = slots[0]
        # Do not label a detached outbuilding on a campus. Avoid assigning a
        # single tenant's use to a multi-storey commercial or education block.
        if len(slots) > 1 and slots[1][0] > score * .63:
            continue
        name = tags.get('name') or title
        if not name and not (kind == 8 and score >= .76):
            continue
        if use == 'gathering' and (tags.get('building') in GROUPS['chapel'] or CHAPEL.search(name)):
            use = 'chapel'
        if (use in ('chapel', 'gathering')) and kind == 8:
            score += .39
        if use == 'library' and tags.get('operator') == 'Auckland Libraries' and (not title or CIVIC.search(title)):
            score += .15
        if score < .36 and not (use == 'library' and kind == 1 and CIVIC.search(name)):
            if use in ('library', 'hall') and not CIVIC.search(name):
                continue
            if use in ('gathering', 'arts', 'theatre') or kind in (2, 4, 5, 6, 7) and title:
                continue
            if use == 'chapel' and kind != 8:
                continue
            if use == 'recreation' and (not ACTIVE.search(name) or kind in (4, 6)):
                continue
        if use == 'station' and re.search(r'\b(?:old|former)\b', name, re.I):
            continue
        if use == 'station' and not re.search(r'\b(?:fire|fenz|brigade)\b', name, re.I):
            continue
        if use == 'library' and (kind == 7 or poly.area > 3500) and tags.get('operator') != 'Auckland Libraries':
            continue
        if use == 'recreation' and kind == 7 and not ACTIVE.search(name):
            continue
        if use in ('hall', 'arts', 'station') and poly.area > 3110:
            continue
        if use in ('chapel', 'gathering') and poly.area > 4000:
            continue
        buildings[fid].append((score, poly, title, use, tags))
    for fid, choices in sorted(buildings.items()):
        choices.sort(key=lambda item: item[0], reverse=True)
        if len(choices) > 1 and choices[1][3] != choices[0][3] and choices[1][0] >= choices[0][0]:
            continue
        yield fid, *choices[0][1:]


def approach(shape, doors, entries):
    # Keep main entrance nodes and mapped ends of public paths, in that
    # order. A short path endpoint does not justify a new door on a rear
    # store wall. The renderer additionally checks orientation and clearance.
    edge = shape.exterior
    hints = []
    for j in entries.query(shape, predicate='dwithin', distance=3.2):
        x, z, k = doors[j]
        d = edge.distance(entries.geometries[j])
        if d <= (3.2 if k > 1 else 1.35):
            hints.append((k, d, round(x, 1), round(z, 1)))
    result = []
    for k, d, x, z in sorted(hints, key=lambda h: (-h[0], h[1], h[2], h[3])):
        if any((x - u) ** 2 + (z - v) ** 2 < 4 for u, v, _ in result):
            continue
        result.append((x, z, k))
        if len(result) >= 6:
            break
    return [v for h in result for v in h]


def generate(args):
    overlay = heritage(args.heritage)
    groups, doors, entries = mapping(args.root)
    records = {}
    for fid, shell, title, use, tags in choose_shells(groups):
        style = int(len(overlay.query(shell.centroid, predicate='within')) > 0)
        # Mark sources with explicit cladding. Keep names in their recorded
        # form, including macrons. Prefer the surveyed title when identical.
        if tags.get('building:material') == 'brick':
            style |= 2
        if tags.get('building:material') == 'wood':
            style |= 4
        name = tags.get('name', '')
        other = tags.get('name:mi', '')
        if name == other or use not in ('library', 'hall', 'arts'):
            other = ''
        label = '' if name == title else name
        records[fid] = [use, style, label, other, *approach(shell, doors, entries)]
    # The 2017 centre at Freyberg Place spans both joined surveys.
    # OSM way 293127423, checked against Stevens Lawson’s ground plan.
    for fid in (3973022, 3973296):
        records[fid] = ['hall', 0, 'Ellen Melville Centre', '']
    print(len(records), 'mapped public shells', Counter(v[0] for v in records.values()))
    print('Heritage', sum(v[1] & 1 for v in records.values()),
          'entrances', sum(len(v) > 4 and v[6] > 1 for v in records.values()),
          'approaches', sum(len(v) > 4 for v in records.values()))
    body = ['// Generated by scripts/auckland/public-buildings.py.',
            '// OSM contributors (ODbL), Auckland Council historic heritage (CC BY 4.0).',
            '// Use, heritage/brick/timber flags, name, Māori name, then access x,z,type triples.',
            'const sites=new Map([']
    for fid, fields in records.items():
        item = json.dumps([fid, fields], ensure_ascii=False, separators=(',', ':'))
        body.append(f'  {item},')
    body += ['])', 'export const publicShell=r=>sites.get(r[0])', '']
    args.output.write_text('\n'.join(body), encoding='utf-8')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--heritage', type=Path)
    parser.add_argument('--output', type=Path, default=DEST)
    generate(parser.parse_args())
