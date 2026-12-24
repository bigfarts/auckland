"""Attach high-confidence street retail uses to compact house-like outlines.

Run after osm.py and the street survey pack:
    python -B scripts/auckland/retail-buildings.py /path/to/cache
Geometry and venue uses from OpenStreetMap contributors, Geofabrik NZ (ODbL).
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

import shapely as shp

from common import E, N, SPAN

PROJECT = Path(__file__).resolve().parents[2]
SHEETS = PROJECT / 'Auckland-data' / 'sheets'
DEST = PROJECT / 'src' / 'auckland' / 'architecture-retail-use.js'
TYPES = {
    'cafe': 'cafe coffee ice_cream tea bakery pastry confectionery chocolate',
    'food': 'restaurant fast_food food_court bar pub deli seafood butcher',
    'corner': 'convenience grocery general supermarket greengrocer dairy',
    'retail': 'clothes fashion shoes bags gift alcohol wine beverages department_store '
              'charity variety_store jewellery jewelry tobacco e-cigarette mobile_phone '
              'books electronics pet sports toys stationery florist souvenir outdoor '
              'hardware optician houseware fabric antiques art music bicycle games '
              'health_food chemist pharmacy cosmetics newsagent computer dry_cleaning '
              'second_hand frozen_food hobby craft',
    'service': 'hairdresser laundry barber beauty travel_agency copyshop tailor bank '
               'bureau_de_change post_office money_transfer dry_cleaning tattoo',
}
USES = {v: k for k, values in TYPES.items() for v in values.split()}
EXCLUDE = re.compile(r'\b(?:community centre|community hall|village hall|sports club|'
                     r'museum|courthouse|gallery|apartments|campus|clubrooms?|motel|'
                     r'christian|church|kindergarten|childcare|college|library|primary school|'
                     r'farmhouse|villa|medical|hotel|backpackers|community house)\b', re.I)
OTHER = re.compile(r'\b(?:truck|stall|market stand|trailer|van|food cart|pop[- ]?up|'
                   r'club|rates mess|defence|memorial hall|rsa)\b', re.I)
COATS = {'brick': 'brick', 'wood': 'wood', 'timber': 'wood', 'plaster': 'plaster',
         'concrete': 'plaster'}
RETAIL = {'shop', 'retail', 'kiosk', 'commercial', 'office', 'supermarket'}
PRIVATE = {'house', 'bungalow', 'terrace', 'villa', 'residential', 'apartments',
           'townhouse', 'detached', 'semidetached_house', 'dormitory', 'garage'}


def entries(root):
    """Keep named customer-facing venues and building/landuse context."""
    index = defaultdict(list)
    buildings = []
    districts = []
    for src in ('nodes', 'ways'):
        for raw in gzip.open(root / (src + '.gz'), 'rb'):
            if not any(k in raw for k in (b'"shop"', b'"amenity"', b'"landuse"', b'"building"')):
                continue
            item = json.loads(raw)
            tags = item[-1]
            name = (tags.get('name') or tags.get('name:en') or '').strip()
            use = USES.get(tags.get('amenity')) or USES.get(tags.get('shop'))
            if tags.get('access') in ('private', 'no') or OTHER.search(name):
                use = None
            if src == 'nodes':
                if use is None or not name:
                    continue
                point = shp.Point(item[1] - E, N - item[2])
                area = 0
            else:
                kind = tags.get('building')
                zone = tags.get('landuse') in ('retail', 'commercial')
                coat = COATS.get(tags.get('building:material'), '')
                if not (zone or use or coat or kind in RETAIL or kind in PRIVATE):
                    continue
                ring = item[1]
                if len(ring) < 4 or ring[0] != ring[-1]:
                    continue
                poly = shp.make_valid(shp.Polygon([(x - E, N - y) for x, y in ring]))
                area = poly.area
                if zone:
                    districts.append(poly)
                if kind and 18 <= area <= 2300:
                    buildings.append((poly, kind, coat))
                if not (use and name and 10 < area < 1200):
                    continue
                point = poly.representative_point()
            x, z = point.coords[0]
            # Adjacent outlines can be owned by the sheet across the road.
            for i in range(math.floor((x - 62) / SPAN), math.floor((x + 62) / SPAN) + 1):
                for j in range(math.floor((z - 62) / SPAN), math.floor((z + 62) / SPAN) + 1):
                    index[i, j].append((point, use, name, area))
    facades = shp.STRtree([item[0] for item in buildings])
    return index, buildings, facades, shp.STRtree(districts)


def sheets(index):
    for (i, j), records in index.items():
        path = SHEETS / f'{i}_{j}.js'
        if not path.exists():
            continue
        data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
        length, = struct.unpack_from('<I', data, 16)
        footprints = json.loads(data[-length:])['b']
        x, z = i * SPAN, j * SPAN
        samples = shp.STRtree([row[0] for row in records])
        for row in footprints:
            fid, q, base, h, peak, colour, kind = row[:7]
            if kind not in (1, 2) or not 22 <= h <= 102 or len(q) < 6:
                continue
            title = row[9] if len(row) > 9 and row[9] else ''
            if EXCLUDE.search(title):
                continue
            u, v = q[::2], q[1::2]
            bounds = shp.box(x + min(u)*.1, z + min(v)*.1, x + max(u)*.1, z + max(v)*.1)
            if not len(samples.query(bounds)):
                continue
            shell = shp.make_valid(shp.Polygon([(x + a*.1, z + b*.1) for a, b in zip(u, v)]))
            if shell.geom_type != 'Polygon' or not 22 <= shell.area <= 1270:
                continue
            tenants = {}
            for k in sorted(samples.query(shell, predicate='contains')):
                point, use, name, area = records[k]
                if area > shell.area * 1.45 or shell.exterior.distance(point) < .47:
                    continue
                tenants.setdefault(name.casefold(), (point, use, name, area))
            if tenants:
                yield fid, row, shell, list(tenants.values())


def choose(root):
    index, buildings, facades, districts = entries(root)
    for fid, row, poly, tenants in sheets(index):
        coat = building = ''
        match = .55
        for k in facades.query(poly):
            shape, kind, material = buildings[k]
            coverage = shape.intersection(poly).area / max(shape.area, poly.area)
            if coverage > match:
                coat, building, match = material, kind, coverage
        center = poly.centroid
        district = len(districts.query(center, predicate='within')) > 0
        uses = Counter(item[1] for item in tenants)
        use = uses.most_common(1)[0][0]
        # A salon or home office in a suburban house is not sufficient
        # evidence of a glazed shopfront. Require corroboration from area
        # tags, a mapped commercial envelope or multiple tenancies.
        commercial = building in RETAIL or len(tenants) > 1 or any(t[3] > poly.area * .61 for t in tenants)
        if not commercial:
            if building in PRIVATE and not district:
                continue
            if use in ('service', 'retail') and not district:
                continue
            if row[6] == 2 and not district:
                continue
            if not district and use != 'corner' and row[4] > 58 and row[8] in (1, 2):
                continue
        if len(tenants) > 1:
            use = 'retail'
        title = tenants[0][2] if len(tenants) == 1 else ''
        points = [[round(t[0].x, 1), round(t[0].y, 1), t[2]] for t in tenants]
        yield fid, [use, title, coat, *points], [round(center.x, 2), round(center.y, 2), row[6],
              round(poly.area, 1), building, district]


def generate(args):
    data = sorted(choose(args.root))
    print(len(data), 'street retail corrections', Counter(fields[0] for _, fields, _ in data))
    body = ['// Generated by scripts/auckland/retail-buildings.py from OpenStreetMap contributors (ODbL).',
            "import {shopSurvey,observedShops} from './architecture-shop-survey.js'",
            '// Category, sole tenant or blank, mapped cladding, then [regional x, z, name] tenants.',
            'const sites=new Map([']
    for fid, fields, center in data:
        item = json.dumps([fid, fields], ensure_ascii=False, separators=(',', ':'))
        body.append(f'  {item},')
    body += ['])', '// A later rail survey can have reassigned a station canopy.',
             'export const commercialUse=r=>shopSurvey(r)?.use??(r[6]===1||r[6]===2?sites.get(r[0]):undefined)',
             'export function* commercialSites(){',
             '  yield* sites',
             '  for(const q of observedShops())if(!sites.has(q.id))yield [q.id,q.use]',
             '}', '']
    args.output.write_text('\n'.join(body), encoding='utf-8')
    if args.audit:
        records = {fid: [*center, *fields] for fid, fields, center in data}
        args.audit.write_text(json.dumps(records, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--output', type=Path, default=DEST)
    parser.add_argument('--audit', type=Path)
    generate(parser.parse_args())
