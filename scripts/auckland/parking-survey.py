"""Restore car park roles lost when several OSM classes become area 7.

Run python3 scripts/auckland/parking-survey.py CITY src/auckland/parking-data.js
after generating the regional sheets. Input is the same OpenStreetMap ways
used by split.py. Additional polygons come from the same nz.osm.pbf extract.
"""
import argparse
import base64
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import struct
from pyproj import Transformer
import shapely as shp

from common import SPAN, hashes, lines, localize, origin, tag
from survey_relations import joined, members, quantize
from vectors import qpath

sheets = Path(__file__).resolve().parents[2] / 'Auckland-data' / 'sheets'


def eligible(t):
    # Keep the garage, podium, rooftop or undercroft surface in charge.
    return (t.get('location') not in ('underground', 'rooftop', 'indoor', 'underground;surface')
            and t.get('parking') not in ('underground', 'multi-storey', 'rooftop', 'lane', 'street_side', 'shoulder')
            and t.get('layer', '0') == '0' and t.get('level', '0') == '0'
            and t.get('indoor') != 'yes' and t.get('covered') != 'yes'
            and t.get('building', 'no') == 'no'
            and t.get('surface') not in ('gravel', 'fine_gravel', 'dirt', 'ground', 'sand', 'grass', 'earth',
                                         'grass_paver', 'unsealed', 'unpaved', 'compacted'))


def bay(path):
    # A single ground-level stall. Reject clipped polygons, grouped
    # spaces and ambiguous ends. Both divider strokes come from the map.
    if len(path) != 5 or path[0] != path[-1]:
        return False
    lengths = [math.dist(p, q) for p, q in zip(path, path[1:])]
    if lengths[0] < lengths[1]:
        lengths = lengths[1:] + lengths[:1]
    return (all(3.57 <= x <= 7.37 for x in lengths[::2])
            and all(1.87 <= x <= 4.01 for x in lengths[1::2])
            and abs(lengths[0] - lengths[2]) < .65
            and abs(lengths[1] - lengths[3]) < .51)


def candidates(root):
    result = defaultdict(lambda: [{}, set()])
    for fid, path, t in lines(root / 'ways.gz'):
        aisle = t.get('service') == 'parking_aisle'
        space = t.get('amenity') == 'parking_space'
        if not (aisle or space or t.get('amenity') == 'parking') or not eligible(t):
            continue
        if len(path) < 2 or (not aisle and (len(path) < 4 or path[0] != path[-1])):
            continue
        x, y = zip(*path)
        for key in hashes((min(x), min(y), max(x), max(y)), 92 if aisle else 13):
            areas, roads = result[key]
            if aisle:
                roads.add(fid)
            else:
                # Match the sheet's own decimetre polygon, not the name
                # or the centre point. A collar can occur on four sheets.
                p = tuple(qpath(localize(path, *origin(*key))))
                areas[p] = (fid, 1 if space and bay(path) else 0, space)
    return result


def runs(seq):
    # One-based indices, negative inclusive end for contiguous runs.
    out = []
    for i in seq:
        if out and abs(out[-1]) == i:
            if out[-1] < 0:
                out[-1] = -(i + 1)
            else:
                out.append(-(i + 1))
        else:
            out.append(i + 1)
    return out


def compound(root):
    # Some mapped lots are multipolygons. The interior rings often
    # enclose trees, existing walls or a completely separate building.
    result = defaultdict(list)
    projection = Transformer.from_crs(4326, 2193, always_xy=True)

    def classify(tags):
        if tags.get('amenity') == 'parking' and eligible(tags):
            return -1 if tags.get('surface') in ('concrete', 'paving_stones') else 1

    for ident, surface, parts in members(root / 'nz.osm.pbf', 'amenity', classify):
        for lot in shp.get_parts(joined(projection, parts)):
            if lot.geom_type != 'Polygon' or lot.area < 9:
                continue
            for key in hashes(lot.bounds, 5):
                if not (sheets / (tag(key) + '.js')).is_file():
                    continue
                x, y = origin(*key)
                collar = shp.box(x-5, y-SPAN-5, x+SPAN+5, y+5)
                for patch in shp.get_parts(shp.intersection(lot, collar)):
                    if patch.geom_type != 'Polygon' or patch.area < .1:
                        continue
                    p = quantize(patch.exterior, x, y)
                    if not p:
                        continue
                    holes = [quantize(r, x, y) for r in patch.interiors]
                    result[tag(key)].append([ident, surface, p, [ring for ring in holes if ring]])
    return dict(sorted(result.items()))


def build(root, output):
    table, unique = {}, [set(), set(), set()]
    counts = Counter()
    unmarked = set()
    for key, (areas, roads) in sorted(candidates(root).items()):
        path = sheets / (tag(key) + '.js')
        if not path.exists():
            continue
        data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
        size = struct.unpack_from('<I', data, 16)[0]
        objects = json.loads(data[-size:])
        lists = [[], [], []]
        for i, (k, name, p, *_) in enumerate(objects['a']):
            if k != 7:
                continue
            match = areas.get(tuple(p))
            if match is None:
                continue
            fid, kind, space = match
            if space and not kind:
                unmarked.add(fid)
            lists[kind].append(i)
            unique[kind].add(fid)
        for i, (fid, k, w, n, flags, *_) in enumerate(objects['r']):
            if k == 21 and fid in roads and not (flags & 6):
                lists[2].append(i)
                unique[2].add(fid)
        if any(lists):
            for k, values in enumerate(lists):
                counts[k] += len(values)
            table[tag(key)] = [runs(seq) for seq in lists]
    rows = [json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in table.items()]
    groups = compound(root)
    boundaries = [json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in groups.items()]
    output.write_text('// Generated by scripts/auckland/parking-survey.py from OpenStreetMap.\n'
                      '// Sheet-local surface lots, individual bay polygons and access aisles.\n'
                      'export default {\n' + ',\n'.join(rows) + '\n}\n'
                      '// Relation id, surface finish and decimetre rings including holes.\n'
                      'export const sites={\n' + ',\n'.join(boundaries) + '\n}\n')
    print(len({p[0] for group in groups.values() for p in group}), 'additional multipolygons on',
          len(groups), 'sheets')
    print(len(table), 'sheets,', len(unique[0] - unmarked), 'lots,', len(unmarked), 'unmarked spaces,',
          len(unique[1]), 'single bays,', len(unique[2]), 'aisles. With margins:', dict(counts))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.root, args.output)
