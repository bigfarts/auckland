"""Extract mapped ways and point features for the Auckland region.
Run after source.py. Source file is Geofabrik's New Zealand .osm.pbf.
Coordinate frame in the processing cache is NZTM (EPSG:2193), metres.
"""
import sys, json, gzip, math, collections, time
from pathlib import Path
import shapely as shp
from pyproj import Transformer
import osmium
import numpy as np

def boundary(root):
    rings=json.loads((root/'region.json').read_bytes())['features'][0]['geometry']['rings']
    polys=[shp.Polygon(r) for r in rings if len(r)>3]
    return shp.make_valid(shp.MultiPolygon([p for p in polys if not p.exterior.is_ccw]))

nodeKeys=['place','highway','railway','natural','amenity','power','tourism','man_made','public_transport',
          'crossing','shop','historic','aeroway','barrier','memorial','seamark:type','emergency','leisure',
          'entrance','advertising']
wayKeys=['highway','landuse','leisure','natural','amenity','water','waterway','man_made','aeroway',
         'area:highway','railway','power','barrier','building','building:part','tourism','historic','bridge',
         'shop','aerialway','route','seamark:type','military','sport','public_transport']
shared=['name','name:mi','name:en','ref','operator','brand','height','direction','crossing_ref','tree_row',
        'species','genus','circumference','diameter_crown','leaf_type','leaf_cycle','bus','signal','tactile_paving',
        'ele','barrier','backrest','colour','material','bollard','shelter','traffic_calming','crossing:signals',
        'traffic_signals','traffic_signals:direction','button_operated','lit','lamp_type','bus','bench',
        'sign','maxspeed','width','length','bicycle','foot','access']
wayTags=['lanes','lanes:forward','lanes:backward','area','surface','sidewalk','sidewalk:left','sidewalk:right',
         'sidewalk:both','incline','oneway','junction','service','layer','tunnel','covered','embankment','cutting',
         'cycleway','cycleway:left','cycleway:right','cycleway:both','tracktype','side_road','footway',
         'parking:left','parking:right','parking:both','parking:lane:both','parking','bridge:structure','gauge',
         'turn:lanes','building:levels','min_height','building:min_level','building:material','building:colour',
         'roof:shape','roof:material','roof:colour','roof:height','roof:levels','intermittent','crossing','bridge',
         'beach','fence_type','wall','construction','wall:material','type','handrail','substance','wetland']
mandatory={'place','highway','railway','natural','man_made','public_transport','tourism','barrier','emergency','power',
           'amenity','shop','leisure','historic','seamark:type','advertising'}

def extract(root):
    projection=Transformer.from_crs(4326,2193,always_xy=True)
    limits=shp.simplify(shp.buffer(shp.simplify(boundary(root),25),1350),10)
    shp.prepare(limits)
    x0,y0,x1,y1=limits.bounds
    print('AOI',limits.bounds)
    t0=time.monotonic()
    def proc(*keys):
        return osmium.FileProcessor(root/'nz.osm.pbf',osmium.osm.NODE|osmium.osm.WAY).with_locations().with_filter(
            osmium.filter.KeyFilter(*keys))
    count=collections.Counter()
    n=w=0
    nk=set(nodeKeys+shared);wk=set(wayKeys+shared+wayTags)
    # Batch transformation for efficiency. Locations are rounded to 5cm,
    # kept identical between ways sharing the same junction.
    nodes=[];ways=[];lon=[];lat=[]
    with gzip.open(root/'nodes.gz','wt',compresslevel=3) as nd,gzip.open(root/'ways.gz','wt',compresslevel=3) as wy:
        def flush():
            nonlocal n,w
            if not lon:return
            x,y=projection.transform(np.array(lon),np.array(lat))
            keep=shp.contains_xy(limits,x,y)
            x=(np.rint(x*20)*.05).round(2).tolist();y=(np.rint(y*20)*.05).round(2).tolist()
            for i,j,tags in nodes:
                if not keep[j]:continue
                nd.write(json.dumps([i,x[j],y[j],tags],ensure_ascii=False,separators=(',',':'))+'\n')
                n+=1
            for i,j,k,tags in ways:
                if not np.any(keep[j:k]):continue
                p=list(zip(x[j:k],y[j:k]))
                wy.write(json.dumps([i,p,tags],ensure_ascii=False,separators=(',',':'))+'\n')
                count[tags.get('highway') or ('building' if 'building' in tags else 'other')]+=1
                w+=1
            nodes.clear();ways.clear();lon.clear();lat.clear()
        for item in proc(*set(wayKeys+nodeKeys)):
            if item.is_node():
                p=item.location
                if not (174.08<p.lon<175.68 and -37.46<p.lat<-35.91):continue
                tags={kv.k:kv.v for kv in item.tags if kv.k in nk}
                if tags.keys().isdisjoint(mandatory):continue
                nodes.append((item.id,len(lon),tags))
                lon.append(p.lon);lat.append(p.lat)
            elif item.is_way():
                refs=item.nodes
                if len(refs)<2:continue
                q=refs[0].location
                if not q.valid() or not (174<q.lon<175.75 and -37.55<q.lat<-35.85):continue
                if len(refs)<3 and not (174.08<q.lon<175.68 and -37.46<q.lat<-35.91):continue
                tags={kv.k:kv.v for kv in item.tags if kv.k in wk}
                if not tags or not set(wayKeys).intersection(tags):continue
                if 'building' in tags and len(tags)==1 and tags['building'] in ('yes','house','shed','garage'):continue
                start=len(lon)
                for node in refs:
                    at=node.location
                    if at.valid():lon.append(at.lon);lat.append(at.lat)
                if len(lon)-start>1:ways.append((item.id,start,len(lon),tags))
            if len(lon)>40000:flush()
        flush()
    print('OSM',n,'nodes and',w,'ways in',round(time.monotonic()-t0,1),'s',count.most_common(18))

if __name__=='__main__':extract(Path(sys.argv[1]))

