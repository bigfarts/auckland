"""Restore coastlines defined by OSM relations after packing terrain.

Run python scripts/auckland/shore_relations.py CACHE
A relation can span many land sheets. Clip joined outer rings and their
interior holes to each sheet, retaining the same four metre raster
collar used by strand.js. The overlay uses the local survey envelope.
"""
from collections import defaultdict
from pathlib import Path
import base64
import gzip
import json
import sys

from pyproj import Transformer
import shapely as shp

from common import SPAN, hashes, origin, pack, store, tag
from vectors import beach_kind
from survey_relations import joined, members, quantize

APP = Path(__file__).resolve().parents[2]
DATA = APP/'Auckland-data'
CODES = {'beach', 'sand', 'bare_rock', 'shingle', 'dune', 'shoal', 'mud'}


def generate(root):
    projection = Transformer.from_crs(4326,2193,always_xy=True)
    surveyed = {tuple(map(int,p.stem.split('_'))) for p in (DATA/'sheets').glob('*_*.js')}
    result = defaultdict(list)
    def classify(tags):
        return beach_kind(tags) if tags.get('natural') in CODES else None
    for ident,code,parts in members(root/'nz.osm.pbf','natural',classify):
        for surface in shp.get_parts(joined(projection,parts)):
            if surface.geom_type!='Polygon' or surface.area<9:
                continue
            # Large mudflats can cover 40 sheets. Retain finer shoreline
            # detail on reefs, dunes, and sandy or shingle beaches.
            shape = shp.simplify(surface,1.23 if code==2 else .375)
            for key in hashes(shape.bounds,4):
                if key not in surveyed:
                    continue
                x,y = origin(*key)
                box = shp.box(x-4,y-SPAN-4,x+SPAN+4,y+4)
                for p in shp.get_parts(shp.intersection(shape,box)):
                    if p.geom_type!='Polygon' or p.area<.12:
                        continue
                    points = quantize(p.exterior,x,y)
                    if not points:
                        continue
                    holes = [quantize(r,x,y) for r in p.interiors]
                    row = [code,ident,points]
                    if any(holes):
                        row.append([r for r in holes if r])
                    result[tag(key)].append(row)
    return dict(sorted(result.items()))


def save(result):
    raw = gzip.compress(pack(result),compresslevel=9,mtime=0)
    envelope = b'globalThis.loadAuckland("reefs","'+base64.b64encode(raw)+b'");\n'
    names = list(result)
    lines = [
        '// Generated with scripts/auckland/shore_relations.py.',
        '// © OpenStreetMap contributors, ODbL 1.0.',
        '// https://www.openstreetmap.org/copyright',
        'export const reefSheets=new Set([',
    ]
    for i in range(0,len(names),9):
        lines.append('  '+','.join(map(repr,names[i:i+9]))+',')
    lines.append('])')
    assert json.loads(gzip.decompress(raw))==result
    store(envelope,DATA/'reefs.js')
    store(('\n'.join(lines)+'\n').encode(),APP/'src/auckland/shore-relation-index.js')
    print(len({r[1] for rows in result.values() for r in rows}), 'relations,',
          len(names), 'sheets,',len(envelope),'bytes')


if __name__=='__main__':
    save(generate(Path(sys.argv[1])))
