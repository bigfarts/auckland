"""Cross-validate pitched roof envelopes and tapered projections in DSM cells.

  python scripts/auckland/roof-survey-axial.py --baseline ORIGINAL \
      --cache CACHE --sites outlines.json --out SCRATCH

Use the same sheet and stamp manifest as roof-survey-frontages.py. Only
first-return grid heights and the ground model are consulted. Each candidate
is refit independently on five partitions. Evaluate pitched roofs only
where the dense laser source is absent and the normal raster fit was weak.
Profiles and protected plans are for projection review, never unattended
replacement of bespoke buildings. Tower heights use the maximum sampled
height; the true narrow tip can be higher than the grid supports.
"""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import argparse,importlib.util,json,os,subprocess,sys
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS',
            'VECLIB_MAXIMUM_THREADS','NUMEXPR_NUM_THREADS','RAYON_NUM_THREADS'):
    os.environ[key]='1'
import numpy as np,shapely as sh
F=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('grid',F/'roof-survey-grid.py')
grid=importlib.util.module_from_spec(spec)
spec.loader.exec_module(grid)
rs=grid.rs

from scipy.optimize import least_squares
from scipy.stats import spearmanr
import scipy.ndimage as ndi
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components

def refine(pts,error=.19):
    # Find repeated cross-sections on the two principal axes, allowing
    # enough gradient drift to compensate for outline quantisation.
    V=np.c_[pts[:,:2],np.ones(len(pts))]
    y=pts[:,2]
    tree=cKDTree(pts[:,:2])
    graph=tree.sparse_distance_matrix(tree,2.52,output_type='coo_matrix').tocsr()
    minimum=max(8,min(16,int(pts.shape[0]**.40)))
    keep=np.ones(len(pts),bool)
    seeds=[]
    for k in range(20):
        if keep.sum()<minimum:break
        candidates=[]
        for axis in [0,1]:
            for slope in np.arange(-2.15,2.16,.035):
                offset=y[keep]-pts[keep,axis]*slope
                base=offset.min()
                counts=np.bincount(np.floor((offset-base)*14).astype(int),minlength=7)
                support=ndi.uniform_filter1d(counts.astype(float),size=5,mode='constant')*5
                slots=(support>=minimum-.4)&(support>=ndi.maximum_filter1d(support,13))
                for q in np.flatnonzero(slots):
                    candidates.append((-support[q],axis,slope,base+(q+.5)/14))
        if not candidates:break
        accepted=[]
        for neg,axis,slope,b in sorted(candidates)[:55]:
            lin=np.array([0.,0.,b]);lin[axis]=slope
            for _ in range(4):
                inlier=keep&(np.abs(V@lin-y)<error)
                if inlier.sum()<minimum:break
                val=np.linalg.lstsq(V[inlier],y[inlier],rcond=None)[0]
                if abs(val[1-axis])>.19 or np.linalg.norm(val[:2])>2.35:break
                lin=val
            good=keep&(np.abs(V@lin-y)<error)
            if good.sum()<minimum:continue
            idx=np.flatnonzero(good)
            n,groups=connected_components(graph[idx][:,idx],directed=False)
            counts=np.bincount(groups)
            usable=idx[counts[groups]>=max(5,.7*minimum)]
            if len(usable)<minimum:continue
            uv=V[usable,:2]
            if np.linalg.eigvalsh(np.cov(uv.T))[0]<.217:continue
            val=np.linalg.lstsq(V[usable],y[usable],rcond=None)[0]
            if np.linalg.norm(val[:2])>2.28 or abs(val[1-axis])>.23:continue
            residual=np.abs(V[usable]@val-y[usable])
            rank=np.sum(np.clip(1.-.88*(residual/error)**1.62,0,1))-.47*np.sqrt(len(usable))*min(n,6)
            accepted.append((rank,val,usable))
        if not accepted:break
        score,lin,idx=max(accepted,key=lambda q:q[0])
        seeds.append((lin,idx))
        keep[idx]=False
    return seeds

class Axes(rs.Survey):
    def detect(self):
        pts=self.points
        V=np.c_[pts[:,:2],np.ones(len(pts))]
        y=pts[:,2]
        seeds=refine(pts)
        for _ in range(3):
            self.reassign(seeds)
            assigned=self.sample(pts[:,0],pts[:,1])
            cells=V@self.planes.T
            residual=cells-y[:,None]
            labels=np.argmin(np.abs(residual)+.43*(np.arange(len(seeds))[None]!=assigned[:,None]),axis=1)
            candidates=[]
            for j,(a,support) in enumerate(seeds):
                valid=(labels==j)&(np.abs(residual[:,j])<.61)
                ids=np.flatnonzero(valid)
                if len(ids)<7:
                    if len(support)>=7 and np.sum(assigned==j)>6:candidates.append((a,support))
                    continue
                if np.linalg.eigvalsh(np.cov(pts[ids,:2].T))[0]<.14:
                    candidates.append((a,support));continue
                b=rs.fitplane(*pts[ids].T,.215,2.28)
                if b is None or np.linalg.norm(a[:2]-b[:2])>.37:b=a
                for i,(plane,s) in enumerate(candidates):
                    if np.linalg.norm(plane[:2]-b[:2])>.30:continue
                    use=np.unique(np.r_[ids,s])
                    merged=rs.fitplane(*pts[use].T,.21,2.28)
                    if merged is None:continue
                    err=np.abs(V[use]@merged-y[use])
                    if np.mean(err<.27)<.78 or np.mean(err<.43)<.91:continue
                    candidates[i]=(merged,use)
                    break
                else:candidates.append((b,ids))
            if len(candidates)>1:seeds=candidates
        self.reassign(seeds)
        return self
    def merge_unobserved(self,regions):
        if self.p.area>180:return super().merge_unobserved(regions)
        return regions
    def reassign(self,seeds):
        pts=self.points
        V=np.c_[pts[:,:2],np.ones(len(pts))]
        y=pts[:,2]
        if len(seeds)<2:raise ValueError('too few planes')
        self.planes=P=np.asarray([q[0] for q in seeds])
        xy=np.column_stack([self.x.ravel(),self.z.ravel()])
        nearest,nb=cKDTree(pts[:,:2]).query(xy,k=10,workers=1)
        W=1/(.38+nearest)**1.63
        err=np.abs(V@P.T-y[:,None])
        cost=[]
        for j,(lin,idx) in enumerate(seeds):
            D,K=cKDTree(pts[idx,:2]).query(xy,k=4,workers=1)
            a=err[nb,j]
            residual=np.minimum(a*2.8,1.)+.31*np.minimum(a,2.2)
            loss=(residual*W).sum(1)/W.sum(1)
            penalty=.074*D[:,0]+.036*D.mean(1)+.041*np.maximum(D[:,2]-2.3,0)**2
            penalty-=.025*np.log(len(idx))
            cost.append(loss+penalty)
        costs=np.asarray(cost)
        self.score=costs.min(0).reshape(self.x.shape)
        labels=np.argmin(costs,axis=0).reshape(self.x.shape).astype(np.int16)
        for _ in range(2):
            app=np.zeros(labels.shape,bool)
            for j in range(len(P)):
                for v,u in rs.components((labels==j)&self.inside):
                    if len(v)*self.res**2>2.:app[v,u]=True
            idx=ndi.distance_transform_edt(~app,return_distances=False,return_indices=True)
            labels=labels[tuple(idx)]
        self.labels=labels
        self.surface=self.x*P[labels,0]+self.z*P[labels,1]+P[labels,2]
        # Saturated raster centres and steep edges differ by up to half a
        # cell in XY. Send the supported prediction at the pixel centre to
        # the merge stage. Validation still uses the original observations.
        self.h[self.good]=self.surface[self.good]
        return self


def estimate(rise,start,tip):
    x,z,y=rise.T
    local=np.array([np.median(x),np.median(z)])
    w,h=np.ptp(rise[:,:2],axis=0)+.65
    radius=min(w,h)*.46
    def loss(v):
        u,v0,base,apex,r,shape=v
        D=np.hypot(x-u,z-v0)
        pred=base+(apex-base)*np.clip(1-D/r,0,1)**shape
        return np.r_[pred-y,(np.array([u,v0])-local)*2.]
    peak=np.array([*local,start,tip,radius,1.15])
    lo=np.array([*(local-.82),start-1.2,tip-.23,radius*.67,.74])
    hi=np.array([*(local+.82),start+1.2,tip+.28,radius*1.25,2.23])
    return least_squares(loss,peak,bounds=(lo,hi),loss='soft_l1').x

def caps(local,pts):
    V=pts[:,2];X=pts[:,:2]
    drop=max(np.percentile(V,90)+2.20,np.median(V)+5.30)
    candidate=np.flatnonzero(V>drop)
    if len(candidate)<14:return []
    tree=cKDTree(X[candidate])
    n,group=connected_components(tree.sparse_distance_matrix(tree,1.62,output_type='coo_matrix').tocsr(),directed=False)
    result=[]
    for i in range(n):
        pick=candidate[group==i]
        if len(pick)<14 or len(pick)>96:continue
        v=V[pick]
        width,depth=np.ptp(X[pick],axis=0)+.68
        if min(width,depth)<3.05 or max(width,depth)>10.8:continue
        if max(width,depth)>min(width,depth)*1.39:continue
        a,t=np.percentile(v,[12,100])
        if t-a<max(7.,1.14*width):continue
        param=estimate(pts[pick],a,t)
        x,z,base,top,radius,shape=param
        xp,zp=(X[pick]-[x,z]).T
        r=np.hypot(xp,zp)
        occupancy=len(pick)/(width*depth)
        sectors=len(np.unique(np.round(np.arctan2(xp,zp)*4/np.pi).astype(int)%8))
        corr=float(spearmanr(-r,v).statistic)
        pred=base+(top-base)*np.clip(1-r/radius,0,1)**shape
        errors=np.percentile(np.abs(pred-v),[50,90])
        if occupancy<.54 or sectors<7 or not corr>.74 or errors[0]>.97 or errors[1]>2.6:continue
        field=sh.box(x-width*.5,z-depth*.5,x+width*.5,z+depth*.5)
        if field.intersection(local).area<.78*field.area:continue
        # The profile sampler needs the centre and the footprint corners
        # above actual eaves. Clip each long side to the supporting roof.
        for _ in range(30):
            if local.buffer(-.055).covers(sh.box(x-width*.5,z-depth*.5,x+width*.5,z+depth*.5)):break
            if not local.buffer(-.055).covers(sh.LineString([[x-width*.5,z],[x+width*.5,z]])):width-=.1
            elif not local.buffer(-.055).covers(sh.LineString([[x,z-depth*.5],[x,z+depth*.5]])):depth-=.1
            else:width-=.06;depth-=.06
        if min(width,depth)<3.45:continue
        result.append(dict(x=x,z=z,w=width,h=depth,base=base,tip=min(top,t),radius=min(radius,.61*min(width,depth)),shape=shape,
                         rho=round(corr,3),n=len(v),err=np.round(errors,3).tolist(),region=field.buffer(.28)))
    return result
def record(tower,o,R):
    w=tower['w'];h=tower['h']
    x,z=o+R@[tower['x'],tower['z']]
    base,top=tower['base'],tower['tip']
    angle=np.arctan2(R[1,0],R[0,0])
    vals=[*map(float,np.round([x,z],3)),round(float(angle),5),*map(float,np.round([w,h,base,base,top],3))]
    taper=[]
    for ratio in [0,.09,.21,.4,.62,.83,.965]:
        radius=tower['radius']*(1.-ratio**(1./tower['shape']))
        if radius<.05:continue
        taper.append([round(float(base+(top-base)*ratio),3),round(float(radius),3)])
    return vals+[taper,None,[[round(float(base),3),round(float(w),3),round(float(h),3),round(float(np.hypot(w,h)),3)]]]

def predicted(data,pts):
    v=np.asarray(data[1]).reshape(-1,3)*[.001,.001,.01]
    tri=v[np.asarray(data[2]).reshape(-1,3)]
    return rs.baseline_height({'triangles':tri.ravel()},pts)

def score(y):
    if not len(y):return None
    d=np.abs(y)
    return np.round([np.median(d),np.minimum(d,2).mean(),np.percentile(d,90),np.mean(d<.32),np.mean(d>2)],3).tolist()

def fold(info,prev,no=0,period=5,res=.57):
    id,key,r,p,d,o,R,a,b,g,density,veg,local=info
    allpts=np.vstack([a,b])
    cells=np.floor(allpts[:,:2]@R.T+o).astype(int)
    hold=(cells[:,0]+3*cells[:,1])%period==no
    train=allpts[~hold];test=allpts[hold]
    test=test[sh.contains_xy(local.buffer(-.555),*test[:,:2].T)]
    towers=caps(local,train)
    raw=train
    for t in towers:raw=raw[~sh.contains_xy(t['region'],*raw[:,:2].T)]
    q=Axes(local,raw,res=res,tol=.185,steep=True).observe_ground(g)
    q.detect().vectorize()
    for tol in [.31,.18,.077,.015]:
        try:
            data=rs.pack(q,r,o,R,key,tol=tol)
            break
        except ValueError:
            if tol==.015:raise
    edge=grid.clearance(d,data)
    xz=test[:,:2]@R.T+o-(d.origin+80)
    old=rs.baseline_height(prev,xz) if len(test) else np.empty(0)
    new=predicted(data,xz) if len(test) else np.empty(0)
    for t in towers:
        x,z=t['x'],t['z']
        dx,dz=(test[:,:2]-[x,z]).T
        h=(np.abs(dx)<t['w']*.49)&(np.abs(dz)<t['h']*.49)
        q0=record(t,o,R)
        heights,radii=np.array(q0[8]+[[q0[7],0.]])[::-1].T
        projected=np.interp(np.hypot(dx,dz),radii,heights)
        j=h|(np.hypot(dx,dz)<t['radius'])
        new[j]=np.maximum(new[j],projected[j])
    detail=dict(n=len(test),old=score(old-test[:,2]),new=score(new-test[:,2]),area=round(float(local.area)),low=round(float(edge.min()),3),
        high=round(float(edge.max()),3),faces=len(data[2])//3,crowns=[record(t,o,R) for t in towers])
    return q,data,new-test[:,2],old-test[:,2],detail

def profile(info,prior):
    def train(j):
        error=None
        for res in [.57,.61,.54]:
            try:return fold(info,prior,j,res=res)
            except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:error=e
        raise error
    final,data,_,_,detail=train(-1)
    tests=[train(j) for j in range(5)]
    err=np.concatenate([v[2] for v in tests])
    old=np.concatenate([v[3] for v in tests])
    s=score(err)
    a=score(old)
    if len(err)<70 or s is None:raise ValueError('sample')
    detail.update(n=len(err),new=s,old=a,tiers=len(final.planes),protected=prior['flags'])
    qs=detail['crowns']
    spread=0.
    valid=True
    for _,_,_,_,item in tests:
        if len(item['crowns'])!=len(qs):
            valid=False
            continue
        for c,t in zip(qs,item['crowns']):
            shift=np.hypot(c[0]-t[0],c[1]-t[1])
            if shift>.48 or abs(c[6]-t[6])>1.1:valid=False
            spread=max(spread,float(shift))
    detail['drift']=round(spread,3)
    detail['folds']=[v[4]['new'] for v in tests]
    if not valid:verdict='inconsistent tower support'
    elif detail['low']<1.84 or any(v[4]['low']<1.55 for v in tests):verdict='clearance'
    elif detail['faces']>192:verdict='complexity'
    elif s[0]>.212 or s[1]>.392 or s[3]<.725 or s[4]>.066:verdict='scatter'
    elif a[1]-s[1]<.205 or s[3]-a[3]<.149:verdict='weak gain'
    else:verdict='projection'
    detail['status']=verdict
    return data,detail

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ['sites','out','cache','baseline']:
        cli.add_argument('--'+arg,type=Path,required=True)
    args=cli.parse_args()
    rs.B=args.baseline.resolve()
    sys.path.insert(0,str(rs.B/'scripts/auckland'))
    import sample
    sample.layer=lru_cache(2)(sample.layer.__wrapped__)
    sample.photo=lru_cache(12)(sample.photo.__wrapped__)
    sites=rs.load(args.sites)
    rows={}
    pages=defaultdict(list)
    for fid,props in sites.items():
        sheet=props['sheet']
        row=rs.rows(sheet)[int(fid)]
        if props.get('stamp',rs.key(row))!=rs.key(row):raise ValueError('stale plan '+str(fid))
        rows[fid]=row
        pages[sheet].append(int(fid))
    cmd=['node',str(F/'roof-baseline.mjs'),str(rs.B),'--projection']
    previous=json.loads(subprocess.run(cmd,input=json.dumps(dict(pages=pages,rows=rows)),
                                      text=True,stdout=subprocess.PIPE,check=True).stdout)
    accepted=defaultdict(list)
    report,packet,crowns={},{},{}
    for key,item in sites.items():
        row=rows[key]
        shape=rs.shape(row,item['sheet'])
        try:
            if not 94<=shape.area<=1560:raise ValueError('scale')
            if not previous[key].get('triangles'):raise ValueError('special shell')
            o,R=rs.frame(shape)
            d=grid.DSM(item['sheet'],sample,args.cache)
            a,b,g,density,veg=d.local(shape,o,R)
            if density<.78 or veg>.15:raise ValueError('sparse support')
            local=rs.transform(shape,o,R)
            data,s=profile((int(key),item['sheet'],row,shape,d,o,R,a,b,g,density,veg,local),previous[key])
            report[key]=s
            if s['status']=='projection':
                packet[int(key)]=data
                accepted[item['sheet']].append(int(key))
                if s['crowns']:crowns[key]=[data[0],*s['crowns']]
            print(key,s['status'],s['new'],s['drift'],flush=True)
        except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:
            report[key]=dict(status=str(e))
            print(key,e,flush=True)
    rs.emit(packet,args.out)
    rs.save(args.out/'report.json',report)
    rs.save(args.out/'roof-fids.json',accepted)
    rs.save(args.out/'profiles.json',crowns)

if __name__=='__main__':main()
