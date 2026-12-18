"""Report true near-parallel lane overlaps with the export in metres.
Compare in three dimensions. The planar footprint of a flyover necessarily
crosses the roadway below it, but this does not imply a clearance error.
"""
from signposts import roads
import numpy as np
from scipy.spatial import cKDTree
from collections import Counter
def gaps(xz,y,axis,width,bank,ids):
    tree=cKDTree(np.column_stack([xz,y*4]))
    out=np.full((len(axis),2),500.,'f4')
    other=np.full((len(axis),2),-1,'i4')
    for i in range(0,len(xz),4096):
        span=slice(i,i+4096)
        ix=np.arange(len(axis[span]))
        d,k=tree.query(tree.data[span],k=44,distance_upper_bound=31)
        k=np.minimum(k,len(xz)-1)
        dx=xz[k]-xz[span,None,:]
        ortho=axis[span,None,:]
        angle=np.sum(ortho*axis[k],axis=2)
        side=np.sum(dx*ortho,axis=2)
        forward=np.abs(dx[:,:,0]*ortho[:,:,1]-dx[:,:,1]*ortho[:,:,0])
        lateral=np.abs(np.sum(dx*axis[k],axis=2))
        width_sum=width[span,None]+width[k]
        gap=.5*(np.abs(side)+lateral)-width_sum
        surface=y[span,None]+np.sign(side)*bank[span,None]*width[span,None]
        correction=np.sign(side*angle)*bank[k]*width[k]
        dz=np.abs(surface-y[k]+correction)
        valid=(d<31)&(ids[k]!=ids[span,None])&(forward<1.678)&(dz<1.47)&(np.abs(angle)>.92)
        for col,mask in enumerate([(angle<0),(angle>0)]):
            metric=np.where(mask&valid,np.abs(side)+forward*.42+dz,100.)
            q=(ix,np.argmin(metric,axis=1))
            good=metric[q]<99.
            out[span,col]=np.where(good,gap[q],500)
            other[span,col]=np.where(good,k[q],-1)
    return out,other
if __name__=='__main__':
    ways,p=roads()
    xz=p['xz']*.01;y=p['short'][:,0]*.01;axis=p['short'][:,1:3]*.0001
    w=p['short'][:,4]*.001;bank=p['short'][:,3]*.0001
    ids=np.repeat([a[0] for a in ways.values()],[a[7] for a in ways.values()])
    limits=np.concatenate([np.minimum(np.arange(a[7]),a[7]-1-np.arange(a[7])) for a in ways.values()])
    out,other=gaps(xz,y,axis,w,bank,ids)
    motorway=np.repeat([a[1]==1 for a in ways.values()],[a[7] for a in ways.values()])
    for q,label in enumerate(['opposite','parallel']):
        # Motorways carry separate flows. Surface arterial turning bays
        # and signalised intersections are allowed to overlap at grade.
        through=(limits>0)&motorway&motorway[other[:,q]]
        v=out[:,q][through]
        print(label,'min',np.min(v),'stations with (< m)',[(k,np.sum(v<k).item()) for k in [-4,-2,-1,-.5,-.2,.05,.47,.9]])
        bad=np.flatnonzero((out[:,q]<0)&through)
        hits=Counter(tuple(sorted([int(ids[i]),int(ids[other[i,q]])])) for i in bad)
        for (a,b),n in hits.most_common(8):
            take=out[ids==a,q]
            print(a,b,n,'worst',round(float(take.min()),2),'location',np.rint(xz[ids==a][np.argmin(take)]).astype(int))
        assert len(bad)==0,label+' motorway paint overlaps'
