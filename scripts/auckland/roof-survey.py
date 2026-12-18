"""Fit a sparse plane mesh over verified public building plans.

Offline input is one absolute local path per line, Auckland 2024 survey
LAS/LAZ in NZTM2000, NZVD2016. No source tile is modified. Example:

  python scripts/auckland/roof-survey.py tiles.txt --baseline v100 \
      --institutions use.json --replacements reconcile.json \
      --ornaments exclusions.json --out scratch

--institutions contains {sheet:[FID,...]} verified use changes.
--replacements accepts {FID:flatRing|null} or the reconciliation audit
{sheet:[[FID,prior,updated,...],...]}. Rings are in local decimetres.
--ornaments contains {FID:[[[worldX,worldZ],...],...]} exclusion zones
for separately reconstructed pinnacles and domes. Only source plans and
classified point returns are consulted, never camera views or site names.

Generated src/auckland/architecture-roof-survey-data.js is a table of
fingerprint, millimetre XY / centimetre NZVD2016 vertices, triangle indices
and section gradients. Feed roof-fids.json to architecture-registration.mjs.
Review protected.json and report.json before replacing any existing output.

Dependencies: Node.js, laspy + lazrs, numpy, scipy, shapely >= 2.1
(GEOS >= 3.12), opencv-python-headless. Use just one survey worker.
"""
from pathlib import Path
from collections import defaultdict
from functools import lru_cache
import argparse,base64,gzip,json,math,os,struct,subprocess,time
for keyName in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS',
                'VECLIB_MAXIMUM_THREADS','NUMEXPR_NUM_THREADS','RAYON_NUM_THREADS'):
    os.environ[keyName]='1'
import cv2,laspy,numpy as np,shapely as sh
from shapely import Polygon,LineString
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
cv2.setNumThreads(1)
B=Path(__file__).resolve().parents[2]

@lru_cache(2)
def rows(key):
    b=gzip.decompress(base64.b64decode((B/f'Auckland-data/sheets/{key}.js').read_bytes().split(b'"')[3]))
    m,i,j,n,size=struct.unpack_from('<4siiII',b)
    return {r[0]:r for r in json.loads(b[-size:])['b']}
def shape(r,key):
    xy=np.asarray(list(map(int,key.split('_'))))*1200
    ring=lambda a: np.asarray(a,dtype=float).reshape(-1,2)*.1+xy
    return Polygon(ring(r[1]),list(map(ring,r[11])) if len(r)>11 and r[11] else [])
def frame(p,origin=None):
    pts=np.asarray(p.exterior.coords)
    dx,dz=np.diff(pts,axis=0).T
    theta=np.arctan2(dz,dx)
    w=np.hypot(dx,dz)**1.55
    phi=np.angle(np.exp(4j*theta)@w)*.25
    phi+=np.angle(np.exp(4j*(theta-phi))@(w*np.exp(-.45*(np.sin(4*(theta-phi))/.115)**2)))*.25
    c,s=np.cos(phi),np.sin(phi)
    R=np.array([[c,-s],[s,c]])
    a=np.array(p.bounds).reshape(2,2).mean(0) if origin is None else np.asarray(origin)
    return a,R
def transform(p,o,R):
    return sh.transform(p, lambda xy:(xy-o)@R)

def headers(files):
    out={}
    for path in files:
        with laspy.open(path,laz_backend=laspy.LazBackend.Lazrs) as source:
            h=source.header
            a,b=h.mins[:2]
            c,d=h.maxs[:2]
            box=tuple(np.round([a-1756000,5919600-d,c-1756000,5919600-b],1))
            if box not in out:out[box]=(str(path),h.point_count)
            elif out[box][1]<h.point_count:out[box]=(str(path),h.point_count)
    return out

def eligible(r,academic):
    if len(r[1])<6 or r[3]>215:return False
    if r[0] in academic:return True
    if r[6] in (7,8):return True
    # A commercial or domestic school conversion needs verified use.
    return False

def sites(box,academic,edits):
    l,t,r,b=box
    pos=sh.box(l+1,t+1,r-1,b-1)
    for u in range(math.floor(l/1200),math.floor(r/1200)+1):
      for v in range(math.floor(t/1200),math.floor(b/1200)+1):
        key=f'{u}_{v}'
        try:listing=rows(key)
        except FileNotFoundError:continue
        for row in listing.values():
            if not eligible(row,academic):continue
            if str(row[0]) in edits:
                row=row.copy()
                row[1]=edits[str(row[0])]
                if not row[1]:continue
            x0=(min(row[1][::2])+max(row[1][::2]))*.05+1200*u
            z0=(min(row[1][1::2])+max(row[1][1::2]))*.05+1200*v
            if not(l<x0<r and t<z0<b):continue
            p=shape(row,key)
            if p.area<220 or p.area>23000 or not p.is_valid or not pos.contains(p):continue
            yield key,row,p

def clean(raw,p,r):
    a=raw[raw[:,3]==6,:3]
    if len(a)<max(182,p.area*2.5):raise ValueError('low density')
    g=raw[raw[:,3]==2,:3]
    if len(g)>24:
        idx=np.unique(np.floor(g[:,:2]*1.7),axis=0,return_index=True)[1]
        g=g[idx]
        tree=cKDTree(g[:,:2])
        d,j=tree.query(a[:,:2],min(5,len(g)),workers=1)
        grade=np.median(g[j,2],axis=1)
        keep=(a[:,2]>grade+1.84)|(d[:,0]>18)|(a[:,2]>r[2]*.1+3.12)
        a=a[keep]
    return a

def suppress(q):
    # Exclude small isolated plant housings, spires, teardrop finials
    # and dormer crowns. Keep connected upper floors and open gables.
    r=q.res
    size=max(3,round(2.45/r)*2+1)
    surface=q.surface
    opened=cv2.morphologyEx(surface,cv2.MORPH_OPEN,np.ones((size,size),np.uint8))
    high=(surface-opened>2.14)&q.inside
    components,n=ndi.label(high)
    sizes=np.bincount(components.ravel())*r*r
    small=(sizes<32.)&(sizes>0)
    small[0]=False
    active=small[components]
    if not active.any():return
    # A sharp gable is a long run and not a detached roof ornament.
    for j,s in enumerate(ndi.find_objects(components),1):
        if s and small[j] and max(sl.stop-sl.start for sl in s)*r>6.84:active[s]&=components[s]!=j
    q.good&=~active
    idx=ndi.distance_transform_edt(~q.good,return_distances=False,return_indices=True)
    q.surface=q.h[tuple(idx)]

def fitplane(x,z,y,tol,maxPitch=1.6):
    if len(y)<3:return
    A=np.column_stack((x,z,np.ones(len(x))))
    b,*_=np.linalg.lstsq(A,y,rcond=None)
    for _ in range(3):
        e=y-A@b
        ok=np.abs(e-np.median(e))<max(1.8*tol,2.3*np.median(np.abs(e)))
        if ok.sum()<3:break
        b,*_=np.linalg.lstsq(A[ok],y[ok],rcond=None)
    if np.linalg.norm(b[:2])>maxPitch:return
    for j in [0,1]:
        if abs(b[j])<.016 and abs(b[j])*np.ptp(A[:,j])<tol*1.8:b[j]=0
    b[2]=np.median(y-x*b[0]-z*b[1])
    return b

def components(mask):
    cc,n=ndi.label(mask)
    parts=ndi.find_objects(cc)
    for j,(a,b) in enumerate(parts,1):
        v,u=np.nonzero(cc[a,b]==j)
        yield v+a.start,u+b.start

class Survey:
    def __init__(self,p,points,res=.32,tol=.12,steep=False):
        self.steep=steep
        self.p,self.res,self.tol=p,res,tol
        l,t,r,b=p.bounds
        self.x0,self.z0=l-res*2,t-res*2
        self.x,self.z=X,Z=np.meshgrid(np.arange(self.x0,r+2*res,res),np.arange(self.z0,b+2*res,res))
        self.inside=sh.contains_xy(p,X,Z)
        self.points=points
        I,J=self.pixel(points[:,0],points[:,1]);N=X.size
        use=(I>=0)&(I<X.shape[0])&(J>=0)&(J<X.shape[1])
        k=I[use]*X.shape[1]+J[use]
        y=points[use,2]
        order=np.lexsort((y,k))
        keys,ids,n=np.unique(k[order],return_index=True,return_counts=True)
        h=np.full(N,np.nan)
        h[keys]=y[order[ids+np.floor((n-1)*.68+.32).astype(int)]]
        self.h=h=h.reshape(X.shape)
        self.good=self.inside&np.isfinite(h)
        self.coverage=self.good.sum()/max(1,self.inside.sum())
        if self.coverage<.13:raise ValueError('incomplete')
        self.nearest=ndi.distance_transform_edt(~self.good,return_distances=False,return_indices=True)
        self.surface=h[tuple(self.nearest)]
        self.planes=[]

    def pixel(self,x,z):
        return np.rint((z-self.z0)/self.res).astype(int),np.rint((x-self.x0)/self.res).astype(int)

    def sample(self,X,Z):
        i,j=self.pixel(X,Z)
        i=np.clip(i,0,self.x.shape[0]-1);j=np.clip(j,0,self.x.shape[1]-1)
        return self.labels[i,j]

    def detect(self):
        res=self.res
        def plane(x,z,y,tol):
            return fitplane(x,z,y,tol,2.16 if self.steep else 1.6)
        X,Z,H=self.x,self.z,self.surface
        # Local moments identify planar seed regions even beside narrow roof breaks.
        k=2*max(1,round(.81/res))+1
        def box(a):return cv2.blur(a,(k,k))
        var=(k*k-1)*res**2/12
        mean=box(H)
        gx=(box(H*X)-mean*X)/var; gz=(box(H*Z)-mean*Z)/var
        err=np.maximum(0,box(H*H)-mean*mean-var*(gx*gx+gz*gz))**.5
        core=self.inside&(err<self.tol)&(gx*gx+gz*gz<(4.36 if self.steep else 2.))
        angle=np.rint(np.arctan2(gz,gx)*2/math.pi).astype(int)%4
        angle[gx*gx+gz*gz<(.008 if res<.5 else .023)]=4
        seeds=[]
        for d in range(5):
            for i,j in components(core&(angle==d)):
                if len(i)*res*res<max(.96,3*res*res):continue
                b=plane(X[i,j],Z[i,j],H[i,j],self.tol)
                if b is None:continue
                if np.quantile(np.abs(b[0]*X[i,j]+b[1]*Z[i,j]+b[2]-H[i,j]),.75)>self.tol*1.7:continue
                seeds.append((b,i,j))
        if not seeds:raise ValueError('no planes')
        seeds.sort(key=lambda s:-len(s[1]))
        # Merge nearby components only where the same plane predicts both.
        merged=[]
        for b,i,j in seeds:
            for n,(a,v,u) in enumerate(merged):
                if np.linalg.norm(a[:2]-b[:2])>.075:continue
                d=a-b
                if abs(d[0]*X[i,j].mean()+d[1]*Z[i,j].mean()+d[2])>self.tol:continue
                if abs(d[0]*X[v,u].mean()+d[1]*Z[v,u].mean()+d[2])>self.tol:continue
                vv=np.concatenate((i,v));uu=np.concatenate((j,u))
                f=plane(X[vv,uu],Z[vv,uu],H[vv,uu],self.tol)
                if f is None:continue
                merged[n]=f,vv,uu
                break
            else:merged.append((b,i,j))
        seeds=merged[:64]
        labels=np.zeros(X.shape,np.int16)
        cost=np.full_like(X,1e6)
        def update(k,b,v,u):
            a=np.ones(X.shape,np.uint8);a[v,u]=0
            dist=cv2.distanceTransform(a,cv2.DIST_L2,3)*res
            delta=np.abs(b[0]*X+b[1]*Z+b[2]-H)
            loss=np.minimum(delta,1.5)+(.04+.21*self.tol)*dist+.028*np.maximum(dist-2.,0)**2
            idx=loss<cost
            labels[idx]=k;cost[idx]=loss[idx]
        for b,v,u in seeds:
            update(len(self.planes),b,v,u);self.planes.append(b)
        # Roof lights, turrets and narrow abutments may have no full kernel.
        for v,u in components((cost>max(.54,self.tol*2.1))&self.inside):
            if len(v)*res*res<max(5.1,6*res*res):continue
            height=H[v,u];mid=np.median(height)
            ok=np.abs(height-mid)<max(.59,self.tol*3.4)
            if ok.mean()<.65:continue
            v,u=v[ok],u[ok]
            if min(np.ptp(v),np.ptp(u))*res<1.18:continue
            b=plane(X[v,u],Z[v,u],H[v,u],self.tol)
            if b is None or np.linalg.norm(b[:2])>.85:continue
            if np.median(np.abs(b[0]*X[v,u]+b[1]*Z[v,u]+b[2]-H[v,u]))>.25:continue
            if len(self.planes)<80:
                update(len(self.planes),b,v,u);self.planes.append(b)
        # Small pitched roofs may be invisible to the full-kernel test
        # above. Seed from coherent patches that disagree with every large
        # plane. One deterministic RANSAC ladder per unresolved component.
        need=(cost>max(.64,self.tol*2.55))&self.inside
        rng=np.random.default_rng(11)
        for v,u in components(need):
            if len(v)*res**2<6.7:continue
            valid=self.good[v,u]
            v,u=v[valid],u[valid]
            for _ in range(3):
                if len(v)<30 or len(self.planes)>=80:break
                x,z,y=X[v,u],Z[v,u],H[v,u]
                V=np.c_[x,z,np.ones(len(v))]
                pick=rng.integers(len(v),size=(64,3))
                pick=pick[np.abs(np.linalg.det(V[pick]))>.98]
                if not len(pick):break
                coef=np.linalg.solve(V[pick],y[pick,None]).squeeze(2)
                coef=coef[np.linalg.norm(coef[:,:2],axis=1)<(2.03 if self.steep else 1.14)]
                if not len(coef):break
                inlier=np.abs(V@coef.T-y[:,None])<self.tol*1.61
                good=inlier[:,np.argmax(np.sum(inlier,axis=0))]
                if good.sum()<max(24,len(v)*.28):break
                if np.linalg.eigvalsh(np.cov(V[good,:2].T))[0]<.161:break
                b=plane(x[good],z[good],y[good],self.tol)
                if b is None:break
                good=np.abs(V@b-y)<self.tol*1.61
                update(len(self.planes),b,v[good],u[good])
                self.planes.append(b)
                v,u=v[~good],u[~good]
        # Remove single-cell islands and unsupported runs, preserving supported narrow sheds.
        for _ in range(2):
            good=np.zeros_like(self.inside)
            for k,b in enumerate(self.planes):
                m=(labels==k)&self.inside
                for v,u in components(m):
                    if len(v)*res*res>=max(3.82,3.7*res*res):good[v,u]=True
            idx=ndi.distance_transform_edt(~good,return_distances=False,return_indices=True)
            labels=labels[tuple(idx)]
            if res<.45:
                med=cv2.medianBlur(labels.astype(np.uint8),3)
                same=sum(np.roll(labels,t,d)==labels for t,d in ((1,0),(-1,0),(1,1),(-1,1)))
                labels[same<=1]=med[same<=1]
        for k,b in enumerate(self.planes):
            ids=(labels==k)&self.good
            if ids.sum()<6:continue
            x,z,y=X[ids],Z[ids],self.h[ids]
            valid=np.abs(y-x*b[0]-z*b[1]-b[2])<self.tol*2.6
            f=plane(x[valid],z[valid],y[valid],self.tol)
            if f is not None:self.planes[k]=f
        self.planes=np.asarray(self.planes)
        self.labels=labels
        self.score=cost
        return self

    def observe_ground(self,raw):
        self.ground=raw[raw[:,3]==2,:3]
        self.grade=cKDTree(self.ground[:,:2]) if len(self.ground)>6 else None
        return self

    def unsupported(self,raw):
        # Ground returns deep within a gap in *all* building observations
        # indicate a missing wing or an unregistered open court. Leave the
        # footprint to the reconciliation stage instead of bridging the gap.
        ground=raw[raw[:,3]==2,:2]
        if not len(ground):return 0.
        far=ndi.distance_transform_edt(~self.good)*self.res
        gap=(far>2.24)&self.inside
        if not gap.any():return 0.
        pts=np.c_[self.x[gap],self.z[gap]]
        d,j=cKDTree(ground).query(pts,k=1,workers=1)
        return float(np.sum(d<1.15)*self.res**2)

    def lines(self):
        L=self.labels; res=self.res;n=len(self.planes)
        x,z=self.x,self.z
        a=[]
        for axis in [0,1]:
            r=np.roll(L,-1,axis)
            v,u=np.nonzero((L!=r)&self.inside&np.roll(self.inside,-1,axis))
            code=np.minimum(L[v,u],r[v,u])*n+np.maximum(L[v,u],r[v,u])
            a.append(np.column_stack((x[v,u]+axis*res*.5,z[v,u]+(1-axis)*res*.5,code,np.full(v.shape,1-axis))))
        edges=np.vstack(a)
        if not len(edges):return []
        remaining=np.ones(len(edges),bool)
        cuts=[]
        for code in np.unique(edges[:,2]).astype(int):
            pos=np.nonzero(edges[:,2]==code)[0]
            if len(pos)*res<1.25:continue
            a,b,c=self.planes[code//n]-self.planes[code%n]
            norm=np.hypot(a,b)
            if norm<.083:continue
            a,b,c=a/norm,b/norm,c/norm
            close=np.abs(edges[pos,:2]@[a,b]+c)<max(.81,res*1.7)
            if close.sum()*res<1.52 or close.sum()<len(pos)*.38:continue
            remaining[pos[close]]=False
            cuts.append((a,b,c,int(close.sum()*4.8)))
        for axis in [0,1]:
            points=edges[remaining&(edges[:,3]==axis),axis]
            while len(points):
                xyz,cnt=np.unique(points,return_counts=True)
                distance=np.abs(xyz[:,None]-xyz)
                weights=(distance<res*1.39)@cnt
                i=np.argmax(weights+cnt*.21)
                use=np.abs(points-xyz[i])<res*1.39
                hits=use.sum()
                if hits*res<max(2.31,res*2.3):break
                d=np.median(points[use])
                cuts.append((1-axis,axis,-d,hits))
                points=points[~use]
        # Depth discontinuities can be clearer than the boundary between
        # two seeds, especially where a lean-to sits along a hall.
        for axis in [0,1]:
            y=np.roll(self.surface,-1,axis)
            gap=np.abs(y-self.surface)
            v,u=np.nonzero((gap>max(.86,1.54*res))&self.inside&np.roll(self.inside,-1,axis))
            points=(self.z[v,u] if not axis else self.x[v,u])+res*.5
            while len(points):
                xyz,cnt=np.unique(points,return_counts=True)
                spread=np.abs(xyz[:,None]-xyz)<res*1.28
                score=spread@cnt+cnt*.41
                i=np.argmax(score)
                use=np.abs(points-xyz[i])<res*1.28
                hits=use.sum()
                if hits*res<max(5.6,res*4):break
                d=np.median(points[use])
                cuts.append((axis,1-axis,-d,int(hits*2.82)))
                points=points[~use]
        result=[]
        for a,b,c,h in sorted(cuts,key=lambda q:-q[-1]):
            if a<-.5 or b<-.5 and abs(a)<.5:a,b,c=-a,-b,-c
            if any(abs(aa-a)+abs(bb-b)<.022 and abs(c-cc)<max(.58,res*1.31) for aa,bb,cc in result):continue
            result.append((a,b,c))
        return result[:84]

    def regularize(self,cells,choice,count,ix,cell):
        # Optimise labels on complete planar cells, rather than following
        # the staircases of an occupancy raster around a roof edge.
        n=len(cells);k=len(self.planes)
        if n<2 or k<2:return choice
        u,v=sh.get_coordinates(sh.point_on_surface(cells)).T
        h=self.inside
        X,Z,Y=self.x[h][ix],self.z[h][ix],self.surface[h][ix]
        labels=self.labels[h][ix]
        # Vertical returns are frequent near a steep face. Bound the
        # influence of a few of these, giving landmark steps their own support.
        unary=np.empty((n,k),float)
        delta=np.maximum(sh.area(cells),1e-6)
        total=np.bincount(cell,minlength=n)
        factor=delta/np.maximum(1,total)
        ii,jj=self.pixel(u,v)
        for a,(cx,cz,y) in enumerate(self.planes):
            d=np.abs(X*cx+Z*cz+y-Y)
            loss=.24*np.clip(d/self.tol-.39,0,1)+.59*np.minimum(1.45,d)+.144*(labels!=a)
            dist=cv2.distanceTransform((self.labels!=a).astype('uint8'),cv2.DIST_L2,3)[ii,jj]*self.res
            unary[:,a]=factor*np.bincount(cell,weights=loss,minlength=n)+delta*np.clip(dist*.048,0,1.35)
        links=[];seen={}
        for i,poly in enumerate(cells):
            xy=poly.exterior.coords
            for a,b in zip(xy,xy[1:]):
                pair=(a,b) if a<b else (b,a)
                j=seen.pop(pair,-1)
                if j==-1:seen[pair]=i
                else:
                    w=math.hypot(a[0]-b[0],a[1]-b[1])
                    if w>.0001:links.append([i,j,w,*a,*b])
        if not links:return choice
        data=np.array(links)
        ii,jj=data[:,:2].astype(int).T
        width=data[:,2]
        p,q=data[:,3:5],data[:,5:7]
        nn=np.column_stack((p[:,1]-q[:,1],q[:,0]-p[:,0]))/width[:,None]
        def peak(coords):
            v,u=self.pixel(*coords.T)
            return self.surface[v.clip(0,self.x.shape[0]-1),u.clip(0,self.x.shape[1]-1)]
        a=(p+q)*.5
        strong=np.abs(peak(a+nn*self.res*1.65)-peak(a-nn*self.res*1.65))>max(.87,2*self.res)
        # The analytical intersection is the best possible line for two
        # slopes which meet continuously. Vertical steps align to jumps.
        y1=p@self.planes[:,:2].T+self.planes[:,2]
        y2=q@self.planes[:,:2].T+self.planes[:,2]
        scale=np.maximum(.283,self.res*.52)*width
        base=scale*np.where(strong,.51,1.)
        neighbours=[set() for _ in cells]
        for a,b in zip(ii,jj):neighbours[a].add(b);neighbours[b].add(a)
        colour=np.full(n,-1)
        for i in np.argsort(-delta):
            taken=set(colour[list(neighbours[i])])
            z=0
            while z in taken:z+=1
            colour[i]=z
        chunks=[]
        for a in range(max(colour)+1):
            va=np.flatnonzero(colour==a)
            ia=np.flatnonzero(colour[ii]==a); ib=np.flatnonzero(colour[jj]==a)
            rows=np.r_[ia,ib]
            dest=np.searchsorted(va,np.r_[ii[ia],jj[ib]])
            src=np.r_[jj[ia],ii[ib]]
            chunks.append((va,rows,dest,src))
        for _ in range(6):
            old=choice.copy()
            for va,rows,dest,src in chunks:
                other=choice[src]
                same1=np.abs(y1[rows]-y1[rows,other,None])<.028
                same2=np.abs(y2[rows]-y2[rows,other,None])<.028
                costs=np.where(same1&same2,np.minimum(base[rows,None],.073*scale[rows,None]),base[rows,None])
                costs[np.arange(len(other)),other]=0
                opt=unary[va].copy()
                np.add.at(opt,dest,costs)
                choice[va]=opt.argmin(axis=1)
            if np.array_equal(choice,old):break
        return choice

    def merge_unobserved(self,regions):
        # Read the *observed* return count in each disconnected piece.
        # A masked crown or a few wall echoes must not pull a remote eave
        # into the middle of an otherwise well supported plane.
        gx,gz,gy=self.x[self.good],self.z[self.good],self.h[self.good]
        for _ in range(3):
            labels,polys=zip(*regions)
            labels=np.asarray(labels)
            area=sh.area(polys)
            index=sh.STRtree(polys)
            pts,cells=index.query(sh.points(gx,gz),predicate='within')
            samples=np.bincount(cells,minlength=len(area))
            a,b,c=self.planes[labels[cells]].T
            error=np.abs(a*gx[pts]+b*gz[pts]+c-gy[pts])
            match=np.bincount(cells,weights=error<self.tol*2.05,minlength=len(area))
            bad=(area<.43)|((area<10)&((match<4)|(match<.126*area/self.res**2)))|((area<4.)&(match<.27*samples))
            # A sparse set of wall or canopy echoes can project a steep
            # plane through the terrain. Require nearby ground observations
            # and low support before continuing a neighbour across it.
            if getattr(self,'grade',None) is not None:
                suspect=(area<84.)&((match<.225*area/self.res**2)|(match<.36*samples))
                for j in np.flatnonzero(suspect&~bad):
                    xy=sh.get_coordinates(polys[j])
                    d,k=self.grade.query(xy,k=5,workers=1)
                    h=np.median(self.ground[k,2],axis=1)
                    y=xy@self.planes[labels[j],:2]+self.planes[labels[j],2]
                    if np.any((d[:,-1]<2.04)&(y-h<1.61)):bad[j]=True
            if not bad.any():break
            changed=False
            for i in np.flatnonzero(bad):
                around=index.query(polys[i],predicate='touches')
                around=around[~bad[around]]
                if not len(around):continue
                w=sh.length(sh.intersection(polys[i],np.asarray(polys)[around]))
                if w.max()<.03:continue
                # Extend the best supported adjacent plane by boundary length.
                w=w*np.clip(match[around]/np.maximum(1,samples[around]),.48,1.)
                labels[i]=labels[around[np.argmax(w)]]
                changed=True
            if not changed:break
            regions=[]
            for k in np.unique(labels):
                group=sh.union_all(np.asarray(polys)[labels==k])
                regions.extend((int(k),poly) for poly in sh.get_parts(group))
        return regions

    def vectorize(self):
        cuts=self.lines()
        p=self.p
        polys=[p]
        if cuts:
            lines=[p.boundary]
            reach=np.linalg.norm(p.bounds)+1
            for a,b,c in cuts:
                lines.append(LineString([(-a*c-b*reach,-b*c+a*reach),(-a*c+b*reach,-b*c-a*reach)]))
            q=sh.get_parts(sh.polygonize(sh.get_parts(sh.node(sh.GeometryCollection(lines)))))
            polys=q[sh.contains(p,sh.point_on_surface(q))]
        polys=np.asarray(polys)
        u,v=sh.get_coordinates(sh.point_on_surface(polys)).T
        choice=self.sample(u,v)
        # Vote for the measured plane inside every atomic polygon.
        X,Z=self.x[self.inside],self.z[self.inside]
        ids,j=sh.STRtree(polys).query(sh.points(X,Z),predicate='within')
        count=np.zeros((len(choice),len(self.planes)),np.int32)
        np.add.at(count,(j,self.labels[self.inside][ids]),1)
        use=count.sum(1)>0;choice[use]=count[use].argmax(1)
        choice=self.regularize(polys,choice,count,ids,j)
        regions=[]
        for k in np.unique(choice):
            block=sh.union_all(polys[choice==k])
            for q in sh.get_parts(block):
                if q.area>1e-6:regions.append((int(k),q))
        self.cuts=cuts
        regions=self.merge_unobserved(regions)
        self.regions=regions
        return self

def key(r):
    h=2166136261
    rings=[r[1],*(r[11] if len(r)>11 and r[11] else [])]
    for i in [r[2],*(n for ring in rings for n in [len(ring),*ring])]:
        h=((h^(i&0xffffffff))*16777619)&0xffffffff
    return h

def simplify(q,tol=.14):
    regions=q.regions
    ids,polys=zip(*regions)
    if not sh.coverage_is_valid(polys):raise ValueError('non-manifold partition')
    polys=sh.coverage_simplify(polys,tol,simplify_boundary=False)
    # Preserve every source corner. Remove only intermediate collinear
    # vertices on the external cut, never the ends of internal joins.
    distinct={tuple(p) for p in sh.get_coordinates(q.p)}
    degree=defaultdict(set)
    for p in polys:
        for l in [p.exterior,*p.interiors]:
            for a,b in zip(l.coords,l.coords[1:]):
                degree[a].add(b);degree[b].add(a)
    def ring(l):
        out=[]
        for v in l.coords[:-1]:
            near=degree[v]
            if len(near)==2 and v not in distinct:
                (x,z),(u,w)=near
                det=(x-v[0])*(w-v[1])-(z-v[1])*(u-v[0])
                if abs(det)<1e-7:continue
            out.append(v)
        return out
    reduced=[Polygon(ring(p.exterior),list(map(ring,p.interiors))) for p in polys]
    # GEOS can regard a collapsed inner ring as valid while the
    # constrained triangulator expects actual vertices in every ring.
    if any(p.is_empty or any(h.is_empty for h in p.interiors) for p in reduced):
        raise ValueError('collapsed ring')
    if not all(sh.is_valid(reduced)) or not sh.coverage_is_valid(reduced):raise ValueError('loss of topology')
    return list(zip(ids,reduced))

def pack(q,r,o,R,ij,tol=.14):
    origin=1200*np.array([int(v) for v in ij.split('_')])
    height=defaultdict(dict);tris=[]
    q.patches=simplify(q,tol)
    for k,p in q.patches:
        a=sh.get_coordinates(sh.constrained_delaunay_triangles(p)).reshape(-1,4,2)[:,:3]
        y=a@q.planes[k,:2]+q.planes[k,2]
        m=np.rint((a@R.T+(o-origin))*1000).astype(int)
        for t,h in zip(m,y):
            pts=[tuple(v.tolist()) for v in t]
            det=(t[1,0]-t[0,0])*(t[2,1]-t[0,1])-(t[1,1]-t[0,1])*(t[2,0]-t[0,0])
            if det==0:continue
            for x,f in zip(pts,h):
                height[x][k]=float(f)
            if det>0:pts.reverse()
            tris.append((k,pts))
    start=0
    groups=[]
    for k,tri in tris:
        if start==0 or k!=last:
            x,z=R@q.planes[k,:2]
            groups.extend([start,round(x*10000),round(z*10000)])
        start+=3;last=k
    verts=[];idx={}
    for coord,g in height.items():
        intervals=[]
        for k,f in sorted(g.items(),key=lambda a:a[1]):
            if not intervals or f-intervals[-1][0][1]>.142:intervals.append([])
            intervals[-1].append((k,f))
        for group in intervals:
            for k,f in group:idx[coord,k]=len(verts)//3
            verts.extend([*coord,round(np.mean([x for k,x in group])*100)])
    indices=[idx[t,k] for k,tri in tris for t in tri]
    return [key(r),verts,indices,groups]

def emit(rows,dest):
    dest=Path(dest)
    dst=dest/'src/auckland/architecture-roof-survey-data.js'
    dst.parent.mkdir(parents=True,exist_ok=True)
    tmp=dst.with_suffix('.part')
    tmp.write_text('// Generated from LINZ building outlines and Auckland elevation survey.\nexport const surveyFacets={\n'+
                   ''.join('  "'+str(k)+'":'+json.dumps(v,separators=(',',':'))+',\n' for k,v in sorted(rows.items()))+'}\n')
    tmp.replace(dst)

def baseline_height(prior,xz):
    base=np.asarray(prior["triangles"],float).reshape(-1,3,3)
    A=np.concatenate([base[:,:,:2],np.ones((len(base),3,1))],axis=2)
    ok=np.abs(np.linalg.det(A))>1e-7
    base=base[ok]
    slopes=np.linalg.solve(A[ok],base[:,:,2:3]).squeeze(2)
    idx=sh.STRtree(sh.polygons(base[:,:,:2]))
    i,j=idx.query(sh.points(xz),predicate='covered_by')
    value=np.full(len(xz),-np.inf)
    np.maximum.at(value,i,np.sum(xz[i]*slopes[j,:2],axis=1)+slopes[j,2])
    # Footprints can grow during common reconciliation. Do not credit
    # the new roof with recovering formerly missing or unmodelled floor.
    if np.mean(np.isfinite(value))<.63:raise ValueError('prior area')
    return value

def assess(q,r,o,R,ij,data,holdout,prior,margin=.37):
    use=sh.contains_xy(q.p.buffer(-margin,join_style=2),holdout[:,0],holdout[:,1])
    xy=holdout[use,:2]
    if len(xy)<35:raise ValueError('sample size')
    xz=xy@R.T+(o-1200*np.array(list(map(int,ij.split('_')))))
    y=holdout[use,2]
    current=baseline_height(prior,xz)
    pts=np.asarray(data[1]).reshape(-1,3)*[.001,.001,.01]
    tris=pts[np.asarray(data[2]).reshape(-1,3)]
    A=np.concatenate([tris[:,:,:2],np.ones((len(tris),3,1))],axis=2)
    det=np.linalg.det(A)
    if np.any(det>=-1e-8):raise ValueError('inverted')
    slopes=np.linalg.solve(A,tris[:,:,2:3]).squeeze(2)
    idx=sh.STRtree(sh.polygons(tris[:,:,:2]))
    i,j=idx.query(sh.points(xz),predicate='covered_by')
    pred=np.full(len(y),-np.inf)
    np.maximum.at(pred,i,np.sum(xz[i]*slopes[j,:2],axis=1)+slopes[j,2])
    if not np.all(np.isfinite(pred)):raise ValueError('uncovered')
    def err(top):
        d=np.abs((top-y)[np.isfinite(current)])
        return [np.median(d),np.minimum(d,2).mean(),np.percentile(d,90),np.mean(d<.32),np.mean(d>2)]
    area=-det*.5
    pitch=np.linalg.norm(slopes[:,:2],axis=1)
    if abs(area.sum()-q.p.area)>max(.07,q.p.area*.00006):raise ValueError('area')
    return dict(training=round(q.coverage,3),n=int(np.isfinite(current).sum()),area=round(q.p.area),faces=len(tris),
        worst=round(float(pitch.max()),3),steep=round(float(area[pitch>1.25].sum()),3),
        old=[round(float(t),4) for t in err(current)],new=[round(float(t),4) for t in err(pred)])

def cloud(path):
    # Decode geometry and classes only. Limit the worker to one LAZ reader.
    select=laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    with laspy.open(path,laz_backend=laspy.LazBackend.Lazrs,decompression_selection=select) as src:
        data=[]
        for a in src.chunk_iterator(150000):
            good=np.isin(a.classification,(2,6))
            b=np.empty((good.sum(),4),dtype='f4')
            b[:,0]=np.asarray(a.x)[good]-1756000
            b[:,1]=5919600-np.asarray(a.y)[good]
            b[:,2]=np.asarray(a.z)[good]
            b[:,3]=np.asarray(a.classification)[good]
            data.append(b)
    return np.concatenate(data,axis=0)

def use_points(points,p,R,o):
    bounds=p.bounds
    candidate=(points[:,0]>=bounds[0]-1.8)&(points[:,0]<=bounds[2]+1.8)&(points[:,1]>=bounds[1]-1.8)&(points[:,1]<=bounds[3]+1.8)
    sample=points[candidate].astype(float)
    selected=sh.contains_xy(p,sample[:,0],sample[:,1])|(sample[:,3]==2)
    sample=sample[selected]
    sample[:,:2]=(sample[:,:2]-o)@R
    return sample

def rawfit(r,p,key,points,prior,ornaments=()):
    o,R=frame(p)
    cloud=use_points(points,p,R,o)
    p=transform(p,o,R)
    a=clean(cloud,p,r)
    for ring in ornaments:
        cap=transform(Polygon(ring),o,R)
        a=a[~sh.contains_xy(cap,a[:,0],a[:,1])]
    if len(a)<182:raise ValueError('too few classified returns')
    square=np.floor(a[:,:2]*2).astype(np.int64)
    test=(square[:,0]+3*square[:,1])%5==0
    if np.ptp(np.percentile(a[~test,2],[8,95]))<.72:raise ValueError('single height')
    q=Survey(p,a[~test],res=.285,tol=.115).observe_ground(cloud)
    gaps=q.unsupported(cloud)
    if gaps>max(21,.035*p.area):raise ValueError('missing footprint support')
    suppress(q)
    q.detect().vectorize()
    data=pack(q,r,o,R,key,tol=.29)
    check=assess(q,r,o,R,key,data,a[test],prior)
    check['missing']=round(gaps,2)
    return data,check

def load(fn):
    return json.loads(Path(fn).read_text()) if fn else {}
def save(fn,data):
    target=Path(fn)
    tmp=target.with_suffix('.part')
    tmp.write_text(json.dumps(data,separators=(',',':'))+'\n')
    tmp.replace(target)
def accept(s):
    old,new=s['old'],s['new']
    if s['training']<.27 or s['n']<130:return 'inadequate sample'
    if s['faces']>520 or s['worst']>1.72 or s['steep']>.16:return 'topology'
    if new[0]>.14 or new[1]>.445 or new[3]<.73 or new[4]>.155:return 'residual'
    if new[1]>.76*old[1] or new[1]>old[1]-.12 or new[3]<old[3] or new[2]>old[2]+1.25:return 'no improvement'
    return 'pass'
def build(files,dest,edits,academic,ornaments,limit=0,dry=False):
    t0=time.monotonic()
    root=Path(dest)
    root.mkdir(exist_ok=True,parents=True)
    ids=set(int(i) for page in academic.values() for i in page)
    by_tile={}
    wants=defaultdict(set)
    for box,(path,n) in headers(files).items():
        items=list(sites(box,ids,edits))
        print('tile',Path(path).name,n,len(items),flush=True)
        if not items:continue
        by_tile[path]=items
        for key,r,_ in items:wants[key].add(r[0])
    seed={k:sorted(v) for k,v in sorted(wants.items())}
    h=Path(__file__).with_name('roof-baseline.mjs')
    process=subprocess.run(['node',str(h),str(B)],input=json.dumps(seed),text=True,stdout=subprocess.PIPE,check=True)
    priors=json.loads(process.stdout)
    print('matches',len(priors),'in',len(by_tile),'tiles',flush=True)
    selected={}
    guards={}
    for path,items in by_tile.items():
        valid=[]
        for key,r,p in items:
            old=priors.get(str(r[0]))
            if old is None:continue
            if old['flags']:
                guards[r[0]]={**old,'sheet':key}
                continue
            valid.append((key,r,p))
        if valid:
            selected[path]=valid
            print('selected',Path(path).name,','.join(str(r[0]) for k,r,p in valid),flush=True)
    save(root/'protected.json',guards)
    if dry:return
    report={}
    records={}
    sheets=defaultdict(list)
    for index,(path,items) in enumerate(selected.items()):
        if limit and index>=limit:break
        allReturns=cloud(path)
        print('read',Path(path).name,len(allReturns),round(time.monotonic()-t0,2),flush=True)
        for name,r,p in items:
            site=r[0]
            old=priors[str(site)]
            status={k:v for k,v in old.items() if k not in ('triangles','flags')}
            status.update(sheet=name,tile=Path(path).name)
            try:
                data,stats=rawfit(r,p,name,allReturns,old,ornaments.get(str(site),()))
                decision=accept(stats)
                status.update(**stats,status=decision)
                if decision=='pass':
                    sheets[name].append(site)
                    records[site]=data
                print(name,site,decision,stats['faces'],stats['old'],stats['new'],stats['worst'],flush=True)
            except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:
                status.update(status='skip',reason=str(e))
                print(name,site,'skip',str(e),flush=True)
            report[site]=status
        del allReturns
        save(root/'report.json',report)
        save(root/'roof-fids.json',{k:sorted(v) for k,v in sorted(sheets.items())})
        emit(records,root)
    print('total',len(records),'of',len(report),'in',len(sheets),'pages',round(time.monotonic()-t0,2),flush=True)

if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('files',help='Text file listing Auckland 2024 LAZ tiles')
    a.add_argument('--out',type=Path,required=True)
    a.add_argument('--baseline',type=Path,default=B)
    a.add_argument('--replacements')
    a.add_argument('--institutions')
    a.add_argument('--ornaments')
    a.add_argument('--limit',type=int,default=0)
    a.add_argument('--dry',action='store_true')
    args=a.parse_args()
    B=args.baseline.expanduser().resolve(strict=True)
    files=[Path(s.strip()).expanduser() for s in Path(args.files).read_text().splitlines() if s.strip()]
    edits=load(args.replacements)
    if edits and all('_' in s for s in edits):
        edits={str(row[0]):row[2] for page in edits.values() for row in page}
    build(files,args.out,edits,load(args.institutions),load(args.ornaments),args.limit,args.dry)
