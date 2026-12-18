"""Assemble the native NZTM survey arrays for a street sheet plus apron."""
from common import *
from functools import lru_cache
from collections import defaultdict
import cv2
cv2.setNumThreads(1)

def extents(key):
    code,scale,index=key.split('_')
    i=(int(code[2:])-32)*24000
    j=(['AY','AZ','BA','BB','BC'].index(code[:2])-2)*36000-26400
    w,h=int(scale)*48//100,int(scale)*72//100
    return i+(int(index[2:])-1)*w,j+(int(index[:2])-1)*h,w,h

@lru_cache(maxsize=1)
def catalog(root):
    out=defaultdict(list)
    for source in ['part1','part2','rural','urban']:
        d=json.loads((root/(source+'.json')).read_bytes())
        for link in d['links']:
            if link['rel']!='item':continue
            key=link['href'][2:-5]
            x,z,w,h=extents(key)
            for i,j in hashes((x+E,N-z-h,x+E+w,N-z),-0.01):
                out[i,j].append((source,key,x,z,w,h))
    return out

@lru_cache(maxsize=7)
def layer(path):
    if not path.exists():return None
    with np.load(path) as d:
        dem=d['terrain'];dsm=d['surface']
        # Keep the field encoded until cropped so a neighbourhood fits in RAM.
        tall=d['ti']
        ty,tx=np.divmod(tall,4800)
        tv=d['tv']
        return d['bounds'],dem,dsm,ty,tx,tv

@lru_cache(maxsize=32)
def photo(path):
    if not path.exists():return None
    a=cv2.imread(str(path),cv2.IMREAD_UNCHANGED)
    if a is None:return None
    if a.shape[2]==3:a=cv2.cvtColor(a,cv2.COLOR_BGR2BGRA)
    if a.shape[0]==600:a=cv2.resize(a,(240,360),interpolation=cv2.INTER_AREA)
    return a

@lru_cache(maxsize=4)
def highland(root,code):
    path=root/'relief'/(code+'.npz')
    if not path.exists():return None
    with np.load(path) as a:return a['bounds'],a['z']

def extend(root,x,z,dem,invalid):
    # National contour DEM for remote outcrops missed by the flight
    # strips. Missing offshore samples stay below the tidal level.
    yy,xx=np.nonzero(invalid)
    a=x+E+2*xx+1
    b=N-z-2*yy-1
    u=(a-E)//24000+32
    v=(N+26400-b)//36000+3
    idx=v*100+u
    for n in np.unique(idx):
        k=n//100
        if not 0<=k<6:continue
        code=['AX','AY','AZ','BA','BB','BC'][k]+str(n%100)
        data=highland(root,code)
        if data is None:continue
        bounds,h=data;left,_,_,top=bounds
        if top!=N+26400-(k-3)*36000 or left!=E+(n%100-32)*24000:raise ValueError(code)
        step=24000//h.shape[1]
        take=idx==n
        cv=(a[take]-left)/step-.5;rv=(top-b[take])/step-.5
        x0=np.clip(cv.astype('i4'),0,h.shape[1]-2)
        y0=np.clip(rv.astype('i4'),0,h.shape[0]-2)
        tx=(cv-x0).clip(0,1)
        ty=(rv-y0).clip(0,1)
        def mix(dx,dy):
            val=h[y0+dy,x0+dx]*.1
            return np.where(val< -8,-1.67,val)
        high=mix(0,0)*(1-tx)+mix(1,0)*tx
        low=mix(0,1)*(1-tx)+mix(1,1)*tx
        dem[yy[take],xx[take]]=high*(1-ty)+low*ty

def gather(root,key,pad=80,strict=True):
    size=SPAN+2*pad
    assert not pad%4
    x=key[0]*SPAN-pad;z=key[1]*SPAN-pad
    rgb=np.zeros((size//2,size//2,4),np.uint8)
    ground=np.full((size//2,size//2),-32768,np.int16)
    structure=np.zeros((size,size),np.float32)
    index=catalog(root)
    need=set()
    for k in hashes((E+x,N-z-size,E+x+size,N-z)):
        need.update(index.get(k,()))
    missing=[]
    for src,name,left,top,w,h in sorted(need):
        ax=max(0,left-x);ay=max(0,top-z)
        bx=min(size,left+w-x);by=min(size,top+h-z)
        if ax>=bx or ay>=by:continue
        sx=x+ax-left;sy=z+ay-top
        ex=x+bx-left;ey=z+by-top
        source=np.s_[sy//2:ey//2,sx//2:ex//2]
        dest=np.s_[ay//2:by//2,ax//2:bx//2]
        if src.startswith('part'):
            data=layer(root/'heights'/(name+'-'+src[-1]+'.npz'))
            if data is None:
                missing.append(name+'-'+src[-1]);continue
            bounds,dem,dsm,ty,tx,tv=data
            assert bounds[0]==left+E and bounds[3]==N-top,(name,bounds,(left+E,N-top))
            use=dem[source]!=-32768
            ground[dest][use]=dem[source][use]
            dh=dsm[sy:ey,sx:ex].astype(np.float32)**2*(1/128)
            if len(tx):
                mask=(tx>=sx)&(tx<ex)&(ty>=sy)&(ty<ey)
                dh[ty[mask]-sy,tx[mask]-sx]=tv[mask]*.1
            np.maximum(structure[ay:by,ax:bx],dh,out=structure[ay:by,ax:bx])
        else:
            path=root/src/(name+'.webp')
            data=photo(path)
            if data is None:
                missing.append(name);continue
            assert data.shape==(h//2,w//2,4)
            img=data[source]
            np.copyto(rgb[dest],img,where=img[:,:,3:4]>70)
    if missing and strict:raise FileNotFoundError('Missing %d surveys near %s, first %s'%(len(missing),key,missing[:4]))
    dem=ground.astype(np.float32)*.02
    missing_dem=ground==-32768
    dem[missing_dem]=-2.15
    if missing_dem.any():extend(root,x,z,dem,missing_dem)
    color=rgb[:,:,:3][:,:,::-1].copy()
    valid=rgb[:,:,3]>0
    if np.any(~valid):
        color[~valid& (dem<.14)]=[42,83,96]
        color[~valid& (dem>=.14)]=[94,115,68]
    return dem,structure,color

def lookup(im,x,y,unit=2):
    return im[np.clip(np.floor(y/unit).astype('i4'),0,im.shape[0]-1),np.clip(np.floor(x/unit).astype('i4'),0,im.shape[1]-1)]

if __name__=='__main__':
    import sys,time
    root=Path(sys.argv[1])
    for arg in sys.argv[2:] or ['-1,-1','1,-1','0,0']:
        t=time.monotonic()
        i,j=map(int,arg.split(','))
        dem,dh,im=gather(root,(i,j))
        print(i,j,'elevation',dem.min(),dem.max(),'canopy',dh.max(),im[80,80],round(time.monotonic()-t,2))
