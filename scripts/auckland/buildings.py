"""Fit wall, eave and rooftop levels to surveyed outlines and 2024 returns."""
from vectors import *
from infill import footprints,occupancy,gaps
import numpy as np

roofIds={'flat':0,'hipped':1,'hip':1,'gabled':2,'gable':2,'skillion':3,'pyramidal':1,
         'dome':4,'onion':4,'gambrel':2,'mansard':1,'round':5}
def simplify(path,tol=.18):
    a=np.asarray(path,np.float32)
    if len(a)>5:a=cv2.approxPolyDP(a,tol,True)[:,0]
    if len(a)<3:return []
    flat=qpath(a)
    if flat[-2:]==flat[:2]:flat=flat[:-2]
    return flat if len(flat)>=6 else []

def levels_of(a,mask,x,y,roof,lo,hi,base,pad):
    """Look for setbacks larger than a mechanical penthouse. The height
    field resolves offset towers and multiple roof levels on shared podia."""
    cutoff=max(6,hi*.13)
    if hi<12 or hi-lo<cutoff:return []
    p=mask>0
    good=roof.copy()
    good[~p]=0
    # Separate the core volume from each progressively lower section.
    # Each contour is both a vertical step and a roof above the step below.
    levels=[]
    middle=lo
    for _ in range(4):
        live=np.logical_and(p,good>middle+cutoff*.73)
        if np.count_nonzero(live)<24:break
        h=good[live].copy()
        index=int(.17*len(h))
        h.partition(index)
        top=float(h[index])
        if hi-top<cutoff*.85:top=hi
        live=(p&(good>middle+(top-middle)*.51)).astype('u1')
        live=cv2.morphologyEx(live,cv2.MORPH_CLOSE,np.ones((3,3),'u1'))*p.astype('u1')
        contours,_=cv2.findContours(live,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        any_wall=False
        for ring in sorted(contours,key=cv2.contourArea,reverse=True)[:6]:
            area=cv2.contourArea(ring)
            if area<24:continue
            if area>.887*a:return levels
            shape=cv2.approxPolyDP(ring,.98,True)[:,0].astype('f4')
            if len(shape)<3:continue
            shape[:,0]+=x-pad+.5;shape[:,1]+=y-pad+.5
            flat=qpath(shape)
            if len(flat)<6:continue
            levels.append([round(top*10),flat])
            any_wall=True
        if not any_wall or hi-top<3:break
        middle=top
    return levels

def footprint_info(v,ground,surface,rgb,zones,other_mask):
    pad=v.pad
    size=len(surface)
    index=None
    if v.blocks:
        polys=[shp.Polygon(a[0]) for a in v.blocks]
        index=shp.STRtree(polys)
    buildings=[]
    # Work in metres above the vertical datum before estimating percentiles.
    # A hipped roof on a hillside is level even if the ground is sloping.
    g=cv2.resize(ground,(size,size))
    roof=surface+g
    erode=np.ones((3,3),'u1')
    known=footprints(v.root,v.key)
    occupied=occupancy(v,surface.shape,known)
    extra=list(gaps(v,known,ground,surface,rgb,zones,occupied))
    other_mask[:]=occupied
    for fid,rings,suburb,title in known+extra:
        if not rings:continue
        p=rings[0]
        if len(rings)>1:rings=sorted(rings,key=lambda p:abs(cv2.contourArea(np.array(p,np.float32))),reverse=True);p=rings[0]
        if len(p)<4:continue
        outer=np.asarray(p,np.float32)
        area=cv2.contourArea(outer)
        if area<1.3:continue
        flat=simplify(outer,.14)
        if len(flat)<6:continue
        holes=[q for r in rings[1:] if (q:=simplify(r))]
        # Raster index 0 samples the .5 m cell centre; half-open on the
        # right and bottom to avoid collecting overhanging neighbour trees.
        polys_i=[np.rint(np.asarray(r)+pad-.5).astype('i4') for r in rings]
        x,y,w,h=cv2.boundingRect(polys_i[0])
        cx,cy=x+w//2,y+h//2
        x0=max(0,x);y0=max(0,y)
        x1=min(size,x+w);y1=min(size,y+h)
        if x1-x0<1 or y1-y0<1:continue
        cx=max(0,min(size-1,cx));cy=max(0,min(size-1,cy))
        m=np.zeros((y1-y0,x1-x0),'u1')
        cv2.fillPoly(m,polys_i,1,offset=(-x0,-y0))
        mask=other_mask[y0:y1,x0:x1]
        np.maximum(mask,m,out=mask)
        # Associate building type, roof and levels with the NZ cadastral
        # survey footprint rather than drawing the same building twice.
        kind=0;tag_h=0;floors=0;shape=None
        if index is not None:
            c=shp.Point(cx-pad,cy-pad)
            candidates=index.query(c)
            if len(candidates):
                match=None;ratio=.22
                for q in candidates:
                    s=polys[q]
                    f=s.area/area
                    if f<=.22 or f>=4.1:continue
                    hit=min(f,1/f)
                    if hit>ratio and s.contains(c):ratio=hit;match=q
                if match is not None:
                    _,kind,tag_h,floors,bname,shape,_=v.blocks[match]
                    title=bname or title
        zone=int(zones[cy,cx])
        if not kind and (floors>=5 or tag_h>18):kind=5
        if not kind:
            kind=(9 if area<48 else 6 if zone in (2,17) or area>970 and zone in (0,6,14,15) else
                  7 if zone in (10,4) and area>180 else 4 if zone==1 else 3 if area>780 else 1)
        if area<32 and kind not in (8,11):kind=9
        inside=cv2.erode(m,erode,borderType=cv2.BORDER_CONSTANT,borderValue=0) if area>22 else m
        if not np.any(inside):inside=m
        yy,xx=np.nonzero(inside)
        if len(xx)==0:continue
        xx+=x0;yy+=y0
        top_surface=roof[yy,xx]
        # Reject canopy spilling over a building edge, using the colour
        # ratio, spatial evidence, and whether a return clears the ground.
        pixels=rgb[yy//2,xx//2].astype('i2')
        green=(pixels[:,1]>pixels[:,0]*1.105)&(pixels[:,1]>pixels[:,2]*1.26)
        clean=(~green)&(surface[yy,xx]>1.92)
        count=np.count_nonzero(clean)
        if count<.27*len(clean):
            clean=surface[yy,xx]>1.76
            count=np.count_nonzero(clean)
        base0=g[yy,xx]
        i=len(xx)//2
        base0.partition(i)
        base=float(base0[i])
        code=0
        if count>0:
            colors=pixels[clean]
            i=len(colors)//2
            colors.partition(i,axis=0)
            r,b,c=map(int,colors[i])
            code=r*65536+b*256+c
        if count>max(2,len(xx)*.24):
            samples=top_surface[clean]-base
            # Quiet sensor noise on old corrugated iron and rows of tiles
            # without erasing a roof ridge or a partly recessed side wing.
            ids=[int(f*count) for f in (.09,.21,.5,.78,.963,.998)]
            samples.partition(ids)
            low,wall,middle,shoulder,high,spike=map(float,samples[ids])
            if high>middle+3.4 and kind in (1,2,9) and area<340:
                high=min(high,max(middle+2.8,shoulder+.73))
            if high>middle*1.62+3 and kind in (1,2,9) and area<340:high=middle*1.4+.85
            if kind in (1,9) and area<110:high=min(high,11.0)
            if kind not in (5,3,4,6,8,12) and area<400 and middle<4.8 and wall<3.65:high=min(high,7.93)
            high=max(2.15,high)
            # Ensure small measured structures get appropriate headroom.
            wall=min(high,max(2.12,wall-.19))
            if kind==9:wall=min(5.2,wall)
        else:
            wall=max(2.17,tag_h or floors*3.15 or (2.47 if kind==9 else 5.41 if kind==6 else 3.24))
            high=wall+(.49 if kind in (6,9) else 1.79)
            code=0
            low=wall;middle=wall;shoulder=high;spike=high
        if tag_h>2 and tag_h>high*1.32 and tag_h<320:low=wall=middle=high=tag_h
        if floors>0 and high<floors*2.21:low=wall=middle=high=floors*3.13
        if kind<=2 and high>13 and area>=320:kind=3
        if kind in (1,2,9) and wall>10 and area<240 and not floors:
            if wall>15:wall=min(wall,6.38)
            high=min(high,wall+(1.42 if kind==9 else 2.57))
        # A tall commercial podium with a tower set back from the kerb.
        levels=[]
        if area>150 and high>=12 and high-low>max(6,high*.13):
            levels=levels_of(area,m,x0,y0,roof[y0:y1,x0:x1]-base,low,high,base,pad)
            if levels:wall=max(2.75,low);high=wall
        if kind in (3,4,5,6,7,10,11,12) and high>10 and not levels and middle>high*.78:
            high=wall=max(middle,high-.68)
        if wall>9.8 and not levels and high>wall+4.45:wall=high-.94
        if high-wall<.78:wall=high
        if kind==1 and area>315 and wall>=5.6:kind=2
        # Gable ridges run to both short end walls. Hipped ridges recede.
        pitch=high-wall
        roofkind=0 if pitch<.57 else 1
        if pitch>=.57 and kind not in (4,5,10,11,12):
            if kind==9:roofkind=3 if pitch<1.6 else 2
            elif kind==6:roofkind=2
            elif w>=5 and h>=5:
                rect=cv2.minAreaRect(outer)
                theta=math.radians(rect[2]+(90 if rect[1][0]<rect[1][1] else 0))
                half=max(rect[1])*.5
                proj=(xx-pad-rect[0][0])*math.cos(theta)+(yy-pad-rect[0][1])*math.sin(theta)
                ends=np.abs(proj)>max(half*.64,half-3.6)
                limit=wall+pitch*.55+base
                if np.count_nonzero(ends)>4 and np.count_nonzero(ends&(top_surface>limit))>.19*np.count_nonzero(ends):roofkind=2
        if shape in roofIds:roofkind=roofIds[shape]
        if roofkind==0:wall=high
        if roofkind in (1,2,3):high=max(high,wall+.48)
        floors=floors or max(1,round(wall/(3.52 if kind in (4,5) else 3.006)))
        if kind in (6,9):floors=1
        flat_id=[fid,flat,round(base*10),round(wall*10),round(high*10),code,kind,floors,roofkind]
        if title or levels or holes:flat_id.extend([shorten(title),levels,holes])
        buildings.append(flat_id)
    return buildings

if __name__=='__main__':
    import sys,time
    root=Path(sys.argv[1])
    for arg in sys.argv[2:] or ['-1,-1','0,-1','1,-1','1,2']:
        key=tuple(map(int,arg.split(',')))
        d,h,rgb=gather(root,key)
        mask=np.zeros(h.shape,'u1')
        v=Vector(root,key,80)
        t=time.monotonic()
        b=footprint_info(v,d,h,rgb,v.zone_mask(),mask)
        print(key,len(b),'buildings',sum(a[0]<0 for a in b),'added',sum(a[0]<-9e10 for a in b),'from returns',round(time.monotonic()-t,2),'s')
        def top(a):return max([a[4]]+([s[0] for s in a[10]] if len(a)>10 else []))
        print('tallest',[(q[9] if len(q)>9 else '',top(q)/10) for q in sorted(b,key=top,reverse=True)[:5]])
