"""Resolve institutional uses on the packed LINZ outlines from cached OSM ways.

Run after osm.py and the survey pack, with Shapely >=2 and no network access.
    python -B scripts/auckland/institution-buildings.py CACHE /tmp/uses.json
    node scripts/auckland/institution-use.mjs /tmp/uses.json
The second step applies the existing renderer exclusions. The result identifies
exterior typology only. A school's private library stays a private building.

Sources: OpenStreetMap contributors (ODbL), LINZ NZ Building Outlines (CC BY 4.0).
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict, Counter
import gzip
import json
import math
from pathlib import Path
import re
import struct

import shapely as sh

from common import E, N, SPAN

SHEETS = Path(__file__).resolve().parents[2] / 'Auckland-data/sheets'
USES = dict(school='school', college='school', kindergarten='kindergarten',
            university='university', hospital='hospital', library='library',
            theatre='theatre', cinema='theatre', arts_centre='hall',
            museum='museum', community_centre='hall', townhall='hall',
            sports_centre='gymnasium', sports_hall='gymnasium',
            gymnasium='gymnasium', events_venue='hall')
EDUCATION = {'school', 'kindergarten', 'university'}
PUBLIC = {'yes', 'civic', 'public', 'education', 'government'}
SPECIAL = (
    ('theatre', r'\b(?:theatre|theater|auditorium|performing arts|drama centre|cinema)\b'),
    ('gymnasium', r'\b(?:gym(?:nasium)?|sports? (?:hall|centre)|physical education centre)\b'),
    ('library', r'\b(?:library|whare pukapuka|p[āa]taka k[ōo]rero)\b'),
    ('hall', r'\b(?:assembly hall|school hall|memorial hall|great hall|town hall)\b'),
)
OTHER = re.compile(
    r'\b(?:apartments?|residential|residences?|accommodation|boarding|dorm(?:itory)?|'
    r'caretaker|hotel|motel|hostel|lodge|homestead|presbytery|villa|rest home|'
    r'church|chapel|cathedral|temple|mosque|parish|scouts?|marae|shops?|retail|'
    r'caf[eé]|caf[eé]teria|canteen|offices?|business park|mall|supermarket|'
    r'pools?|swimming|aquatic|tennis|marine|yacht|boathouse|pavilion|grandstand|clubrooms?|sheds?|garages?|'
    r'storage|store(?:room)?|boiler|substation|plant room|workshop|car ?park|'
    r'shelter|canopy|water tower|toilets?|changing rooms?|former|abandoned)\b', re.I)
SCHOOL = re.compile(
    r'\b(?:school|college|kura|wharekura|kaupapa m[āa]ori|intermediate|grammar|'
    r'kindergarten|preschool|childcare|early learning|k[ōo]hanga reo)\b', re.I)
WING = re.compile(
    r'\b(?:classrooms?|block|science|technology|library|music|theatre|gymnasium|'
    r'auditorium|administration|school hall|assembly hall|learning centre)\b', re.I)


def specialise(use, title):
    if use in EDUCATION or use == 'hall':
        for name, pattern in SPECIAL:
            if re.search(pattern, title, re.I):
                return name
    return use


def feature(tags):
    """Use the building before a campus or unrelated tenant polygon."""
    # An outdoor basin inside a school perimeter can coincide with an
    # old outline. Leave its use to the separate surface/colour check.
    if tags.get('leisure') == 'swimming_pool':
        return 'exclude', None
    b, a = tags.get('building'), tags.get('amenity')
    if not b:
        if a in ('school', 'college', 'kindergarten') and tags.get('landuse') != 'residential':
            return 'campus', USES[a]
        return None, None
    if (b not in PUBLIC and b not in USES) or tags.get('shop'):
        return 'exclude', None
    if a and a not in USES:
        return 'exclude', None
    use = USES.get(a) or USES.get(b) or USES.get(tags.get('tourism')) or USES.get(tags.get('leisure'))
    name = tags.get('name', '')
    if OTHER.search(name):
        return 'exclude', None
    if use:
        use = specialise(use, name)
        # An events label also describes restaurants, clubs and hotels.
        # Require a hall or auditorium cue before inferring its architecture.
        if a == 'events_venue' and use == 'hall' and not re.search(
                r'\b(?:hall|conference centre|exhibition centre)\b', name, re.I):
            return 'exclude', None
        if (use == 'gymnasium' and tags.get('sport') and tags['sport'] not in
                ('gymnastics', 'basketball', 'netball', 'volleyball', 'badminton', 'fitness', 'squash')):
            return 'exclude', None
        return 'direct', use
    return None, None


def mapped(root):
    """Read complete rings in NZTM so joins also work on sheet boundaries."""
    pages = defaultdict(list)
    for raw in gzip.open(root / 'ways.gz', 'rb'):
        if b'"building"' not in raw and b'"amenity"' not in raw and b'"swimming_pool"' not in raw:
            continue
        wid, points, tags = json.loads(raw)
        kind, role = feature(tags)
        if not kind or len(points) < 4 or points[0] != points[-1]:
            continue
        shape = sh.Polygon([(x - E, N - z) for x, z in points])
        if not shape.is_valid:
            shape = sh.make_valid(shape)
        if shape.area < 14 or shape.area > (400000 if kind == 'campus' else 60000):
            continue
        record = (wid, shape, kind, role, tags.get('name', ''))
        left, low, right, high = shape.bounds
        for i in range(math.floor((left - 70) / SPAN), math.floor((right + 70) / SPAN) + 1):
            for j in range(math.floor((low - 70) / SPAN), math.floor((high + 70) / SPAN) + 1):
                pages[f'{i}_{j}'].append(record)
    return pages


def occupants(root):
    # A student shop or cafeteria does not turn an entire campus wing into
    # retail. A hostel or unrelated shopping tenants can preclude re-use.
    tags, points = [], []
    for raw in gzip.open(root / 'nodes.gz', 'rb'):
        if b'"tourism"' not in raw and b'"amenity"' not in raw and b'"shop"' not in raw:
            continue
        _, x, z, t = json.loads(raw)
        kind = None
        if t.get('tourism') in ('hotel', 'hostel', 'motel', 'apartment', 'guest_house'):
            kind = 'lodging'
        elif t.get('amenity') in ('bar', 'cafe', 'restaurant', 'fast_food', 'pub') or t.get('shop'):
            kind = 'retail'
        elif t.get('amenity') in ('place_of_worship', 'parking', 'kindergarten'):
            kind = 'other'
        if kind:
            points.append((x - E, N - z))
            tags.append(kind)
    return sh.STRtree(sh.points(points) if points else []), tags


def candidates(key, assets):
    """Restrict GEOS work to nontrivial shells touching actual source assets."""
    path = SHEETS / f'{key}.js'
    if not path.exists():
        return
    positive = [a[1] for a in assets if a[2] != 'exclude']
    if not positive:
        return
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    length = struct.unpack_from('<I', raw, 16)[0]
    rows = [r for r in json.loads(raw[-length:])['b'] if
            0 < r[6] <= 7 and 21 <= r[3] <= 270 and len(r[1]) >= 6]
    if not rows:
        return
    i, j = map(int, key.split('_'))
    x, z = i * SPAN, j * SPAN
    bounds = []
    for r in rows:
        u, v = r[1][::2], r[1][1::2]
        bounds.append([x + min(u)*.1, z + min(v)*.1, x + max(u)*.1, z + max(v)*.1])
    indices, _ = sh.STRtree(positive).query(sh.box(*zip(*bounds)), predicate='intersects')
    tree = sh.STRtree([a[1] for a in assets])

    def ring(q):
        return [(x + u*.1, z + v*.1) for u, v in zip(q[::2], q[1::2])]

    for k in sorted(set(indices)):
        r = rows[k]
        holes = (r[11] or []) if len(r) > 11 else []
        poly = sh.Polygon(ring(r[1]), [ring(h) for h in holes if len(h) >= 6])
        if not poly.is_valid:
            poly = sh.make_valid(poly)
        if poly.geom_type != 'Polygon' or not 56 < poly.area < 24000:
            continue
        overlaps = []
        for idx in tree.query(poly, predicate='intersects'):
            wid, shape, kind, role, name = assets[idx]
            cut = shape.intersection(poly)
            if cut.area < min(10, .1 * poly.area):
                continue
            overlaps.append((wid, kind, role, name, cut, cut.area / shape.area))
        if overlaps:
            yield r, poly, overlaps


def classify(r, poly, overlaps, tenants):
    """Resolve split wings together, never adding overlapping evidence twice."""
    title = (r[9] or '') if len(r) > 9 else ''
    if OTHER.search(title) or 'lodging' in tenants:
        return
    area = poly.area
    source, wings, campus = [], [], []
    for wid, kind, role, name, cut, fraction in overlaps:
        cover = cut.area / area
        if kind == 'exclude' and cover >= .15:
            return
        if kind == 'direct' and (fraction >= .47 or cover >= .92 and fraction >= .21):
            source.append((wid, role, cut, fraction))
        elif kind == 'direct' and fraction >= .2 and cover >= .11:
            wings.append((wid, role, cut, fraction))
        if kind == 'campus' and cover >= .965 and fraction < .46:
            campus.append((wid, role, cover, name))
    if source:
        source.sort(key=lambda row: (-row[2].area, row[0]))
        wid, role, dominant, _ = source[0]
        # Occasionally the outlines disagree where two connected wings
        # meet. Count the shared strip only when adjoining wings agree.
        if role in EDUCATION and dominant.area / area >= .35:
            source.extend(w for w in wings if w[1] == role)
        union = sh.union_all([row[2] for row in source])
        cover = union.area / area
        if cover >= .77:
            # The winning use must cover the actual shell. Different wings of
            # an education block can be unified under a shared school use.
            if len({s[1] for s in source}) > 1 and dominant.area / area < .73:
                if not all(s[1] in ('school', 'gymnasium', 'theatre', 'library', 'hall')
                           for s in source) or not any(s[1] == 'school' for s in source):
                    return
                role = 'school'
            if role == 'gymnasium' and area < 340:
                return
            if role == 'hall' and area < 128:
                return
            if role not in EDUCATION and (tenants.count('retail') >= 2 or
                    'other' in tenants and ('retail' in tenants or role == 'hall')):
                return
            reason = 'way' if -wid == r[0] else 'wings' if len(source) > 1 else 'outline'
            return role, sorted(s[0] for s in source), reason, cover
    if 'retail' in tenants or not campus or r[6] == 5 or r[3] > 150 or area < 83:
        return
    # Campus association alone cannot turn a house into a classroom.
    # Anonymous buildings need a substantial teaching-sized footprint.
    wid, role, cover, campus_name = max(campus, key=lambda c: (c[2], -c[0]))
    known = bool((title and title == campus_name) or SCHOOL.search(title) or WING.search(title))
    if not known and (title or area < 310 or role == 'kindergarten' or r[6] == 4):
        return
    if known and (r[6] in (2, 4) or role == 'kindergarten') and area < 163:
        return
    if not known and r[3] < 29:
        return
    return specialise(role, title), [wid], 'named campus' if known else 'campus', cover


def matches(root):
    occupants_index, tags = occupants(root)
    for key, assets in sorted(mapped(root).items()):
        for r, poly, overlaps in candidates(key, assets):
            tenants = [tags[k] for k in occupants_index.query(poly, predicate='contains')]
            result = classify(r, poly, overlaps, tenants)
            if not result:
                continue
            use, ways, reason, cover = result
            title = (r[9] or '') if len(r) > 9 else ''
            yield [key, r[0], use, ways, reason, round(cover, 5), r[6], round(poly.area), title]


if __name__ == '__main__':
    args = ArgumentParser(description=__doc__)
    args.add_argument('cache', type=Path)
    args.add_argument('output', type=Path)
    flags = args.parse_args()
    data = list(matches(flags.cache))
    flags.output.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(len(data), 'source matches', Counter(row[4] for row in data))
    print('Previous classes', Counter(row[6] for row in data))
    print('Uses', Counter(row[2] for row in data))
