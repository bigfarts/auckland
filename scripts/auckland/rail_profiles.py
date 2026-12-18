"""Compile Auckland's surveyed track profiles.

Run after osm.py, transit.py and relief.py with the survey cache path.
The scene has railway polylines in each sheet, but no distinction between
a tunnel, a bridge, a siding or a surface track. Recover these attributes
from the same OpenStreetMap cache. Heights are fitted to the published
one-metre survey with continuous curves through overpasses. Auckland
Transport TrainService geometry selects suburban electrified corridors.
"""
from pathlib import Path
from collections import defaultdict
import base64, gzip, json, math, struct, sys
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
from relief import datum, dest, read, tag, upper
from transit import records
from station_profile import city_rail_link,interchanges

OUT=Path(__file__).resolve().parents[2]/'src/auckland/streetscape-tracks-data.js'
BRIDGE,TUNNEL,TRAM,SERVICE,WIRE,CROSSOVER,COVER,DUAL=1,2,4,8,16,32,64,128
SPAN=1200

def local(x,y):
    return (round(x-1756000,2),round(5919600-y,2))

def ground(key):
    path=dest/'earth'/(tag(key)+'.js')
    if not path.is_file():return
    payload=read(path)
    if payload[:4]!=b'AKH1':raise ValueError('Unexpected contour file')
    n=1201*1201
    v=np.frombuffer(payload,'i1',n,4).astype('i4')
    v[v==-128]=np.frombuffer(payload,'<i2',offset=n+4)
    height=upper(2*datum(key))+v[:601*601].reshape(601,601)
    h=upper(height)
    a=601*601
    for band in (h[::2,1::2],h[1::2,::2],h[1::2,1::2]):
        band+=4*v[a:a+band.size].reshape(band.shape)
        a+=band.size
    return h

def heights(xy):
    sheets=defaultdict(list)
    values=np.full(len(xy),np.nan)
    for i,(x,z) in enumerate(xy):
        sheets[math.floor(x/SPAN),math.floor(z/SPAN)].append(i)
    for key,index in sheets.items():
        grid=ground(key)
        if grid is None:continue
        p=xy[index]-np.asarray(key)*SPAN
        x,z=p.astype('i4').T
        u,v=(p-p.astype('i4')).T
        a=grid[z,x]*(1-u-v)+grid[z,x+1]*u+grid[z+1,x]*v
        b=grid[z+1,x+1]*(u+v-1)+grid[z,x+1]*(1-v)+grid[z+1,x]*(1-u)
        values[index]=np.where(u+v<=1,a,b)/64
    return values

def metro(root):
    sites=[]
    for info,feature in records(root,'rail'):
        if 'Hamilton' in info['ROUTENAME']:continue
        for path in feature['paths']:
            prev=None
            for xy in path:
                p=local(*xy[:2])
                if prev:
                    n=max(1,math.ceil(math.dist(prev,p)/14))
                    for j in range(n):
                        sites.append(tuple(a+(b-a)*j/n for a,b in zip(prev,p)))
                prev=p
    if not sites:raise ValueError('TrainService cache missing')
    return cKDTree(sites)

def railways(root):
    service=metro(root)
    with gzip.open(root/'ways.gz','rb') as src:
        for line in src:
            if b'"railway"' not in line:continue
            i,path,t=json.loads(line)
            if t.get('railway') not in ('rail','tram') or t.get('leisure')=='slipway':continue
            p=[]
            for x,y in path:
                point=local(x,y)
                if not p or p[-1]!=point:p.append(point)
            if len(p)<2:continue
            mask=0
            if t.get('bridge') not in (None,'no'):mask|=BRIDGE
            if t.get('tunnel')=='yes':mask|=TUNNEL
            if t.get('covered')=='yes' or t.get('tunnel')=='building_passage':mask|=COVER
            if t.get('railway')=='tram':
                mask|=TRAM
                if t.get('gauge')=='1219;1435':mask|=DUAL
            if t.get('service'):mask|=SERVICE
            if t.get('service')=='crossover':mask|=CROSSOVER
            if not mask&(TRAM|SERVICE):
                d=service.query(p)[0]
                if np.median(d)<27:mask|=WIRE
            yield i,p,mask

def network(root):
    points,weights={},[]
    routes=[]
    def node(p,weight):
        if p not in points:
            points[p]=len(points)
            weights.append(weight)
        else:
            k=points[p]
            weights[k]=max(weights[k],weight)
        return points[p]
    for uid,path,mask in railways(root):
        # A bridge returning ground below its deck is an outlier. A
        # covered station may return the floor, so keep a weak tie.
        weight=0 if mask&(BRIDGE|TUNNEL) else .07 if mask&COVER else 1
        ids=[node(path[0],weight)]
        for a,b in zip(path,path[1:]):
            n=max(1,math.ceil(math.dist(a,b)/4.62))
            for j in range(1,n):
                pt=tuple(round(u+(v-u)*j/n,3) for u,v in zip(a,b))
                ids.append(node(pt,weight))
            ids.append(node(b,weight))
        routes.append((uid,ids,mask))
    return routes,np.asarray(list(points)),np.asarray(weights,dtype='f8')

def sparse_rows(rows,n):
    ii,jj,v=[],[],[]
    for i,row in enumerate(rows):
        for k,q in row:
            ii.append(i);jj.append(k);v.append(q)
    return sparse.csr_matrix((v,(ii,jj)),shape=(len(rows),n))

def smooth(xy,routes,observed,weight):
    # Match junction elevations by construction. Couple successive
    # slopes only on through alignments, not through diverging sidings.
    adjacent=defaultdict(set)
    edges=set()
    for uid,ids,mask in routes:
        for a,b in zip(ids,ids[1:]):
            adjacent[a].add(b);adjacent[b].add(a)
            edges.add((min(a,b),max(a,b)))
    curve=[]
    for k,links in adjacent.items():
        for a in sorted(links):
            d=xy[k]-xy[a];u=np.linalg.norm(d)
            for b in sorted(links):
                if b<=a:continue
                e=xy[b]-xy[k];v=np.linalg.norm(e)
                angle=d@e/(u*v)
                if angle<.823:continue
                # Four samples across a switch can be very close. A
                # lower bound on the stencil span keeps it well-scaled.
                factor=14.8*math.sqrt(7/max(4,u+v))
                curve.append(((a,factor/u),(k,-factor/u-factor/v),(b,factor/v)))
    slope=[]
    for i,j in sorted(edges):
        d=np.linalg.norm(xy[i]-xy[j])
        slope.append(((i,1/d),(j,-1/d)))
    n=len(xy)
    gradient=sparse_rows(slope,n)
    curve=sparse_rows(curve,n)
    base=curve.T@curve
    missing=~np.isfinite(observed)
    weight[missing]=0
    raw=np.nan_to_num(observed)
    # New Lynn's central trench includes the island platform, overhead
    # ties, street bridges and two station buildings. Interpolate through
    # the upper returns from the two intact track approaches.
    c,s=math.cos(.36098),math.sin(.36098)
    x,z=(xy-[-5794.35,5666.75]).T
    u,v=x*c-z*s,-x*s-z*c
    gap=(u>=-294)&(u<=69)&(v>-20)&(v<-1)
    raw[gap]=np.interp(u[gap],[-294,-258,-240,-218,-132,0,57,69],
        [9.965,9.295,9.031,8.899,8.538,8.012,7.802,7.777])
    weight[gap]=3
    # Maungawhau. The East Link Down Main leaves a cut, crosses
    # beneath the neighbouring pair and reappears at the tunnel lip.
    # The surface at the overpass is the other tracks, nine metres up.
    for uid,ids,mask in routes:
        if uid in (1409449698,1033131374):
            raw[ids]=58.17+.0247*(xy[ids,0]-975)
            weight[ids]=2
    city_rail_link(routes,xy,raw,weight)
    interchanges(routes,xy,raw,weight)
    w=weight.copy()
    stiff=np.full(len(slope),.428)
    for iteration in range(8):
        penalty=gradient.T@gradient.multiply(stiff[:,None])
        system=base+penalty+sparse.diags(w+1e-8)
        level=spsolve(system,w*raw)
        w=weight/np.maximum(1,np.abs(level-raw)/.22)**1.47
        # Suppress one-cell jumps on bridge seats while allowing the
        # real gradient on an inclined industrial siding.
        error=np.abs(gradient@level)
        stiff=np.minimum(150000,stiff*np.clip((error/.036)**2,.72,395))+.178
    # A few long missing spans approach a different source DEM. Use
    # balanced upper and lower slope envelopes over the track graph to
    # bridge those discontinuities without a step at either endpoint.
    a,b=map(np.asarray,zip(*sorted(edges)))
    distances=np.linalg.norm(xy[a]-xy[b],axis=1)*.0392
    def envelope(y):
        base=y.min()-1
        graph=sparse.csr_matrix((np.r_[distances,distances,y-base],
            (np.r_[a,b,np.full(n,n)],np.r_[b,a,np.arange(n)])),shape=(n+1,n+1))
        return dijkstra(graph,indices=n)[:-1]+base
    return .5*(envelope(level)-envelope(-level))

def simplify(xy,h,ids,junctions):
    # Retain curves in plan AND in elevation, especially on approaches.
    # The distance cap bounds culling error when an owner changes LOD.
    keep=[0]
    def split(a,b):
        if a+1>=b:
            keep.append(b)
            return
        p,q=xy[ids[a]],xy[ids[b]]
        r=q-p
        x=xy[ids[a+1:b]]-p
        t=np.clip((x@r)/max(1e-8,r@r),0,1)
        d=x-r*t[:,None]
        y=h[ids[a+1:b]]-(h[ids[a]]+(h[ids[b]]-h[ids[a]])*t)
        error=(d*d).sum(axis=1)/(.042**2)+y*y/(.038**2)
        j=np.argmax(error)
        if r@r>46*46:k=(a+b)//2
        elif error[j]>1:k=a+1+j
        else:
            keep.append(b)
            return
        split(a,k)
        split(k,b)
    # A turnout can start at a mid-way vertex on an otherwise straight
    # mainline. Retain both copies so route searches can enter the switch.
    first=0
    for i in range(1,len(ids)):
        if ids[i] in junctions:
            split(first,i)
            first=i
    return [ids[j] for j in keep]

def station_routes(items,xy):
    # A suspension span and a tie pitch continue beyond bridges, changes
    # of name and tile limits. Match each endpoint to its straightest
    # continuation; a diverging turnout begins its own run.
    ends=defaultdict(list)
    for i,(_,ids,mask,vec) in enumerate(items):
        if mask&DUAL:continue  # preserve the side of the extra tram rail
        group=mask&(WIRE|SERVICE|TRAM)
        ends[ids[0],group].append((i,0,vec[0]))
        ends[ids[-1],group].append((i,1,-vec[-1]))
    links={}
    for edges in ends.values():
        pairs=[(a@b,(i,t),(j,u)) for i,t,a in edges for j,u,b in edges if j>i]
        for d,p,q in sorted(pairs):
            if d>-.972 or p in links or q in links:continue
            links[p]=q
            links[q]=p
    nodes=[(i,t) for i in range(len(items)) for t in range(2)]
    run=set()
    # Open chains first. The others are closed loops.
    for i,t in [p for p in nodes if p not in links]+nodes:
        offset=0
        while i not in run:
            run.add(i)
            uid,ids,mask,vec=items[i]
            if t:ids,vec=ids[::-1],-vec[::-1]
            spacing=31.148 if mask&TRAM else 47.681
            if not offset:offset=spacing*(.39+.19*(uid%47)/46)
            # Station the packed 50 mm coordinates. Runtime interpolation
            # uses these same lengths both sides of a tile boundary.
            points=np.rint(xy[ids]*20)*.05
            length=np.linalg.norm(np.diff(points,axis=0),axis=1)
            chain=np.concatenate([[0],np.cumsum(length)])+offset
            yield uid,ids,mask,vec,chain
            offset=chain[-1]
            if (i,1-t) not in links:break
            i,t=links[i,1-t]

def chunks(routes,xy,h):
    links=defaultdict(list)
    items=[]
    junctions={p for uid,path,mask in routes for p in (path[0],path[-1])}
    for uid,path,mask in routes:
        ids=simplify(xy,h,path,junctions)
        vector=np.diff(xy[ids],axis=0)
        lengths=np.linalg.norm(vector,axis=1)
        tangent=vector/lengths[:,None]
        links[ids[0]].append(tangent[0])
        links[ids[-1]].append(-tangent[-1])
        items.append((uid,ids,mask,tangent))
    out=defaultdict(bytearray)
    def joint(i,d):
        back=min(links[i],key=lambda t:d@t)
        return d-back if back@d<-.95 else d
    for uid,ids,mask,vec,chain in station_routes(items,xy):
        angle=np.empty((len(ids),2))
        angle[0]=joint(ids[0],vec[0])
        angle[-1]=-joint(ids[-1],-vec[-1])
        angle[1:-1]=vec[:-1]+vec[1:]
        az=np.rint(10000*np.arctan2(-angle[:,0],angle[:,1])).astype('i4')
        cells=defaultdict(list)
        for k,(a,b) in enumerate(zip(ids,ids[1:])):
            x,z=xy[a];u,v=xy[b]
            for i in range(math.floor((min(x,u)-12)/SPAN),math.floor((max(x,u)+12)/SPAN)+1):
                for j in range(math.floor((min(z,v)-12)/SPAN),math.floor((max(z,v)+12)/SPAN)+1):
                    entries=cells[i,j]
                    if not entries or entries[-1][1]!=k:entries.append([k,k])
                    entries[-1][1]=k+1
        for key,runs in sorted(cells.items()):
            if not (dest/'sheets'/(tag(key)+'.js')).exists():continue
            for first,last in runs:
                count=last-first+1
                p=ids[first:last+1]
                data=out[tag(key)]
                data+=struct.pack('<IBHI',uid,mask,count,round(chain[first]*1000))
                coords=np.rint((xy[p]-np.array(key)*SPAN)*20)
                values=np.column_stack([coords,np.rint(h[p]*100),az[first:last+1]])
                if np.max(np.abs(values))>=32767:raise ValueError((key,uid))
                data+=values.astype('<i2').tobytes()
    return out

def write(tiles,filename):
    with filename.open('w') as f:
        f.write('// Railway alignments © OpenStreetMap contributors, AT TrainService and LINZ DTM.\n')
        f.write('// Generated by scripts/auckland/rail_profiles.py. Independent 1.2 km tiles.\n')
        f.write('export const tracks={\n')
        for key,section in sorted(tiles.items()):
            f.write("  '"+key+"':'"+base64.b64encode(section).decode()+"',\n")
        f.write('}\n')

def build(root):
    routes,xy,w=network(root)
    obs=heights(xy)
    level=smooth(xy,routes,obs,w)
    tiles=chunks(routes,xy,level)
    write(tiles,OUT)
    print(len(routes),'paths',len(xy),'profile samples',len(tiles),'tiles',OUT.stat().st_size,'bytes')

if __name__=='__main__':
    build(Path(sys.argv[1]))
