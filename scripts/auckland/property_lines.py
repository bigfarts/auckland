"""Map shared lot lines from LINZ NZ Primary Parcels.

Run after pack.py, before distributing the portable data:
    python property_lines.py <city-cache> --fetch --index --build --register
    python property_lines.py <city-cache> --rescreen  # heights only

Source LINZ
Data Service layer 50772, CC BY 4.0, ArcGIS item 7442ad2e98534d67a3c45df9b7fbcf5e.
Request only polygon geometry and the indexed pagination key. No parcel
description, title, owner or other land transfer attributes are used.
The resulting side and rear fence treatments are estimates. A legal
boundary is evidence for alignment, not proof that a fence exists.
"""
from pathlib import Path
import argparse
from collections import defaultdict
from functools import lru_cache
import gzip
import json
import math
import struct
import time

import cv2
import numpy as np
import shapely as shp
from common import E,N,SPAN,tag,pack,store
from pack import DEST,save_data,decode,read_data
from source import get
from sample import gather

SERVICE=('https://services.arcgis.com/xdsHIIxuCWByZiCB/ArcGIS/rest/'
         'services/LINZ_NZ_Primary_Parcels/FeatureServer/0/query')


def group(i,j):
    if j>=11:return 3
    if j< -11:return 4
    return 1 if i< -12 else 2 if i>=12 else 0


def areas(root):
    # Hulls of tiles with a built neighbourhood, split only to keep
    # the cursor query tractable on the survey's shared data server.
    keys=[]
    for f in (root/'status').glob('*.json'):
        q=json.loads(f.read_bytes())
        if q[2]>20 or q[4]>7:keys.append(tuple(map(int,f.stem.split('_'))))


    for district in range(5):
        points=[(i+a,j+b) for i,j in keys if group(i,j)==district
                for a,b in ((0,0),(1,0),(1,1),(0,1))]
        if not points:continue
        shape=shp.MultiPoint(points).convex_hull
        ring=list(shape.exterior.coords)
        if not shape.exterior.is_ccw:ring.reverse()
        yield district,[[round(E+x*SPAN),round(N-y*SPAN)] for x,y in ring]


def download(root):
    written=0
    for district,ring in areas(root):
        out=root/'parcel-cache'/str(district)
        cursor=count=index=0
        while True:
            path=out/f'{index:04}.gz'
            if path.exists():
                page=json.loads(gzip.decompress(path.read_bytes()))
            else:
                if written:time.sleep(.893)
                params=dict(f='json',geometryType='esriGeometryPolygon',inSR=2193,
                    geometry=pack({'rings':[ring]}).decode(),outFields='OBJECTID',
                    where=f'calc_area>=70 AND calc_area<=8200 AND OBJECTID>{cursor}',
                    orderByFields='OBJECTID ASC',resultRecordCount=2000,
                    outSR=2193,returnGeometry='true',geometryPrecision=2)
                for attempt in range(5):
                    response=json.loads(get(SERVICE,params=params))
                    if 'error' not in response:break
                    time.sleep(2**(attempt+1))
                if 'error' in response:raise RuntimeError(response['error'])
                page=[[r['attributes']['OBJECTID'],r.get('geometry',{}).get('rings',[])]
                      for r in response['features']]
                # Keep only the next cursor and public metric geometry.
                store(gzip.compress(pack(page),compresslevel=3,mtime=0),path)
                written+=1
            if page:
                assert page[0][0]>cursor
                cursor=page[-1][0]
            count+=len(page)
            index+=1
            if index<=2 or not index%10 or len(page)<2000:
                print('Survey',district,index,count,cursor,flush=True)
            if len(page)<2000:break


def index(root):
    # Neighbouring polygons share the same vertices to centimetre
    # precision. Keep a halo while matching edges. The transfer file
    # stores no parcel ID or complete outline.
    active={p.stem for p in (DEST/'sheets').glob('*.js')}
    tiles=defaultdict(bytearray)
    seen=set()
    for path in sorted((root/'parcel-cache').glob('*/*.gz')):
        for oid,shapes in json.loads(gzip.decompress(path.read_bytes())):
            if oid in seen:continue
            seen.add(oid)
            for ring in shapes:
                if len(ring)<4 or len(ring)>1024:continue
                ct=[(round(100*(x-E)),round(100*(N-y))) for x,y in ring[:-1]]
                if sum(x*b-y*a for (x,y),(a,b) in zip(ct,ct[1:]+ct[:1]))<=0:continue
                xs,zs=zip(*ct)
                buf=struct.pack('<H',len(ct))+np.asarray(ct,dtype='<i4').tobytes()
                for i in range((min(xs)-5200)//120000,(max(xs)+5200)//120000+1):
                    for j in range((min(zs)-5200)//120000,(max(zs)+5200)//120000+1):
                        if tag((i,j)) in active:tiles[i,j].extend(buf)
    for key,data in tiles.items():
        store(gzip.compress(data,compresslevel=2,mtime=0),root/'parcel-rings'/(tag(key)+'.gz'))
    print('Indexed',len(seen),'parcels in',len(tiles),'work areas',flush=True)
    return sorted(tiles)


def rings(root,key):
    buf=gzip.decompress((root/'parcel-rings'/(tag(key)+'.gz')).read_bytes())
    ox,oz=key[0]*SPAN,key[1]*SPAN
    i=0
    while i<len(buf):
        n=struct.unpack_from('<H',buf,i)[0]
        i+=2
        yield [(round(x*.01-ox,2),round(z*.01-oz,2))
               for x,z in struct.iter_unpack('<ii',buf[i:i+8*n])]
        i+=8*n


def shared(paths,obj):
    # Match centroids to the current residential building inventory.
    homes=[p[1] for p in obj['b'] if p[6] in (1,2)]
    if not homes or not paths:return
    points=[((min(a[::2])+max(a[::2]))*.05,(min(a[1::2])+max(a[1::2]))*.05) for a in homes]
    parcels=np.asarray([shp.Polygon(r) for r in paths])
    ti=shp.STRtree(parcels)
    _,lot=ti.query(shp.points(points),'within')
    occupied=set(lot.tolist())
    area=shp.area(parcels)
    width=area*2/np.maximum(.01,shp.length(parcels))
    access=[f<3.11 or a>4650 for f,a in zip(width,area)]
    street=[]
    for _,k,_,_,flags,_,_,p,*_ in obj['r']:
        if k<2 or k>8 or flags&6:continue
        coords=np.reshape(p,(-1,2))*.05
        for a,b in zip(coords,coords[1:]):
            n=max(1,math.ceil(math.dist(a,b)/8))
            street.extend(a+(b-a)*((i+.5)/n) for i in range(n))
    if street:
        _,hits=ti.query(shp.points(street),'within')
        roads=set(hits.tolist())-occupied
    else:roads=set()
    matches={}
    for i,lot in enumerate(paths):
        for a,b in zip(lot,lot[1:]+lot[:1]):
            if a==b:continue
            matches.setdefault((a,b) if a<b else (b,a),[]).append(i)
    groups={}
    for line,owners in matches.items():
        if len(owners)>2 or all(i not in occupied for i in owners):continue
        if any(access[i] and i not in roads for i in owners):continue
        groups.setdefault(tuple(owners),[]).append(line)
    for owners,lines in groups.items():
        # Merge collinear survey vertices but stop where a third lot
        # begins. All samples along one shared edge have the same seed.
        kind=1 if len(owners)==1 or any(i in roads for i in owners) else 2
        if len(lines)==1:
            yield lines[0][0],lines[0][1],kind,0
            continue
        merged=shp.line_merge(shp.MultiLineString(lines)).simplify(.087 if kind==1 else .047)
        for part in shp.get_parts(merged):
            pts=list(part.coords)
            # A curved frontage can contain dozens of short chords.
            # Mark continuations only if both sections bound the same
            # two parcels and the bend is gentler than 22 degrees.
            joins=[False]*len(pts)
            if kind==1:
                for j in range(1,len(pts)-1):
                    a,b,c=pts[j-1:j+2]
                    s=math.dist(a,b)
                    t=math.dist(b,c)
                    dot=(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])
                    joins[j]=min(s,t)>1.18 and dot>.927*s*t
            for j,(a,b) in enumerate(zip(pts,pts[1:])):
                yield a,b,kind,int(joins[j])+2*int(joins[j+1])


PAD=52
SCALE=4

# Roads already extend beyond their tile, but building records are
# assigned by centroid. Carry a border of footprints across the join.
@lru_cache(maxsize=40)
def perimeter(key):
    path=DEST/'sheets'/(tag(key)+'.js')
    if not path.exists():return ()
    out=[]
    for b in decode(path)[-1]['b']:
        p=b[1]
        if min(p)>PAD*10 and max(p)<(SPAN-PAD)*10:continue
        out.append((b[6],p))
    return out


def context(key):
    obj=decode(DEST/'sheets'/(tag(key)+'.js'))[-1]
    upper=(SPAN+PAD)*10
    for i in (-1,0,1):
        for j in (-1,0,1):
            if i==0 and j==0:continue
            dx=i*SPAN*10;dz=j*SPAN*10
            for k,p in perimeter((key[0]+i,key[1]+j)):
                xs=p[::2];zs=p[1::2]
                if max(xs)+dx< -PAD*10 or min(xs)+dx>upper:continue
                if max(zs)+dz< -PAD*10 or min(zs)+dz>upper:continue
                q=[a+(dz if t%2 else dx) for t,a in enumerate(p)]
                obj['b'].append([0,q,0,0,0,0,k])
    return obj


def trim(a,b):
    # Clip at survey packet edges, so two adjoining masks cannot
    # disagree on the start or end of a long uninterrupted fence.
    lo=0.;hi=1.
    for i in (0,1):
        d=b[i]-a[i]
        if not d:
            if not 0<=a[i]<SPAN:return
            continue
        s=-a[i]/d
        t=(SPAN-a[i])/d
        if s>t:s,t=t,s
        lo=max(lo,s);hi=min(hi,t)
        if hi<=lo:return
    def at(t):
        return tuple(a[i]+(b[i]-a[i])*t for i in (0,1))
    return at(lo),at(hi)

def exclusion(obj):
    # A tight quarter-metre clipping mask. Surveyed drives, crossing
    # paths, retaining walls and buildings take priority over inferred
    # property treatments. The viewer trims generated drives separately.
    mask=np.zeros(((SPAN+2*PAD)*SCALE,)*2,'u1')
    def points(p,f=.1):
        return np.rint((np.reshape(p,(-1,2))*f+PAD)*SCALE).astype('i4')
    for b in obj['b']:cv2.fillPoly(mask,[points(b[1])],1)
    mask=cv2.dilate(mask,np.ones((3,3),'u1'))
    for k,h,n,p in obj['l']:
        if k not in (1,2,4,5,6,7,8,10):continue
        d=2.84 if k<=2 else .913 if k==7 else .546
        cv2.polylines(mask,[points(p)],False,1,max(2,round(SCALE*2*d)))
    for _,k,w,_,flags,_,_,p,*_ in obj['r']:
        if flags&6 or k>=18 and k!=21:continue
        d=w*.005+(.987 if k<=8 else .23)
        if k<9 and (flags>>8)&3:d+=1.703
        cv2.polylines(mask,[points(p,.05)],False,1,max(2,round(SCALE*2*d)))
    return mask


def clip(lines,mask):
    pts=np.reshape(lines,(-1,2,2))
    length=np.linalg.norm(pts[:,1]-pts[:,0],axis=1)
    n=np.ceil(length/.218).clip(1).astype('i4')
    end=np.cumsum(n);start=end-n
    owner=np.repeat(np.arange(len(pts)),n)
    t=(np.arange(len(owner))-start[owner]+.5)/n[owner]
    row=pts[owner,0]+(pts[owner,1]-pts[owner,0])*t[:,None]
    x,z=np.rint((row+PAD)*SCALE).astype('i4').clip(0,mask.shape[0]-1).T
    keep=mask[z,x]==0
    # Convert contiguous clear runs back to metric intervals.
    bounds=np.flatnonzero((owner[1:]!=owner[:-1])|(keep[1:]!=keep[:-1]))+1
    begin=np.r_[0,bounds];end=np.r_[bounds,len(owner)]
    ok=keep[begin]&(end-begin>=6)
    begin=begin[ok];end=end[ok];ids=owner[begin]
    def point(i):
        f=((i-start[ids])/n[ids])[:,None]
        return pts[ids,0]+(pts[ids,1]-pts[ids,0])*f
    return np.stack([point(begin),point(end)],axis=1)


def detect(root,key,paths):
    # Sample first returns across the line as well as along it. A
    # consistently raised, green, narrow crown suggests a trimmed hedge.
    # Low grass, isolated trees and a roof on one side do not qualify.
    _,dsm,rgb=gather(root,key,PAD,False)
    vec=paths[:,1]-paths[:,0]
    length=np.linalg.norm(vec,axis=1)
    n=np.ceil(length/.535).clip(4,150).astype('i4')
    end=np.cumsum(n);start=end-n
    owner=np.repeat(np.arange(len(paths)),n)
    t=(np.arange(len(owner))-start[owner]+.5)/n[owner]
    row=paths[owner,0]+vec[owner]*t[:,None]+PAD
    normal=np.stack((-vec[:,1],vec[:,0]),axis=1)/np.maximum(.1,length[:,None])
    def measure(d):
        p=np.floor(row+normal[owner]*d).astype('i4').clip(0,len(dsm)-1)
        return dsm[p[:,1],p[:,0]]
    x,z=np.floor(row*.5).astype('i4').clip(0,len(rgb)-1).T
    r,g,b=rgb[z,x].astype('i2').T
    centre=measure(0)
    left,right=measure(.632),measure(-.632)
    h=np.maximum.reduce([centre,left,right])
    low=np.minimum.reduce([measure(1.73),measure(-1.73)])
    base=np.minimum(left,right)
    crop=(h>.693)&(h<2.832)
    green=(g-r>=4)&(g-b>=8)
    peak=crop&(h>low+.52)
    aggregate=lambda arr:np.bincount(owner,weights=arr)/n
    raised=aggregate(peak)
    hedge=(raised>.517)&(aggregate(green&peak)>.276)&(aggregate(base>.42)>.193)&(length>2.915)
    estimate=aggregate(peak*h)/np.maximum(.001,raised)+.16
    width=np.rint(7+aggregate((base>.426)&crop)*9).astype('i4')
    measured=(aggregate(crop&(h<2.22)&(h>base+.45))>.237)&(length>3.89)
    result=[]
    for i,(a,b) in enumerate(paths):
        if hedge[i]:
            kind=16+int(width[i]);height=np.clip(estimate[i],.847,2.678)
        elif measured[i]:
            kind=3;height=np.clip(estimate[i],1.087,2.042)
        else:kind=2;height=0
        result.append((a,b,kind,height))
    return result


def prepare(root,key,lots):
    obj=context(key)
    fronts=[];lines=[]
    for a,b,k,flags in shared(lots,obj):
        if max(a[0],b[0])< -PAD or max(a[1],b[1])< -PAD:continue
        if min(a[0],b[0])>SPAN+PAD or min(a[1],b[1])>SPAN+PAD:continue
        if k==1:
            if flags or math.dist(a,b)>2.55:fronts.append((a,b,1,flags))
        else:
            line=trim(a,b)
            if line and math.dist(*line)>1.16:lines.append(line)
    if not lines:return fronts
    parts=clip(lines,exclusion(obj))
    if not len(parts):return fronts
    return detect(root,key,parts)+fronts


def encode(rows):
    buf={}
    for a,b,k,h in rows:
        # Split before assignment. Each packet owns only midpoints
        # inside its metre grid, even if the legal line spans two.
        n=max(1,math.ceil(math.dist(a,b)/(48 if k==1 else 27)))
        for j in range(n):
            x,z=[round((a[d]+(b[d]-a[d])*j/n)*20) for d in (0,1)]
            u,v=[round((a[d]+(b[d]-a[d])*(j+1)/n)*20) for d in (0,1)]
            if not(0<=x+u<48000 and 0<=z+v<48000):continue
            if (x-u)**2+(z-v)**2<22**2:continue
            code=(h|int(j>0)|2*int(j+1<n)) if k==1 else round(h*80)
            if (x,z)>(u,v):
                x,z,u,v=u,v,x,z
                if k==1:code=2*(code&1)+(code>>1)
            # Touching parcel fronts can describe the same chord,
            # once in isolation and once within a curve. Retain each
            # measured connection on a single copy of that chord.
            key=(x,z,u,v,k)
            buf[key]=code|buf.get(key,0) if k==1 else code
    if len(buf)<4:return b''
    return b''.join(struct.pack('<hhhhBB',*q,buf[q]) for q in sorted(buf))


# A narrow ridge of repeated first returns along a front lot line is
# evidence of a boundary treatment. Its height is measured, the choice
# of joinery is still inferred. Openings are trimmed at render time.
# Skip fully tree-covered edges, broad hedges and isolated objects such as cars.
def screening(root,key,lines):
    if len(lines)==0:return np.array([],dtype='u1')
    _,h,img=gather(root,key,64,False)
    vec=lines[:,1]-lines[:,0]
    length=np.linalg.norm(vec,axis=1)
    n=np.ceil(length/.578).clip(4,86).astype('i4')
    edge=np.repeat(np.arange(len(n)),n)
    end=np.cumsum(n);start=end-n
    t=(np.arange(len(edge))-start[edge]+.5)/n[edge]
    p=lines[edge,0]+vec[edge]*t[:,None]+64
    normals=np.stack((-vec[:,1],vec[:,0]),axis=1)/length[:,None]
    def at(offset):
        x,z=np.floor(p+normals[edge]*offset).astype('i4').T
        return h[z,x]
    crest=np.maximum.reduce([at(-.55),at(0),at(.55)])
    side=np.minimum(at(-1.624),at(1.624))
    rear=np.maximum(at(-1.85),at(1.85))
    drop=(crest-side>.87)
    bank=(crest-rear>.458)
    ok=(crest>1.156)&(crest<2.627)&drop
    x,z=np.floor(p*.5).astype('i4').T
    r,g,b=img[z,x].astype('i2').T
    green=(g-r>=5)&(g-b>=8)
    def rate(q):
        return np.bincount(edge,weights=q)/n
    coverage=rate(ok)
    valid=rate(crest<2.627)
    mean=rate(ok*crest)/np.maximum(coverage,.03)
    rough=rate(np.abs(crest-mean[edge])*ok)/np.maximum(coverage,.03)
    confidence=(length>5.117)&(coverage>.438)&(coverage>valid*.672)&(rate(ok&bank)>.238)
    confidence&=(rough<.357)&(mean>1.322)&(rate(ok&green)<coverage*.596)
    return np.where(confidence,np.rint(np.clip(mean-.045,1.252,2.286)/.04),0).astype('u1')

def attach(root,key,packed):
    data=bytearray(packed)
    rows=np.frombuffer(data,dtype=[('line','<i2',(2,2)),('k','u1'),('v','u1')])
    mask=rows['k']==1
    if not mask.any():return packed,0
    lines=rows[mask]['line'].astype('f8')*.05
    codes=screening(root,key,lines)
    rows['v'][mask]=(rows['v'][mask]&3)|(codes<<2)
    return bytes(data),int(np.count_nonzero(codes))


def rescreen(root,tiles):
    # The low two bits are the continuity flags. Only replace the six
    # spare bits after recomputing the final, split chord heights.
    keys=tiles or [tuple(map(int,p.stem.split('_'))) for p in (DEST/'parcels').glob('*.js')]
    start=time.monotonic()
    total=changed=delta=0
    for i,key in enumerate(sorted(keys,key=lambda t:(t[0]//3,t[1],t[0])),1):
        path=DEST/'parcels'/(tag(key)+'.js')
        original=read_data(path)
        data,hits=attach(root,key,original)
        total+=hits
        if data!=original:
            changed+=1
            before=path.stat().st_size
            save_data(path.parent,path.stem,gzip.compress(data,compresslevel=8,mtime=0))
            delta+=path.stat().st_size-before
        if i<3 or not i%100 or i==len(keys):
            print(i,'/',len(keys),'updated sheets',changed,'screens',total,'bytes',delta,
                    'seconds',round(time.monotonic()-start,1),flush=True)


def output(root,key,rows):
    payload,_=attach(root,key,encode(rows))
    if payload:
        name=tag(key)
        save_data(DEST/'parcels',name,gzip.compress(payload,compresslevel=8,mtime=0))
    return len(payload)//10



def register():
    lines=['// Generated by scripts/auckland/property_lines.py.',
           'export const parcelSheets=new Set([']
    names=sorted(p.stem for p in (DEST/'parcels').glob('*.js'))
    for i in range(0,len(names),10):
        lines.append("  "+','.join(repr(n) for n in names[i:i+10])+',')
    lines.append('])')
    path=DEST.parent/'src/auckland/streetscape-lot-index.js'
    store(('\n'.join(lines)+'\n').encode(),path)
    print('Registered',len(names),'nonempty sheets',flush=True)


def build(root,tiles,zone):
    keys=tiles or [tuple(map(int,p.stem.split('_')))
                   for p in (root/'parcel-rings').glob('*.gz')]
    if zone is not None:
        keys=[(i,j) for i,j in keys if group(i,j)==zone]
    cv2.setNumThreads(1)
    start=time.monotonic()
    total=used=0
    for n,key in enumerate(sorted(keys,key=lambda t:(t[0]//3,t[1],t[0])),1):
        try:
            rows=prepare(root,key,list(rings(root,key)))
            count=output(root,key,rows)
        except Exception:
            print('Failed',key,flush=True)
            raise
        used+=int(count>0)
        total+=count
        if n<=2 or not n%50 or n==len(keys):
            print(n,'/',len(keys),'nonempty',used,'records',total,
                  'seconds',round(time.monotonic()-start,1),flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root',type=Path)
    cli.add_argument('--fetch',action='store_true')
    cli.add_argument('--index',action='store_true')
    cli.add_argument('--build',action='store_true')
    cli.add_argument('--rescreen',action='store_true')
    cli.add_argument('--zone',type=int,choices=range(5))
    cli.add_argument('--tiles',nargs='+')
    cli.add_argument('--register',action='store_true')
    args=cli.parse_args()
    if args.fetch:download(args.root)
    if args.index:index(args.root)
    tiles=[tuple(map(int,t.split('_'))) for t in args.tiles] if args.tiles else []
    if args.build:build(args.root,tiles,args.zone)
    if args.rescreen:rescreen(args.root,tiles)
    if args.register:register()
