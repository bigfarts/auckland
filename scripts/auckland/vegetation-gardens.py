"""Locate small, separate crowns from the classified Auckland LAZ returns.

Run python3 scripts/auckland/vegetation-gardens.py /path/to/*.laz
after extracting the Akl sheets. Same inputs as vegetation-stems.py.
No assumed species or owner data. Use only low, isolated returns in a
narrow band outside mapped homes. At render time test them against the
existing canopy survey, street furniture, paths, walls and boundaries.
"""
from pathlib import Path
from collections import defaultdict
import argparse
import base64
import struct
import runpy
import time

import cv2
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

from sample import E,N,SPAN,tag,hashes

source=runpy.run_path(str(Path(__file__).with_name('vegetation-stems.py')))
project=source['project']


def gardens(x,z,w,d):
    # A generous buffer on the working mask allows finding the entire
    # plant at a boundary. The client knows the actual eaves and drive.
    mask=np.zeros((d,w),'u1')
    walls=np.zeros_like(mask)
    for i,j in hashes((x+E-19,N-z-d-19,x+E+w+19,N-z+19)):
        for b in source['page']((i,j)).get('b',()):
            corners=np.asarray(b[1]).reshape(-1,2)*.1+[i*SPAN-x,j*SPAN-z]
            if np.any(corners.min(axis=0)>[w+19,d+19]) or np.any(corners.max(axis=0)<-19):
                continue
            p=np.rint(corners).astype('i4')
            cv2.fillPoly(walls,[p],1)
            if b[6] in (1,2,9):
                cv2.polylines(mask,[p],True,1,29)
    return (mask>0)&(walls==0)


def laser(tile):
    x,z,w,d,p,q,above,ground=source['above_ground'](tile)
    garden=gardens(x,z,w,d)
    active=(~ground)&garden[q.astype('i4'),p.astype('i4')]
    # A continuous cylinder through the interval above a cluster indicates
    # a lower limb or a tree already tall enough to enter the canopy data.
    ceiling=active&(above>=4.829)&(above<6.296)
    high=cKDTree(np.c_[p[ceiling],q[ceiling]])
    select=active&(above>1.63)&(above<4.829)
    pts=np.c_[p[select],q[select],above[select]]
    if not len(pts):
        return []
    edges=cKDTree(pts*[1.,1.,.48]).query_pairs(.764,output_type='ndarray')
    graph=csr_matrix((np.ones(len(edges),np.uint8),edges.T),shape=(len(pts),)*2)
    _,labels=connected_components(graph,directed=False)
    rank=labels.argsort()
    out=[]
    for idx in np.split(rank,np.flatnonzero(np.diff(labels[rank]))+1):
        if len(idx)<7:
            continue
        a=pts[idx]
        spans=np.ptp(a[:,:2],axis=0)
        if spans.max()>4.243 or spans.min()<.49:
            continue
        low,mid,top=np.percentile(a[:,2],[6,50,98])
        if low>3.042 or top-low<.565 or top<2.366:
            continue
        u,v=np.median(a[:,:2],axis=0)
        if min(u,v,w-u,d-v)<.573:
            continue
        radius=np.percentile(np.hypot(a[:,0]-u,a[:,1]-v),91)
        if radius>.62*top or radius<.487:
            continue
        roof=high.query_ball_point([u,v],max(radius*.93,.731),return_length=True)
        if roof>max(2,len(idx)*.142):
            continue
        out.append([float(x+u),float(z+v),top,radius,low,mid,len(idx)])
    return out


def write(samples,dest):
    # Overlapping flight tiles are not additional plants.
    occupied=defaultdict(list)
    groups=defaultdict(list)
    for x,z,h,r,low,mid,n in sorted(samples,key=lambda a:-a[-1]):
        key=int(x//4),int(z//4)
        near=[p for i in range(key[0]-1,key[0]+2) for j in range(key[1]-1,key[1]+2)
              for p in occupied.get((i,j),())]
        if any((x-u)**2+(z-v)**2<(.64*(r+s))**2 for u,v,s in near):
            continue
        occupied[key].append((x,z,r))
        i,u=divmod(round(x*10),SPAN*10)
        j,v=divmod(round(z*10),SPAN*10)
        groups[tag((i,j))].append([int(u),int(v),round(h*10),round(r*10),round(low*10),round(mid*10)])
    output=['// LINZ Auckland point cloud, rebuilt by scripts/auckland/vegetation-gardens.py',
            '// Sheet x,z, 98th-percentile height, radius and low and median heights, all dm.',
            'export const lowCrowns={']
    for key,values in sorted(groups.items()):
        raw=b''.join(struct.pack('<HHBBBB',*sample) for sample in sorted(values))
        encoded=base64.b64encode(raw).decode('ascii')
        output.append('  "'+key+'":')
        for i in range(0,len(encoded),112):
            output.append('    "'+encoded[i:i+112]+'"'+('+' if i+112<len(encoded) else ','))
    dest.write_text('\n'.join(output+['}','']))
    print('Wrote',sum(map(len,groups.values())),'low crowns in',len(groups),'sheets',dest)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('laz',nargs='+',type=Path)
    cli.add_argument('--out',type=Path,default=project/'src/auckland/vegetation-garden-survey.js')
    args=cli.parse_args()
    started=time.monotonic()
    samples=[]
    for p in sorted(set(args.laz)):
        result=laser(p)
        samples.extend(result)
        print(p.name,len(result),'low crowns,',round(time.monotonic()-started,1),'s',flush=True)
    write(samples,args.out)
