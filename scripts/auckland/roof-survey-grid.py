"""Validate additional public roofs using the native one metre DSM.
Use the institutional classification audit and original measurement cache
to add roofs outside the verified LAZ coverage. Run after roof-survey.py.

  python scripts/auckland/roof-survey-grid.py --cache CACHE --baseline BASE \
      --existing DENSE --institutions fids.json --matches matches.json \
      --replacements reconcile.json --ornaments exclusions.json --out RESULT

The two use files are the audit output of institution-use.mjs. DENSE is
the first pass directory, BASE the same unmodified measurement baseline.
RESULT includes both sets of measurements and their shared registration
list. Dense roofs always take precedence. No raw tile is modified.
"""
from collections import defaultdict,Counter
from pathlib import Path
import argparse,importlib.util,json,subprocess,sys,time
F=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('roof_survey',F/'roof-survey.py')
rs=importlib.util.module_from_spec(spec)
spec.loader.exec_module(rs)
from functools import lru_cache
import numpy as np,cv2,shapely as sh
from scipy.ndimage import map_coordinates
class DSM:
    def __init__(self,key,sample,root):
        i,j=map(int,key.split('_'))
        pad=80
        self.origin=np.array([1200*i-pad,1200*j-pad])
        self.name=key
        dem,height,rgb=sample.gather(root,(i,j),pad,False)
        self.ground=cv2.resize(dem,height.shape[::-1])
        # Invert the .16 m bias used when compressing terrain offsets
        # in source.py. The archive stores the full metre DSM in this grid.
        self.y=self.ground+height+.16
        red,green,blue=np.moveaxis(rgb,-1,0)
        veg=(green>1.107*red)&(green>1.256*blue)
        self.leaves=cv2.resize(veg.astype('uint8'),height.shape[::-1],interpolation=cv2.INTER_NEAREST)>0
        self.valid=(height>1.68)&(height<47.)&~self.leaves
    def local(self,p,o,R,omit=(),offset=(.5,.5)):
        l,t,r,b=(np.array(p.bounds)-np.tile(self.origin,2)+np.array([-4,-4,4,4])).astype(int)
        if l<0 or t<0 or r>self.ground.shape[1] or b>self.ground.shape[0]:
            raise ValueError('border')
        i,j=np.mgrid[t:b,l:r]
        x,z=j+self.origin[0]+offset[0],i+self.origin[1]+offset[1]
        inner=sh.contains_xy(p,x,z)
        for ring in omit:inner&=~sh.contains_xy(sh.Polygon(ring),x,z)
        valid=inner&self.valid[i,j]
        verts=np.c_[x[valid],z[valid],self.y[i[valid],j[valid]]]
        ground=np.c_[x.ravel(),z.ravel(),self.ground[i,j].ravel(),np.full(i.size,2.)]
        verts[:,:2]=(verts[:,:2]-o)@R
        ground[:,:2]=(ground[:,:2]-o)@R
        test=((j[valid]+3*i[valid])%7==0)
        return verts[~test],verts[test],ground,valid.sum()/p.area,np.sum(inner&self.leaves[i,j])/p.area

def clearance(d,data):
    a=np.asarray(data[1]).reshape(-1,3)*[.001,.001,.01]
    # Sheet-relative coordinates plus the survey apron. Height posts
    # represent cell centres; interrogate the edges of the real eaves.
    uv=a[:,1::-1]+79.5
    h=map_coordinates(d.ground,uv.T,order=1,mode='nearest')
    return a[:,2]-h

def index(pages,institutions,edits,prior):
    eligible={v for ids in institutions.values() for v in ids}
    work=defaultdict(list)
    for sheet in pages:
        for r in rs.rows(sheet).values():
            if str(r[0]) in prior:continue
            if not rs.eligible(r,eligible) or r[6] in (1,2,9):continue
            if r[3]>195 or max([t[0] for t in (r[10] or [])] if len(r)>10 and r[10] else [0])>240:continue
            p=edits.get(str(r[0]),r[1])
            if not p or len(p)>406:continue
            r=r.copy();r[1]=p
            poly=rs.shape(r,sheet)
            if 350<=poly.area<=6500 and poly.is_valid:work[sheet].append((r,poly))
    return work

def fit(d,r,p,old,ornaments):
    o,R=rs.frame(p)
    a,b,ground,density,veg=d.local(p,o,R,ornaments)
    if density<.873 or veg>.079:raise ValueError('sparse')
    if np.ptp(np.percentile(a[:,2],[8,95]))<.83:raise ValueError('single height')
    local=rs.transform(p,o,R)
    if not len(b):raise ValueError('no holdout')
    # Skip footprints whose existing stepped or measured surface
    # already explains the survey to within the raster's precision.
    xy=(b[:,:2]@R.T+o)-(d.origin+80)
    h=rs.baseline_height(old,xy)
    pre=np.abs(h-b[:,2])
    if np.median(pre)<.29 and np.minimum(pre,2).mean()<.39:raise ValueError('prior good')
    if np.mean(pre>10)>.27:raise ValueError('large mismatch')
    q=rs.Survey(local,a,res=1.,tol=.225).observe_ground(ground)
    gaps=q.unsupported(ground)
    if gaps>max(14,.027*local.area):raise ValueError('missing footprint support')
    rs.suppress(q)
    q.detect().vectorize()
    data=rs.pack(q,r,o,R,d.name,tol=.479)
    s=rs.assess(q,r,o,R,d.name,data,b,old,margin=.61)
    s.update(density=round(float(density),3),vegetation=round(float(veg),3),missing=round(gaps,2))
    edge=clearance(d,data)
    s.update(low=round(float(edge.min()),3),height=round(float(edge.max()),3))
    return data,s

def accept(s):
    old,new=s['old'],s['new']
    if s['training']<.575 or s['n']<35:return 'sample'
    if s['faces']>min(400,52+.182*s['area']) or s['worst']>1.34 or s['steep']>.04:return 'topology'
    if s['low']<1.81 or s['height']>25.5:return 'outside'
    if new[0]>.205 or new[1]>.341 or new[3]<.73 or new[4]>.079:return 'residual'
    if new[1]>.654*old[1] or new[1]>old[1]-.175:return 'no improvement'
    if new[0]>old[0]-.088 or new[3]<old[3]+.145 or new[2]>old[2]+.33:return 'weak improvement'
    return 'pass'

def extension(matches,schools,old,count):
    # Prioritise districts where several verified institutional footprints
    # share one survey crop. Every roof must independently pass the fit.
    votes=Counter()
    for key,id,role,ways,kind,coverage,use,area,*_ in matches:
        if key not in schools and key not in old and use==7 and area>=410:
            votes[key]+=1
    return sorted(votes,key=lambda k:(-votes[k],k))[:count]

def packet(root):
    data=Path(root)/'src/auckland/architecture-roof-survey-data.js'
    return {int(row.split('"')[1]):json.loads(row.split(':',1)[1].rstrip(','))
            for row in data.read_text().splitlines() if row.startswith('  "')}

def combine(out,existing,matches,records,report,limit):
    sheets=defaultdict(list)
    base=packet(existing)
    dense=rs.load(existing/'report.json')
    mapping={fid:row for row in matches for fid in [row[1]]}
    if base.keys()&records.keys():raise ValueError('already reconstructed')
    # Reserve one high-value fit per newly served sheet, then favour large
    # improvements backed by high-quality cells and an economical mesh.
    def rank(fid):
        v=report[fid]
        score=(v['old'][1]-v['new'][1])*(v['new'][3]**2)
        return -score*np.sqrt(v['area'])/(1+v['faces']*.0038),fid
    perPage=defaultdict(list)
    for fid in sorted(records,key=rank):perPage[report[fid]['sheet']].append(fid)
    first=[q[0] for q in perPage.values()]
    rest=sorted((f for q in perPage.values() for f in q[1:]),key=rank)
    selected=set((first+rest)[:limit])
    for fid,v in records.items():
        if fid in selected:base[fid]=v
        else:report[fid]['status']='budget'
    audit={}
    for fid,record in sorted(base.items()):
        sparse=fid in selected
        q=report[fid] if sparse else dense[str(fid)]
        sheets[q['sheet']].append(fid)
        source='LINZ' if fid>0 else 'OSM' if fid>-90000000000 else 'inferred'
        ref=mapping.get(fid)
        ways=ref[3] if ref else []
        match=ref[4] if ref else ''
        if source=='OSM':
            if -fid not in ways:ways=[-fid,*ways]
            if not match:match='way'
        # Campus associations document use, not ownership of a roof.
        audit[fid]=dict(page=q['sheet'],stamp=record[0],source=source,
             survey='grid' if sparse else 'points',relation=match,ways=ways)
    rs.save(out/'report.json',report)
    rs.save(out/'sources.json',audit)
    rs.save(out/'roof-fids.json',{k:sorted(v) for k,v in sorted(sheets.items())})
    rs.emit(base,out)
    print('combined',len(base),'full',len(base)-len(selected),'grid',len(selected),'sheets',len(sheets),flush=True)

def run(a):
    t0=time.monotonic()
    rs.B=a.baseline.resolve(strict=True)
    sys.path.insert(0,str(rs.B/'scripts/auckland'))
    import sample
    sample.layer=lru_cache(2)(sample.layer.__wrapped__)
    sample.photo=lru_cache(12)(sample.photo.__wrapped__)
    schools=rs.load(a.institutions)
    matches=rs.load(a.matches)
    served=rs.load(a.existing/'roof-fids.json')
    pages=a.pages.split(',') if a.pages else sorted(schools)+extension(matches,schools,served,a.extension)
    edits=rs.load(a.replacements)
    if edits and all('_' in s for s in edits):
        edits={str(row[0]):row[2] for page in edits.values() for row in page}
    ornaments=rs.load(a.ornaments)
    prior=rs.load(a.existing/'report.json')
    plan=index(pages,schools,edits,prior)
    entries={key:[r[0] for r,p in v] for key,v in plan.items()}
    source=F/'roof-baseline.mjs'
    raw=subprocess.run(['node',str(source),str(rs.B)],input=json.dumps(entries),text=True,stdout=subprocess.PIPE,check=True)
    priors=json.loads(raw.stdout)
    print('eligible',len(priors),'pages',len(entries),'mean',round(time.monotonic()-t0,2),flush=True)
    records={};report={}
    out=a.out
    out.mkdir(parents=True,exist_ok=True)
    for k,items in plan.items():
        candidates=[(r,p,priors[str(r[0])]) for r,p in items if str(r[0]) in priors]
        if not candidates:continue
        d=None
        summary=Counter()
        for r,p,old in candidates:
            id=r[0]
            status={v:t for v,t in old.items() if v!='triangles'}
            status.update(sheet=k,area=round(p.area))
            if old['flags'] or old['kind'] not in (3,4,5,6,7,8):status.update(status='protected')
            else:
                if d is None:d=DSM(k,sample,a.cache)
                try:
                    data,stats=fit(d,r,p,old,ornaments.get(str(id),()))
                    decision=accept(stats)
                    status.update(**stats,status=decision)
                    if decision=='pass':
                        records[id]=data
                except (ValueError,sh.errors.GEOSException,np.linalg.LinAlgError) as e:
                    status.update(status=str(e))
            summary[status['status']]+=1
            report[id]=status
        print('page',k,len(report),len(records),round(time.monotonic()-t0,2),dict(summary),flush=True)
    combine(out,a.existing,matches,records,report,a.limit)
    print('survey',len(records),'of',len(report),'elapsed',round(time.monotonic()-t0,2),flush=True)

if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--cache',type=Path,required=True)
    a.add_argument('--baseline',type=Path,required=True)
    a.add_argument('--existing',type=Path,required=True)
    a.add_argument('--out',type=Path,required=True)
    a.add_argument('--institutions',type=Path,required=True)
    a.add_argument('--replacements',type=Path)
    a.add_argument('--ornaments',type=Path)
    a.add_argument('--pages')
    a.add_argument('--extension',type=int,default=9)
    a.add_argument('--limit',type=int,default=200)
    a.add_argument('--matches',type=Path,required=True)
    run(a.parse_args())
