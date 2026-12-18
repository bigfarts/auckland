"""Classify individual detached appurtenances from affirmative mapped uses.

Run after the final street and roof survey exports. Requires the original
OpenStreetMap New Zealand .osm.pbf from Geofabrik. The small ways cache
discards single-tag garages and sheds, so use a two-pass sparse extraction.
Only IDs of matched survey footprints and their visual class are exported.
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict, Counter
import gzip
import json
import math
from pathlib import Path
import struct

import numpy as np
import osmium
from pyproj import Transformer
import shapely as shp

from common import E, N, SPAN

PROJECT = Path(__file__).resolve().parents[2]
DATA = PROJECT / 'Auckland-data'
OUTPUT = PROJECT / 'src' / 'auckland' / 'architecture-service-plan.js'
# Role, overlap, minimum and maximum area (m²), wall and ridge limits (dm).
TYPES = {
    'garage': (.795, 28, 151, 33, 50),
    'shed': (.807, 29, 260, 36, 51),
    'carport': (.79, 9, 123, 36, 53),
    'service': (.849, 6, 107, 40, 56),
    'greenhouse': (.837, 21, 1670, 44, 61),
    'toilets': (.817, 7, 136, 39, 54),
}


def mapped(root):
    pbf = root / 'nz.osm.pbf'
    filt = osmium.filter.TagFilter(*[('building', role) for role in TYPES if role != 'toilets'])
    ways, refs = [], set()
    for way in osmium.FileProcessor(pbf, osmium.osm.WAY).with_filter(filt):
        if not 4 <= len(way.nodes) <= 64 or not way.is_closed():
            continue
        tags = way.tags
        role = tags['building']
        if any(key in tags for key in ('shop', 'tourism', 'historic', 'building:part',
                                        'building:flats', 'residential', 'abandoned:building')):
            continue
        if tags.get('building:levels', '1') not in ('0', '1', '1.0'):
            continue
        if tags.get('building:use', role) != role:
            continue
        if 'amenity' in tags:
            continue
        q = [node.ref for node in way.nodes]
        ways.append((way.id, q, role))
        refs.update(q)
    # Only materialise locations used by the selected appurtenances.
    keep = {}
    selected = osmium.filter.IdFilter(sorted(refs))
    for node in osmium.FileProcessor(pbf, osmium.osm.NODE).with_filter(selected):
        p = node.location
        if p.valid() and 174.08 < p.lon < 175.68 and -37.46 < p.lat < -35.91:
            keep[node.id] = p.lon, p.lat
    x, y = Transformer.from_crs(4326, 2193, always_xy=True).transform(*zip(*keep.values()))
    pos = {key: (x[i] - E, N - y[i]) for i, key in enumerate(keep)}
    for key, q, role in ways:
        if all(k in keep for k in q):
            yield key, shp.Polygon([pos[k] for k in q]), role

    # A dedicated public facility may be tagged on the whole outline
    # or on a point inside a small freestanding ancillary building.
    # Never infer an entire public building from a point in a house,
    # cafe, clubhouse, changing room complex or shop.
    for layer in ('ways', 'nodes'):
        with gzip.open(root / (layer + '.gz')) as stream:
            for line in stream:
                if b'"toilets"' not in line:
                    continue
                key, *shape, tags = json.loads(line)
                if tags.get('amenity') != 'toilets' or tags.get('access', 'yes') not in ('yes', 'permissive'):
                    continue
                if any(k in tags for k in ('historic', 'shop', 'tourism', 'office', 'building:part', 'leisure')):
                    continue
                if layer == 'nodes':
                    yield -key, shp.Point(shape[0]-E, N-shape[1]), 'toilets'
                    continue
                if tags.get('building') not in ('toilets', 'yes', 'civic') or tags.get('building:levels', '1') not in ('1', '1.0'):
                    continue
                path = shape[0]
                if 4 <= len(path) <= 28 and path[0] == path[-1]:
                    yield key, shp.Polygon([(x-E, N-z) for x, z in path]), 'toilets'


def raw(folder, i, j):
    p = DATA / folder / f'{i}_{j}.js'
    if p.exists():
        return gzip.decompress(base64.b64decode(p.read_bytes().split(b'"')[3]))
    return None


def claims(root):
    index = defaultdict(list)
    for key, poly, role in mapped(root):
        _, low, high, _, _ = TYPES[role]
        if not poly.is_valid or key > 0 and not low <= poly.area <= high:
            continue
        x, z = poly.centroid.coords[0]
        for i in range(math.floor((x - 15) / SPAN), math.floor((x + 15) / SPAN) + 1):
            for j in range(math.floor((z - 15) / SPAN), math.floor((z + 15) / SPAN) + 1):
                index[i, j].append((poly, key, role))
    hits = []
    for (i, j), sites in sorted(index.items()):
        blob = raw('sheets', i, j)
        if not blob:
            continue
        length, = struct.unpack_from('<I', blob, 16)
        sheet = json.loads(blob[-length:])
        rows, bounds = [], []
        for row in sheet['b']:
            fid, q, _, h, peak, _, kind, floors = row[:8]
            if kind not in (1, 3, 6, 9) or floors != 1 or not 6 <= len(q) <= 28:
                continue
            if h < 18 or h > 44 or peak > 61:
                continue
            if len(row) > 9 and any(row[9:12]):
                continue
            x, z = i * SPAN, j * SPAN
            u, v = q[::2], q[1::2]
            rows.append(row)
            bounds.append((x+min(u)*.1, z+min(v)*.1, x+max(u)*.1, z+max(v)*.1))
        if not rows:
            continue
        tree = shp.STRtree([item[0] for item in sites])
        overlaps = tree.query(shp.box(*np.array(bounds).T))
        if not overlaps.size:
            continue
        roofs = json.loads(raw('roofs', i, j) or '{}')
        addresses = shp.STRtree([shp.Point(x+a[0], z+a[1]) for a in sheet.get('d', [])])
        for m, w in overlaps.T:
            row = rows[m]
            fid, q, _, h, peak, tone, kind, floors, roof = row[:9]
            shape, osm_id, role = sites[w]
            minimum, low, high, wall, ridge = TYPES[role]
            if role in ('garage', 'shed'):
                # Detached single-storey structures only. Never collapse a
                # two-level addition, surveyed chimney or fitted loft.
                if kind != 1 or fid <= 0 or peak-h >= 24:
                    continue
            elif role == 'carport':
                if kind != 9 or h < 20 or len(q) != 8:
                    continue
            elif role != 'greenhouse' and kind not in (1, 9):
                continue
            if h > wall or peak > ridge or roofs.get('plant', {}).get(str(fid)):
                continue
            outline = shp.Polygon([(x+u*.1, z+v*.1) for u, v in zip(q[::2], q[1::2])])
            if not outline.is_valid or not low <= outline.area <= high:
                continue
            if osm_id < 0:
                if role != 'toilets' or kind != 9 or outline.area > 44 or not outline.buffer(-.42).contains(shape):
                    continue
                overlap = 0
            else:
                overlap = outline.intersection(shape).area / max(outline.area, shape.area)
                if overlap < minimum:
                    continue
            # Reject separate addressed premises as well as edge-of-sheet
            # candidates for which the full address buffer isn't available.
            if len(addresses.query(outline.buffer(.73), predicate='intersects')):
                continue
            a, b, c, d = outline.bounds
            if min(a-x, b-z, x+SPAN-c, z+SPAN-d) < .73:
                continue
            if role == 'carport':
                rect = outline.minimum_rotated_rectangle
                if outline.area < rect.area*.927:
                    continue
                corners = list(rect.exterior.coords)
                spans = [math.dist(u, v) for u, v in zip(corners, corners[1:3])]
                if min(spans) < 2.34 or max(spans) < 3.61:
                    continue
            cx, cz = outline.centroid.coords[0]
            if role == 'toilets':
                if h < 19 or (17335 < cx < 17532 and 27820 < cz < 27937) or (12471 < cx < 12615 and 33434 < cz < 33593):
                    continue
            hits.append([fid, role, osm_id, round(overlap, 5), round(cx, 2), round(cz, 2),
                         kind, round(outline.area, 2), h, peak, roof, len(q)//2])
    # Discard one-to-many and many-to-one correspondences.
    tagged = {h[0] for h in hits if h[2] > 0}
    hits = [h for h in hits if h[2] > 0 or h[0] not in tagged]
    by_id, by_osm = Counter(h[0] for h in hits), Counter(h[2] for h in hits)
    return sorted(h for h in hits if by_id[h[0]] == 1 and by_osm[h[2]] == 1)


# A door-width passage over the rolling 1 m terrain grid has insufficient
# headroom or excessive crossfall at these low returns. Leave the original
# smaller building in place until the road or retaining wall is resolved.
LOW_RETURNS = {
    -1577597373, -1524998513, -1516047540, -1485283976, -1483986213,
    -1483662483, -1478700933, -1446190965, -1429442971, -1428513271,
    -1427392957, -1426171277, -1388498463, -1377982073, -1375170480,
    -1046735549, 3816496, 3816519, 3824369, 3853564, 3861670, 3862841,
    3865283, 3879507, 3879999, 3892253, 3893147, 3905250, 3922344, 3960499,
}

# Three existing civic sites and an obsolete port record have stronger,
# dedicated evidence than a small overlapping service footprint.
RESERVED = {-1343715439, -1343150740, -1323824090, -1323824089}


def generate(args):
    data = [row for row in claims(args.root) if row[0] not in RESERVED
            and not (row[1] == 'carport' and row[0] in LOW_RETURNS)]
    print('Mapped ancillary uses', Counter(row[1] for row in data))
    body = ['// Generated by scripts/auckland/service-buildings.py.',
            '// OpenStreetMap contributors (ODbL), checked against the LINZ survey.',
            '// Matched building IDs only. Exterior role and shape, no address data.',
            'const roles=new Map()', 'function register(kind,ids){for(const id of ids)roles.set(id,kind)}']
    for role in TYPES:
        keys = [str(row[0]) for row in data if row[1] == role]
        body.append(f"register('{role}',[")
        for i in range(0, len(keys), 10):
            body.append('  ' + ','.join(keys[i:i+10]) + ',')
        body.append('])')
    cells = {math.floor(row[4]/300)*4096 + math.floor(row[5]/300)
             for row in data if row[1] in ('carport', 'toilets')}
    keys = list(map(str, sorted(cells)))
    body.append('export const serviceCells=new Set([')
    for i in range(0, len(keys), 10):
        body.append('  ' + ','.join(keys[i:i+10]) + ',')
    body.extend(['])', 'export const serviceRole=id=>roles.get(id)',
                 'export const serviceSites=()=>roles.entries()', ''])
    args.output.write_text('\n'.join(body), encoding='utf-8')
    if args.audit:
        args.audit.write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--output', type=Path, default=OUTPUT)
    parser.add_argument('--audit', type=Path)
    generate(parser.parse_args())
