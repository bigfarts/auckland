"""Trace measurable opening boundaries using a registered wall and the original image."""
import numpy as np
import cv2
from pose_fit import map2

def trace(img,H,axis,approx,coord,extent,step,drift,sign):
    # Probe both sides of each potential edge on the full-resolution photo.
    t=np.linspace(-.38,.38,29)*extent+coord
    u=np.linspace(-drift,drift,43)+approx
    g,s=np.meshgrid(u,t,indexing='ij')
    u_side=[]
    for m in (-.88,-.46,.46,.88):
        p=g+step*m*sign
        xyz=np.stack([p,s] if axis==0 else [s,p],axis=2)
        source=map2(H,xyz)
        u_side.append(cv2.remap(img,source.astype('float32'),None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(float))
    inside,outside=np.mean(u_side[:2],axis=0),np.mean(u_side[2:],axis=0)
    delta=outside-inside
    contrast=np.linalg.norm(delta,axis=2)/np.sqrt(3.)
    signed=np.mean(delta,axis=2)
    strength=.62*contrast+.38*signed
    support=np.mean(strength>13,axis=1)
    quality=(.52*np.median(strength,axis=1)+.48*np.mean(np.clip(strength,-25,100),axis=1))*support**.52
    score=quality*(1-.37*((u-approx)/drift)**2)
    j=np.argmax(score)
    if support[j]<.42 or quality[j]<9:
        return approx,0.
    return u[j],support[j]

def fit_aperture(img,H,box,arch=False,probe=.061):
    u,sill,w,h=box
    mid=sill+h*.5
    l,r=u-.5*w,u+.5*w
    left,f1=trace(img,H,0,l,mid,h,probe,min(.33,.18*w),-1)
    right,f2=trace(img,H,0,r,mid,h,probe,min(.33,.18*w),1)
    bottom,f3=trace(img,H,1,sill,.5*(left+right),right-left,.06,.21,-1)
    if arch:
        top,f4=sill+h,1.
    else:
        top,f4=trace(img,H,1,sill+h,.5*(left+right),right-left,.06,.22,1)
    return (left,bottom,right,top),[f1,f2,f3,f4]

def rects(q,img,measured,H):
    inv=np.linalg.inv(H)
    out=[]
    for band in q['bands']:
        i=band['row']
        low,high=band.get('pixels') or (None,None)
        entries=[]
        if i is not None:
            for j,a in enumerate(measured['rows'][i]['apertures']):
                x=a['center'][0]
                tl,tr,br,bl=np.asarray(a['quad'])
                if 'only' not in band or j in band['only']:
                    entries.append((x,((tr[0]-tl[0])+(br[0]-bl[0]))*.5,j,
                                    (tl[1]+tr[1])*.5 if low is None else low,
                                    (bl[1]+br[1])*.5 if high is None else high))
        for x,w,*yy in band.get('extra',[]):
            entries.append((x,w,None,*(yy or (low,high))))
        line=[]
        for x,w,j,y0,y1 in sorted(entries):
            y=(y0+y1)*.5
            u,s=map2(inv,[x,y1])
            v,t=map2(inv,[x,y0])
            width=map2(inv,[x+.5*w,y])[0]-map2(inv,[x-.5*w,y])[0]
            approx=band.get('width',width)
            if not .8*approx<width<1.2*approx:width=approx
            # A dark spandrel joined to a jamb can extend the detector quad by one band.
            if 'maxHeight' in band:
                t=min(t,s+band['maxHeight'])
            box,support=fit_aperture(img,H,[(u+v)/2,s,width,t-s],probe=band.get('probe',.061))
            if min(support[:2])==0 and j is None:
                continue
            line.append((box,support,j))
        # For strongly splayed reveals the left jamb is hidden by the intrados.
        # Use the two outer head corners and right sill as direct image readings.
        # Probe the right jamb and head only, with no claim of a traced left jamb.
        for left,right,base in band.get('splayed',[]):
            (a,hy),(b,hz),(e,sill)=map2(inv,[left,right,base])
            hy=(hy+hz)*.5
            top,qh=trace(img,H,1,hy,(a+b)*.5,b-a,.116,.125,1)
            u1,qj=trace(img,H,0,(b+e)*.5,(top+sill)*.5,top-sill,.117,.16,1)
            bot,qs=trace(img,H,1,sill,(a+b)*.5,b-a,.117,.153,-1)
            line.append(((a,bot,u1,top),[0.,qj,qs,qh],None))
        for corners in band.get('frames',[]):
            # With a bright applied frame the dark-light trace measures only the
            # inset pane. Keep its support for inspection, but use the outer trim.
            tl,tr,bl,br=map2(inv,corners)
            a=(tl[0]+bl[0])*.5
            b=(tr[0]+br[0])*.5
            top=(tl[1]+tr[1])*.5
            bot=(bl[1]+br[1])*.5
            _,support=fit_aperture(img,H,[(a+b)*.5,bot,b-a,top-bot],probe=band.get('probe',.061))
            line.append(((a,bot,b,top),support,None))
        out.append(line)
    return out
