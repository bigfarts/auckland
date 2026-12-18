"""Joint grade estimation for all motorway links.

Share elevation constraints at genuine split nodes. A projected intersection
between different levels supplies no such constraint. Motorway tunnels use
a separate vertical profile constrained by the portals, not the roof above.
"""
from carriageway import *
from scipy.sparse import csr_matrix,coo_matrix,diags
from scipy.sparse.linalg import spsolve
import time

def sample_surface(root,stations):
    xz=stations[:,:2]
    dirs=stations[:,2:]
    catalogue=catalog(root)
    groups=defaultdict(list)
    for j,(x,z) in enumerate(xz):
        for src,key,left,top,w,h in catalogue.get((math.floor(x/1200),math.floor(z/1200)),[]):
            if not src.startswith('part') or not (left<=x<left+w and top<=z<top+h):continue
            groups[(src,key,left,top)].append(j)
    measured=np.full((len(xz),3,3),np.nan,dtype='f4')
    print('Survey sectors',len(groups),flush=True)
    for j,((src,key,x,z),ids) in enumerate(sorted(groups.items())):
        data=layer(root/'heights'/(key+'-'+src[-1]+'.npz'))
        if data is None:continue
        _,low,high,ty,tx,tv=data
        ids=np.array(ids)
        near=xz[ids]-[x,z]
        lateral=dirs[ids]
        along=lateral[:,::-1]*[-1,1]
        profiles=[]
        for o in [0,-3.19,3.19]:
            pts=near+lateral*o
            values=[];surface=[]
            for i in [-1.,0.,1.]:
                for k in [-1.1,0,1.1]:
                    p=pts+lateral*i+along*k
                    a=np.clip(np.floor(p[:,0]).astype(int),0,4799)
                    b=np.clip(np.floor(p[:,1]).astype(int),0,7199)
                    y=low[b//2,a//2]*.02
                    y[y< -15]=-2.15
                    values.append(y)
                    surface.append(y+high[b,a].astype('f4')**2/128.+.128)
            y=np.median(values,axis=0)
            topSurface=np.quantile(surface,.36,axis=0)
            error=np.std(surface,axis=0)
            profiles.append(np.column_stack((y,topSurface,error)))
        measure=np.stack(profiles,axis=1)
        take=(~np.isfinite(measured[ids,0,0]))|(measured[ids,0,0]<measure[:,0,0])
        measured[ids[take]]=measure[take]
        if j%20==0:print('height source',j,'of',len(groups))
    print('Missing',np.isnan(measured[:,0,0]).sum())
    # Boundary overlaps can fall just beyond the Council in the 1 km apron.
    good=np.isfinite(measured[:,0,0])
    for i in range(3):
        for k in range(3):measured[~good,i,k]=np.interp(np.flatnonzero(~good),np.flatnonzero(good),measured[good,i,k])
    return measured

def solve(traces,frame,raw):
    ix={};counts=defaultdict(list);codes=[];roads=[]
    for j,r in enumerate(traces):
        start=r['lo'];end=r['hi']
        ptr=[]
        for k in range(start,end):
            if k in (start,end-1):
                key=tuple(np.rint(frame[k,:2]*20).astype('i4'))
                idx=ix.setdefault(key,len(counts))
            else:idx=len(counts)
            ptr.append(idx);counts[idx].append(k);roads.append(j);codes.append(idx)
        r['ix']=np.array(ptr)
    m=len(counts)
    print('Level control',m,'knots')
    bare=raw[:,0,0].copy()
    sky=raw[:,0,1].copy()
    scatter=raw[:,0,2].copy()
    weight=np.ones_like(bare)
    heights=bare.copy()
    labels=np.zeros(len(frame),'i1')
    for row in traces:
        start,end=row['lo'],row['hi']
        span=slice(start,end)
        if row['f']&2:
            # Prioritise the deck return. Near a lorry or a gantry,
            # constrain with adjacent samples rather than the upper hit.
            heights[span]=np.maximum(bare[span],sky[span])
            weight[span]=np.maximum(.068,1/(1+scatter[span]**2))
            labels[span]=1
        if row['f']&4:
            labels[span]=-1
            weight[span]=0
    # A short run outside the regional elevation coverage on the
    # Waikato boundary has the raster no-data sentinel. Extrapolate the
    # last local road grade rather than pulling the motorway to sea level.
    for row in traces:
        if row['f']&6:continue
        span=slice(row['lo'],row['hi'])
        s=row['s']
        mask=bare[span] < -1.99
        if not np.any(mask):continue
        good=np.flatnonzero(~mask)
        if len(good)<4:continue
        h=heights[span]
        h[mask]=np.interp(s[mask],s[good],h[good])
        for i,j in [(good[0],good[min(len(good)-1,13)]),(good[-1],good[max(0,len(good)-14)])]:
            delta=s[i]-s[j]
            slope=np.clip((h[i]-h[j])/delta,-.065,.065)
            exterior=(s-s[i])*delta>0
            h[exterior]+=(s[exterior]-s[i])*slope
    # The open mapping of a covered trench sometimes ends inside its
    # concrete portal. Remove the abrupt jump onto the roof at either lip.
    portals=set()
    for row in traces:
        if row['f']&4:portals.update([row['ix'][0],row['ix'][-1]])
    for row in traces:
        if row['f']&6:continue
        for backwards in (True,False):
            ids=np.arange(row['lo'],row['hi'])
            if backwards:ids=ids[::-1]
            if row['ix'][-1 if backwards else 0] not in portals:continue
            ids=ids[:14]
            steps=np.flatnonzero(np.diff(bare[ids])< -1.08)
            if not len(steps):continue
            end=steps[-1]+1
            weight[ids[:end]]=0
            labels[ids[:end]]=-1
    # Follow rising carriageways beyond a mapped bridge edge until bare
    # earth and roadway coincide again, e.g. over a battered abutment.
    deckEdges=set()
    for row in traces:
        if row['f']&2:deckEdges.update((row['ix'][0],row['ix'][-1]))
    for row in traces:
        if row['f']&6:continue
        a,b=row['lo'],row['hi']-1
        for f in [False,True]:
            iv=row['ix'][-1 if f else 0]
            if iv not in deckEdges:continue
            alt=np.median([heights[k] for k in counts[iv] if labels[k]==1])
            for k in range(min(b-a+1,21)):
                n=b-k if f else a+k
                if bare[n]>alt-.39:break
                if abs(sky[n]-alt)<1.087:alt=sky[n]
                heights[n]=max(alt,bare[n])
                weight[n]=.558 if abs(sky[n]-alt)<.6 else .028
    values=[];index=[];columns=[];counter=0
    def equation(indices,factors):
        nonlocal counter
        for j,f in zip(indices,factors):
            index.append(counter);columns.append(j);values.append(f)
        counter+=1
    pairs=defaultdict(set)
    lens=[]
    for r in traces:
        a=r['ix']
        for l,h in zip(a,a[1:]):
            if h==l:continue
            length=max(.3,r['s'][1])
            strength=3.25/length
            equation([l,h],[-strength,strength])
            pairs[l].add((h,length));pairs[h].add((l,length))
    for i,row in pairs.items():
        if len(row)==2:
            (a,dx),(b,dz)=row
            w=41./np.sqrt(max(1.,(dx+dz)*.5))
            equation([a,i,b],[w/dx,-w/dx-w/dz,w/dz])
    C=coo_matrix((values,(index,columns)),shape=(counter,m)).tocsr()
    penalty=C.T@C
    ix=np.array(codes);weight=weight.astype(float)
    w=weight.copy()
    for i in range(5):
        y=spsolve(penalty+diags(np.bincount(ix,weights=w)),np.bincount(ix,weights=w*heights))[ix]
        residual=np.abs(y-heights)
        # Suppress tall vehicles in the unfiltered DSM and the narrow
        # strips of bare earth formerly left on the high-level viaduct.
        w=weight/(1+(residual/np.where(labels>0,.487,.475))**2)
        if i<3:print('fit',i,np.round(np.percentile(residual,[25,50,80,90,99,99.9]),2))
    def crossfall(row):
        span=slice(row['lo'],row['hi'])
        signal=raw[span,:,int(bool(row['f']&2))]
        bank=(signal[:,2]-signal[:,1])/6.38
        ok=(np.abs(bank)<.084)&(np.max(np.abs(signal[:,1:]-y[span,None]),axis=1)<.667)
        scale=gaussian_filter1d(ok.astype('f4'),4)+.18
        slope=gaussian_filter1d(np.where(ok,bank,0),4)/scale
        return slope.clip(-.067,.067)
    fall=np.concatenate([crossfall(r) for r in traces])
    grade=np.concatenate([np.diff(y[r['lo']:r['hi']])/r['s'][1] for r in traces])
    print('Absolute grade quantiles',np.round(np.percentile(abs(grade),[50,95,99,99.9,100]),3))
    return y,fall

def run(root):
    traces=road_traces(root)
    frame=layout(traces)
    file=root/'road-heights.npz'
    raw=np.load(file)['raw'] if file.exists() else sample_surface(root,frame)
    if not file.exists():np.savez_compressed(file,raw=raw)
    assert len(raw)==len(frame)
    heights,bank=solve(traces,frame,raw)
    np.savez_compressed(root/'grade.npz',heights=heights,bank=bank,ground=raw[:,0,0])
if __name__=='__main__':run(Path(sys.argv[1]))
