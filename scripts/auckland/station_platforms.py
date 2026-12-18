"""Auckland boarding edges from measured and mapped platforms.

After rail_profiles.py, pass the same NZTM source cache and an AT GTFS
zip. This writes only an index and short strips at passenger stops,
never time-dependent train positions. Centre-line stationing uses the
50 mm map vertices of the runtime track atlas, including turnouts.
"""
from pathlib import Path
from collections import defaultdict
from io import TextIOWrapper
from zipfile import ZipFile
from csv import DictReader
import argparse, gzip, base64, re, struct, json
import numpy as np
import shapely as shp
from scipy.spatial import cKDTree
from pyproj import Transformer

source=Path(__file__).resolve().parents[2]/'src/auckland'
atlas=source/'streetscape-tracks-data.js'
LABELS={
    'Waitemata':'Waitematā','Orakei':'Ōrākei','Ranui':'Rānui',
    'Mt Albert':'Mount Albert','Sturges Rd':'Sturges Road',
    'Baldwin Ave':'Baldwin Avenue','Fruitvale':'Fruitvale Road',
    'Otahuhu':'Ōtāhuhu','Paerata':'Paerātā',
}

def stops(gtfs):
    with ZipFile(gtfs) as z:
        def read(name):
            with z.open(name+'.txt') as input:
                yield from DictReader(TextIOWrapper(input,encoding='utf-8-sig'))
        route={r['route_id']:r['route_short_name'] for r in read('routes') if r['route_type']=='2'}
        trips={r['trip_id']:route[r['route_id']] for r in read('trips') if r['route_id'] in route}
        services=defaultdict(set)
        for r in read('stop_times'):
            line=trips.get(r['trip_id'])
            if line:services[r['stop_id']].add(line)
        project=Transformer.from_crs('EPSG:4326','EPSG:2193',always_xy=True).transform
        result=[]
        for r in read('stops'):
            if r['stop_id'] not in services:continue
            x,y=project(float(r['stop_lon']),float(r['stop_lat']))
            x,z=x-1756000,5919600-y
            if z>56000:continue
            result.append(dict(name=r['stop_name'],code=r['stop_code'],platform=r['platform_code'],
                xy=[round(x,3),round(z,3)],lines=sorted(services[r['stop_id']])))
    return result


def station_records(root,gtfs):
    relevant=stops(gtfs)
    labels=[r['name'].split(' Train Station')[0] for r in relevant]
    d=defaultdict(lambda:dict(stops=[],ways=[],nodes=[]))
    for name,s in zip(labels,relevant):
        d[name]['stops'].append(s)
    points=cKDTree([r['xy'] for r in relevant])
    with gzip.open(root/'ways.gz','rb') as stream:
        for line in stream:
            if b'"railway":"platform' not in line:continue
            uid,p,t=json.loads(line)
            q=np.round((np.array(p)-[1756000.,5919600.])*[1.,-1.],2)
            dist,k=points.query(q.mean(axis=0))
            if dist<=320:d[labels[k]]['ways'].append([uid,q.tolist(),t])
    with gzip.open(root/'nodes.gz','rb') as stream:
        for line in stream:
            if b'"railway":"stop"' not in line:continue
            uid,x,y,t=json.loads(line);x=round(x-1756000,2);z=round(5919600-y,2)
            dist,k=points.query([x,z])
            if dist<=320:d[labels[k]]['nodes'].append([uid,x,z,t])
    return d


def track_vertices():
    seen=set()
    for key,data in re.findall(r"'(-?\d+_-?\d+)':'([^']+)'",atlas.read_text()):
        i,j=map(int,key.split('_'))
        b=base64.b64decode(data);k=0
        while k<len(b):
            uid,mask,n,chain=struct.unpack_from('<IBHI',b,k);k+=11
            points=np.frombuffer(b,'<i2',4*n,k).reshape(n,4)
            k+=8*n
            if mask&4:continue
            a=points[:,:3].astype(float)*[.05,.05,.01]+[i*1200,j*1200,0]
            # Adjacent atlas sheets repeat whole segments within a 12m margin.
            for p,q in zip(a,a[1:]):
                edge=(uid,*np.rint(p*100).astype(int),*np.rint(q*100).astype(int))
                if edge in seen:continue
                seen.add(edge)
                yield uid,mask,p,q


def station_tracks():
    tracks=list(track_vertices())
    points=np.array([[a,b] for uid,mask,a,b in tracks])
    ids=np.array([uid for uid,*_ in tracks])
    tree=cKDTree(points.mean(axis=1)[:,:2])
    def nearby(x,z):
        k=tree.query_ball_point([x,z],320)
        return points[k],ids[k]
    return nearby


def groups(name,d):
    parts=[]
    for uid,p,t in d['ways']:
        if t.get('railway')!='platform':continue
        number=[int(v) for v in re.findall(r'\d+',t['ref'])]
        if name=='Drury':number=[3-n for n in number]
        poly=shp.make_valid(shp.Polygon(p))
        if uid==1043652638:continue    # Puhinui short loading stub outside AT passenger service
        parts.append((number,poly,uid))
    union=shp.union_all([p.buffer(.025) for _,p,_ in parts])
    for region in shp.get_parts(union):
        subset=[(r,p,k) for r,p,k in parts if region.intersects(p)]
        # Papakura platform 4 abuts 3 end to end on a different
        # alignment. Its useful length does not extend back into 3.
        if name=='Papakura' and any(r==[4] for r,p,k in subset):
            for p in subset:yield [p]
        else:yield subset


def axes(parts):
    ring=shp.union_all([p for _,p,_ in parts])
    # The GEOS sweep may divide by zero on a pair of parallel edges.
    # Validate the resulting rectangle before using its long axis.
    with np.errstate(invalid='ignore'):
        rect=np.array(shp.minimum_rotated_rectangle(ring.convex_hull).exterior.coords)
    if not np.isfinite(rect).all():raise ValueError('Invalid platform envelope')
    sides=np.diff(rect,axis=0)
    v=sides[np.argmax(np.linalg.norm(sides,axis=1))]
    v=v/np.linalg.norm(v)
    if v[np.argmax(np.abs(v))]<0:v=-v
    basis=np.array([v,[-v[1],v[0]]]).T
    origin=(rect[0]+rect[2])*.5
    return origin,basis


def edges(shape,t):
    ray=shp.LineString([(t,-120.),(t,120.)])
    p=shape.intersection(ray)
    if p.is_empty:return [np.nan,np.nan]
    return [p.bounds[1],p.bounds[3]]


def crossing(u,p,q,ids):
    k=((u>=np.minimum(p[:,0],q[:,0])) & (u<np.maximum(p[:,0],q[:,0])))
    if not k.any():return np.empty((0,4))
    a=p[k]
    d=q[k]-a
    slopes=d[:,1]/d[:,0]
    t=(u-a[:,0])/d[:,0]
    hit=(a+t[:,None]*d)
    return np.array(sorted(zip(hit[:,1],hit[:,2],slopes,ids[k])))


def reference_codes(name,d):
    refs={t.get('ref'):[x,z] for i,x,z,t in d['nodes'] if t.get('railway')=='stop'}
    out={}
    for p in d['stops']:
        n=int(p['platform'])
        code=p['code']
        # Platform renumbering at Britomart and an earlier pair of
        # proposed platform labels still attached to Drury stop nodes.
        if name=='Waitemata' and n>1:code=str(9002+n-1)
        if name=='Drury':code=str(9246-n)
        if code in refs:out[n]=refs[code]
    return out


def study(name,d,parts,nearby):
    origin,basis=axes(parts)
    n_display=sorted(n for r,p,_ in parts for n in r)
    p,ids=nearby(*origin)
    p[:,:,:2]=(p[:,:,:2]-origin)@basis
    shape=shp.union_all([shp.Polygon((np.array(g.exterior.coords)-origin)@basis) for r,g,_ in parts]).buffer(.02)
    left,_,right,_=shape.bounds
    length=right-left
    refs={n:(np.array(v)-origin)@basis for n,v in reference_codes(name,d).items() if n in n_display}
    def row(t):
        hit=crossing(t,p[:,0],p[:,1],ids)
        a,b=edges(shape,t)
        if len(hit):
            i=np.argmin(np.abs(hit[:,0]-a+1.52))
            j=np.argmin(np.abs(hit[:,0]-b-1.52))
            v,w=hit[i],hit[j]
        else:v=w=np.full(4,np.nan)
        return [t,a,b,*v,*w]
    steps=np.linspace(left+.28,right-.28,max(11,int(np.ceil(length/3.55))))
    sample=np.array([row(u) for u in steps])
    median=np.nanmedian(sample,axis=0)
    errors=np.nanmedian(np.abs(sample[:,[1,2]]-sample[:,[3,7]]+[-1.52,1.52]),axis=0)
    width=sample[:,7]-sample[:,3]-3.04
    return dict(name=name,number=n_display,shape=shape,refs=refs,origin=origin,basis=basis,length=length,
        left=left,right=right,sample=sample,errors=errors,p=p,ids=ids,median=median,width=width,parts=parts)


def boarding_sides(q,d):
    numbers,name=q['number'],q['name']
    labels={p['platform']:p for p in d['stops']}
    result=[]
    for n in numbers:
        side=int(np.argmin(q['errors']))
        # A platform island has one rail on either side. The stop node
        # is on the actual rail axis, even if the AT parent coordinate
        # for both faces was the same point on the footbridge.
        if len(numbers)>1:
            refs=q['refs']
            if n in refs:side=int(refs[n][1]>(q['median'][1]+q['median'][2])*.5)
            else:
                v=next(iter(refs.values()))
                side=int(v[1]<(q['median'][1]+q['median'][2])*.5)
        if name=='Waitemata' and n==4:side=1
        a,b=q['left']+.32,q['right']-.32
        if name=='Henderson':
            path=next(p for i,p,t in d['ways'] if t.get('railway')=='platform_edge' and int(t['ref'])==n)
            x=((np.array(path)-q['origin'])@q['basis'])[:,0]
            a,b=max(a,x.min()),min(b,x.max())
        # Preserve the direction on side platforms even if a spare
        # siding happens to pass close to the rear of the platform.
        result.append((n,side,a,b,labels.get(str(n))))
    return result


def centres(decks,data):
    out={}
    for q in decks:
        p=q['p']
        for n,side,lo,hi,stop in boarding_sides(q,data[q['name']]):
            if stop is None:continue
            t=(lo+hi)*.5
            target=edges(q['shape'],t)[side]+(-1.52 if not side else 1.52)
            hit=crossing(t,p[:,0],p[:,1],q['ids'])
            v,y,m,uid=min(hit,key=lambda a:abs(a[0]-target))
            point=q['origin']+np.array([t,v])@q['basis'].T
            offset=q['origin']+np.array([t,v+(-2.98 if side else 2.98)])@q['basis'].T
            fmt=lambda value:round(float(value),3)
            out[stop['code']]=dict(x=fmt(point[0]),z=fmt(point[1]),px=fmt(offset[0]),pz=fmt(offset[1]),
                length=fmt(hi-lo),uid=int(uid),name=q['name'],platform=n,y=fmt(y+.328))
    return out


def trace(q,u,k):
    """Follow one running face outwards from a point in the middle.

    At a curved platform the polygon tapers at the ends. The nearest
    rail can then be the opposite departure track. Project continuously
    from the boarding point, allowing branches only where rails meet.
    """
    s=q['p']
    nodes=[crossing(t,s[:,0],s[:,1],q['ids']) for t in u]
    sign=2*k-1
    mid=len(u)//2
    target=edges(q['shape'],u[mid])[k]+sign*1.52
    result=np.zeros((len(u),4))
    result[mid]=min(nodes[mid],key=lambda e:abs(e[0]-target))
    for step in [-1,1]:
        for j in range(mid+step,len(u) if step>0 else -1,step):
            v,y,m,uid=result[j-step]
            dx=u[j]-u[j-step]
            projected=v+dx*m
            def score(e):
                return abs(e[0]-projected)+abs(e[1]-y)+abs(e[2]-m)*2.+(.15 if e[3]!=uid else 0.)
            # The atlas can end at the buffers a few metres before
            # the end cap. Carry the tangent through to the guard rail.
            if not len(nodes[j]) or min(map(score,nodes[j]))>1.85:
                result[j]=[projected,y,m,uid]
            else:result[j]=min(nodes[j],key=score)
    return result


def simplify(rows):
    keep=[0]
    def split(i,j):
        if j==i+1:
            keep.append(j)
            return
        delta=rows[j]-rows[i]
        p=rows[i+1:j]-rows[i]
        d=np.abs(p[:,1:]-p[:,:1]*delta[1:]/delta[0])
        err=np.max(d/[.012,.012,.011,.011],axis=1)
        if np.max(err)<=1 and delta[0]<16.01:
            keep.append(j)
            return
        k=i+1+np.argmax(err) if np.max(err)>1 else (i+j)//2
        split(i,k)
        split(k,j)
    split(0,len(rows)-1)
    return rows[keep]


def platform(q,faces,lo,hi):
    # Always keep actual bends, independent of the interval used on
    # a straight. Align top edge to ATCOP 21.3 even if a mapped outer
    # ring reflects an older station configuration.
    p=q['p']
    stations=p[np.abs(p[:,:,1])<19][:,0]
    step=list(stations[(stations>lo+.16)&(stations<hi-.16)])
    shape=q['shape']
    u=[lo]
    for t in sorted(step+list(np.linspace(lo,hi,int(np.ceil((hi-lo)/4.0))+1)[1:-1])):
        if t-u[-1]>.116:u.append(t)
    u=np.asarray(u+[hi])
    profiles={}
    sides=dict((k,n) for n,k,a,b,stop in faces)
    for k in sides:
        v,y,slope,_=trace(q,u,k).T
        edge=v-(k*2-1)*1.52*np.sqrt(1.+slope*slope)
        profiles[k]=[edge,y+1.078]
    if len(profiles)==1:
        k=next(iter(profiles))
        sign=k*2-1
        edge,y=profiles[k]
        survey=np.array([edges(shape,t) for t in u])
        width=np.abs(survey[:,1-k]-edge)
        width=np.clip(width,3.272,8.96)
        if q['name']=='Karanga-a-Hape':width.fill(4.53)
        if q['name']=='Waitemata':
            # The old road 2 has been removed. The through platforms
            # now span the available space to the next running road.
            for i,t in enumerate(u):
                other=crossing(t,p[:,0],p[:,1],q['ids'])
                span=[(v[i]-row[0])*sign for row in other if (v[i]-row[0])*sign>6.5]
                width[i]=min(span)-3.12 if span else (9.8 if not k else 5.38)
        if q['name']=='Manukau':width.fill(5.04)
        if q['name']=='The Strand':width.fill(4.81)
        # Ignore taper around ramp toes and isolated mapping steps
        # inside the curve, retaining wider exits along the back edge.
        for _ in range(3):
            pad=np.pad(width,1,mode='edge')
            width=.565*width+.2175*(pad[:-2]+pad[2:])
        profiles[1-k]=[edge-sign*width,y]
    a,ay=profiles[0];b,by=profiles[1]
    if np.min(b-a)<2.54:raise ValueError((q['name'],sides,np.min(b-a)))
    rows=simplify(np.column_stack([u,a,b,ay,by]))
    if not np.isfinite(rows).all():raise ValueError(q['name'])
    lines=[sum({'E-W':1,'S-C':2,'O-W':4,'HUIA':8}.get(l,0) for l in stop['lines']) if stop else 0
           for n,k,x,z,stop in sorted(faces,key=lambda s:s[1])]
    origin=[round(v.item(),3) for v in q['origin']]
    axis=[round(v.item(),8) for v in q['basis'][:,0]]
    if 0 not in sides:lines.insert(0,0)
    if 1 not in sides:lines.append(0)
    return [*origin,*axis,sides.get(0,0),sides.get(1,0),*lines,np.rint(rows*1000).astype(int).tolist()]


def strips(decks,data):
    out=defaultdict(list)
    for q in decks:
        name=q['name']
        if name=='New Lynn':continue
        sides=boarding_sides(q,data[name])
        lo,hi=q['left']+.29,q['right']-.29
        if name=='Henderson':
            # Northern through road and southern terminating bay share
            # an island, but the latter steps back at the buffer stop.
            seam=next(a for n,k,a,b,s in sides if n==2)
            for l,r,num in [(lo,seam,3),(seam,hi,2)]:
                out[name].append(platform(q,[f for f in sides if f[0] in (1,num)],l,r))
        else:out[name].append(platform(q,sides,lo,hi))
    return [[name,LABELS.get(name,name),records] for name,records in sorted(out.items())]


def write_strips(path,rows):
    text='// AT GTFS, LINZ DTM and © OpenStreetMap contributors.\n'
    text+='// Generated by scripts/auckland/station_platforms.py. Measurements in local millimetres.\n'
    text+='export const stationStrips=[\n'
    text+=''.join('  '+json.dumps(d,separators=(',',':'),ensure_ascii=False)+',\n' for d in rows)
    path.write_text(text+']\n')


def report(q):
    a=q['sample'];r=q['refs'];m=q['median']
    fmt=lambda a:','.join(str(round(x,1)) for x in a)
    print(q['name'],q['number'],round(q['length']),fmt(m[[3,1,2,7]]),fmt(q['errors']),
        'w'+fmt(np.nanpercentile(q['width'],[10,90])),fmt(m[[4,8]]), 'ref'+' '.join(str(n)+':'+fmt([v[1]]) for n,v in r.items()))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('gtfs',type=Path)
    p.add_argument('--cache',type=Path)
    p.add_argument('--report',action='store_true')
    p.add_argument('--centres',type=Path,default=Path(__file__).with_name('station-centres.json'))
    p.add_argument('--strips',type=Path,default=source/'station-data.js')
    args=p.parse_args()
    if args.cache and args.cache.is_file():data=json.loads(args.cache.read_bytes())
    else:
        data=station_records(args.root,args.gtfs)
        if args.cache:args.cache.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
    nearby=station_tracks()
    decks=[study(name,d,g,nearby) for name,d in sorted(data.items()) for g in groups(name,d)]
    if args.centres:
        args.centres.write_text(json.dumps(centres(decks,data),ensure_ascii=False,indent=1))
    strips_out=strips(decks,data)
    write_strips(args.strips,strips_out)
    print(len(strips_out),'stations plus New Lynn',sum(len(d[2]) for d in strips_out),'platform strips')
    if args.report:
        for q in decks:report(q)
