"""Balance the two shoulders of adjacent motorways jointly.

The transverse line fits are individually measured. At lane gains, temporary
traffic management and bus shoulders these fits can plausibly lock on to
the same paint. Solve a minimum-displacement fairing problem with shared
degrees of freedom for all ends at the same physical junction. Use a soft
clearance bound so an irreconcilable source feature cannot fold a ramp.
"""
import osqp
import numpy as np
from scipy.ndimage import maximum_filter1d
from scipy.sparse import csr_matrix,diags,eye,hstack,vstack,block_diag
from clearance import gaps

def balance(traces):
    ways=[r for r in traces if not r.get('skip')]
    ns=np.array([len(r['run']) for r in ways])
    starts=np.r_[0,ns.cumsum()[:-1]]
    n=int(ns.sum())
    ids=np.repeat(np.arange(len(ways)),ns)
    flat=lambda k:np.concatenate([r[k] for r in ways])
    xz=flat('centre');axis=flat('axis');h=flat('height');bank=flat('bank')
    half=flat('half')
    dist=flat('run')
    radius=np.minimum(dist,np.repeat([r['run'][-1] for r in ways],ns)-dist)
    road=np.repeat([r['k'] for r in ways],ns)
    # The original harbour span has fixed abutments. All the sections
    # meeting other junctions must translate through an identical vector.
    dof=np.arange(n)
    fixed=np.zeros(n,bool)
    shared={}
    for k,r in enumerate(ways):
        if r['id'] in (670223637,623894434,204746301,204746304,183732426,623894429,119983816):
            near=r['run'] if r['id'] in (204746301,204746304,183732426) else r['run'][-1]-r['run']
            fixed[starts[k]:starts[k]+ns[k]]=(near<3.5)|(r['id'] in (623894429,623894434))
        for j in r['connected']:
            idx=starts[k]+(ns[k]-1 if j else 0)
            pos=tuple(np.rint(r['xy'][j]*20).astype(int))
            dof[idx]=shared.setdefault(pos,idx)
    fixed|=fixed[dof]
    fixed[dof[fixed]]=True
    fixed|=fixed[dof]
    out,other=gaps(xz,h,axis,half,bank,ids)
    rows,cols=np.where(out<4.67)
    opp=cols==0
    u=rows;v=other[rows,cols]
    delta=xz[v]-xz[u]
    side=np.sign(np.sum(delta*axis[u],axis=1))
    proj=np.sum(axis[u]*axis[v],axis=1)
    gap=out[rows,cols].astype('f8')
    # Urban arterial cross-roads and end-on U-turns are planar junctions.
    # Only a separated motorway is subject to the median constraint.
    trunk=(road[u]==2)|(road[v]==2)
    valid=(dof[u]!=dof[v])&((np.abs(gap+half[u]+half[v])>1.12))
    valid&=~(trunk&((radius[u]<19)|(radius[v]<19)))
    valid&=~(fixed[u]|fixed[v])
    # Some consecutive very short ways have a cross section within the
    # station search radius of their own continuation at the other end.
    valid&=~((radius[u]<1.)&(radius[v]<1.)&(gap<-.21))
    # Keep adjoining mainline pavement clear for traffic. The two outer
    # shoulders widen independently afterwards to fill the available space.
    clear=np.where(opp,np.where(trunk,.717,1.394),np.maximum(.0,.109*np.minimum(1.,np.minimum(radius[u],radius[v])/27.)))
    target=clear-gap
    target=np.minimum(target,6.8)
    active=valid&(target>0.)
    where=np.zeros(n,'u1')
    where[u[active]]=1;where[v[active]]=1
    reach=maximum_filter1d(where,61)>0
    share=np.zeros(n,'u1')
    share[dof[reach]]=1
    reach=maximum_filter1d(share[dof],19)>0
    # Compress the problem to the neighbourhood of stations that can move.
    live=reach&(~fixed)
    code=np.full(n,-1,'i4')
    used=np.unique(dof[live])
    code[used]=np.arange(len(used))
    code=code[dof];code[fixed]=-1
    free=len(used)
    take=valid&((code[u]>=0)|(code[v]>=0))
    take&=target> -3.21
    u,v,side,proj,target=[x[take] for x in [u,v,side,proj,target]]
    # Keep reciprocal contacts. Crossfall and the two section normals may
    # differ, so the second contact covers the other side of a turning arc.
    ncontact=len(target)
    def matrix(indices,coefs):
        nrow=len(indices[0])
        c=code[np.hstack(indices)]
        w=np.hstack(coefs)
        r=np.tile(np.arange(nrow),len(indices))
        return csr_matrix((w[c>=0],(r[c>=0],c[c>=0])),shape=(nrow,free))
    edge=matrix([u,v],[-side,side*proj])
    row=np.arange(n-1)
    row=row[(ids[1:]==ids[:-1])&((code[1:]>=0)|(code[:-1]>=0))]
    mag=3.125/np.maximum(.53,dist[row+1]-dist[row])
    d1=matrix([row,row+1],[-mag,mag])
    smooth=(row[1:]-row[:-1]==1)&(ids[row[1:]]==ids[row[:-1]])
    d2=d1[1:][smooth]-d1[:-1][smooth]
    weights=np.repeat([.65 if r['f']&16 else 1.12 for r in ways],ns)
    rate=weights[used]*(.641+.616*flat('confidence')[used])
    rate+=np.where(radius[used]<1.,.46,0)
    L=diags(rate)+17*(d1.T@d1)+512*(d2.T@d2)
    # Slack is allowed only on the separation constraints. The curvature
    # and first-difference bounds are geometric limits.
    P=block_diag((L,eye(ncontact)*106.),format='csc')
    A=vstack([hstack([edge,eye(ncontact)]),block_diag((vstack([eye(free),d1,d2]),eye(ncontact)))],format='csc')
    inf=np.inf
    r1,r2=d1.shape[0],d2.shape[0]
    bound=np.r_[np.full(free,6.1),np.full(r1,.439),np.full(r2,.103)]
    lo=np.r_[target,-bound,np.zeros(ncontact)]
    hi=np.r_[np.full(ncontact,inf),bound,np.full(ncontact,inf)]
    q=np.r_[np.zeros(free),np.full(ncontact,8.33)]
    print('Balancing',free,'lane offsets,',ncontact,'contacts',flush=True)
    fit=osqp.OSQP()
    fit.setup(P,q,A,lo,hi,verbose=False,eps_abs=.0018,eps_rel=.00055,max_iter=460,adaptive_rho_interval=25)
    result=fit.solve()
    shift=np.where(code<0,0.,result.x[code])
    assert np.isfinite(shift).all() and np.abs(shift).max()<7.
    print('Fairing',result.info.status,result.info.iter,'residual',result.info.prim_res,
          'peak displacement',float(np.abs(shift).max()),flush=True)
    for start,r,count in zip(starts,ways,ns):
        change=shift[start:start+count]
        if np.max(np.abs(change))<.00001:continue
        r['centre']+=r['axis']*change[:,None]
        # Preserve common altitudes on merges. Here the cross slope is
        # already shared between the arms, as is the junction correction.
        r['height']+=r['bank']*change
        delta=np.gradient(r['centre'],axis=0)
        normal=delta[:,::-1]*[1,-1]
        normal/=np.maximum(.00001,np.linalg.norm(normal,axis=1,keepdims=True))
        fade=np.minimum(1.,np.minimum(r['run'],r['run'][-1]-r['run'])/10.5)
        v=r['axis']+(normal-r['axis'])*fade[:,None]
        r['axis']=v/np.maximum(.00001,np.linalg.norm(v,axis=1,keepdims=True))
        r['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(r['centre'],axis=0),axis=1))]
        r['pos']=np.column_stack((r['centre'],r['height']))
        r['lift']=r['height']-r['dem']

    # A soft clearance bound can leave tiny incursions at the toe of a
    # taper. Absorb these in the paint envelope, keeping the centreline,
    # overall formation width and both matching end sections unchanged.
    trim(ways,starts,ns,ids,road,fixed)

def trim(ways,starts,ns,ids,road,fixed):
    from scipy.ndimage import gaussian_filter1d
    flat=lambda k:np.concatenate([r[k] for r in ways])
    gap,near=gaps(flat('centre'),flat('height'),flat('axis'),flat('half'),flat('bank'),ids)
    move=~fixed
    move[starts]=False
    move[starts+ns-1]=False
    u,c=np.where((gap<.013)&(road[:,None]==1)&move[:,None])
    v=near[u,c]
    valid=(road[v]==1)&(gap[u,c]>-.39)
    u,v,c=u[valid],v[valid],c[valid]
    # If the opposite end is fixed, take the full correction on this side.
    # Otherwise favour the wider road to avoid a pinch in a single ramp.
    weight=np.maximum(flat('half'),.5)**.75*move
    share=weight[u]/(weight[u]+weight[v])
    squeeze=np.zeros(len(ids))
    amt=.032-gap[u,c]
    np.maximum.at(squeeze,u,share*amt)
    np.maximum.at(squeeze,v,(1.-share)*amt)
    for start,n,r in zip(starts,ns,ways):
        take=slice(start,start+n)
        raw=squeeze[take]
        if max(raw)==0:continue
        soft=gaussian_filter1d(maximum_filter1d(raw,3,mode='constant'),1.14,mode='constant')
        width=np.maximum(soft,raw)*move[take]
        r['lane']*=1.-width/r['half']
        r['half']-=width
        r['edge']+=width[:,None]
    print('Taper clearance adjustments',len(u),'largest trim',squeeze.max(),flush=True)
