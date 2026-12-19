"""Fit nearby plane-tree branches to 2024 LINZ Auckland classified laser returns.

From the application root use a scratch directory and the same Auckland
NZTM point clouds as vegetation-stems.py. The distributed fit uses the
tiles in frontage_laser.tiles. Fixture data stays outside the viewer.

node scripts/auckland/vegetation-boughs.mjs WORK
python3 scripts/auckland/vegetation-boughs.py WORK src/auckland/vegetation-stem-survey.js PATH/*.laz
node test/vegetation-boughs.mjs

Match the six existing branch patterns, subject to carriageway clearance.
Rotate inside the measured crown ellipse, retaining trunk position and lean.
The fit scores distances in normalised tree coordinates, not world metres.
"""
from pathlib import Path
import json
import numpy as np
import laspy
from scipy.spatial import cKDTree

def read_scans(files,rows):
    # Take only the part of a scan that belongs to a measured street grove.
    # Use the same centre-height convention as the walking mesh. LAZ heights
    # are absolute NZVD, and no flat-ground assumption is needed on a slope.
    by_tree=[[] for _ in rows]
    centres=np.array([[r["x"],r["z"]] for r in rows])
    seen=set()
    for f in sorted(set(files)):
        with laspy.open(f) as reader:
            head=reader.header
            off=head.offsets-[1756000,5919600,0]
            l,b,_=head.mins
            r,t,_=head.maxs
            key=tuple(head.mins)+tuple(head.maxs)+(head.point_count,)
            if key in seen:continue
            seen.add(key)
            keep=((centres[:,0]>=l-1756000-12)&(centres[:,0]<=r-1756000+12)&
                (centres[:,1]>=5919600-t-12)&(centres[:,1]<=5919600-b+12))
            if not keep.any(): continue
            points=reader.read()
            veg=np.asarray(points.classification)==5
            x=points.X[veg]*head.scales[0]+off[0]
            y=points.Z[veg]*head.scales[2]+off[2]
            z=-(points.Y[veg]*head.scales[1]+off[1])
            lines=np.asarray(points.point_source_id)[veg]
            near=cKDTree(np.c_[x,z])
            for idx in np.nonzero(keep)[0]:
                group=near.query_ball_point(centres[idx],11.5)
                if len(group):by_tree[idx].append(np.c_[x[group],y[group],z[group],lines[group]])
            del points,x,y,z,lines,near
    # Divide overlaps at the nearest observed trunk to avoid repeatedly
    # fitting a neighbouring tree or a pole visible through the leaves.
    sites=cKDTree(centres)
    for idx,parts in enumerate(by_tree):
        if not parts:
            yield np.empty((0,4))
            continue
        row=rows[idx]
        p=np.concatenate(parts)
        dist,which=sites.query(p[:,[0,2]],k=2)
        p[:,:3]-=np.array(row["base"])+[0,.055,0]
        threshold=p[:,1]
        mask=(which[:,0]==idx)&(dist[:,0]<.86*dist[:,1])&(threshold>=1.2)&(threshold<row["h"]*1.05)
        mask&=dist[:,0]<=min(row["h"]*.56,max(row["rx"],row["rz"])*1.04)
        yield p[mask]

# Every option reuses a complete tree mesh, including its three levels
# of detail and root shell. No splits, per-tree mesh or uncapped limbs.
DEGREES=np.array([0]+[sign*k for k in range(6,67,6)for sign in (-1,1)])
angles=np.deg2rad(DEGREES)
c,s=np.cos(angles),np.sin(angles)
ROT=np.repeat(np.eye(3)[None,:,:],len(angles),axis=0)
ROT[:,0,0]=ROT[:,2,2]=c
ROT[:,2,0]=s
ROT[:,0,2]=-s

def lattice(points,step):
    if not len(points):return points
    _,idx=np.unique(np.rint(points/step).astype('i4'),axis=0,return_index=True)
    return points[idx]

def prepare(root):
    # A KD tree in normalised coordinates keeps the comparison in the same
    # units as the six templates. Retain the actual vertices for clearance.
    result=[]
    for k in range(6):
        p=np.fromfile(root/f's{k}.bin','f4').reshape(-1,3)
        q=np.fromfile(root/f'low{k}.bin','f4').reshape(-1,3)
        result.append((cKDTree(lattice(p,.069)),q))
    return result

def matrix(r):
    return np.array(r['m']).reshape(3,4)[:,:3]

def free_form(m,curb,low):
    nx,nz,gap=curb
    # Test the actual wood and leaves of every streamed model against
    # the road plane, including leaned and laterally displaced stems.
    def extent(h):
        v=low[low[:,1]*m[1,1]<h]
        if not len(v):return -np.ones(len(angles))*10
        return np.max(v@(ROT@(m@np.array([nx,0,nz]))).T,axis=0)-gap
    return np.maximum(extent(2.291),extent(4.198)-1.92)

def observe(m,scan):
    # Prevent a tightly sampled leaf cluster from outvoting the entire
    # branching structure. Restrict each tier to the same number of hits.
    p=scan[:,:3]@np.linalg.inv(m)
    radius=np.hypot(p[:,0],p[:,2])
    p=p[(radius>.255)&(radius<4.5)&(p[:,1]>.95)&(p[:,1]<10.5)]
    parts=[]
    for a,b,w in [(0,3.74,.49),(3.74,6.49,.34),(6.49,10.5,.17)]:
        q=lattice(p[(p[:,1]>=a)&(p[:,1]<b)],.21)
        if len(q)>210:q=q[np.linspace(0,len(q)-1,210,dtype=int)]
        if len(q):parts.append((q,w/max(len(q),28)))
    if not parts:return None
    v=np.vstack([q for q,w in parts])
    if len(v)<64 or (v[:,1]<6.49).sum()<23:return None
    weights=np.concatenate([np.full(len(q),w) for q,w in parts])
    return (v@ROT.transpose(0,2,1)).reshape(-1,3),weights/weights.sum()

def scores(models,obs):
    views,w=obs
    result=[]
    for tree,low in models:
        distances=tree.query(views,distance_upper_bound=1.)[0].reshape(-1,len(w))
        result.append(np.minimum(1.,distances)@w)
    return np.array(result)

def split(cloud):
    # Reserve entire 50 cm cubes before fitting. A second flight line,
    # where present, is an independent check from a different bearing.
    voxel=np.floor(cloud[:,:3]*2).astype('i8')
    holdout=np.sum(voxel*[73856093,19349663,83492791],axis=1)%5==0
    lines,counts=np.unique(cloud[:,3],return_counts=True)
    if not len(lines):return
    if len(lines)>1:
        learn=(cloud[:,3]==lines[np.argmax(counts)])
    else:
        # One pass only. Avoid treating echoes of the same pulse as two scans.
        learn=np.sum(voxel*[421,173,397],axis=1)%2==0
    return [cloud[mask] for mask in [learn & ~holdout,~learn & ~holdout,holdout]]

def selected(models,row,cloud):
    m=matrix(row)
    parts=split(cloud)
    if not parts:return
    a,b,check=[observe(m,p) for p in parts]
    if not a or not b:return
    error=scores(models,a)
    other=scores(models,b)
    bounds=np.array([free_form(m,row['curb'],low) for tree,low in models])
    prior=row['id'],0
    # A small preference for the original template and facing keeps
    # an inconclusive scan from rearranging an otherwise stable tree.
    saved=np.minimum(error[prior]-error,other[prior]-other)
    cost=.5*(error+other)+.00012*np.abs(DEGREES)+.004*(np.arange(6)[:,None]!=row['id'])
    cost[(bounds>-.006)|(saved<.002)]=np.inf
    k,j=np.unravel_index(np.argmin(cost),cost.shape)
    if not np.isfinite(cost[k,j]) or cost[k,j]>=.5*(error[prior]+other[prior])-.004:return
    held=scores(models,check) if check else np.zeros_like(error)
    return int(k),int(DEGREES[j]),error[prior],error[k,j],other[prior],other[k,j],bounds[prior],bounds[k,j],held[prior],held[k,j]

def run(root,rows,clouds):
    models=prepare(root)
    out=[]
    for i,r in enumerate(rows):
        a=selected(models,r,clouds[i])
        if a is not None:out.append([i,*a])
    return out

def write(source,dest,rows,results):
    by_centre={(round(rows[i]['x']*100),round(rows[i]['z']*100)):[k,degrees]
               for i,k,degrees,*_ in results}
    output=['// Fitted to LINZ Auckland LAZ. Rebuild with scripts/auckland/vegetation-stems.py',
            '// then vegetation-boughs.mjs and vegetation-boughs.py. Sheet cm, height and two',
            '// radii dm, inward yaw mrad, canopy offset cm, optional branch form and turn in degrees.',
            'export const stemSurvey={']
    for key,records in sorted(source.items()):
        i,j=map(int,key.split('_'))
        output.append('  "'+key+'":[')
        for r in records:
            centre=(120000*i+r[0],120000*j+r[1])
            extra=by_centre.pop(centre,[])
            output.append('    '+json.dumps(r[:8]+extra,separators=(',',':'))+',')
        output.append('  ],')
    if by_centre:raise ValueError('Survey changed since export')
    dest.write_text('\n'.join(output+['}','']))

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path,help='working directory from vegetation-boughs.mjs')
    parser.add_argument('dest',type=Path,help='output vegetation-stem-survey.js')
    parser.add_argument('laz',nargs='+',type=Path,help='LINZ NZTM .laz files for these stems')
    args=parser.parse_args()
    rows=json.loads((args.root/'stands.json').read_text())
    source=json.loads((args.root/'stems.json').read_text())
    clouds=list(read_scans(args.laz,rows))
    results=run(args.root,rows,clouds)
    write(source,args.dest,rows,results)
    held=np.array([r[-2:] for r in results if r[-2]!=0])
    print('Registered',len(results),'of',len(rows),'available avenue crowns')
    if len(held):
        print(len(held),'with independent half-metre cells,',
              int((held[:,1]<held[:,0]).sum()),'improved.')
        print('Mean capped normalised nearest-surface distances:',held.mean(axis=0))
