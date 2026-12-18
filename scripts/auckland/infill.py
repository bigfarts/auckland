"""Reconcile survey dates across layers, preserving genuinely new construction."""
from vectors import *
from functools import lru_cache

@lru_cache(maxsize=6)
def footprints(root,key):
    return sheet(root,key,'building')

def buildings_around(v,delta=96):
    i,j=v.key
    for l in range(j-1,j+2):
        for k in range(i-1,i+2):
            if (k,l)==(i,j):continue
            dx,dz=(k-i)*SPAN,(l-j)*SPAN
            for fid,rings,*_ in footprints(v.root,(k,l)):
                if not rings:continue
                x,y=rings[0][0]
                if not -delta-76<x+dx<SPAN+delta+76 or not -delta-76<y+dz<SPAN+delta+76:continue
                yield [np.rint(np.array(r)+[dx+v.pad-.5,dz+v.pad-.5]).astype('i4') for r in rings]

def occupancy(v,shape,existing=None):
    m=np.zeros(shape,'u1')
    for p in buildings_around(v):
        cv2.fillPoly(m,p,1)
    if existing:
        for fid,rings,*_ in existing:
            if not rings:continue
            cv2.fillPoly(m,[np.rint(np.array(r)+v.pad-.5).astype('i4') for r in rings],1)
    return m

def gaps(v,known,ground,surface,rgb,zones,covered):
    """Prefer vector footprints before classifying planar patches in the
    residual returns. Canopy, parked vehicles and narrow walls are excluded."""
    pad=v.pad
    size=len(surface)
    for p,kind,h,n,title,_,fid in v.blocks:
        poly=np.asarray(p,np.float32)
        a=cv2.contourArea(poly)
        if a<8:continue
        x,z,w,l=cv2.boundingRect(poly)
        x+=pad;z+=pad
        if x+w<=0 or z+l<=0 or x>=size or z>=size:continue
        inside=pad<=x+w/2<SPAN+pad and pad<=z+l/2<SPAN+pad
        u=np.rint(poly+pad-.5).astype('i4')
        x0=max(0,x);x1=min(size,x+w)
        z0=max(0,z);z1=min(size,z+l)
        m=np.zeros((z1-z0,x1-x0),'u1')
        cv2.fillPoly(m,[u],1,offset=(-x0,-z0))
        region=covered[z0:z1,x0:x1]
        if np.count_nonzero(m&region)>.33*np.count_nonzero(m):continue
        if not n and not h and kind!=11:
            height=surface[z0:z1,x0:x1][m==1]
            if np.count_nonzero(height>1.75)<.21*len(height):continue
        np.maximum(region,m,out=region)
        if inside:yield [-fid,[p],'',title]
    # Large, coherent plane returns on parcels without an outline usually
    # correspond to recent housing. Recover the additional structures where
    # there is direct corroboration from a point address or steep walls.
    if not v.addresses and not v.dense:return
    road=np.zeros(covered.shape,'u1')
    for r in v.roads:
        if r[1] not in (1,2,3,4,5,6,7,8,9,16):continue
        p=np.rint(np.reshape(r[-1],(-1,2))*.05+pad-.5).astype('i4')
        cv2.polylines(road,[p],False,1,int(r[2]*.01+2))
    addressed=np.zeros(covered.shape,'u1')
    for x,z,*_ in v.addresses:
        cv2.circle(addressed,(round(x+pad),round(z+pad)),10,1,-1)
    r,g,b=cv2.split(rgb)
    green=(g>r*1.055)&(g>b*1.16)
    bright=g>43
    green=cv2.resize(np.uint8(green|~bright),(size,size),interpolation=cv2.INTER_NEAREST)
    height=surface+cv2.resize(ground,(size,size))
    kernel=np.ones((3,3),'u1')
    free=(surface>2.42)&(cv2.dilate(covered,np.ones((5,5),'u1'))==0)&(green==0)&(road==0)
    free&=~np.isin(zones,[5,8,11,12,13,15])
    local=cv2.dilate(height,kernel)-cv2.erode(height,kernel)
    plane=free&(local<1.91)
    plane=cv2.morphologyEx(plane.astype('u1'),cv2.MORPH_OPEN,kernel)
    plane=cv2.morphologyEx(plane,cv2.MORPH_CLOSE,np.ones((5,5),'u1'))
    masks,_=cv2.findContours(plane,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    for m in masks:
        a=cv2.contourArea(m)
        if a<20:continue
        x,z,w,h=cv2.boundingRect(m)
        cx,cz=x+w//2,z+h//2
        if not pad<=cx<SPAN+pad or not pad<=cz<SPAN+pad:continue
        rect=cv2.minAreaRect(m)
        width,depth=rect[1]
        if min(width,depth)<3 or a<width*depth*.48:continue
        addr=np.any(addressed[z:z+h,x:x+w])
        if not addr and a<63:continue
        region=np.s_[z:z+h,x:x+w]
        if np.mean(covered[region])>.13:continue
        inside=np.zeros((h,w),'u1');cv2.fillPoly(inside,[m],1,offset=(-x,-z))
        roi=inside.astype(bool)
        # Large differences within the patch indicate canopy or a cliff.
        if np.mean(local[region][roi])>1.194 or np.mean(green[region][roi])>.141:continue
        if not addr and np.mean(local[region][roi])>.85:continue
        if not addr and np.mean(surface[region][roi])<3.64:continue
        if a>14000:continue
        if a>width*depth*.76 or a<58:
            box=cv2.boxPoints((rect[0],(width+2.27,depth+2.27),rect[2]))
        else:box=cv2.approxPolyDP(m,1.18,True)[:,0]
        if len(box)<3:continue
        path=(box.astype('f4')-pad+.5).round(1).tolist()
        uid=-(100_000_000_000+(v.key[0]+64)*1_000_000_000+(v.key[1]+128)*2_000_000+cx*1400+cz)
        yield [uid,[path+[path[0]]],'','']

