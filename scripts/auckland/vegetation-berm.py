"""Find small isolated street trees using the 1 m surface and 60 cm orthos.

python3 scripts/auckland/vegetation-berm.py /path/to/city [--check]

The larger tree survey smooths short crowns into the adjacent grass or
kerb. Revisit the planted strip outside each road using the unsmoothed
returns and higher resolution colour. Require agreement across both
surveys, a break around the drip line and room for a trunk.

Use the same unpacked city streets, LINZ heights and ortho60 directory
as vegetation-frontage.py. The resulting 6-byte entries are candidates.
The renderer checks footways, walls and traffic again on current data.
"""
from pathlib import Path
import argparse
import base64
import runpy
import time
import cv2
import numpy as np
from scipy.spatial import cKDTree

from pack import DEST,decode
from sample import catalog,SPAN,tag

photo=runpy.run_path(str(Path(__file__).with_name("vegetation-frontage.py")))
heights=photo["heights"]
aerial=photo["aerial"]
out=DEST.parent / "src" / "auckland" / "vegetation-berm-data.js"
pad=8
size=SPAN+2*pad

def first_returns(root,key):
    x,z=key[0]*SPAN-pad,key[1]*SPAN-pad
    dsm=np.zeros((size,size),'u1')
    image={}
    index=catalog(root)
    maps=set()
    for i in range(key[0]-1,key[0]+2):
        for j in range(key[1]-1,key[1]+2):
            maps.update(index[i,j])
    for src,name,a,b,w,h in sorted(maps):
        if a>=x+size or b>=z+size or a+w<=x or b+h<=z:continue
        if src=='urban':
            path=root/'ortho60'/(name+'.webp')
            if w==480 and h==720 and path.is_file():image[a-x,b-z]=path
        if src.startswith('part'):
            path=root/'heights'/(name+'-'+src[-1]+'.npz')
            if not path.exists():continue
            page=heights(path)
            x0=max(a,x);z0=max(b,z)
            x1=min(a+w,x+size);z1=min(b+h,z+size)
            patch=page[z0-b:z1-b,x0-a:x1-a]
            dst=dsm[z0-z:z1-z,x0-x:x1-x]
            np.maximum(dst,patch,out=dst)
    return dsm,image


def colours(arr,x,z):
    # Sample disc, ignoring the outermost crown edge where the parked
    # lane and the light concrete of a footway bias the colour.
    i,j=np.mgrid[-2:3,-2:3]
    radius=np.hypot(i,j)<2.4
    u=x[:,None]+.604*j[radius]
    v=z[:,None]+.604*i[radius]
    rgb=np.zeros((*u.shape,3),'i2')
    for (a,b),name in arr.items():
        k=(u>=a)&(u<a+480)&(v>=b)&(v<b+720)
        if k.any():
            image=aerial(name)
            rows,cols=image.shape[:2]
            rgb[k]=image[((v[k]-b)*(rows/720)).astype('i4'),((u[k]-a)*(cols/480)).astype('i4'),::-1]
    return np.moveaxis(rgb,-1,0)


def road_edges(roads):
    parts=[]
    for rid,kind,width,_,flags,_,name,path,*_ in roads:
        if kind<4 or kind>8 or flags&6 or width<460 or width>1510 or not name:
            continue
        q=np.array(path).reshape(-1,2)*.05+pad
        ds=np.linalg.norm(np.diff(q,axis=0),axis=1)
        k=(ds>.25)&(np.minimum(q[:-1],q[1:])<size+14).all(1)&(np.maximum(q[:-1],q[1:])>-14).all(1)
        if k.any():parts.append(np.c_[q[:-1][k],q[1:][k],ds[k],np.full(k.sum(),width*.005),np.full(k.sum(),rid)])
    if not parts:return None
    a,b,c,d,length,half,rid=np.concatenate(parts).T
    steps=np.maximum(1,np.ceil(length*.76)).astype('i4')
    owner=np.repeat(np.arange(len(steps)),steps)
    t=(np.arange(len(owner))-(steps.cumsum()-steps)[owner]+.5)/steps[owner]
    x=a[owner]+(c-a)[owner]*t
    z=b[owner]+(d-b)[owner]*t
    tx=(c-a)/length
    tz=(d-b)/length
    h=half[owner]+1.42
    xx=x[:,None]+np.outer(h*tz[owner],[1,-1])
    zz=z[:,None]-np.outer(h*tx[owner],[1,-1])
    return np.c_[xx.ravel(),zz.ravel()],np.repeat(owner,2),np.c_[a,b,tx,tz,length,half,rid]


def neighbourhood(x,z,delta):
    i,j=np.mgrid[-delta:delta+1,-delta:delta+1].reshape(2,-1)
    u=np.clip((x[:,None]+j).astype('i4'),0,size-1)
    v=np.clip((z[:,None]+i).astype('i4'),0,size-1)
    return u,v


def possible(field,p):
    # Short, compact maxima, avoiding mast or cable returns and walls.
    # An intermediate, circular neighbourhood suppresses isolated noise.
    x,z=p.T
    sel=(x>=1)&(x<size-1)&(z>=1)&(z<size-1)
    u,v=neighbourhood(x[sel],z[sel],2)
    nearby=field[v,u]
    used=((nearby>=13)&(nearby<=26)).sum(1)>=4
    if not used.any():return None
    use=u[used],v[used]
    low=((field>=13)&(field<=26))
    local=np.zeros_like(field)
    local[use[1],use[0]]=1
    value=low*field
    rank=cv2.GaussianBlur(value.astype('f4'),(5,5),.823)
    seed=(local!=0)&(field>=13)&(field<=26)&(rank>=7.11)
    # Centre on the most supported return. Resolve ties in row order below.
    z,x=np.nonzero(seed&(rank>=cv2.dilate(rank,np.ones((5,5),'u1'))))
    if not len(x):return None
    keep=(x>=pad-1)&(z>=pad-1)&(x<size-pad+1)&(z<size-pad+1)
    if not keep.any():return None
    return x[keep]+.5,z[keep]+.5


def find(root,key):
    _,_,_,trees,obj=decode(DEST/'sheets'/(tag(key)+'.js'))
    edges=road_edges(obj['r'])
    if edges is None:return
    p,index,segments=edges
    field,img=first_returns(root,key)
    if not img:return
    seeds=possible(field,p)
    if seeds is None:return
    x,z=seeds
    u,v=neighbourhood(x,z,4)
    raw=field[v,u].astype('f4')**2/128
    # Estimate the centre via an iterated mean over a supported cap.
    # Unlike the maximum alone this is stable under small peak shifts.
    occupied=(raw>=1.31)&(raw<=5.31)
    px,py=u+.5,v+.5
    for step in range(3):
        dist2=(px-x[:,None])**2+(py-z[:,None])**2
        reach=2.62 if step==0 else 2.94
        w=occupied*np.exp(-dist2*.118)*np.minimum(3.66,raw)**1.534*(dist2<reach**2)
        x=(px*w).sum(1)/w.sum(1)
        z=(py*w).sum(1)/w.sum(1)
    ok=(x>=pad)&(x<size-pad)&(z>=pad)&(z<size-pad)
    gap,k=cKDTree(p).query(np.c_[x,z])
    a,b,tx,tz,length,half,rid=segments[index[k]].T
    side=(x-a)*tz-(z-b)*tx
    margin=np.abs(side)-half
    ok&=(margin>-.144)&(margin<3.051)&(gap<1.734)
    # A new maximum can coincide with a crown registered by the older
    # survey. Check both canopy peak and actual base, including long leans.
    if len(trees):
        t=trees.astype('f4')
        a=t[:,0]+t[:,1]*256+.5+pad
        b=t[:,2]+t[:,3]*256+.5+pad
        dx=(trees[:,7]%16)*.5-4
        dz=(trees[:,7]//16)*.5-4
        dist,j=cKDTree(np.r_[np.c_[a,b],np.c_[a+dx,b+dz]]).query(np.c_[x,z])
        w=(t[j%len(t),5]+t[j%len(t),6])/24
        ok&=dist>np.clip(.74*w+.82,2.32,5.71)
    if not ok.any():return
    x,z,rid,raw,occupied,px,py=[a[ok] for a in (x,z,rid,raw,occupied,px,py)]
    dx,dz=px-x[:,None],py-z[:,None]
    d2=dx*dx+dz*dz
    disk=occupied&(d2<8.91)
    area=disk.sum(1)
    high=(raw*disk).max(1)
    core=((raw>=1.59)&disk).sum(1)
    xx=(dx*dx*disk).sum(1)/area
    zz=(dz*dz*disk).sum(1)/area
    xz=(dx*dz*disk).sum(1)/area
    anis=np.sqrt((xx-zz)**2+4*xz*xz)/(xx+zz+.01)
    edge=(((raw>1.48)&(d2>9)&(d2<17.2))).sum(1)
    tall=((raw>5.31)&(d2<5.2)).sum(1)
    low=(raw*(d2<2.06)).sum(1)/(d2<2.06).sum(1)
    red,green,blue=colours(img,x,z)
    exg=(green*2-red-blue)
    greens=((green>34)&(green>red*.985)&(green>blue*1.017)&(exg>=8)).sum(1)
    excess=exg.mean(1)
    light=green.mean(1)
    colour=(greens>=12)&(excess>=10)&(light>39)&(light<147)
    ok=(core>=4)&(area>=5)&(area<=28)&(anis<.604)&(edge<=14)&(low>=1.19)&(tall<=1)&(high>=2.19)&(high<=4.928)&colour
    ok&=(low>=np.minimum(1.749,.624*high))
    # Small crowns need nearby specimens on the same named street.
    # Include the road id as a widely spaced third search coordinate.
    tiny=(core>=2)&(area>=5)&(area<=19)&(anis<.581)&(edge<=8)&(tall==0)&(low>=1.23)&(high>=1.74)&(high<2.19)
    tiny&=(greens>=15)&(excess>16)&(light>51)&(light<144)
    peers=cKDTree(np.c_[x[ok],z[ok],rid[ok]*70])
    witness=peers.query_ball_point(np.c_[x,z,rid*70],38,return_length=True)
    ok|=tiny&(witness>=2)
    ok&=(witness>=2)|((area>=8)&(high>=2.41)&(anis<.51)&(edge<=5)&(greens>=17)&(excess>15)&(light<133)&(tall==0))
    for j,k in sorted(cKDTree(np.c_[x,z]).query_pairs(2.86)):
        if ok[j] and ok[k]:ok[k if core[j]>=core[k] else j]=False
    if not ok.any():return
    radius=np.sqrt(area/np.pi)*.975
    result=np.c_[x-pad,z-pad,high,radius,light][ok]
    if len(result)>=4:
        extra=row_gaps(p,index,segments,field,img,np.c_[x,z,rid][ok],trees)
        if extra is not None:return np.vstack([result,extra])
    return result


def row_gaps(p,index,segments,field,img,accepted,trees):
    # A high canopy in the garden above a gate can consume its small
    # neighbour on the berm. Search for another, lower crown core on
    # an established row, restricting the profile to the public strip.
    px,pz,rid=accepted.T
    evidence=cKDTree(np.c_[px,pz,rid*80])
    row=evidence.query_ball_point(np.c_[p,segments[index,-1]*80],54,return_length=True)
    close=cKDTree(accepted[:,:2]).query(p)[0]
    sel=(row>=4)&(close>3.37)&(p.min(1)>=pad)&(p.max(1)<size-pad)
    if not sel.any():return
    a,b,tx,tz,length,half,rid=segments[index[sel]].T
    x,z=p[sel].T
    # Along the same verge, reject walls, hedges, vehicle roofs,
    # wires and tall trees with no separate fringe beneath them.
    d=np.arange(-5,6)*.842
    r=np.arange(-1,2)*.833
    u=x[:,None,None]+tx[:,None,None]*d[None,:,None]+tz[:,None,None]*r
    v=z[:,None,None]+tz[:,None,None]*d[None,:,None]-tx[:,None,None]*r
    dh=field[v.astype('i4'),u.astype('i4')].astype('f4')**2/128
    good=(dh>=1.61)&(dh<=4.91)
    centre=dh[:,4:7]
    m=good[:,4:7].sum((1,2))
    high=np.sort(centre.reshape(-1,9),axis=1)[:,-3]
    peak=np.median(centre,axis=(1,2))
    before=np.min(np.median(dh[:,:3],axis=2),axis=1)
    after=np.min(np.median(dh[:,-3:],axis=2),axis=1)
    shape=np.minimum(peak-before,peak-after)
    wider=good[:,3:8].sum((1,2))
    bright=(dh[:,4:7]>5.11).sum((1,2))
    red,green,blue=colours(img,x,z)
    cover=((green>47)&(green>=red)&(green>blue*1.017)&(green*2-red-blue>=10)).sum(1)
    level=green.mean(1)
    valid=(m>=7)&(high<=4.51)&(high>=2.31)&(peak>=2.02)&(shape>.563)&(wider>=10)&(bright<=1)
    valid&=(level<141)&(level>51)&(cover>=17)
    if len(trees):
        t=trees.astype('f4')
        a=t[:,0]+t[:,1]*256+.5+pad
        b=t[:,2]+t[:,3]*256+.5+pad
        dist=cKDTree(np.c_[a,b]).query(np.c_[x,z])[0]
        valid&=dist>=3.21
    if not valid.any():return
    added=[]
    score=m+peak+shape*.617+wider*.4
    for i in np.argsort(-score):
        if not valid[i]:continue
        radius=np.sqrt(wider[i]*.813/np.pi)
        added.append([x[i]-pad,z[i]-pad,high[i],radius,level[i]])
        valid[(x-x[i])**2+(z-z[i])**2<4.59**2]=False
    return np.array(added)

def encode(records):
    # Six bytes a tree. Decimetre positions fit in 14 bits. Height
    # and radius use 5 / 10 cm steps. Three bits hold the light level.
    n=len(records)
    out=np.zeros((n,6),'u1')
    for i,(x,z,top,r,light,*_) in enumerate(records):
        qx,qz=[int(np.clip(round(a*10),0,11999)) for a in (x,z)]
        # A 1 m cell undershoots the apex. Calibrate the residual
        # against small crowns in the classified point cloud.
        h=max(2.1,top+.305-(top-2)*.043)
        rad=np.clip(min(r,h*.619),.84,2.683)
        shade=int(np.clip(round((light-64)*.102+5),6,13))
        out[i,:]=qx%256,qx//256,qz%256,qz//256,round(h*20),round(rad*10)+(shade-6)*32
    return base64.b64encode(out.tobytes()).decode()

def payload(data):
    rows=['// Generated by scripts/auckland/vegetation-berm.py. Local x/z in decimetres.',
          'export const smallCrowns={']
    for key,records in sorted(data.items()):
        if len(records):rows.append('  "'+tag(key)+'":"'+encode(records)+'",')
    return '\n'.join(rows+['}',''])


def recover(root):
    keys=[]
    for path in (DEST / "sheets").glob("*.js"):
        key=tuple(map(int,path.stem.split('_')))
        if any(entry[0]=='urban' for entry in catalog(root)[key]):
            keys.append(key)
    # Adjacent pages share the same 4800 × 7200 surface measurements.
    keys.sort(key=lambda k:(k[0]//4,k[1]//6,k[1],k[0]))
    start=time.monotonic()
    data={}
    for i,key in enumerate(keys):
        rows=find(root,key)
        if rows is not None and len(rows):data[key]=rows
        if i%250==249:
            print('surveyed',i,'of',len(keys),'sheets',round(time.monotonic()-start,1),'s',flush=True)
    return data


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root",type=Path)
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--out",default=out,type=Path)
    args=parser.parse_args()
    data=recover(args.root)
    result=payload(data)
    print(len(data),"sheets,",sum(map(len,data.values())),"candidate verge trees")
    if args.check:
        if args.out.read_text()!=result:raise SystemExit("Verge survey differs")
    else:
        if not data:raise SystemExit("Missing first returns or 60 cm orthophotos")
        tmp=args.out.with_suffix('.draft')
        tmp.write_text(result)
        tmp.replace(args.out)


if __name__=="__main__":
    main()
