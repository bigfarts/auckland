"""Read filtered OSM multipolygons and preserve interior rings in NZTM."""
import numpy as np
import osmium
import shapely as shp


def members(source, key, classify):
    # Read only the ways referenced by selected multipolygons. No global
    # node location table is necessary, even for the national extract.
    groups = []
    for item in osmium.FileProcessor(source, osmium.osm.RELATION).with_filter(osmium.filter.KeyFilter(key)):
        if item.tags.get('type')!='multipolygon':
            continue
        code=classify(item.tags)
        if code is None:
            continue
        parts = [(m.ref,m.role) for m in item.members if m.type=='w']
        groups.append((item.id,code,parts))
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
