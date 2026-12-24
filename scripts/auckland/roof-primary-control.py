"""Audit proposed DSM registrations against dense building returns.

A control tile is never used for fitting. All overlapping candidates are
checked, without using the reserved one-metre bins or their error scores.
"""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from scipy.spatial import cKDTree


def elevation(record,xy,pitch,wall):
    # Mirror architecture-ridges.js, including the bounded eave drop.
    if not pitch:
        planes=np.asarray(record[11])
        h=np.min(xy@planes[:,:2].T+planes[:,2],axis=1)
        low=record[12]
        return low+np.clip(record[4]*.1-low,.24,6.85)*h.clip(0.,1.)
    base=wall*.1
    n=record[6]
    drop=np.clip(base-2.38*n-.186,0.,np.clip(.178+(base-2.78*n)*.24,.15,.416))
    origin=np.asarray(record[1]).reshape(-1,2).min(axis=0)*.1
    angle=pitch[0]*np.pi/720
    c,s=np.cos(angle),np.sin(angle)
    u,v=((xy-origin)@np.array([[c,-s],[s,c]])).T
    height=np.full(len(xy),base-drop)
    for slope,peak,start,end,cross in np.asarray(pitch[1:]).reshape(-1,5):
        a,b=(v,u) if slope<0 else (u,v)
        depth=np.maximum.reduce([start*.1-a,a-end*.1,np.abs(b-cross*.1)])
        height=np.maximum(height,base+peak*.1-np.abs(slope)*.01*depth)
    return height


def compare(record,candidate,points,refine=False):
    if (record[0]!=candidate[0] or record[1]!=candidate[9] or
            record[2:9]!=candidate[2:9] or record[10]!=candidate[1]):
        raise ValueError('Candidate does not match its original building survey')
    if candidate[-1]:
        return
    xy=points[:,:2]
    ring=sh.Polygon(np.asarray(record[1]).reshape(-1,2)*.1)
    core=ring.buffer(-.49)
    keep=sh.contains_xy(core,*xy.T)
    # Exclude all points in the original evaluation bins, even when
    # several pulses were combined to produce the DSM elevation.
    keep&=(np.floor(xy[:,0])+3*np.floor(xy[:,1]))%5!=4
    if keep.sum()<140:
        return
    xy=xy[keep]
    y=points[keep,2]-record[2]*.1
    profile=candidate[10]
    old=np.abs(y-elevation(record,xy,record[8],record[3]))
    new=np.abs(y-elevation(record,xy,profile[2:],profile[0]))
    # A dense strip from one swath must not decide the whole footprint.
    # Give each occupied half-metre square equal weight as a second check.
    _,bins=np.unique(np.floor(xy*2),axis=0,return_inverse=True)
    count=np.bincount(bins)
    if len(count)<max(60,core.area*1.5):
        return
    difference=new-old
    area=np.bincount(bins,difference)/count
    worse=difference.mean()>.04 and area.mean()>.04 and (area>0).mean()>.55
    # A local endpoint change may affect only a few square metres.
    # Require both return-weighted and area-weighted improvement in this
    # pass even when the whole-roof difference is just a few centimetres.
    if refine:
        worse=difference.mean()>=0 or area.mean()>=0
    return bool(worse),len(y),float(old.mean()),float(new.mean()),float(area.mean())


def examine(path,sites,refine=False):
    data=laspy.read(path)
    keep=(data.classification==6)&(data.number_of_returns==1)
    points=np.column_stack((np.asarray(data.x)[keep]-1756000,5919600-np.asarray(data.y)[keep],
                            np.asarray(data.z)[keep]))
    tree=cKDTree(points[:,:2])
    low,high=points[:,:2].min(axis=0),points[:,:2].max(axis=0)
    for key,record,candidate in sites:
        origin=np.asarray([int(a)*1200 for a in key.split('_')])
        outline=np.asarray(record[1]).reshape(-1,2)*.1+origin
        a,b=outline.min(axis=0),outline.max(axis=0)
        if (a<low).any() or (b>high).any():
            continue
        chosen=tree.query_ball_point(.5*(a+b),.51*np.linalg.norm(b-a))
        sample=points[chosen]
        sample[:,:2]-=origin
        check=compare(record,candidate,sample,refine)
        if check:
            yield candidate[0],check


def main():
    p=ArgumentParser()
    p.add_argument('rows',type=Path)
    p.add_argument('proposals',type=Path)
    p.add_argument('tiles',nargs='+',type=Path)
    p.add_argument('--refine',action='store_true',help='Require improvement for smaller local changes')
    p.add_argument('--output',required=True,type=Path)
    args=p.parse_args()
    pages={k:{q[0]:q for q in rows} for k,rows in map(json.loads,args.proposals.open())}
    sites=[]
    for key,rows in map(json.loads,args.rows.open()):
        table=pages.get(key,{})
        sites.extend((key,r,table[r[0]]) for r in rows if r[0] in table)
    if len(sites)!=sum(map(len,pages.values())):
        raise ValueError('Missing site in the input inventory')
    rejected=set()
    for path in sorted(args.tiles):
        for fid,(worse,n,old,new,delta) in examine(path,sites,args.refine):
            print(path.name,fid,n,round(old,4),round(new,4),round(delta,4),
                  'retain original' if worse else 'supported',flush=True)
            if worse:
                rejected.add(fid)
    with args.output.open('w') as out:
        for key,records in pages.items():
            accepted=[q for k,q in records.items() if k not in rejected]
            if accepted:
                out.write(json.dumps([key,accepted],separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
