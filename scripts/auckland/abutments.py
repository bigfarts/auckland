"""Join each measured deck to the walking DEM, preserving the lower route.

The 1 m canopy/surface return can include a tree or an awning fifteen
metres above the street. Estimate longitudinal grade from the network's
dry approaches *before* accepting surface returns on a span. Keep
upper and lower roads as separate edges even at identical plan points.
"""
from pack import DEST,decode,tag,pack,save_data
from pathlib import Path
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from collections import defaultdict,Counter
import numpy as np
import sys,gzip,json

def ground_samples(pts):
    result=np.full(len(pts),-2.2)
    grids=np.floor(pts/1200).astype(np.int32)
    groups=defaultdict(list)
    for i,(u,v) in enumerate(grids):groups[int(u),int(v)].append(i)
    for key,ids in groups.items():
        path=DEST/'sheets'/(tag(key)+'.js')
        if not path.exists():continue
        dem=decode(path,False)[0].astype(float)/32
        ids=np.asarray(ids)
        f=(pts[ids]-np.array(key)*1200)*.25
        x,z=np.floor(f).astype('i4').clip(0,299).T
        a,b=f.T-[x,z]
        result[ids]=(1-b)*((1-a)*dem[z,x]+a*dem[z,x+1])+b*((1-a)*dem[z+1,x]+a*dem[z+1,x+1])
    return result

def cross(xy,ways,root):
    out=root/'approach-survey.npz'
    if out.exists():
        with np.load(out) as d:
            if np.array_equal(d['xy'],xy):return d['field']
    # Both sides of a bridge can cross a cut at different stations.
    # Keep a centre sample, two wheel lines and two verge samples.
    axis=np.zeros_like(xy)
    width=np.zeros(len(xy))
    for fid,k,w,_,flags,*_,p in ways:
        q=xy[p]
        t=q[np.minimum(len(p)-1,np.arange(len(p))+1)]-q[np.maximum(0,np.arange(len(p))-1)]
        t/=np.maximum(.001,np.linalg.norm(t,axis=1))[:,None]
        use=np.array([w*.005>=width[i] for i in p])
        a=np.array(p)[use]
        axis[a]=t[use]
        width[a]=w*.005
    normal=axis[:,::-1]*[1,-1]
    samples=[xy+normal*(width*factor)[:,None] for factor in [0,.48,-.48,.86,-.86]]
    field=ground_samples(np.concatenate(samples)).reshape(5,-1)
    np.savez_compressed(out,xy=xy,field=field)
    return field

def estimate(d,field):
    xy,h,g=(np.array(d[key]) for key in ['xy','high','bare'])
    ways=d['ways']
    # A weighted graph Laplacian and a curvature term. A surveyed junction
    # has one shared unknown, irrespective of how many ways end there.
    row=[];col=[];val=[]
    links=defaultdict(dict)
    def constrain(indices,entries):
        n=row[-1]+1 if row else 0
        for id,x in zip(indices,entries):
            row.append(n);col.append(id);val.append(x)
    ramp=np.zeros(len(h))
    vehicle=np.zeros(len(h),bool)
    bridge=np.zeros(len(h),bool)
    for fid,k,w,n,f,_,_,p in ways:
        if k<=9:vehicle[p]=True
        if f&2:bridge[p]=True
        distance=0
        for a,b in zip(p,p[1:]):
            if a==b:continue
            gap=max(.37,np.linalg.norm(xy[b]-xy[a]))
            distance+=gap
            if not f&2:ramp[b]=max(ramp[b],distance)
            if b in links[a]:continue
            links[a][b]=links[b][a]=gap
            v=(7.7 if k>9 else 11.85)/gap
            constrain([a,b],[-v,v])
    end=np.array([len(links[i])==1 for i in range(len(xy))])
    for a,edges in links.items():
        if len(edges)!=2:continue
        b,c=edges
        strength=106 if vehicle[a] else 43
        l=strength/max(.72,edges[b])
        r=strength/max(.72,edges[c])
        constrain([b,a,c],[l,-l-r,r])
    C=coo_matrix((val,(row,col)),shape=(row[-1]+1,len(h))).tocsr()
    A=C.T@C
    # A wet terminal, projection onto a retaining wall or overpass
    # immediately above another carriageway makes a poor ground anchor.
    centre=field[0]
    left=np.median(field[:3],axis=0)
    diff=np.abs(left-g)
    agree=np.abs(h-g)<.93
    dry=(centre>.06)&(g>-.04)
    approach=~bridge&(ramp>.02)
    confident=approach&dry&(agree|(ramp>9.15))&(diff<1.87)
    dryend=end&dry&((ramp>6.1)|agree|(diff<.767))
    # Ramp abutments are orthogonal to the centreline. Slopes observed
    # across the width often identify a ditch or a wall at one side.
    weights=np.where(confident,2.8,0.)+np.where(dryend,31.,0.)
    weights+=np.where(agree&dry&(diff<.435),.84,0.)
    target=np.where(diff<1.15,.71*centre+.29*g,g)
    # Do not pin the most elevated point to the ground at an isolated end
    # of a waterfront boardwalk or a major, continuous viaduct.
    structure=np.zeros(len(h),bool)
    for a in np.where(end&bridge&~agree)[0]:
        b=next(iter(links[a]))
        c=next((k for k in links[b] if k!=a),b)
        # Some single-ended bridges enter a building or terminate on a
        # floating berth. A continuous surveyed deck on three consecutive
        # stations is a better anchor there than the car park beneath it.
        if h[a]-g[a]>1.22 and abs(h[a]-h[b])<.714 and abs(h[c]-h[b])<.841 and h[b]-g[b]>.93:
            if vehicle[a] or g[a]<.74:
                structure[[a,b,c]]=True
                weights[a]=0.
        elif abs(h[a]-h[b])<.69 and (g[a]-g[b]>1.2 or g[a]<.69):
            weights[a]*=.006
    target=np.maximum(target,-.1)
    w=np.full(len(h),.0012)
    for step in range(7):
        w[structure]=5.8
        y=spsolve(A+diags(weights+w),weights*target+w*h)
        gap=h-y
        scale=np.where(vehicle,1.376,.943)
        w=1/(1+(gap/scale)**2)
        # Distant vegetation can generate a continuous false deck.
        # Bound its leverage instead of using a mean of the two levels.
        w=np.where((gap>3.2)&(h-g>3.),np.minimum(w,.0018),w)
        w=np.where(gap< -1.9,np.minimum(w,.004),w)
        w[approach&~agree]*=.17
    print('Graph',len(h),'nodes,',len(ways),'spans with approaches,',int(confident.sum()),'ground controls')
    if not np.all(np.isfinite(y)):raise ValueError('Invalid deck heights')
    return y

def joins(d,field,y,verbose=False):
    xy=np.array(d['xy'])
    results=[]
    stats=Counter()
    for fid,k,width,n,flags,speed,name,idx in d['ways']:
        if fid in (149494098,52729390):continue  # the full K Road section includes its two cycleways
        p=np.array(idx)
        road=k<=9
        ramp=not flags&2
        heights=y[p].copy()
        if ramp:
            # If either wheel track still has sky under it, carry the
            # approach out over the cut. Stop when all have reached grade.
            strip=field[:,p] if road else field[:3,p]
            clearance=heights-strip.min(axis=0)
            if clearance[0]<(.238 if road else .21) and heights[0]-field[0,p[0]]<.19:continue
            dist=np.cumsum(np.r_[0,np.linalg.norm(np.diff(xy[p],axis=0),axis=1)])
            close=(clearance<.228)&(dist>2.76)&(np.abs(heights-strip[0])<.339)
            cost=np.minimum(np.abs(heights-strip[0])*1.54+np.maximum(0,clearance-.211),16)+dist*.013
            cost[(dist<3.76)&(dist<dist[-1])]=1e6
            e=np.where(close)[0]
            last=int(e[0]) if len(e) else int(np.argmin(cost))
            if last<1:continue
            p=p[:last+1];heights=heights[:last+1]
            delta=field[0,p[-1]]-heights[-1]-.047
            # Blend small residuals over the whole transition without
            # changing the shared height on the bridge itself.
            length=max(.1,dist[last])
            change=np.clip(delta,-length*.043,length*.053)
            slope=dist[:last+1]/length
            heights+=change*slope*slope*(3-2*slope)
            stats['approaches']+=1
        points=np.column_stack([xy[p]*20,heights*100]).round().astype(int)
        results.append([fid,k,width,n,flags,speed,name,points.flatten().tolist()])
        stats['vehicle' if road else 'foot']+=1
        if verbose and fid in [8371382,341356646,1098188827,617215588,768689907,26114188,306783573,478017340,119537155]:
            print(name,fid,'samples',heights[::1+len(heights)//7].round(1),'ends',field[0,[p[0],p[-1]]].round(1))
    print('Profiles',dict(stats))
    return results

def build(root,output):
    db=json.loads(gzip.decompress((root/'deck-profiles.gz').read_bytes()))
    field=cross(np.array(db['xy']),db['ways'],root)
    y=estimate(db,field)
    profile=joins(db,field,y,'--verbose' in sys.argv)
    save_data(output,'bridges',gzip.compress(pack(profile),compresslevel=9,mtime=0))

if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 and not sys.argv[2].startswith('--') else DEST)
