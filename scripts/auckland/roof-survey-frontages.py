"""Fit measured upper roofs, parapets and setbacks to an audited list of outlines.

    python scripts/auckland/roof-survey-frontages.py tiles.txt \
        --baseline ORIGINAL --cache LINZ --sites footprints.json \
        --replacements reconcile.json --ornaments exclusions.json --out SCRATCH

--plans accepts complete rows from a replacement-stage sheet keyed by page.
The original baseline may predate those rows. Each key in footprints.json is an outline id. Its value holds the sheet key
as 'sheet', optional integer 'stamp' and 'tiles', an ordered list of NZ survey
tile bounding boxes in local XZ metres. Use [] for the one-metre DSM. If
'tiles' is omitted, choose all overlapping local LiDAR files that jointly
cover the outline. tiles.txt contains one local LAS/LAZ file per line. LAS
names are ignored. Keep copies of the original coordinate system and datum.
No names, photographs or identifiers enter the fitting methods.

This tool writes a sparse additional packet. It never edits old survey
records or hooks the runtime. Keep the original custom rendering when
report.json lists protection flags. Scores for protected shells are
measured against the generic envelope only. Inspect street clearance and
existing detail before joining results to the survey and registration.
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


def points(path):
    # Classification and pulse multiplicity are encoded in the LAS base
    # stream. Neither imagery nor separate intensity channels are needed.
    select=rs.laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    with rs.laspy.open(path,laz_backend=rs.laspy.LazBackend.Lazrs,decompression_selection=select) as source:
        for part in source.chunk_iterator(150000):
            keep=np.isin(part.classification,(2,6))
            pts=np.empty((keep.sum(),5),dtype=np.float32)
            pts[:,0]=np.asarray(part.x)[keep]-1756000
            pts[:,1]=5919600-np.asarray(part.y)[keep]
            pts[:,2]=np.asarray(part.z)[keep]
            pts[:,3]=np.asarray(part.classification)[keep]
            pts[:,4]=np.asarray(part.number_of_returns)[keep]
            if len(pts):yield pts

def clips(path,polygons):
    bounds={i:np.array(p.bounds)+[-1.8,-1.8,1.8,1.8] for i,p in polygons.items()}
    selected=defaultdict(list)
    for raw in points(path):
        x,z=raw[:,:2].T
        l,r=x.min(),x.max();t,b=z.min(),z.max()
        for i,(x0,z0,x1,z1) in bounds.items():
            if x0>=r or z0>=b or x1<=l or z1<=t:continue
            ok=(x>x0)&(x<x1)&(z>z0)&(z<z1)
            if ok.any():selected[i].append(raw[ok])
    return {i:np.vstack(v) for i,v in selected.items()}

def planar(a,near=.158,slope=.908,k=20,mad=.14):
    # Test whether neighbouring returns span a surface in two dimensions,
    # allowing a slope but excluding near-vertical piles of wall returns.
    tree=rs.cKDTree(a[:,:2])
    keep=np.zeros(len(a),bool)
    for start in range(0,len(a),16384):
        piece=slice(start,start+16384)
        A=a[piece]
        d,idx=tree.query(A[:,:2],k=min(len(a),k),workers=1)
        P=a[idx]-A[:,None,:]
        x,z,y=np.moveaxis(P,2,0)
        valid=(d<1.19)&(np.abs(y)<near+d*slope)
        w=valid/(.39+d)
        n=w.sum(axis=1)
        mean=lambda v:np.sum(w*v,axis=1)/n
        u,v=mean(x),mean(z)
        xx,zz,xz=mean(x*x)-u*u,mean(z*z)-v*v,mean(x*z)-u*v
        minor=.5*(xx+zz-np.hypot(xx-zz,2*xz))
        h=mean(y)
        xy,zy=mean(x*y)-u*h,mean(z*y)-v*h
        D=np.maximum(1e-8,xx*zz-xz*xz)
        aa,bb=(zz*xy-xz*zy)/D,(xx*zy-xz*xy)/D
        offset=h-aa*u-bb*v
        err=mean((y-aa[:,None]*x-bb[:,None]*z-offset[:,None])**2)
        keep[piece]=(valid.sum(axis=1)>=6)&(minor>.0122)&((xx+zz)>.047)&(np.abs(offset)<2*mad)&(err<mad*mad)
    return keep

def held(a):
    m=np.floor(a[:,:2]*2).astype('i4')
    return (m[:,0]+3*m[:,1])%5==0

def returns(cloud):
    b=cloud[:,3]==6
    keep=~b.copy()
    m=cloud[b]
    if len(m)<175:raise ValueError('sparse returns')
    tree=rs.cKDTree(m[:,:2])
    ok=np.zeros(len(m),bool)
    for j in range(0,len(m),12288):
        piece=slice(j,j+12288)
        d,idx=tree.query(m[piece,:2],k=42,workers=1)
        ratio=(m[idx,4]>1).mean(axis=1)
        upper,lower=np.percentile(m[idx,2],[90,10],axis=1)
        ok[piece]=(ratio<.23)|((m[piece,2]<lower+1.38)&(upper-lower>2.1))|((upper-lower<.43)&(m[piece,4]==1))
    keep[b]=ok
    return cloud[keep]

def ceiling(a,k=11,r=.47,count=3):
    # A pitched return is dark under a wall or roof edge when several
    # neighbouring pulses end high above the candidate support plane.
    tree=rs.cKDTree(a[:,:2])
    keep=np.ones(len(a),bool)
    for j in range(0,len(a),12288):
        piece=slice(j,j+12288)
        d,idx=tree.query(a[piece,:2],k=k,workers=1)
        y=a[idx,2]-a[piece,None,2]
        keep[piece]=((d<r)&(y>.56+1.9*d)).sum(axis=1)<count
    return keep

def modes(x,d,y,w):
    # Evaluate vertical support on each horizontal facade sample.
    u=np.floor(x/.83).astype(int)
    h=np.floor(y/.67).astype(int)
    z=np.rint(d/.12).astype(int)
    lengths=round(w/.83)
    bins=np.arange(-4,56)
    ncells=np.zeros((len(bins),lengths+1),int)
    for i,b in enumerate(bins):
        mask=(np.abs(z-b)<=1)&(u<=lengths)
        code=np.unique(u[mask]*4096+h[mask])
        ncells[i]=np.bincount(code//4096,minlength=lengths+1)
    spread=np.maximum(ncells-2,0)
    strength=(spread>=2).mean(axis=1)*np.sqrt(np.minimum(5,spread).mean(axis=1))
    ids=np.argsort(strength)[::-1]
    found=[]
    for i in ids:
        if strength[i]<.075:continue
        q=.12*bins[i]
        if any(abs(val[0]-q)<.6 for val in found):continue
        v=y[np.abs(d-q)<.22]
        cap=y[(d-q>.23)&(d-q<1.53)]
        end=d[(np.abs(d-q)<.22)&(y>np.percentile(v,10))&(y<np.percentile(v,90))]
        if not len(cap) or not len(end):continue
        found.append([np.median(end),strength[i],*np.percentile(v,[5,95]),*np.percentile(cap,[25,50,75])])
    return np.array(found)

def interval(x,d,y,of,w):
    # The ensemble of individual counts may favour the wall. Collect
    # horizontal consensus within narrow runs before taking overall modes.
    use=(d<of-.23)
    X,Y=x[use],y[use]
    if len(X)<w*2.6:return []
    breaks=np.linspace(0,w,1+max(2,round(w/.41)))
    vals=[]
    for a,b in zip(breaks,breaks[1:]):
        h=Y[np.abs(X-(a+b)*.5)<1.475]
        if len(h)<5:continue
        q=np.unique(np.rint(h*8))*.125
        hit=np.abs(q[:,None]-h)<.14
        n=hit.sum(axis=1)
        strong=n>=max(4,.69*n.max(),.292*len(h))
        if not strong.any():continue
        m=np.flatnonzero(strong)[-1]
        height=np.median(h[hit[m]])
        near=np.abs(h-height)<.126
        v=np.median(h[near])
        vals.append((a,b,v))
    if not vals:return []
    spans=[]
    for a,b,v in vals:
        if spans and a-spans[-1][1]<.87 and abs(v-spans[-1][2])<.183:
            spans[-1][1]=b
        else:spans.append([a,b,v])
    spans=[q for q in spans if q[1]-q[0]>1.36]
    for j,(a,b,v) in enumerate(spans):
        if j and a-spans[j-1][1]<1.31:
            a=(a+spans[j-1][1])*.5
            spans[j-1][1]=a
        if a<.99:a=0.
        if w-b<.99:b=w
        h=Y[(X>a)&(X<b)]
        near=h[np.abs(h-v)<.18]
        if len(near)<4 or len(near)<len(h)*.289:
            spans[j]=[a,b,np.nan];continue
        spans[j]=[float(a),float(b),float(np.median(near))]
    return [q for q in spans if np.isfinite(q[2])]

def fascias(p,cloud):
    q=np.array(p.exterior.coords)
    src=cloud[cloud[:,3]==6]
    for pos,(a,b) in enumerate(zip(q,q[1:])):
        w=np.linalg.norm(b-a)
        if w<5.5:continue
        u=(b-a)/w
        n=np.array([-u[1],u[0]])*(1 if p.exterior.is_ccw else -1)
        pts=src[:,:2]-a
        t,s=pts@u,pts@n
        use=(t>0)&(t<w)&(s>=0)&(s<7.85)
        if use.sum()<w*5:continue
        x,d,y=t[use],s[use],src[use,2]
        modeset=modes(x,d,y,w)
        if not len(modeset):continue
        offset,strength,*hi=modeset[0]
        if strength<.415:continue
        if (src[use,4][d<offset+.4]==1).mean()<.485:continue
        if hi[1]-hi[0]<3:continue
        spans=[]
        if .68<offset<5.6 and strength>.67 and hi[1]-hi[0]>5.4:
            spans=interval(x,d,y,offset,w)
            if sum(b-a for a,b,_ in spans)<.73*w:spans=[]
            if spans and np.percentile([q[2] for q in spans],70)>hi[1]+.34:spans=[]
            if spans:
                ys=[q[2] for q in spans]
                if np.ptp(ys)>8.5:spans=[]
                elif hi[3]-np.median(ys)<1.85 and (hi[1]-hi[0]<20 or strength<1.0):spans=[]
            inside=y[(d>offset+.84)&(d<offset+2.26)]
            if len(inside)>16:hi[3]=np.median(inside)
        yield pos,a,u,n,w,offset,strength,hi,spans

class Rise(rs.Survey):
    def ledges(self,features):
        self.newLines=[]
        probes=[]
        for pos,a,u,n,w,offset,score,hi,spans in features:
            if not spans:continue
            key=a@n+offset
            self.newLines.append([*n,-key])
            vals=[]
            for start,stop,y in spans:
                for t in [start,stop]:
                    if t>1. and t<w-1 and t not in vals:
                        self.newLines.append([*u,-(a@u+t)])
                        vals.append(t)
                probes.append((score,a,u,n,start,stop,offset,y,hi[3]))
        self.probes=sorted(probes,key=lambda k:k[0])
        return self
    def lines(self):
        original=super().lines()
        if not self.newLines:return original
        lines=[]
        for x,z,c in [*self.newLines,*original]:
            if x<-.5 or z<-.5 and abs(x)<.5:x,z,c=-x,-z,-c
            if any(abs(x-d)+abs(z-e)<.031 and abs(c-f)<.574 for d,e,f in lines):continue
            lines.append((x,z,c))
        return lines[:94]
    def regularize(self,cells,*a):
        self.cells=cells
        return super().regularize(cells,*a)
    def vectorize(self):
        super().vectorize()
        if not self.probes:return self
        ids,polys=zip(*self.regions)
        cells=self.cells
        centers=sh.point_on_surface(cells)
        k=sh.STRtree(polys)
        group,labels=k.query(centers,predicate='covered_by')
        if len(np.unique(group))<len(cells):raise ValueError('ledge coverage')
        assigned=np.full(len(cells),-1,int)
        assigned[group]=np.asarray(ids)[labels]
        xy=sh.get_coordinates(centers)
        extend={}
        for score,a,u,n,start,stop,offset,y,upper in self.probes:
            d=(xy-a)@n
            t=(xy-a)@u
            use=(t>start-1e-6)&(t<stop+1e-6)&(d<offset)&(d>=-1e-7)
            if not use.any():continue
            if y not in extend:
                extend[y]=len(self.planes)
                self.planes=np.vstack([self.planes,[0,0,y]])
            assigned[use]=extend[y]
            # A weak lower cornice can extend just *behind* a projecting
            # parapet. Continue the observed upper plane to the measured
            # wall if the overlap is narrow and cuts below the ledge.
            behind=(t>start)&(t<stop)&(d>=offset)&(d<offset+1.3)
            h=xy[:,0]*self.planes[assigned,0]+xy[:,1]*self.planes[assigned,1]+self.planes[assigned,2]
            behind &= (h<y-1.4)|((d<offset+.69)&(upper>y+3.8)&(h<y+.35))
            for j in np.flatnonzero(behind):
                sd=(sh.get_coordinates(cells[j])-a)@n
                if sd.min()>offset+.06 or sd.max()>offset+1.71:continue
                inner=xy[j]+n*(offset+1.89-d[j])
                hit=k.query(sh.Point(inner),predicate='within')
                if len(hit)!=1:continue
                label=ids[hit[0]]
                value=self.planes[label]@[inner[0],inner[1],1.]
                if abs(value-upper)<1.17 and value>y+.24:assigned[j]=label
        regions=[]
        for j in np.unique(assigned):
            region=sh.union_all(cells[assigned==j])
            for part in sh.get_parts(region):
                if part.area>1e-6:regions.append((j,part))
        self.regions=regions
        return self

def laser(params,method,risers):
    r,p,o,R,key,cloud,train,test,bench,prev=params
    res,tol,near,slope,mad,steep,trim=method
    spread=np.ptp(np.percentile(train[:,2],[3,97]))
    if any(q[-1] for q in risers):train=train[ceiling(train,14,.46,3)]
    subset=train[planar(train,near,slope,22,mad)]
    q=Rise(p,subset,res=res,tol=tol,steep=steep).observe_ground(cloud).ledges(risers)
    gap=q.unsupported(cloud)
    if gap>max(21,.065*p.area):raise ValueError('gap '+str(round(gap)))
    if trim:rs.suppress(q)
    q.detect().vectorize()
    record=rs.pack(q,r,o,R,key,tol=.31)
    score=rs.assess(q,r,o,R,key,record,bench,prev,margin=.52)
    full=rs.assess(q,r,o,R,key,record,test,prev,margin=.37)
    wall={str(pos):dict(d=round(float(of),3),support=round(float(s),3),
                      low=round(float(h[0]),2),top=round(float(h[1]),2),upper=round(float(h[3]),2),
                      ledges=[[round(v,3) for v in q] for q in spans])
          for pos,a,u,n,w,of,s,h,spans in risers}
    return record,dict(**score,all=full['new'],sites=len(bench),ratio=round(len(bench)/len(test),3),wall=wall)

def raster(d,r,p,old,ornaments):
    o,R=rs.frame(p)
    a,b,ground,density,veg=d.local(p,o,R,ornaments)
    if density<.762 or veg>.213:raise ValueError(f'sparse {density:.2f} trees {veg:.2f}')
    local=rs.transform(p,o,R)
    if len(b)<60:
        z=np.vstack([a,b])
        cells=np.floor(z[:,:2]@R.T+o).astype(int)
        period=max(2,min(5,round(len(z)/62)))
        keep=(cells[:,0]+(3 if period!=3 else 2)*cells[:,1])%period==0
        a,b=z[~keep],z[keep]
        if len(b)<42:raise ValueError('small sample')
    q=rs.Survey(local,a,res=1.,tol=.225,steep=True).observe_ground(ground)
    gaps=q.unsupported(ground)
    if gaps>max(14,.027*local.area):raise ValueError('missing footprint support')
    rs.suppress(q)
    q.detect().vectorize()
    data=rs.pack(q,r,o,R,d.name,tol=.479)
    s=rs.assess(q,r,o,R,d.name,data,b,old,margin=.61)
    s.update(density=round(float(density),3),vegetation=round(float(veg),3),missing=round(gaps,2))
    edge=grid.clearance(d,data)
    s.update(low=round(float(edge.min()),3),height=round(float(edge.max()),3))
    s['status']=grid.accept(s)
    s['minHeight']=s.pop('low')
    return data,s

def quality(s):
    if s['source']=='grid':return s['status']
    a,b=s['old'],s['new']
    if s['training']<.26 or s['n']<130:return 'sample'
    if s['worst']>2.02 or s['steep']>.25*s['area'] or s['faces']>min(640,86+.245*s['area']):return 'complex'
    if b[0]>.12 or b[1]>.251 or b[2]>.81 or b[3]<.875 or b[4]>.082:return 'residual'
    if b[1]>.66*a[1] or b[1]>a[1]-.145 or b[3]<a[3]+.11:return 'weak gain'
    if s['all'][3]<.55:return 'mixed'
    return 'pass'

def measured(source,r,key,p,old,ornaments):
    o,R=rs.frame(p)
    cloud=rs.use_points(source,p,R,o)
    p=rs.transform(p,o,R)
    # Always reserve complete half-metre patches, including all co-located
    # echoes, before the outlier tests or the vertical support estimates.
    raw=rs.clean(cloud,p,r)
    learn=cloud[(cloud[:,3]==2)|~held(cloud)]
    train=returns(learn)
    exp=rs.clean(train,p,r)
    for ring in ornaments:
        cap=rs.transform(sh.Polygon(ring),o,R)
        raw=raw[~sh.contains_xy(cap,raw[:,0],raw[:,1])]
        exp=exp[~sh.contains_xy(cap,exp[:,0],exp[:,1])]
    if len(exp)<174:raise ValueError('sparse')
    test=held(raw)
    benchmark=raw[test&planar(raw,.19,1.86,22,.142)]
    params=r,p,o,R,key,train,exp,raw[test],benchmark,old
    risers=list(fascias(p,learn))
    spread=np.ptp(np.percentile(exp[:,2],[3,97]))
    # The larger support is less sensitive to isolated plant returns on
    # high-rise buildings. Small pitched roofs retain their short ridges.
    styles={
      'pitched':(.32,.116,.19,1.79,.14,True,True),
      'broad':(.4,.177,.145,1.85,.105,True,False),
      'dense':(.29,.151,.19,1.79,.121,True,False)}
    order=['broad','dense','pitched'] if spread>17.5 else ['pitched','broad','dense']
    error='topology'
    for name in order:
        try:
            rec,s=laser(params,styles[name],risers)
            if s['worst']>2.28:continue
            s['fit']=name
            return rec,s
        except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:
            error=str(e)
    raise ValueError(error)

def replacements(path):
    if not path:return {}
    data=rs.load(path)
    if not any('_' in name for name in data):return data
    return {str(edit[0]):edit[2] for page in data.values() for edit in page}

def required(pool,p,requested):
    # Match to geographic coverage, not local nicknames or absolute paths.
    if requested is not None:return [tuple(a) for a in requested]
    found=sorted(a for a in pool if sh.box(*a).intersection(p).area>0)
    complete=found and sh.union_all([sh.box(*a) for a in found]).buffer(.15).covers(p)
    return found if complete else []

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tiles',type=Path)
    cli.add_argument('--baseline',type=Path,required=True)
    cli.add_argument('--cache',type=Path,required=True)
    cli.add_argument('--sites',type=Path,required=True)
    cli.add_argument('--out',type=Path,required=True)
    cli.add_argument('--replacements',type=Path)
    cli.add_argument('--plans',type=Path)
    cli.add_argument('--ornaments',type=Path)
    args=cli.parse_args()
    rs.B=args.baseline.resolve()
    root=args.out.resolve()
    root.mkdir(parents=True,exist_ok=True)
    sys.path.insert(0,str(rs.B/'scripts/auckland'))
    import sample
    sample.layer=lru_cache(2)(sample.layer.__wrapped__)
    sample.photo=lru_cache(12)(sample.photo.__wrapped__)
    edits=replacements(args.replacements)
    exclusions=rs.load(args.ornaments) if args.ornaments else {}
    tiles=rs.headers([t for t in args.tiles.read_text().splitlines() if t])
    sites=rs.load(args.sites)
    additions={(s,int(r[0])):r for s,v in rs.load(args.plans).items() for r in v} if args.plans else {}
    pages=defaultdict(list)
    use=defaultdict(dict)
    pending,plans,rows,packets,reports,skipped={},{},{},{},{},{}
    for key,item in sites.items():
        id=int(key)
        page=item['sheet']
        row=additions.get((page,id)) or rs.rows(page).get(id)
        if row is None:
            skipped[key]='missing'
            continue
        row=row.copy()
        row[1]=edits.get(key,row[1])
        if not row[1] or item.get('stamp',rs.key(row))!=rs.key(row):
            skipped[key]='stale'
            continue
        p=rs.shape(row,page)
        if not p.is_valid:
            skipped[key]='invalid'
            continue
        boxes=required(tiles,p,item.get('tiles'))
        if any(b not in tiles for b in boxes):
            skipped[key]='missing source'
            continue
        rows[key]=row
        pages[page].append(id)
        pending[key]=boxes
        plans[key]=p
        for box in boxes:use[box][key]=p
    # The comparison sampler also supplies protection flags. Passing explicit
    # rows measures nominal envelopes after any changes to the outline.
    cmd=['node',str(F/'roof-baseline.mjs'),str(rs.B),'--projection']
    source=json.dumps(dict(pages=pages,rows=rows))
    proc=subprocess.run(cmd,input=source,text=True,stdout=subprocess.PIPE,check=True)
    priors=json.loads(proc.stdout)
    accepted=defaultdict(list)
    def fit(key,points=None):
        row=rows[key]
        p=plans[key]
        sheet=sites[key]['sheet']
        caps=exclusions.get(key,())
        old=priors.get(key)
        try:
            if not old or not old.get('triangles'):raise ValueError('no nominal baseline')
            if points is None:
                griddata=grid.DSM(sheet,sample,args.cache)
                rec,s=raster(griddata,row,p,old,caps)
                s['source']='grid'
            else:
                rec,s=measured(points,row,sheet,p,old,caps)
                s['source']='points'
            s['quality']=quality(s)
            reports[key]=dict(sheet=sheet,stamp=rec[0],protected=sorted(set(old['flags'])),**s)
            if s['quality']=='pass':
                packets[int(key)]=rec
                accepted[sheet].append(int(key))
        except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:
            skipped[key]=str(e)
    cache=defaultdict(dict)
    for box,polygons in use.items():
        chosen=clips(tiles[box][0],polygons)
        for key in polygons:
            if key in skipped:continue
            if key not in chosen:
                skipped[key]='empty source'
                cache.pop(key,None)
                continue
            cache[key][box]=chosen[key]
            if len(cache[key])==len(pending[key]):
                pieces=cache.pop(key)
                fit(key,np.vstack([pieces[b] for b in pending[key]]))
    for key,boxes in pending.items():
        if not boxes:fit(key)
    rs.save(root/'report.json',reports)
    rs.save(root/'skipped.json',skipped)
    rs.save(root/'roof-fids.json',{p:sorted(v) for p,v in accepted.items()})
    rs.emit(packets,root)
    print(len(sites),'requested,',len(packets),'accepted for projection,',len(skipped),'skipped')

if __name__=='__main__':main()
