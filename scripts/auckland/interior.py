"""Split OSM ways when a ramp connects to an interior way node.

Retain the original acquisition station indices through the line survey.
Resample only the affected sections, inserting the exact junction position
and original way-node identifier before spatial alignment of the lanes.
"""
from carriageway import network,E,N,CubicHermiteSpline,pack
import numpy as np, json
def split(root,traces):
    ends={}
    routes=json.loads((root/'exits.json').read_bytes())[0]
    for r in traces:
        row=routes.get(str(r['id']))
        if row is None:continue
        pair=row[:2]
        if r['f']&8192:pair.reverse()
        for code,pos in zip(pair,r['xy'][[0,-1]]):ends[tuple(np.rint(pos*20).astype(int))]=code
    seam={}
    raw={m:p for m,p,_ in network(root)}
    result=[]
    for r in traces:
        id=r['id']
        coords=np.array(raw[id],dtype='f8')-[E,N]
        coords[:,1]*=-1.
        if r['f']&8192:coords=coords[::-1].copy()
        keep=np.r_[True,np.linalg.norm(np.diff(coords,axis=0),axis=1)>.011]
        coords=coords[keep]
        nodes=np.rint(coords*20).astype(int)
        corner=[i for i,x in enumerate(nodes) if 0<i<len(coords)-1 and tuple(x) in ends]
        if not corner or str(id) not in routes:
            result.append(r);continue
        length=np.linalg.norm(np.diff(coords,axis=0),axis=1)
        u=np.r_[0,np.cumsum(length)]
        assert abs(u[-1]-r['s'][-1])<.02
        dirs=np.diff(coords,axis=0)/length[:,None]
        slopes=np.vstack([dirs[:1],(dirs[1:]+dirs[:-1])*.5,dirs[-1:]])
        curve=CubicHermiteSpline(u,coords,slopes)
        cuts=[0]+corner+[len(coords)-1]
        for m,(a,b) in enumerate(zip(cuts,cuts[1:])):
            item=dict(r)
            item['id']=fid=id if m==0 else -id*100-m
            samples=np.linspace(u[a],u[b],max(2,1+int(np.ceil((u[b]-u[a])/3.125))))
            for name in ['offset','width','confidence','y','dem','bank']:
                item[name]=np.interp(samples,r['s'],r[name])
            item['s']=samples-u[a]
            item['xy']=curve(samples)
            tan=curve(samples,1)
            tan/=np.maximum(.01,np.linalg.norm(tan,axis=1)[:,None])
            item['side']=tan[:,::-1]*[1,-1]
            seam[fid]=[id,ends[tuple(nodes[a])],ends[tuple(nodes[b])]]
            result.append(item)
    (root/'splits.json').write_bytes(pack(seam))
    print('Inserted internal junctions',len(result)-len(traces),flush=True)
    return result
