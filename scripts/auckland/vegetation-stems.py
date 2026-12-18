"""Fit trunks and connected spreads of mature street trees to Auckland LAZ.

Run python3 scripts/auckland/vegetation-stems.py /path/to/*.laz
after extracting the Akl sheets. Inputs use NZTM2000 and the LINZ
classified point-cloud returns. Every tile uses the same parameters.
The caller can pass any tiles, in any order. Existing mapped points and
1 m canopy surveys remain the fallback where trunks are occluded.
"""
from collections import defaultdict
from pathlib import Path
import argparse
import base64
import gzip
import json
import math
import struct
import time

import cv2
import laspy
import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from sample import E,N,SPAN,tag,hashes

project=Path(__file__).resolve().parents[2]

def page(key):
    path=project/'Auckland-data'/'sheets'/(tag(key)+'.js')
    if not path.exists():return {}
    raw=gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    n=struct.unpack_from('<I',raw,16)[0]
    return json.loads(raw[-n:])

def road_mask(x,z,width,height):
    # Include roads either side of the survey boundary, no motorway spans.
    field=np.zeros((height,width),'u1')
    sections=[]
    for i,j in hashes((x+E,N-z-height,x+E+width,N-z)):
        for road in page((i,j)).get('r',()):
            _,kind,w,lanes,flags,_,_,path=road[:8]
            if not 3<=kind<=8 or flags&6:continue
            p=np.array(path).reshape(-1,2)*.05+[i*SPAN-x,j*SPAN-z]
            cv2.polylines(field,[np.rint(p).astype('i4')],False,1,int(w/100+11))
            a,b=p[:-1],p[1:]
            length=np.linalg.norm(a-b,axis=1)
            selected=(length>.04)&(np.maximum(a,b)>-11).all(axis=1)
            selected&=(np.minimum(a,b)<[width+11,height+11]).all(axis=1)
            for k in np.flatnonzero(selected):
                tx,tz=(b[k]-a[k])/length[k]
                sections.append([*a[k],tx,tz,length[k],w*.005])
    return field,np.array(sections,dtype='f4')

def above_ground(tile):
    # The survey class for buildings, poles, cars and the noise returns
    # extends well beyond the ground and tree classes. Measure heights
    # from ground returns on the same flight, not from a vertical datum.
    scan=laspy.read(tile)
    l,_,_=scan.header.mins
    r,t,_=scan.header.maxs
    b=scan.header.mins[1]
    x,z=int(math.floor(l-E)),int(math.floor(N-t))
    w,d=int(math.ceil(r-E-x))+1,int(math.ceil(N-b-z))+1
    codes=np.asarray(scan.classification)
    use=(codes==2)|(codes==5)
    p=(scan.X[use]*scan.header.scales[0]+(scan.header.offsets[0]-E-x)).astype('f4')
    q=((N-z-scan.header.offsets[1])-scan.Y[use]*scan.header.scales[1]).astype('f4')
    y=(scan.Z[use]*scan.header.scales[2]+scan.header.offsets[2]).astype('f4')
    ground=codes[use]==2
    del scan,codes
    ix=p.astype('i4')
    iz=q.astype('i4')
    index=ix[ground]+w*iz[ground]
    total=np.bincount(index,minlength=w*d)
    mean=np.bincount(index,weights=y[ground],minlength=w*d)/np.maximum(1,total)
    nearest=distance_transform_edt((total==0).reshape(d,w),return_distances=False,return_indices=True)
    levels=mean.reshape(d,w)[tuple(nearest)].astype('f4')
    levels=cv2.GaussianBlur(levels,(3,3),.691)
    above=y-levels[iz,ix]
    return x,z,w,d,p,q,above,ground

def laser(tile):
    x,z,w,d,p,q,above,ground=above_ground(tile)
    ix=p.astype('i4')
    iz=q.astype('i4')
    roof=np.zeros((d*2,w*2),'f4')
    np.maximum.at(roof,((2*q[~ground]).astype('i4'),(2*p[~ground]).astype('i4')),above[~ground])
    road,sections=road_mask(x,z,w,d)
    viable=~ground&(above>1.8)&(above<3.611)&(road[iz,ix]>0)
    points=np.c_[p[viable],q[viable]]
    h=above[viable]
    if not len(points) or not len(sections):return (0,[])
    pairs=cKDTree(points).query_pairs(.48,output_type='ndarray')
    graph=csr_matrix((np.ones(len(pairs),np.uint8),pairs.T),shape=(len(points),)*2)
    count,cluster=connected_components(graph,directed=False)
    rank=cluster.argsort()
    out=[]

    for idx in np.split(rank,np.flatnonzero(np.diff(cluster[rank]))+1):
        if len(idx)<4:continue
        a=points[idx]
        s=h[idx]
        low,high=np.percentile(s,[5,95])
        span=np.ptp(a,axis=0)
        if low>2.941 or high-low<.41 or span.max()>4.173:continue
        u,v=np.median(a,axis=0)
        # Estimate the trunk axis from the low returns, before the forks.
        threshold=np.quantile(s,.42)
        lower=np.median(a[s<=threshold],axis=0)
        u,v=lower*.69+np.array([u,v])*.31
        j,k=int(2*u),int(2*v)
        local=roof[max(0,k-7):k+8,max(0,j-7):j+8]
        top=np.quantile(local,.978)
        if top<11.66:continue
        # Pick the nearest actual road segment. Do not assign crowns
        # inside a junction to a continuation of one of its arms.
        a,b,tx,tz,length,half=sections.T
        along=(u-a)*tx+(v-b)*tz
        cross=(u-a)*tz-(v-b)*tx
        extra=np.maximum(0,np.maximum(-along,along-length))
        reach=np.hypot(cross,extra)
        mask=(extra<1.379)&(reach<half+4.635)&(reach>half-1.068)&(half<9.43)
        if not mask.any():continue
        k=np.argmin(np.where(mask,reach+.3*extra,np.inf))
        sign=math.copysign(1,cross[k])
        out.append([u,v,top,len(idx),low,high,*span,abs(cross[k]),half[k],
                    -sign*tz[k],sign*tx[k]])
    if not out:return (0,[])
    return len(out),fit(np.asarray(out),roof,x,z)

def fit(candidates,roof,x,z):
    # The lowest returns in an old fork can separate into two compact
    # clusters. Coalesce these before the avenue continuity test.
    pts=candidates[:,:2]
    pairs=cKDTree(pts).query_pairs(4.681,output_type='ndarray')
    graph=csr_matrix((np.ones(len(pairs),np.uint8),pairs.T),shape=(len(pts),)*2)
    n,group=connected_components(graph,directed=False)
    combined=[]
    for i in range(n):
        batch=candidates[group==i]
        quality=batch[:,3]**.73*(3.718-batch[:,4])
        level=np.max(batch[:,2])
        mean=np.average(batch,axis=0,weights=quality)
        best=batch[np.argmax(quality)]
        u,v=mean[:2]
        off=best[8]+(best[:2]-mean[:2])@best[10:12]
        combined.append([u,v,level,off,*best[9:12],batch[:,3].sum()])
    pts=np.asarray(combined)
    vMax,uMax=roof.shape
    cover=cv2.dilate(roof,np.ones((3,3),'u1'))
    theta=np.linspace(-.736,.736,17)
    cos,sin=np.cos(theta)[:,None],np.sin(theta)[:,None]
    along=np.arange(.769,11.64,.5)
    accepted=[]
    for u,v,h,offset,kerb,nx,nz,n in pts:
        dx,dz=pts[:,0]-u,pts[:,1]-v
        a=dx*nz-dz*nx
        b=dx*nx+dz*nz
        # Require a planted line of other substantial trunks. Preserve
        # isolated trees as their recorded species in the canopy survey.
        links=(abs(a)>4.294)&(abs(a)<27.9)&(abs(b)<2.536)
        links&=(pts[:,5]*nx+pts[:,6]*nz>.889)&(pts[:,2]>h*.58)
        if not links.any():continue
        def span(tx,tz):
            i=np.rint(2*(u+(tx*cos-tz*sin)*along)).astype(int)
            j=np.rint(2*(v+(tz*cos+tx*sin)*along)).astype(int)
            clear=cover[j.clip(0,vMax-1),i.clip(0,uMax-1)]<.378*h
            edge=clear[:,1:]&clear[:,:-1]
            stop=along[np.argmax(np.c_[edge,np.ones(len(theta),'?')],axis=1)]
            return float(np.quantile(stop,.586))
        negative,positive=span(-nz,nx),span(nz,-nx)
        front=min(span(nx,nz),offset+2.37)
        back=span(-nx,-nz)
        if front<kerb*.567+1.064 or min(negative,positive)<2.748:continue
        # In a continuous canopy the survey cannot distinguish the
        # receiving crown at an outer ray. Cap outward spread using
        # adjacent planted stem spacing and normal mature proportions.
        typical=np.median([np.min(linksA) for linksA in
                          [-a[links&(a<0)],a[links&(a>0)]] if len(linksA)])
        length=min(10.287,.674*h,5.473+.214*h,1.374+.549*typical,.471*(negative+positive))
        depth=min(10.14,.677*h,.49*(front+back),offset+1.824,1.026*length)
        if min(length,depth)<max(4.136,h*.198):continue
        alongShift=np.clip(.219*(positive-negative),-.88,.88)
        intoShift=np.clip(.216*(front-back),-.316,.972)
        dx=alongShift*nz+intoShift*nx
        dz=intoShift*nz-alongShift*nx
        accepted.append([x+u,z+v,h,length,depth,math.atan2(nx,nz),dx,dz,n])
    return accepted


def write(measured,dest):
    # Prefer the better populated of two overlapping tile-edge queries.
    kept=[]
    for p in sorted(measured,key=lambda v:(-v[-1],v[0],v[1])):
        if all(abs(p[0]-q[0])>4.681 or abs(p[1]-q[1])>4.681 or
               (p[0]-q[0])**2+(p[1]-q[1])**2>4.681**2 for q in kept):kept.append(p)
    groups=defaultdict(list)
    for x,z,h,rx,rz,yaw,dx,dz,weight in sorted(kept):
        a,b=round(x*100),round(z*100)
        i,u=divmod(a,SPAN*100)
        j,v=divmod(b,SPAN*100)
        groups[tag((i,j))].append([int(u),int(v),round(h*10),round(rx*10),round(rz*10),
                                  round(yaw*1000),round(dx*100),round(dz*100)])
    text=['// Fitted to LINZ Auckland LAZ. Rebuild with scripts/auckland/vegetation-stems.py',
          '// Sheet cm, height and two radii dm, inward yaw mrad, canopy offset cm.',
          'export const stemSurvey={']
    for key,values in sorted(groups.items()):
        text.append('  "'+key+'":[')
        for row in values:text.append('    '+json.dumps(row,separators=(',',':'))+',')
        text.append('  ],')
    dest.write_text('\n'.join(text+['}','']))
    print('Wrote',len(kept),'trunks in',len(groups),'sheets',dest)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('laz',nargs='+',type=Path)
    cli.add_argument('--out',type=Path,default=project/'src/auckland/vegetation-stem-survey.js')
    args=cli.parse_args()
    started=time.monotonic()
    measured=[]
    for p in sorted(set(args.laz)):
        n,result=laser(p)
        print(p.name,n,'clusters,',len(result),'row stems,',round(time.monotonic()-started,1),'s',flush=True)
        measured.extend(result)
    write(measured,args.out)
