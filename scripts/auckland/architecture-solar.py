"""Read rooftop photovoltaic footprints from the original Geofabrik PBF.

python scripts/auckland/architecture-solar.py CACHE arrays.json
node scripts/auckland/architecture-solar.mjs arrays.json OUTPUT.js

Power sites, nodes and dark marks in the orthophoto are not roof surveys.
Only accept closed mapped arrays tagged as roof-mounted photovoltaics.
"""
from collections import Counter
import json
from pathlib import Path
import sys

import numpy as np
import osmium
from pyproj import Transformer
import shapely as sh

from common import E,N,land


def roof_tag(tags):
    return (tags.get('power')=='generator' and tags.get('location')=='roof' and
            tags.get('generator:source')=='solar' and tags.get('generator:method')=='photovoltaic' and
            tags.get('generator:type')=='solar_photovoltaic_panel')


def mapped(root):
    pbf=root/'nz.osm.pbf'
    ways=[]
    ids=set()
    filt=osmium.filter.TagFilter(('generator:source','solar'))
    for row in osmium.FileProcessor(pbf,osmium.osm.WAY).with_filter(filt):
        if not roof_tag(row.tags) or len(row.nodes)<4 or not row.is_closed():
            continue
        path=[q.ref for q in row.nodes][:-1]
        modules=row.tags.get('generator:solar:modules','')
        ways.append((row.id,path,int(modules) if modules.isdigit() else 0))
        ids.update(path)
    points={}
    for node in osmium.FileProcessor(pbf,osmium.osm.NODE).with_filter(osmium.filter.IdFilter(sorted(ids))):
        points[node.id]=(node.location.lon,node.location.lat)
    border=land(root)
    sh.prepare(border)
    coords=np.array(list(points.values()))
    x,z=Transformer.from_crs('EPSG:4326','EPSG:2193',always_xy=True).transform(*coords.T)
    valid=sh.contains_xy(border,x,z)
    local={fid:(a-E,N-b) for fid,a,b,ok in zip(points,x,z,valid) if ok}
    for fid,path,count in ways:
        if all(q in local for q in path):
            yield fid,np.asarray([local[q] for q in path]),count


def levels(x):
    groups=[]
    for p in sorted(x):
        if not groups or p-groups[-1][0]>.165:
            groups.append([])
        groups[-1].append(p)
    return [float(np.mean(g)) for g in groups]


def bands(ring,swap):
    # Snap almost-collinear surveyed edges in array coordinates. Decompose
    # stepped shapes into strips without paving over their re-entrant bays.
    path=ring[:,::-1] if swap else ring
    cut=levels(path[:,1])
    runs=levels(path[:,0])
    polygon=sh.Polygon(path)
    result=[]
    for bottom,top in zip(cut,cut[1:]):
        if top-bottom<.46:
            continue
        y=(bottom+top)*.5
        line=sh.LineString([(runs[0]-1,y),(runs[-1]+1,y)])
        for part in sh.get_parts(polygon.intersection(line)):
            left,_,right,_=part.bounds
            a,b=[min(runs,key=lambda t:abs(t-p)) for p in (left,right)]
            if b-a<.46:
                continue
            for box in result:
                if box[0]==a and box[2]==b and box[3]==bottom:
                    box[-1]=top
                    break
            else:
                result.append([a,bottom,b,top])
    if swap:
        return [[v,x,z,u] for x,v,u,z in result]
    return result


def project(pts):
    if len(pts)>36:
        return
    origin=np.mean(pts,axis=0)
    edges=pts-np.roll(pts,1,axis=0)
    uv=edges[:,0]+1j*edges[:,1]
    axis=np.sum(np.abs(uv)**1.5*np.exp(4j*np.angle(uv)))
    angle=np.angle(axis)*.25
    # Quantise before partitioning. Half a turn is sufficient for the
    # panel basis and gives sub-centimetre precision at residential scales.
    def local(a):
        code=round(float(a)*65536/np.pi)%65536
        c,s=np.cos(np.pi*code/65536),np.sin(np.pi*code/65536)
        return code,(pts-origin) @ np.array([[c,-s],[s,c]])
    code,ring=local(angle)
    if np.ptp(ring[:,0])<np.ptp(ring[:,1]):
        code,ring=local(angle+np.pi*.5)
    poly=sh.Polygon(ring)
    if not poly.is_valid or not (1.25<=poly.area<=270) or np.ptp(ring[:,0])>29:
        return
    options=[]
    for transpose in [False,True]:
        boxes=bands(ring,transpose)
        if not boxes or len(boxes)>8:
            continue
        areas=[sh.box(*p) for p in boxes]
        union=sh.union_all(areas)
        coverage=union.intersection(poly).area/union.union(poly).area
        if coverage<.922 or any(t.intersection(poly).area<.893*t.area for t in areas):
            continue
        options.append((len(boxes),-coverage,boxes))
    if not options:
        return
    # The same L may be one horizontal row plus a short return, or
    # two vertical ranks. Preserve both options for the roof-fit stage.
    choices=[]
    for _,_,boxes in sorted(options):
        boxes=sorted(boxes)
        if boxes not in choices:
            choices.append(boxes)
    return [round(float(origin[0]),4),round(float(origin[1]),4),code,*choices]


def build(records,output):
    stats=Counter()
    mapped=[]
    for fid,pts,count in records:
        stats['rooftops']+=1
        plan=project(pts)
        if not plan:
            continue
        stats['mapped']+=1
        stats['groups']+=len(plan[3])
        stats['tagged_counts']+=bool(count)
        stats['stepped']+=len(plan)>4
        mapped.append([fid,count,*plan])
    print(stats)
    output.write_text(json.dumps(sorted(mapped),separators=(',',':'))+'\n')


if __name__=='__main__':
    build(mapped(Path(sys.argv[1])),Path(sys.argv[2]))
