"""Repeatable check on dense returns in a tile excluded from fitting.
Usage from the survey root with a diagnostics JSON from the packer.
"""
import argparse,json
from pathlib import Path
import laspy,numpy as np
from scipy.spatial import cKDTree
import shapely as sh

def fit(r,xz,pitch,wall):
    # Match the decimetre unit conversion of architecture-ridges.js.
    poly=np.asarray(r[1]).reshape(-1,2)*.1
    h=wall*.1
    if not pitch:
        distances=xz@np.asarray(r[11])[:,:2].T+np.asarray(r[11])[:,2]
        return r[12]+np.min(distances,axis=1).clip(0,1)*np.clip(r[4]*.1-r[12],.24,6.85)
    theta=np.deg2rad(pitch[0]*.25)
    a=np.cos(theta);b=np.sin(theta)
    u,v=((xz-np.min(poly,axis=0))@np.array([[a,-b],[b,a]])).T
    drop=max(0,min(h-2.38*r[6]-.186,np.clip(.178+(h-2.78*r[6])*.24,.15,.416)))
    y=np.full(u.shape,-drop)
    for s,k,left,right,c in np.asarray(pitch[1:]).reshape(-1,5):
        x,z=(u,v) if s>=0 else (v,u)
        d=np.maximum.reduce([np.abs(z-c*.1),left*.1-x,x-right*.1])
        y=np.maximum(y,k*.1-d*abs(s)*.01)
    return h+y

def audit(path,rows,sites):
    a=laspy.read(path)
    keep=(a.classification==6)&(a.number_of_returns==1)
    xyz=np.column_stack((np.asarray(a.x)[keep]-1756000,5919600-np.asarray(a.y)[keep],np.asarray(a.z)[keep]))
    tree=cKDTree(xyz[:,:2])
    results=[]
    for line in rows.open():
        name,records=json.loads(line)
        ids={q['id']:q for q in sites if q['key']==name and not q['cloud']}
        if not ids:continue
        offset=np.asarray([int(k)*1200 for k in name.split('_')])
        for r in records:
            if r[0] not in ids:continue
            q=ids[r[0]]
            poly=sh.Polygon(np.asarray(r[1]).reshape(-1,2)*.1)
            x,z=poly.centroid.coords[0]
            chosen=tree.query_ball_point(offset+[x,z],60)
            if len(chosen)<140:continue
            points=xyz[chosen]
            xz=points[:,:2]-offset
            valid=sh.contains_xy(poly.buffer(-.49),*xz.T)
            if valid.sum()<140:continue
            xz=xz[valid]
            y=points[valid,2]-r[2]*.1
            old=np.abs(y-fit(r,xz,r[8],r[3]))
            new=np.abs(y-fit(r,xz,q['pitch'],q['wall']))
            print(q['id'],len(y),float(old.mean()),float(new.mean()))
            results.append((len(y),old.sum(),new.sum()))
    if not results:
        raise ValueError("No eligible DSM fits under the check tile")
    n,b,c=np.sum(results,axis=0)
    print(len(results),int(n),round(b/n,4),round(c/n,4))
    assert c<b,"The corrected surfaces disagree more with the LAS check"

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('rows',type=Path)
    p.add_argument('sites',type=Path)
    p.add_argument('cloud',type=Path)
    args=p.parse_args()
    audit(args.cloud,args.rows,json.loads(args.sites.read_text()))
