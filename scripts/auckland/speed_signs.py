"""Match the actual Auckland Transport speed-sign sites to the national
speed-zone polygons. Use the maximum normal speed in a variable zone. This
is a visual reconstruction, not a navigation or enforcement data product.

After pack.py, run python scripts/auckland/speed_signs.py <cache>.
NZTA Waka Kotahi NSLR, Creative Commons Attribution 4.0.
https://www.arcgis.com/home/item.html?id=aa376f1f2f3643bdac4d18855229239c
"""
import base64
import collections
import gzip
import json
import math
from pathlib import Path
import struct
import sys
import time
import numpy as np
import shapely as shp
from common import E,N,SPAN,pack,store
from source import get

DATE='2026-12-17'
LAYER='https://services.arcgis.com/CXBb7LAjgIIdcsPt/arcgis/rest/services/SpeedLimitZoneFull__View/FeatureServer/0/query'
ROOT=Path(__file__).resolve().parents[2]

def download(root):
    folder=root/'nslr'/DATE/'active'
    stamp=f"TIMESTAMP '{DATE} 00:00:00'"
    # Some superseded NSLR features have a NULL system whenIneffective.
    # Select by the statutory interval to avoid including expired limits.
    where=("rcaZoneReferenceName='Auckland' AND speedCategoryName IN ('Permanent','Variable')"
           f" AND speedLimitZoneStartDate <= {stamp} AND (speedLimitZoneEndDate > {stamp} OR speedLimitZoneEndDate IS NULL)")
    def obtain(**kw):
        obj=json.loads(get(LAYER,params={'f':'json','where':where,**kw}))
        if 'error' in obj:raise ValueError(obj['error'])
        return obj
    ids=folder/'ids.json'
    if not ids.exists():store(pack(sorted(obtain(returnIdsOnly='true')['objectIds'])),ids)
    target=json.loads(ids.read_bytes())
    # NSLR is refreshed nightly. Do not silently mix date snapshots or
    # records from unrelated layers if the ObjectID values change.
    n=0
    for i in range(0,len(target),250):
        page=folder/f'{i:05}.json.gz'
        part=target[i:i+250]
        if not page.exists():
            obj=obtain(where=where+f' AND OBJECTID BETWEEN {part[0]} AND {part[-1]}',orderByFields='OBJECTID ASC',outFields=
                'OBJECTID,speedCategoryName,speedLimitZoneValue,speedLimitZoneStructureTypeName,speedLimitZoneLanePurposeName',
                returnGeometry='true',outSR=2193,geometryPrecision=2,maxAllowableOffset=.18)
            rows=obj['features']
            if obj.get('exceededTransferLimit') or sorted(r['attributes']['OBJECTID'] for r in rows)!=part:
                raise RuntimeError('Incomplete NSLR page; rebuild the dated NSLR cache.')
            store(gzip.compress(pack(rows),compresslevel=4,mtime=0),page)
            time.sleep(.19)
        n+=len(part)
        print('NSLR Auckland',n,'of',len(target),flush=True)
    return folder

def zones(folder):
    shapes=[]
    data=[]
    for page in sorted(folder.glob('*.json.gz')):
        for row in json.loads(gzip.decompress(page.read_bytes())):
            a=row['attributes']
            if a.get('speedLimitZoneLanePurposeName'):continue
            rings=(row.get('geometry') or {}).get('rings',[])
            if not rings:continue
            # The NSLR includes winding ribbons, multipart default areas
            # and nested holes for other speed limits. Keep their parity.
            g=shp.Polygon(rings[0]) if len(rings)==1 else shp.build_area(shp.MultiLineString(rings))
            if not g.is_valid:g=shp.make_valid(g)
            if g.is_empty:continue
            shapes.append(g)
            data.append((int(a['speedLimitZoneValue']),a.get('speedLimitZoneStructureTypeName'),a['speedCategoryName']=='Variable'))
    shp.prepare(shapes)
    index=shp.STRtree(shapes)
    return shapes,index,data

def observations():
    from pack import read_data,DEST
    for path in sorted((DEST/'sheets').glob('*.js')):
        raw=read_data(path)
        if b'"RG 1-' not in raw and b'"RG 2.1"' not in raw:continue
        _,i,j,_,length=struct.unpack_from('<4siiII',raw)
        data=json.loads(raw[-length:])
        posts=collections.defaultdict(set)
        for u,v,code,note in data['s']:
            val=code[5:] if code.startswith('RG 1-') else '100' if code=='RG 2.1' else ''
            if val.isdigit() and int(val)>=10:posts[u,v].add(int(val))
        if not posts:continue
        # Reproduce Region.roadAt's distance-to-edge metric, including
        # the same flags for local, above-ground roads. Coordinates remain
        # native to this sheet to avoid errors at the large NZTM offsets.
        segments=[]
        ends=collections.defaultdict(list)
        for id_,kind,width,lanes,flags,speed,name,p in data['r']:
            if not 3<=kind<=8 or flags&6:continue
            a=np.asarray(p,float).reshape(-1,2)*.05
            for (x,z),(u,v) in zip(a,a[1:]):
                d=math.hypot(u-x,v-z)
                if d<.012:continue
                key=len(segments)
                e=(x,z,u,v,(u-x)/d,(v-z)/d,d,width*.005,flags,id_,name,kind,speed)
                segments.append(e)
                ends[x,z].append((key,1))
                ends[u,v].append((key,-1))
        if not segments:continue
        ax,az,bx,bz,tx,tz,span,half=np.array([s[:8] for s in segments]).T
        ox=i*SPAN
        oz=j*SPAN
        for (u,v),speeds in posts.items():
            dx,dz=u*.1-ax,v*.1-az
            t=np.clip(tx*dx+tz*dz,0,span)
            clearance=np.hypot(dx-t*tx,dz-t*tz)-half
            key=int(clearance.argmin())
            if clearance[key]>=13:continue
            angle=round(math.atan2(tx[key],tz[key])*128/math.pi)%256
            paths=[trace(segments,ends,key,t[key],side,ox,oz) for side in [1,-1]]
            yield int(u+ox*10),int(v+oz*10),angle,sorted(speeds),segments[key][10],paths

def trace(segments,ends,k,t,side,ox,oz):
    # Look several vehicle lengths in both directions. A centreline
    # often breaks precisely at a change of speed. Follow its connected
    # continuation, not a straight extension across the adjacent land.
    samples=[]
    d=0.
    for station in (7,14,24,39,58,76):
        for _ in range(32):
            ax,az,bx,bz,tx,tz,span,_,_,road,name,kind,_=segments[k]
            left=span-t if side>0 else t
            if d+left>=station:
                offset=t+(station-d)*side
                x=E+ox+ax+offset*tx
                y=N-oz-az-offset*tz
                samples.append([round(x,2),round(y,2)])
                break
            end=(bx,bz) if side>0 else (ax,az)
            score=-.1
            best=None
            for key,sign in ends[end]:
                if k==key:continue
                r=segments[key]
                cos=(tx*r[4]+tz*r[5])*side*sign
                if cos<-.2:continue
                merit=cos+(.85 if r[9]==road else .5 if name and r[10]==name else 0)-.066*abs(kind-r[11])
                if merit>score:score,best=merit,(key,sign)
            if best is None:return samples
            d+=left
            k,side=best
            t=0 if side>0 else segments[k][6]
        else:return samples
    return samples


def probe(zone,paths,paired):
    polygons,tree,info=zone
    if not paths:return 0,False,False
    values=[]
    variable=False
    for (x,y),p in zip(paths,shp.points(paths)):
        speeds=set()
        for index in tree.query(p):
            limit,structure,conditional=info[index]
            if structure in ('Overpass','Underpass'):continue
            if shp.contains_xy(polygons[index],x,y):
                if conditional:variable=True
                speeds.add(limit)
        if len(speeds)==1:values.append(speeds.pop())
    if len(values)<2:return 0,variable,False
    if paired and len(values)>=4 and values[-1]==values[-2]:
        # A two-sided post is evidence of a limit change. Look past
        # its possible survey offset before retaining the old readings.
        speed=values[-1]
    elif len(set(values[:3]))==1:speed=values[0]
    else:
        speed,total=collections.Counter(values).most_common(1)[0]
        if total<len(values)*.662:speed=0
    return speed,variable,len(values)>=4 and len(set(values))==1

def select(speeds,entry,exit):
    f,active,reliable=entry
    b,changeable,certain=exit
    paired=len(speeds)>1
    if not f and not b:return
    if paired:
        if not f or not b:
            other=set(speeds)-{f or b}
            if len(other)!=1:return
            return (f or other.pop(),b or other.pop())
        # A lower school-zone display is a timed condition, not a stale
        # limit. Retain the observed faces if normal speeds cannot explain it.
        if (active or changeable) and min(speeds)<min(f,b):return
        if f==b and not (certain and reliable):return
        return f,b
    value=speeds[0]
    if f!=b:
        if f and b and value in (f,b):return f,b
        return
    if value==f or min(value,f)<30 or active or changeable:return
    # A single unambiguous correction still requires agreement with
    # the rendered road's speed before it is applied at run time.
    if reliable and certain:return f,b

def emit(results):
    table=[]
    counts=collections.Counter()
    for x,z,bearing,speeds,name,forward,back in results:
        selected=select(speeds,forward,back)
        if not selected:continue
        f,b=selected
        if f%10 or b%10 or not 10<=f<=100 or not 10<=b<=100:continue
        counts['gateway' if f!=b else 'repeater']+=1
        table.append((x,z,bearing,f//10+16*(b//10)))
    raw=bytearray()
    for x,z,angle,pair in sorted(table):
        raw.extend(x.to_bytes(3,'little',signed=True))
        raw.extend(z.to_bytes(3,'little',signed=True))
        raw.extend([angle,pair])
    print('Matched',len(table),'of',len(results),dict(counts),len(raw),'bytes')
    # 8 bytes per post: x and z in decimetres, centreline bearing in
    # 1/256 turns from grid south, forward and reverse limits in tens.
    header=(f'// Generated by scripts/auckland/speed_signs.py. Auckland Transport signs and\n'
            f'// Waka Kotahi NZ Transport Agency NSLR, {DATE}, CC BY 4.0.\n'
            f'// https://www.arcgis.com/home/item.html?id=aa376f1f2f3643bdac4d18855229239c\n')
    payload=base64.b64encode(raw).decode()
    text=header+"export const speedAtlas='"+payload+"'\n"
    store(text.encode(),ROOT/'src/auckland/streetscape-limits.js')

if __name__=='__main__':
    root=Path(sys.argv[1])
    folder=download(root)
    zone=zones(folder)
    results=[]
    for x,z,heading,speeds,name,paths in observations():
        f,b=[probe(zone,path,len(speeds)>1) for path in paths]
        results.append((x,z,heading,speeds,name,f,b))
    emit(results)
