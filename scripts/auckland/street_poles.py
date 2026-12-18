"""Add sparse, anonymous street pole geometry to the visualisation.

Run after pack.py:
    python street_poles.py <cache> --sample --fetch --build --fit
    python street_poles.py <cache> --fetch --build --publish

Sources: Vector Limited public overhead line corridors (ArcGIS item
45a165ecd0aa432484bedf1e9de9cf9d), CC BY 4.0. Pole positions estimated
with the LINZ Auckland 2024 height grid, OSM poles, streets and tracks.
Only use anonymous geometry along public streets. This produces scenery
for a virtual walk, unsuitable for locating services or planning works.
"""
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
import argparse
import base64
import gzip
import json
import math
import struct
import subprocess
import time

import cv2
import numpy as np
import shapely as shp
from common import E, N, SPAN, tag, pack, store
from pack import DEST, decode
from source import get
from sample import gather

SERVICE=('https://services6.arcgis.com/8RWEO35G1ALMME0I/arcgis/rest/services/'
         'distribution_feeder_network_and_zone_substations/FeatureServer/2/query')
QUERY="Line_Cable = 'Line' AND Operating_Voltage_kV IN ('11 DST','22 DST')"
SAMPLES=[(-1,2),(-1,-1),(-2,0),(-2,-7),(13,3),(3,10),(-10,1),(8,-1)]
PAD=80


def fetch(root,key=None):
    folder=root/'overhead-cache'/(tag(key) if key else 'region')
    cursor=count=page=0
    params=dict(f='json',outFields='OBJECTID',orderByFields='OBJECTID ASC',
                resultRecordCount=2000,outSR=2193,geometryPrecision=1,returnGeometry='true')
    if key:
        x=E+SPAN*key[0];y=N-SPAN*key[1]
        bounds=x-PAD,y-SPAN-PAD,x+SPAN+PAD,y+PAD
        params.update(geometryType='esriGeometryEnvelope',inSR=2193,
                      geometry=','.join(map(str,bounds)))
    while True:
        file=folder/f'{page:04}.gz'
        if file.exists():
            prev,cursor,n,more,_=json.loads(gzip.decompress(file.read_bytes()))
        else:
            if page or key:time.sleep(.893)
            params['where']=QUERY+f' AND OBJECTID>{cursor}'
            for attempt in range(4):
                d=json.loads(get(SERVICE,params=params))
                if 'error' not in d:break
                time.sleep(2**(attempt+1))
            if 'error' in d:raise RuntimeError(d['error'])
            features=d['features']
            more=bool(d.get('exceededTransferLimit'))
            prev=cursor
            paths=[]
            for feature in features:
                pos=feature['attributes']['OBJECTID']
                assert pos>cursor
                cursor=pos
                for line in feature.get('geometry',{}).get('paths',[]):
                    points=[]
                    for x,y,*_ in line:
                        u,v=round((x-E)*10),round((N-y)*10)
                        if not points or points[-1]!=(u,v):points.append((u,v))
                    if len(points)>1:paths.append(points)
            n=len(features)
            # Retain only the paging cursor and anonymous geometry.
            store(gzip.compress(pack([prev,cursor,n,more,paths]),3,mtime=0),file)
        count+=n
        page+=1
        if not more or not page%8:print('Corridors',folder.name,page,count,flush=True)
        if not more or not n:break


def paths(root,key=None):
    folder=root/'overhead-cache'/(tag(key) if key else 'region')
    cursor=0
    more=True
    for path in sorted(folder.glob('*.gz')):
        prev,last,n,more,lines=json.loads(gzip.decompress(path.read_bytes()))
        assert prev==cursor and (n==0 or last>prev)
        cursor=last
        yield from lines
    if more:raise ValueError(f'Incomplete local data in {folder}')


def spans(lines):
    # Equipment drawings often encode several vertices within the
    # width of a crossarm. Collapse those before considering spans.
    remap={}
    bins=defaultdict(list)
    def weld(p):
        x,z=p
        if p in remap:return remap[p]
        best,d=p,25**2
        for i in range(x//28-1,x//28+2):
            for j in range(z//28-1,z//28+2):
                for a,c in bins.get((i,j),()):
                    error=(a-x)**2+(c-z)**2
                    if error<d:d=error;best=a,c
        if best==p:bins[x//28,z//28].append(p)
        remap[p]=best
        return best
    edges=set()
    for line in lines:
        chain=[weld(tuple(x)) for x in line]
        for a,b in zip(chain,chain[1:]):
            if 86<=math.dist(a,b)<=682:edges.add((min(a,b),max(a,b)))
    return sorted(edges)


@lru_cache(maxsize=18)
def inventory(key):
    file=DEST/'sheets'/(tag(key)+'.js')
    if not file.exists():return (),(),(),()
    q=decode(file)[-1]
    return q['p'],q['r'],q['l'],q['b']


def road(x):
    _,k,w,_,flags,speed,*_=x
    return 3<=k<=8 and 465<=w<=2250 and not flags&94 and speed<=80


def poly(path,f,dx=0,dz=0):
    return [(x*f+dx,z*f+dz) for x,z in zip(path[::2],path[1::2])]


def edges(v):
    return [shp.LineString([a,c]) for a,c in zip(v,v[1:]) if a!=c]


def peaks(root,key):
    # Isolated first returns corroborate poles hidden in imagery by
    # shadow, and give the height of the crossarm above its verge.
    h=gather(root,key,PAD,False)[1]
    _,labels,stats,_=cv2.connectedComponentsWithStats((h>5.44).astype('u1'))
    small=np.where((stats[:,4]>0)&(stats[:,4]<=16)&(np.max(stats[:,2:4],axis=1)<=6))[0]
    near=[]
    for idx in small:
        x,z,w,d,n=stats[idx]
        v,u=np.where(labels[z:z+d,x:x+w]==idx)
        ys=h[v+z,u+x]
        y=ys.max()
        if not 6.6<y<15.12:continue
        keep=ys>max(y-1.037,6.26)
        near.append((float(x+u[keep].mean()+.5-PAD),float(z+v[keep].mean()+.5-PAD),float(y)))
    return h,near


class Street:
    def __init__(self,root,key):
        self.root=root
        self.key=key
        self.x=SPAN*key[0];self.z=SPAN*key[1]
        _,roads,lines,_=inventory(key)
        self.widths=[]
        sections=[]
        for r in roads:
            if not road(r):continue
            bits=edges(poly(r[7],.05))
            self.widths.extend([r[2]*.005]*len(bits))
            sections.extend(bits)
        self.road=shp.STRtree(sections)
        anchors=[];homes=[];rails=[];wires=[]
        if sections:
            for i in range(-1,2):
                for j in range(-1,2):
                    pts,_,_,walls=inventory((key[0]+i,key[1]+j))
                    for k,u,v,*_ in pts:
                        if k not in (4,15,16):continue
                        a=u*.1+SPAN*i;c=v*.1+SPAN*j
                        if -PAD<=a<=SPAN+PAD and -PAD<=c<=SPAN+PAD:
                            anchors.append((a,c,k))
                    for _,path,*_ in walls:
                        if len(path)<6:continue
                        a=path[0]*.1+SPAN*i;c=path[1]*.1+SPAN*j
                        if not -PAD-80<=a<=SPAN+PAD+80 or not -PAD-80<=c<=SPAN+PAD+80:continue
                        homes.append(shp.Polygon(poly(path,.1,SPAN*i,SPAN*j)))
            for k,_,_,path in lines:
                if k not in (1,2,14,15):continue
                if k in (1,2):rails.extend(edges(poly(path,.1)))
                else:wires.extend(edges(poly(path,.1)))
        self.anchors=anchors
        self.homes=shp.STRtree(homes)
        self.poles=shp.STRtree([shp.Point(a,c) for a,c,k in anchors])
        self.rails=shp.STRtree(rails)
        self.wires=shp.STRtree(wires)
        self.tops=None

    def follows(self,p,tx=None,tz=None):
        for idx in self.road.query(p,predicate='dwithin',distance=15):
            edge=self.road.geometries[idx]
            if not -2.76<=p.distance(edge)-self.widths[idx]<=4.62:continue
            if tx is not None:
                (ax,az),(bx,bz)=edge.coords
                if abs((bx-ax)*tx+(bz-az)*tz)<.884*edge.length:continue
            return True

    def support(self,raw):
        x=raw[0]*.1-self.x;z=raw[1]*.1-self.z
        p=shp.Point(x,z)
        if not self.follows(p):return
        # Prefer existing measured supports. Do not create a new pole
        # beside mapped luminaires, masts or a parallel power line.
        ids=self.poles.query(p,predicate='dwithin',distance=4.95)
        if len(ids):
            d,a,c,k=min((math.hypot(a-x,c-z),a,c,k) for a,c,k in (self.anchors[i] for i in ids))
            if k!=15 or d>3.47:return
            return (round((a+self.x)*10),round((c+self.z)*10)),0,3
        if len(self.homes.query(p,predicate='dwithin',distance=1.75)):return
        if len(self.rails.query(p,predicate='dwithin',distance=5.51)):return
        if self.tops is None:
            self.grid,tops=peaks(self.root,self.key)
            self.heights=[y for a,c,y in tops]
            self.tops=shp.STRtree([shp.Point(a,c) for a,c,y in tops])
        top=self.tops.nearest(p)
        if top is not None and p.distance(self.tops.geometries[top])<1.95:
            h=min(136,max(72,round(10*self.heights[top]-1)))
            return raw,h,2
        i=round(x+PAD);j=round(z+PAD)
        crown=self.grid[j-2:j+2,i-2:i+2]
        return raw,0,1 if crown.size and crown.max()>6.24 else 0

    def clear(self,a,c):
        x=a[0]*.1-self.x;z=a[1]*.1-self.z
        u=c[0]*.1-self.x;v=c[1]*.1-self.z
        d=math.hypot(u-x,v-z)
        if not 8.6<=d<=68.2:return
        p=shp.LineString([(x,z),(u,v)])
        for t in [.25,.5,.75]:
            q=shp.Point(x+(u-x)*t,z+(v-z)*t)
            if not self.follows(q,(u-x)/d,(v-z)/d):return
        if len(self.homes.query(p,predicate='dwithin',distance=1.41)):return
        if len(self.rails.query(p,predicate='dwithin',distance=5.07)):return
        m=shp.Point((x+u)*.5,(z+v)*.5)
        for idx in self.wires.query(m,predicate='dwithin',distance=3.19):
            existing=self.wires.geometries[idx]
            # A cable already in the pole inventory needs no duplicate.
            (ax,az),(bx,bz)=existing.coords
            if existing.length>=4.12 and abs((bx-ax)*(u-x)+(bz-az)*(v-z))>.871*existing.length*d:return
        return True


def proposed(root,sample):
    bytile=defaultdict(list)
    route=(line for key in SAMPLES for line in paths(root,key)) if sample else paths(root)
    for a,c in spans(route):
        owner=((a[0]+c[0])//(SPAN*20),(a[1]+c[1])//(SPAN*20))
        if sample and owner not in SAMPLES:continue
        bytile[owner].append((a,c))
    points={};links=set();details=Counter()
    for i,k in enumerate(sorted(bytile)):
        if not i%100:print('Fitting',i,'/',len(bytile),flush=True)
        if not any(map(road,inventory(k)[1])):continue
        local=Street(root,k)
        resolved={}
        for a,c in bytile[k]:
            for p in (a,c):
                if p not in resolved:resolved[p]=local.support(p)
            ax,cx=resolved[a],resolved[c]
            if not ax or not cx:continue
            (u,ah,aq),(v,ch,cq)=ax,cx
            if ah==ch==0 and aq==cq==3:continue
            if not local.clear(u,v):continue
            for p,h,q in (ax,cx):
                if points.get(p,(0,-1))[1]<q:points[p]=h,q
            links.add((min(u,v),max(u,v)))
    degree=Counter(p for e in links for p in e)
    # A single uncertain vertex at a spur end is a poor indication of
    # a pole. Accept intermediate vertices in an otherwise observed run.
    keep={p for p,(h,q) in points.items() if q>=1 or degree[p]>=2}
    links=sorted((a,c) for a,c in links if a in keep and c in keep)
    used=set(p for e in links for p in e)
    for p in used:details[points[p][1]]+=1
    print('Fit quality 3=existing, 2=isolated, 1=crown, 0=between',dict(details),flush=True)
    return {p:points[p][0] for p in used if points[p][1]!=3},links


def encoded(points,links):
    poles=defaultdict(bytearray);wires=defaultdict(bytearray)
    unit=10*SPAN
    for (x,z),h in sorted(points.items()):
        k=x//unit,z//unit
        poles[k].extend(struct.pack('<hhB',x%unit,z%unit,h))
    for (x,z),(u,v) in links:
        # Both cells that the segment passes through get the same
        # endpoint pair, even where a corner cuts across a third cell.
        for i in range(min(x,u)//unit,max(x,u)//unit+1):
            for j in range(min(z,v)//unit,max(z,v)//unit+1):
                wires[i,j].extend(struct.pack('<hhhh',x-unit*i,z-unit*j,u-unit*i,v-unit*j))
    for k in sorted(wires):
        data=struct.pack('<H',len(poles[k])//5)+poles[k]+wires[k]
        yield tag(k),base64.b64encode(data).decode('ascii')


def build(root,sample):
    points,links=proposed(root,sample)
    data=dict(encoded(points,links))
    print('Display',len(points),'supports,',len(links),'links on',len(data),'pages')
    file='pilot.json' if sample else 'districts.json'
    store(pack(data),root/'overhead-cache'/file)


def fitted(root,sample,publish):
    if publish and sample:raise ValueError('The validation subset cannot be released')
    stem='pilot' if sample else 'districts'
    folder=root/'overhead-cache'
    file=folder/(stem+'.json')
    keep=folder/(stem+'-accept.json')
    final=folder/(stem+'-fitted.json')
    code=Path(__file__).with_name('wire-fit.mjs')
    # Re-fit until all retained endpoints are present and clear with
    # the final pole set. Discard poles with no visible span attached.
    for iteration in range(5):
        subprocess.run(['node',str(code),str(file),str(keep)],check=True)
        pts={}
        original=json.loads(file.read_bytes())
        for key,record in original.items():
            i,j=map(int,key.split('_'))
            data=base64.b64decode(record)
            n=struct.unpack_from('<H',data)[0]
            for x,z,h in struct.iter_unpack('<hhB',data[2:2+n*5]):
                pts[x+i*SPAN*10,z+j*SPAN*10]=h
        lines=sorted(set(((x,z),(u,v)) for x,z,u,v in json.loads(keep.read_bytes())))
        used={p for e in lines for p in e}
        payload=dict(encoded({p:h for p,h in pts.items() if p in used},lines))
        store(pack(payload),final)
        if payload==original:break
        file=final
    else:raise RuntimeError('Pole alignment did not converge')
    if publish:
        target=DEST.parent/'src'/'auckland'/'streetscape-distribution.js'
        prefix='// Estimated streetscape placements. Derived from Vector Limited CC BY 4.0,\n'
        prefix+='// LINZ and OSM. Rebuild using scripts/auckland/street_poles.py. Visual use only.\n'
        store((prefix+'export default '+json.dumps(payload,indent=2)+'\n').encode(),target)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root',type=Path)
    cli.add_argument('--sample',action='store_true')
    cli.add_argument('--fetch',action='store_true')
    cli.add_argument('--build',action='store_true')
    cli.add_argument('--fit',action='store_true')
    cli.add_argument('--publish',action='store_true')
    a=cli.parse_args()
    if a.fetch:
        for key in SAMPLES if a.sample else [None]:fetch(a.root,key)
    if a.build:build(a.root,a.sample)
    if a.fit or a.publish:fitted(a.root,a.sample,a.publish)
