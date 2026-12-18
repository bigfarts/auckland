"""Recover measured apertures on the survey plane, with source and residuals."""
from pathlib import Path
import argparse
import hashlib
import json
import math

import cv2
import numpy as np

from pose_fit import fit,coordinates,wallmap,map2,errors,rows_of,load,basis
from bands import rects

def normal(x):
    if isinstance(x,dict):return {k:normal(v) for k,v in x.items()}
    if isinstance(x,(tuple,list)):return [normal(v) for v in x]
    if isinstance(x,np.ndarray):return normal(x.tolist())
    if isinstance(x,(float,np.floating)):return round(float(x),7)
    if isinstance(x,np.integer):return int(x)
    return x

def stats(e):
    return dict(n=len(e),median=round(float(np.median(e)),2),p90=round(float(np.percentile(e,90)),2),
                maximum=round(float(np.max(e)),2))

def sample_secondary(q,ref,cam,trials):
    # Same intrinsics and extrinsics, in a different wall basis.
    edge=ref.get('outline',q['outline'])
    o,M=basis(q['outline'])
    p,N=basis(edge)
    def rel(pose):
        local=pose.copy()
        local[:2]=(pose[:2]@M+o-p)@N
        local[3]+=math.atan2(M[0,1],M[0,0])-math.atan2(N[0,1],N[0,0])
        return local
    a,b,c,d=wall=ref['wall']
    start,end=np.array([[a,b],[c,d]])@N+p
    width=np.linalg.norm(end-start)
    scale=width/(c-a)
    h=wallmap(rel(cam),wall)
    points=[]
    openings=[]
    for kind in ('pointed','rectangular'):
        for pixel in ref.get(kind,[]):
            verts=map2(np.linalg.inv(h),pixel)
            points.extend(pixel)
            # Optional crown, top left, top right, bottom left and bottom right.
            tl,tr,bl,br=verts[-4:]
            cen=np.mean([tl[0],tr[0],bl[0],br[0]])
            size=scale*np.mean([tr[0]-tl[0],br[0]-bl[0]])
            spring=(tl[1]+tr[1])*.5
            sill=(bl[1]+br[1])*.5
            head=verts[0,1] if kind=='pointed' else spring
            t=(cen-a)/(c-a)
            x,z=start+t*(end-start)
            if not(0<=t<=1 and size>.18 and head>sill+.18):
                raise ValueError('Unsupported secondary opening')
            record=dict(method=kind,u=cen,inset=b+t*(d-b),s=width*t,x=x,z=z,
                        width=size,height=head-sill,sill=sill,head=head)
            if kind=='pointed':record['spring']=spring
            openings.append(record)
    uv=map2(np.linalg.inv(h),points)
    drifts=[]
    for trial in trials:
        test=map2(np.linalg.inv(wallmap(rel(trial),wall)),points)
        drifts.extend(np.linalg.norm((test-uv)*[scale,1.],axis=1))
    return dict(outline=edge,wall=dict(start=start,end=end,width=width,
                u0=a,u1=c,inset0=b,inset1=d),wallToPixel=h/h[2,2],openings=openings,
                p90OpeningM=np.percentile(drifts,90))

def run(q,measured,img):
    if q['sha1']!=measured['sha1'] or q['dimensions']!=list(img.shape[1::-1]):
        raise ValueError('Unregistered source or detector geometry')
    cam,e=fit(q['controls'],q['initial'],q['prior'],q.get('directions'))
    residual=np.linalg.norm(errors(cam,rows_of(q['check'])),axis=1)
    # Leave each observation out, then re-fit without it.
    withheld=[]
    trials=[]
    for j,r in enumerate(q['controls']):
        other=q['controls'][:j]+q['controls'][j+1:]
        p,_=fit(other,q['initial'],q['prior'],q.get('directions'))
        trials.append(p)
        withheld.append(np.linalg.norm(errors(p,rows_of([r]))))
    frame=coordinates(q,cam)
    h=wallmap(cam,q['wall'])
    inv=np.linalg.inv(h)
    start,end=(np.array(frame.pop(k)) for k in ('start','end'))
    a,b,c,d=q['wall']
    width=math.dist(start,end)
    slope=(d-b)/(c-a)
    scale=width/(c-a)
    def opening(center,w,sill,head):
        frac=(center-a)/(c-a)
        x,z=start+(end-start)*frac
        if not (0<=frac<=1 and head>sill and w>.25 and head-sill>.15):
            raise ValueError('Aperture outside wall or degenerate')
        return dict(u=center,inset=b+(center-a)*slope,s=width*frac,x=x,z=z,width=w,
                    height=head-sill,sill=sill,head=head)
    apertures=[]
    records=rects(q,img,measured,h)
    for band,row in zip(q['bands'],records):
        items=[]
        for (ul,bot,ur,top),support,j in row:
            method='frames' if band.get('frames') else 'splayed' if band.get('splayed') else 'traced'
            if j is not None:
                reference=measured['rows'][band['row']]['apertures'][j]
                corners=map2(inv,reference['quad'])
                lo,hi=corners[[0,3],0].mean(),corners[[1,2],0].mean()
                # Deep reveals sometimes produce stronger dark edges than the detected sash.
                if not .81 <= (ur-ul)/(hi-lo) <= 1.19 and abs(hi-lo-band.get('width',hi-lo))<.16:
                    ul,ur=lo,hi
                    method='jamb_quad'
                if min(support[:2])==0:
                    ul,ur=lo,hi
                    method='jamb_quad'
            result=opening(.5*(ul+ur),(ur-ul)*scale,bot,top)
            result.update(source=j,method=method,support=support)
            if 'infill' in band:
                result['infill']=band['infill'][len(items)]
            items.append(result)
        if not items:continue
        apertures.append(dict(source=band['row'],head=float(np.median([t['head']for t in items])),
            sill=float(np.median([t['sill']for t in items])),medianWidth=float(np.median([t['width']for t in items])),
            visible=items))
    arches=[]
    for j,ybot in q.get('arches',[]):
        arc=measured['arches'][j]
        x,y=arc['crown']
        rx,ry=arc['radii']
        center,l,r,base=map2(inv,[[x,y],[x-rx,y+ry],[x+rx,y+ry],[x,ybot]])
        result=opening(center[0],(r[0]-l[0])*scale,base[1],center[1])
        result.update(source=j,spring=.5*(l[1]+r[1]),method='crown')
        arches.append(result)
    units=[r for b0 in apertures for r in b0['visible']] or arches
    geometry=np.vstack([[[r['u'],r['head']],[r['u'],r['sill']]] for r in units])
    pts=map2(h,geometry)
    drift=[]
    for p in trials:
        uv=map2(np.linalg.inv(wallmap(p,q['wall'])),pts)
        drift.extend(np.linalg.norm((uv-geometry)*[scale,1.],axis=1))
    residuals=dict(controlPx=stats(e),checkPx=stats(residual),leaveOneOutPx=stats(withheld),
                   leaveOneOutOpeningM={k:round(float(fn(drift)),4)for k,fn in [('median',np.median),('maximum',np.max)]},
                   p90OpeningM=round(float(np.percentile(drift,90)),4))
    result=dict(fid=q['fid'],stamp=q['stamp'],sheet=q['sheet'],photo=q['photo'],title=q['title'],
        sha1=q['sha1'],dimensions=q['dimensions'],outline=q['outline'],wall=dict(start=start,end=end,width=width,
        u0=a,u1=c,inset0=b,inset1=d),camera=frame,residuals=residuals,rows=apertures,arches=arches)
    if q.get('otherWalls'):
        result['otherWalls']=[sample_secondary(q,r,cam,trials)for r in q['otherWalls']]
    return normal(result)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('photos',type=Path)
    p.add_argument('measurements',type=Path,nargs='?',default=Path(__file__).with_name('detector.json'))
    p.add_argument('--controls',type=Path,default=Path(__file__).with_name('controls.json'))
    p.add_argument('--out',required=True,type=Path)
    args=p.parse_args()
    found={v['sha1']:v for v in load(args.measurements)}
    cv2.setNumThreads(1)
    output=[]
    for q in load(args.controls):
        path=args.photos/(q['sha1']+'.jpg')
        if hashlib.sha1(path.read_bytes()).hexdigest()!=q['sha1']: raise ValueError('Source hash changed')
        img=cv2.imread(str(path),cv2.IMREAD_COLOR|cv2.IMREAD_IGNORE_ORIENTATION)
        r=run(q,found[q['sha1']],img)
        print(r['fid'],sum(len(z['visible'])for z in r['rows']),'rectangles,',len(r['arches']),'arched heads',r['residuals'])
        output.append(r)
    args.out.write_text(json.dumps(output,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')

if __name__=='__main__': main()
