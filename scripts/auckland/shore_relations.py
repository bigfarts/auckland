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

import numpy as np
import osmium
from pyproj import Transformer
import shapely as shp

from common import SPAN, hashes, origin, pack, store, tag
from vectors import beach_kind

APP = Path(__file__).resolve().parents[2]
DATA = APP/'Auckland-data'
CODES = {'beach', 'sand', 'bare_rock', 'shingle', 'dune', 'shoal', 'mud'}


def members(source):
    # Read only the ways referenced by coastal multipolygons. No global
    # node location table is necessary, even for the national extract.
    groups = []
    for item in osmium.FileProcessor(source, osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter('natural')):
        if item.tags.get('type')!='multipolygon' or item.tags.get('natural') not in CODES:
            continue
        parts = [(m.ref,m.role) for m in item.members if m.type=='w']
        groups.append((item.id,beach_kind(item.tags),parts))
    wanted = {ref for _,_,parts in groups for ref,_ in parts}
    ways = {}
    for item in osmium.FileProcessor(source, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(sorted(wanted))):
        ways[item.id] = [n.ref for n in item.nodes]
    wanted = {n for path in ways.values() for n in path}
    nodes = {}
    for item in osmium.FileProcessor(source, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(sorted(wanted))):
        if item.location.valid():
            nodes[item.id] = (item.location.lon,item.location.lat)
    for ident,code,parts in groups:
        if not all(ref in ways for ref,_ in parts):
            continue
        refs = {n for ref,_ in parts for n in ways[ref]}
        if not refs.issubset(nodes):
            continue
        # Broad rejection only. Final selection uses the actual NZTM tiles.
        if not any(173.6<nodes[n][0]<176.2 and -37.96<nodes[n][1]<-35.6 for n in refs):
            continue
        yield ident,code,[(role,[nodes[n] for n in ways[ref]]) for ref,role in parts]


def joined(projection, parts):
    bodies = []
    for inner in (False,True):
        edges = []
        for role,points in parts:
            if (role=='inner')!=inner or len(points)<2:
                continue
            a,b = projection.transform(*np.asarray(points).T)
            edges.append(shp.LineString(np.c_[a,b]))
        bodies.append(shp.union_all(shp.get_parts(shp.polygonize(edges))))
    return shp.make_valid(shp.difference(*bodies))


def quantize(loop, x, y):
    xy = np.asarray(loop.coords)
    pts = np.rint((xy-[x,y])*[10,-10]).astype(int)
    # Quantisation can collapse short boundary intersections.
    keep = np.r_[True,np.any(np.diff(pts,axis=0)!=0,axis=1)]
    if np.count_nonzero(keep)<4:
        return []
    return pts[keep].ravel().tolist()


def generate(root):
    projection = Transformer.from_crs(4326,2193,always_xy=True)
    surveyed = {tuple(map(int,p.stem.split('_'))) for p in (DATA/'sheets').glob('*_*.js')}
    result = defaultdict(list)
    for ident,code,parts in members(root/'nz.osm.pbf'):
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
