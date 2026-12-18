"""Recover two families of directions from long edges on a registered wall."""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

from pose_fit import fit,errors,rows_of,matrix,map2,wallmap,load,directions

def detect(img):
    f=min(1,2400.0/max(img.shape))
    s=cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD,.75,.57,1.1,16.5)
    seg=s.detect(cv2.resize(img,None,fx=f,fy=f,interpolation=cv2.INTER_AREA))[0]
    return (seg.reshape(-1,2,2)/f).astype(float)

def support(q,p,img):
    W,H=q['dimensions']
    a,b,c,d=q['wall']
    sigma=max(W,H)
    m=matrix(p)
    seg=detect(img)
    mid=seg.mean(axis=1)
    diff=seg[:,1]-seg[:,0]
    norm=np.linalg.norm(diff,axis=1)
    unit=diff/norm[:,None]
    normal=np.column_stack([-unit[:,1],unit[:,0]])
    u,y=map2(np.linalg.inv(wallmap(p,q['wall'])),mid).T
    z=[a[2] for a in q['controls'] if a[2] is not None]
    valid=(u>a-1.2)&(u<c+1.2)&(y>min(z)-1.75)&(y<max(z)+2.45)&(norm>.018*sigma)
    records=[]
    stats=[]
    for vector in [[0,0,1],[1,(d-b)/(c-a),0]]:
        # Parametrise a homogeneous vanishing point relative to image centre,
        # keeping the exactly straight case finite. Seed from first-pass pose.
        vp=m[:,:3]@vector
        centre=np.array([W/2,H/2])
        raw=vp[:2]-centre*vp[2]
        mag=np.linalg.norm(raw)
        w=raw/mag
        n=np.array([-w[1],w[0]])
        delta=(mid-centre)/sigma
        design=np.column_stack([normal@n,-np.sum(normal*delta,axis=1)])
        base=normal@w
        def angle(cam):
            v=w+n*cam[0]-delta*cam[1]
            return (design@cam+base)/np.maximum(np.linalg.norm(v,axis=1),.05)
        seed=np.array([0,vp[2]*sigma/mag])
        e0=angle(seed)
        select=valid&(np.abs(e0)<.080)
        if select.sum()<12:continue
        def robust(keep,start):
            return least_squares(lambda x:angle(x)[keep]*np.minimum(norm[keep],sigma*.16),start,
                                 loss='soft_l1',f_scale=1.28,x_scale='jac').x
        model=robust(select,seed)
        inliers=select&(np.abs(angle(model))<.018)
        if inliers.sum()<10:continue
        model=robust(inliers,model)
        # Weights follow repeated line support. A floor allows stepped trim,
        # principal distortion and camera correction to deviate from a pinhole.
        mads=np.median(np.abs(angle(model)[inliers]))*1.48
        count=int(inliers.sum())
        tol=max(.0013,min(.006,mads/np.sqrt(count/14)))
        ix=np.flatnonzero(inliers)
        buckets=np.array_split(ix[np.argsort(mid[ix]@n)],3)
        for group in buckets:
            x=mid[group].mean(axis=0)
            v=w+n*model[0]-(x-centre)/sigma*model[1]
            v=v/np.linalg.norm(v)
            records.append([round(float(r),9) for r in [*vector,*x,*v,tol]])
        stats.append(dict(count=count,medianRadians=mads/1.48,tol=tol,span=np.ptp(mid[ix]@n)/sigma))
    return records,stats

def refine(q,p,e,lines,stats):
    # Require two spread-out, well-supported line families. Curved apses,
    # very foreshortened views and corners of different walls often fail.
    if len(stats)!=2 or any(s['count']<30 or s['span']<.28 for s in stats):return None
    initial=q['initial'][:10]
    prior=q['prior'][:10]
    sig=np.array(q['controls'],float)[:,-1]
    p1,e1=fit(q['controls'],initial,prior,lines)
    def score(cam,residual,origin,scale):
        data=residual/sig
        prior=(cam-origin)/scale
        angle=directions(cam,np.asarray(lines))/np.asarray(lines)[:,-1]
        return data@data+prior@prior+angle@angle
    # A corrected digital image can have skew. Opt in only on clear evidence
    # from both directions and at least 3 sigma of joint improvement.
    if all(s['count']>=125 and s['span']>=.4 for s in stats):
        p2,e2=fit(q['controls'],initial+[0.],prior+[.015],lines)
        if score(p1,e1,initial,prior)-score(p2,e2,initial+[0.],prior+[.015])>9:
            p1,e1=p2,e2
            initial=initial+[0.]
            prior=prior+[.015]
    if np.sum((e1/sig)**2)-np.sum((e/sig)**2)>2.:return None
    return initial,prior,p1,e1

def main():
    cmd=argparse.ArgumentParser(description=__doc__)
    cmd.add_argument('photos',type=Path)
    cmd.add_argument('source',type=Path)
    cmd.add_argument('--out',type=Path,required=True)
    args=cmd.parse_args()
    survey=load(args.source)
    cv2.setNumThreads(1)
    for j,q in enumerate(survey):
        q.pop('directions',None)
        q['initial']=q['initial'][:10]
        q['prior']=q['prior'][:10]
        p,e=fit(q['controls'],q['initial'][:10],q['prior'][:10])
        path=args.photos/(q['sha1']+'.jpg')
        if hashlib.sha1(path.read_bytes()).hexdigest()!=q['sha1']:raise ValueError(path)
        img=cv2.imread(str(path),cv2.IMREAD_GRAYSCALE|cv2.IMREAD_IGNORE_ORIENTATION)
        if list(img.shape[::-1])!=q['dimensions']:raise ValueError(path)
        lines,stats=support(q,p,img)
        best=refine(q,p,e,lines,stats)
        if best is None:
            print(q['fid'],'kept control-only camera')
            continue
        q['directions']=lines
        q['initial'],q['prior'],p2,e2=best
        check=lambda p:np.linalg.norm(errors(p,rows_of(q['check'])),axis=1)
        angles=lambda p:np.abs(directions(p,np.asarray(lines)))*1e3
        fmt=lambda v:('%.2f'%np.median(v))
        print(q['fid'],'counts',[(r['count'],round(float(r['span']),2)) for r in stats],
            'control',fmt(e),fmt(e2),'check',fmt(check(p)),fmt(check(p2)),
            'mrad',fmt(angles(p)),fmt(angles(p2)),'shear %.4f'%(p2[10] if len(p2)>10 else 0),flush=True)
    args.out.write_text(json.dumps(survey,ensure_ascii=False,separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
