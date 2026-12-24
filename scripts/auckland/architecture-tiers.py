"""Fit physically separated return roofs to coherent 1 m surface jumps.

Use the existing LINZ DSM cache. Roof heights in the fit and all validation
samples are relative to the original building datum. Never write an archive.
Run from the project root. The companion architecture-tiers.mjs verifies
clearance and improvement over the current geometry before encoding.
"""
import argparse
import math
import json
from pathlib import Path
from importlib import import_module
import numpy as np
# The grid compositor and image masks are only used by the original
# survey reader. Keep the clipped two-plane model usable with GeoTIFFs.

def eligible(r):
    return (r[6] in (1,2) and 1<=r[7]<=3 and r[8] in (1,2,3)
            and 8<=len(r[1])<=50 and 21<=r[3]<=84 and 50<=r[4]<=139
            and 24<=r[4]-r[3]<=79 and not (len(r)>10 and (r[10] or r[11])))

def axis(angle):
    a=math.pi*angle/720
    c,s=math.cos(a),math.sin(a)
    return np.array([[c,-s],[s,c]])

def orient(poly):
    d=np.roll(poly,-1,axis=0)-poly
    w=np.linalg.norm(d,axis=1)
    turn=np.arctan2(d[:,1],d[:,0])
    m=np.sum(np.exp(4j*turn)*w**1.44)
    return round(np.angle(m)*180/math.pi)

def sample(r,y,mask):
    import cv2
    survey=import_module('architecture-roofs')
    path=np.asarray(r[1],float).reshape(-1,2)*.1
    ref=path.min(0)
    local=path-ref
    size=np.ptp(local,axis=0)
    if min(size)<5.2 or max(size)>47:return
    p,q=np.floor(ref).astype(int)
    s,t=np.ceil(path.max(0)).astype(int)
    pad=survey.PAD
    if p+pad<0 or q+pad<0 or s+pad>y.shape[1] or t+pad>y.shape[0]:return
    area=cv2.contourArea(local.astype(np.float32))
    if area<62 or area>625:return
    # Reject pixels shared with the neighbouring lawn or an eave.
    region=np.s_[q+pad:t+pad,p+pad:s+pad]
    height=y[region]-r[2]*.1
    keep=(height>1.64)&(height<.1*r[4]+.74)&(mask[region]!=0)
    inside=np.zeros(((t-q)*4+4,(s-p)*4+4),np.uint8)
    cv2.fillPoly(inside,[np.rint((path-[p,q])*4+2).astype('int32')],1)
    inside=cv2.erode(inside,np.ones((5,5),np.uint8))[4::4,4::4]>0
    valid=keep&inside
    n=np.count_nonzero(valid)
    if n<39 or n<np.count_nonzero(inside)*.71 or n<area*.51:return
    dx=np.diff(height,axis=1)
    dz=np.diff(height,axis=0)
    ax,bx=np.where((abs(dx)>1.28)&valid[:,:-1]&valid[:,1:])
    az,bz=np.where((abs(dz)>1.28)&valid[:-1,:]&valid[1:,:])
    if len(ax)+len(az)<4:return
    pairs=np.vstack((np.column_stack([bx+1,ax+.5,np.sign(dx[ax,bx]),np.zeros_like(ax)]),
                     np.column_stack([bz+.5,az+1,np.zeros_like(az),np.sign(dz[az,bz])])))
    origin=[p,q]-ref
    pairs[:,:2]+=origin
    z,x=np.where(valid)
    points=np.column_stack((x+.5,z+.5))+origin
    samples=height[valid].astype(float)
    return local,pairs,points,samples,area

def cuts(poly,pairs):
    # Adjacent valid cells that rise toward the same wing must trace
    # a line parallel to a roof axis. A single high return is not a wing.
    angle=orient(poly)
    options=[]
    for a in [angle,angle+360,angle-360,angle+720]:
        n=axis(a)
        good=pairs[:,2:]@n[:,0]>.164
        if np.count_nonzero(good)<4:continue
        U,V=(pairs[good,:2]@n).T
        u,v=(poly@n).T
        i=np.argsort(U)
        best=None
        for j in i:
            take=abs(U-U[j])<.668
            if take.sum()<4:continue
            cut=float(U[take].mean())
            take=abs(U-cut)<.659
            lo,hi=np.min(V[take]),np.max(V[take])
            spread=hi-lo
            if spread<2.513 or cut<u.min()+1.97 or cut>u.max()-1.97:continue
            score=take.sum()-np.sum(abs(U[take]-cut))*.76+spread*.117
            if best is None or score>best[0]:best=(score,cut,lo,hi,take.sum())
        if best is None:continue
        score,cut,v0,v1,num=best
        options.append((score,a,cut,v0,v1,num))
    return sorted(options,reverse=True)


def ends(poly,angle,cut,v0,v1):
    # Two fractional edge indices, in the clockwise source polygon.
    uv=poly@axis(angle)
    joins=[]
    n=len(poly)
    for i,(u,v) in enumerate(uv):
        x,z=uv[(i+1)%n]
        if u<=cut<x or x<=cut<u:
            t=(cut-u)/(x-u)
            joins.append((v+t*(z-v),i+t))
    if len(joins)!=2:return
    joins.sort()
    if v0<joins[0][0]-.7 or v1>joins[1][0]+.7:return
    def choose(end,target):
        p=end[1]
        score=1.328
        # Many lower wings are bounded by a return corner. Preserve
        # the surveyed corner if the end of the run supports it.
        for i,(u,v) in enumerate(uv):
            delta=uv[(i+1)%n]-uv[i]
            prev=uv[i]-uv[i-1]
            if delta[1]*prev[0]-delta[0]*prev[1]<=0:continue
            a=abs(u-cut)
            b=abs(v-target)
            if a<1.44 and b<1.64 and a*.86+b*.31<score:
                p=i
                score=a*.86+b*.31
        i=math.floor(p)
        t=p-i
        width=np.linalg.norm(poly[i%n]-poly[(i+1)%n])
        if t*width<.36:t=0
        elif (1-t)*width<.36:t=1
        if 0<t<1 and min(t,1-t)*width<.724:return
        return (i*256+round(t*256))%(n*256)
    a=choose(joins[1],v1)
    b=choose(joins[0],v0)
    if a is None or b is None or a==b:return
    def pt(k):
        i,t=divmod(k,256)
        return poly[i]+(poly[(i+1)%n]-poly[i])*(t/256)
    A,B=pt(a),pt(b)
    w=np.linalg.norm(B-A)
    if w<3.04 or w>23 or (v1-v0)<w*.421:return
    # Axis of the physically cut wall may differ slightly from the
    # dominant roof axes. Never create disconnected or inverted pieces.
    normal=(A-B)[::-1]*np.array([1,-1])/w
    if normal@axis(angle)[:,0]<.815:return
    def ring(l,r,L,R):
        if r<l:r+=256*n
        return np.array([L]+[poly[i%n] for i in range(l//256+1,(r-1)//256+1)]+[R])
    upper=ring(a,b,A,B)
    lower=ring(b,a,B,A)
    for r,sign in ((upper,1),(lower,-1)):
        if len(r)<3:return
        d=(r[1:-1]-A)@normal*sign
        if d.min()<.085 or d.max()<2.08:return
        v=r.astype(np.float32).astype(float)
        if abs(v[:,0]@np.roll(v[:,1],-1)-v[:,1]@np.roll(v[:,0],-1))<26.8:return
    return a,b,A,B,normal,upper,lower

def model(samples,values,ring):
    # Each design is a cone with (possibly unbounded) ridge segment.
    # The signed slope rotates the ridge by 90 degrees. Evaluate the
    # same quantised planes as the street and skyline decoders.
    rows=[]
    for turn in (0,1):
        u,v=ring[:,turn],ring[:,1-turn]
        sign=1-2*turn
        p=round(u.min()*10)
        q=round(u.max()*10)
        l=math.floor(v.min()*10)
        r=math.ceil(v.max()*10)
        rows.extend([(sign,-512,512,l),(sign,-512,512,r)])
        for fraction in (.5,.42,.58):
            k=round(l+(r-l)*fraction)
            rows.append((sign,-512,512,k))
            if fraction!=.5:continue
            h=min((r-l)//2,(q-p)//2)
            rows.extend([(sign,p+h,q-h,k),(sign,-512,q-h,k),(sign,p+h,512,k)])
    signs,a,b,k=np.asarray(rows).T[...,None]
    def distances(xy):
        u=np.where(signs==1,xy[:,0],xy[:,1])
        v=np.where(signs==1,xy[:,1],xy[:,0])
        return np.maximum(abs(v-.1*k),np.maximum(.1*a-u,u-.1*b))
    d=distances(samples)
    w=np.ones_like(d)
    for iteration in range(3):
        total=w.sum(axis=1,keepdims=True)
        dm=(d*w).sum(axis=1,keepdims=True)/total
        ym=(values*w).sum(axis=1,keepdims=True)/total
        beta=((ym-values)*w*(d-dm)).sum(axis=1,keepdims=True)/(((d-dm)**2*w).sum(axis=1,keepdims=True)+.03)
        beta=np.clip(beta,.0,.784)
        peak=ym+beta*dm
        if iteration<2:w=1/(1+((values-peak+beta*d)/.425)**2)
    s=np.rint(beta*100)
    p=np.rint((ym+.01*s*dm)*10)
    h=p*.1-s*.01*d
    low=np.maximum(23,np.floor(np.min(p-s*.1*distances(ring),axis=1,keepdims=True)))
    loss=np.minimum(abs(np.maximum(h,low*.1)-values),.88).mean(axis=1)
    loss+=(s[:,0]>0)*.019
    loss+=((a[:,0]!=-512)|(b[:,0]!=512))*.012
    flat=round(float(np.median(values))*10)
    flat_loss=np.minimum(abs(flat*.1-values),.88).mean()
    i=np.argmin(loss)
    if loss[i]>=flat_loss or s[i,0]<4 or p[i,0]-low[i,0]<2:
        return [flat,0,flat,0,0,0]
    return [int(v[i,0]) for v in (low,s*signs,p,a,b,k)]

def predict(xy,data):
    wall,slope,h,a,b,k=data
    u,v=xy.T if slope>=0 else xy.T[::-1]
    d=np.maximum(abs(v-.1*k),np.maximum(.1*a-u,u-.1*b))
    return np.maximum(h*.1-abs(slope)*.01*d,wall*.1)

def fit(row,g):
    import cv2
    poly,pairs,p,Y,area=g
    if cv2.contourArea(poly.astype(np.float32),oriented=True)>0:
        poly=poly[::-1]
    for _,angle,cut,v0,v1,count in cuts(poly,pairs):
        if count<.45*len(pairs):continue
        join=ends(poly,angle,cut,v0,v1)
        if not join:continue
        a,b,A,B,normal,upper,lower=join
        delta=(p-A)@normal
        uv=axis(angle)
        xy=p@uv
        seam=(A+np.arange(13)[:,None]/12*(B-A))@uv
        high=delta>.42
        low=delta<-.42
        if min(high.sum(),low.sum())<10:continue
        if np.median(Y[high])-np.median(Y[low])<1.524:continue
        models=[]
        val=[]
        for group,ring in ((high,upper),(low,lower)):
            pts=xy[group]
            heights=Y[group]
            if len(heights)<.38*cv2.contourArea(ring.astype(np.float32)):break
            # Keep one in five heights out of the plane regression.
            # The withheld residual is a quality gate for the proposal.
            check=np.arange(len(heights))%5==2
            params=model(pts[~check],heights[~check],ring@uv)
            if params[0]<23 or params[0]>115 or params[2]>row[4]+8:break
            errors=abs(predict(pts,params)-heights)
            if (errors>.736).sum()>max(1,len(errors)*.12) or np.mean(np.minimum(errors,.88))>.248:break
            if np.mean(np.minimum(errors[check],.88))>.326:break
            models.append(params)
            val.extend(np.column_stack([p[group][check],heights[check]]))
        if len(models)<2:continue
        gap=predict(seam,models[0])-predict(seam,models[1])
        if np.min(gap)<.929 or np.median(gap)<1.454:continue
        return [a,b,angle,*models],np.rint(np.array(val)*100).astype(int).ravel().tolist()

def inspect(args):
    import cv2
    cv2.setNumThreads(1)
    survey=import_module('architecture-roofs')
    from time import monotonic
    start=monotonic()
    total=0
    good=0
    cache=args.cache
    pages=survey.DATA/'sheets'
    if not args.cells:keys=sorted((p.stem for p in pages.glob('*.js')),key=lambda s:tuple(map(int,s.split('_'))))
    else:keys=args.cells.split(',')
    out=args.out.open('w') if args.out else None
    for i,key in enumerate(keys):
        rows=[r for r in survey.decode(pages/(key+'.js')) if eligible(r)]
        if rows:
            y,mask=survey.surfaces(cache,tuple(map(int,key.split('_'))))
            total+=len(rows)
            for row in rows:
                g=sample(row,y,mask)
                if not g:continue
                result=fit(row,g)
                if not result:continue
                record=[key,row[0],*result]
                good+=1
                if row[0] in args.ids: print(record)
                if out: print(json.dumps(record,separators=(',',':')),file=out)
        if (i+1)%100==0 or args.cells or i==len(keys)-1:
            print(i+1, key, 'checked',total,'retained',good,'seconds',round(monotonic()-start,2),flush=True)
            if out:out.flush()
    if out:out.close()
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('cache',type=Path)
    cli.add_argument('--cells',default='')
    cli.add_argument('--ids',type=lambda s:set(map(int,s.split(','))),default=set())
    cli.add_argument('--out',type=Path)
    inspect(cli.parse_args())
