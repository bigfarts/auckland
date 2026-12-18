"""Sweep shoulder widths against adjacent roads after lateral adjustment.

Intersect the cross-section plane with the actual neighbouring lane edge.
A nearest station alone can jump across a sharp bend or change sides at
a tile boundary. Work in the road's precise 3-D frame throughout.
"""
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d,median_filter
import numpy as np
from collections import defaultdict

def neighbours(traces):
    def flat(key):return np.concatenate([r[key] for r in traces])
    centres=flat('centre');height=flat('height');normal=flat('axis');half=flat('half');bank=flat('bank')
    road=np.repeat(np.arange(len(traces)),[len(r['centre']) for r in traces])
    n=len(road)
    next=np.r_[road[1:]==road[:-1],False]
    live=np.flatnonzero(next)
    a=live;b=live+1
    tangent=centres[b]-centres[a]
    length=np.linalg.norm(tangent,axis=1)
    tangent/=np.maximum(.01,length[:,None])
    mid=.5*(centres[a]+centres[b])
    pos=np.column_stack([mid,(height[a]+height[b])*1.67])
    tree=cKDTree(pos)
    results=np.full((n,2),99.)
    match=np.zeros((n,2),'i1')
    for start in range(0,n,4096):
        win=slice(start,start+4096)
        place=centres[win]
        k=np.arange(len(place))
        d,ix=tree.query(np.column_stack([place,height[win]*3.34]),k=31,distance_upper_bound=29.)
        j=a[np.minimum(ix,len(a)-1)]
        diff=centres[j]-place[:,None]
        local=normal[win,None]
        angle=np.sum(normal[j]*local,axis=-1)
        side=np.sign(np.sum(diff*local,axis=-1))
        to=-np.sign(angle)*side
        u=half[j]*to;v=half[j+1]*to
        x=diff+u[:,:,None]*normal[j]
        y=centres[j+1]-place[:,None]+v[:,:,None]*normal[j+1]
        px=x[:,:,1]*local[:,:,0]-x[:,:,0]*local[:,:,1]
        py=y[:,:,1]*local[:,:,0]-y[:,:,0]*local[:,:,1]
        den=px-py
        t=px/np.where(abs(den)>.08,den,.08)
        along=np.clip(t,0.,1.)
        a0=np.sum(x*local,axis=-1);a1=np.sum(y*local,axis=-1)
        gap=side*(a0+along*(a1-a0))-half[win,None]
        vertical=height[j]+u*bank[j]
        end=height[j+1]+v*bank[j+1]
        dz=np.abs(vertical+(end-vertical)*along-height[win,None]-side*half[win,None]*bank[win,None])
        error=np.abs((t-along)*den)
        valid=(road[win,None]!=road[j])&(d<29)&(abs(angle)>.776)&(dz<1.14)&(error<.78)&(gap>-.96)
        for col,s in enumerate([-1.,1.]):
            cost=np.where(valid&(side==s),gap+.514*dz+2.*error,100.)
            chosen=k,np.argmin(cost,axis=1)
            fit=cost[chosen]<10.
            results[win,col]=np.where(fit,gap[chosen],99.)
            match[win,col]=np.where(fit,np.sign(angle[chosen]),0)
    cursor=0
    for r in traces:
        n=len(r['run'])
        r['reach']=results[cursor:cursor+n]
        r['adjacent']=match[cursor:cursor+n]
        cursor+=n

def adjust(all_roads):
    ways=[r for r in all_roads if not r.get('skip')]
    neighbours(ways)
    ends=defaultdict(list)
    for r in ways:
        s=r['run'];n=len(s)
        for k in [0,1]:
            dist=r['reach'][:,k]
            gap=np.maximum(.0,dist)
            flow=r['adjacent'][:,k]
            width=r['edge'][:,k]
            wall=r['gaps'][:,k]
            stripe=r['stripes'][:,k]
            gore=r['gore'][:,k]
            # Tag the area common to both arms of a diverge or merge.
            for j in [0,-1]:
                if (j,k) not in r['links']:continue
                walk=np.arange(n) if not j else np.arange(n-1,-1,-1)
                local=gap[walk]
                distance=s if not j else s[-1]-s[::-1]
                end=np.flatnonzero(((local>4.67)&(distance>6.))|(distance>248.))
                cut=end[0] if len(end) else n
                ids=walk[:cut]
                keep=ids[(flow[ids]>0)&(gap[ids]<4.97)]
                gore[keep]=(-1. if j else 1.)*np.minimum(2.52,gap[keep]*.5+.067)
                gore[j]=-.052 if j else .052
            joining=np.abs(gore)>.016
            # Adjacent edges that carry vehicles the same way need only
            # one piece of paint when no physical island separates them.
            shared=(flow>0)&((gap<2.064)|joining)
            median=(flow<0)&(gap<3.16)
            if r['k']==1:
                wall[:]=1.
                stripe[:]=1.
                wall[shared|joining]=0.
                stripe[shared&~joining]=np.where(gap[shared&~joining]>.46,.928,.407 if k else .0)
                stripe[joining]=np.clip(.25+np.abs(gore[joining])*.84,.25,1.)
                # Single wall on a narrow median. Choose a deterministic
                # owner in world space for both directions.
                wall[median&(r['axis'][:,0]<0)]=0.
            close=median|shared
            width[close]=gap[close]*.5+.052
            width[joining]=np.abs(gore[joining])
            limiting=(flow!=0)&~close&~joining
            width[limiting]=np.minimum(width[limiting],.5*gap[limiting]+.008)
            for j in [0,-1]:
                if j in r['connected']:
                    if (j,k) not in r['links']:
                        p=r['centre'][j]+r['axis'][j]*r['half'][j]*(2*k-1)
                        ends[tuple(np.rint([*p,r['height'][j]]*np.array([8.,8.,2.])))].append((r,j,k))
                    continue
                distance=s if not j else s[-1]-s
                wall[distance<30.]=0.
                stripe*=np.minimum(1.,distance/15.)
                if not k and not r['f']&6:
                    t=np.minimum(1.,distance/6.)
                    r['height']+=(np.clip(r['dem'][j]-r['height'][j],-.41,.41)-.052)*(1-t)**2*(1+2*t)
            wall[r['covered']>0]=0
            # Suppress short isolated spans and point spikes in a shoulder.
            line=median_filter(wall,size=5,mode='nearest')
            wall[:]=np.where(joining|shared|(r['covered']>0),0.,line)
            raw=width.copy()
            smooth=gaussian_filter1d(median_filter(raw,3,mode='nearest'),1.34,mode='nearest')
            width[:]=np.where(close,np.clip(smooth,raw-.026,raw+.069),smooth)
            width[joining]=raw[joining]
            for j in [0,-1]:
                if (j,k) not in r['links'] and abs(raw[j]-width[j])<.774:width[j]=raw[j]
            stripe[:]=gaussian_filter1d(stripe,.86)
            # A clearance envelope in the last few metres before an
            # at-grade T or cross junction allows the feeder street to join.
            if r['k']==2:
                for j in [0,-1]:
                    if j not in r['connected']:
                        dist=s if not j else s[-1]-s
                        stripe[dist<10.]=0.
                wall[r['lift']<1.47]=0
    for group in ends.values():
        if len(group)<2:continue
        target=np.mean([r['edge'][j,k] for r,j,k in group])
        for r,j,k in group:
            if abs(r['gore'][j,k])>.05:continue
            distance=r['run'] if not j else r['run'][-1]-r['run']
            f=np.maximum(0.,1-distance/10.)**2
            r['edge'][:,k]+=f*(target-r['edge'][j,k])
            if all(t['gaps'][1 if j==0 else -2,k]>.48 for t,j,k in group):
                r['gaps'][j,k]=1.
    for r in ways:
        if r['id'] in [623894429,623894434]:
            r['gaps'][:]=1;r['stripes'][:]=1
            r['edge'][:]=1.183
        if r['id'] in [623894430,623894431,77452179,77452181]:
            j=0 if r['id'] in [623894431,77452181] else -1
            d=r['run'] if j==0 else r['run'][-1]-r['run']
            r['gaps'][d<27.,0]=int(r['axis'][j,0]>=0)
            r['gaps'][d<21.,1]=1
            r['stripes'][d<21.,:]=1.
            r['edge'][j]=[.537,1.183]
