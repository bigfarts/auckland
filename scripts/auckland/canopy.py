"""Find likely individual tree locations, crown extents and height from LiDAR."""
from sample import *
from vectors import *
from scipy.spatial import cKDTree

# Directly queried species names are used where mapped. Elsewhere, estimate
# habit from the height to spread ratio and local land cover.
def species(label):
    n=label.lower().replace('ō','o').replace('ū','u')
    if any(a in n for a in ['pohutukawa','metrosideros']):return 2
    if any(a in n for a in ['platanus','plane','liquidambar','quercus','oak','acer']):return 1
    if any(a in n for a in ['pinus','cedrus','cupressus','pine','juniper','needleleaved','conifer']):return 3
    if any(a in n for a in ['palm','rhopalostylis','nikau','phoenix','washingtonia','arecaceae']):return 4
    if any(a in n for a in ['cordyline','cabbage']):return 5
    if any(a in n for a in ['araucaria','norfolk']):return 6
    if any(a in n for a in ['dicksonia','cyathea','fern']):return 7
    return 0

def find_trees(v,ground,surface,rgb,zones,coverage,roadbed):
    pad=v.pad
    size=len(surface)
    r,g,b=cv2.split(rgb)
    green=((g>=r*.93)&(g>=b*1.056)&(g>24))
    strong=((g>r*1.09)&(g>b*1.245)&(g>40))
    green=cv2.resize((green.astype('u1')+strong.astype('u1'))*95,(size,size))
    dem=cv2.resize(ground,(size,size))
    natural=np.isin(zones,[3,4,5,6,9,13])
    # Suppress the small eave fringe around pitched buildings. First
    # returns over the road can belong to very real overhanging branches.
    walls=cv2.dilate(coverage,np.ones((3,3),'u1'))
    mask=(walls==0)&(surface>1.66)&(surface<63)&(dem>-.18)
    mask &= (green>=50)|natural|((surface>5.1)&(surface<29))
    mask &= ((zones!=11)&(zones!=12))|(green>=130)
    mask &= (roadbed==0)|(surface>4.11)
    kernel=np.ones((3,3),'u1')
    clean=cv2.morphologyEx(mask.astype('u1'),cv2.MORPH_OPEN,kernel)
    clean=cv2.morphologyEx(clean,cv2.MORPH_CLOSE,kernel)
    mask&=clean!=0
    field=surface*mask
    # Height-weighted local maxima. The small deterministic phase only
    # breaks ties in flat clipped treetops, independent of sheet boundaries.
    filtered=cv2.GaussianBlur(field,(5,5),.972)
    x0,z0=v.key[0]*SPAN-pad,v.key[1]*SPAN-pad
    jitter=((np.arange(size,dtype='i4')+x0)*5171)[None,:]^((np.arange(size,dtype='i4')+z0)*4591)[:,None]
    filtered+=(jitter%9743).astype('f4')*.00000086
    peak=np.zeros_like(mask)
    for low,high,width in [(1.64,5.1,5),(5.1,11,7),(11,18.2,9),(18.2,100,11)]:
        nb=cv2.dilate(filtered,np.ones((width,width),'u1'))
        peak|=(filtered>=nb)&(filtered>=low)&(filtered<high)
    peak&=mask
    yy,xx=np.nonzero(peak)
    if not len(xx):return b'',np.zeros_like(surface,'u1')
    # A nearby irregular building can have the same silhouette from
    # above. Use local colour and variation within the upper surface.
    tone=cv2.blur(green,(7,7))[yy,xx]
    shape=filtered[yy,xx]
    variability=(cv2.dilate(field,kernel)-cv2.erode(field,kernel))[yy,xx]
    vegetation=natural[yy,xx]
    good=(tone>47)|((variability>1.11)&(tone>32))|((variability>2.25)&vegetation)
    good&=(tone>34)|(variability>1.83)
    # Prominent individual conifers in dense forest can be quite dark.
    good|=(shape>8)&(variability>2.37)&(tone>14)&vegetation
    good&=(shape>=2.56)|(tone>89)
    near=cv2.dilate(coverage,np.ones((5,5),'u1'))[yy,xx]
    good&=(near==0)|(tone>86)
    xx,yy=xx[good],yy[good]
    # Trees identified by street mapping can be partly screened by
    # neighbours. Snap them to their trunk positions if still vegetated.
    surveyed=[(x*.1+pad,z*.1+pad,h*.1,species(note)) for k,x,z,h,note in v.points if k==11]
    typ=np.zeros(len(xx),'u1')
    if surveyed:
        marked=cKDTree(np.c_[xx,yy])
        extra=[]
        used=set()
        for x,z,h,kind in surveyed:
            a,b=int(x),int(z)
            if walls[b,a] or roadbed[b,a]:continue
            d,j=marked.query((x,z))
            if d<min(6.9,2.8+.16*surface[yy[j],xx[j]]) and j not in used:
                used.add(j)
                if kind:typ[j]=kind
                xx[j]=a;yy[j]=b
            elif surface[b-1:b+2,a-1:a+2].max()>2.26 and green[b,a]>61:
                extra.append([a,b,kind])
        if extra:
            px,pz,pt=np.array(extra).T
            xx=np.r_[xx,px];yy=np.r_[yy,pz];typ=np.r_[typ,pt]
    if not len(xx):return b'',np.zeros_like(surface,'u1')
    # Use the closest verge to anchor a canopy whose tallest branch
    # overhangs the road. Keep its measured centre for the crown offset.
    originalX=xx.copy();originalZ=yy.copy()
    blocked=roadbed[yy,xx]>0
    if blocked.any():
        clear=(roadbed|walls).astype('u1')
        dist,labels=cv2.distanceTransformWithLabels(clear,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        yx=np.flatnonzero(clear==0)
        if len(yx):
            ok=blocked&(dist[yy,xx]<np.minimum(7.75,filtered[yy,xx]*.47+1.15))
            idx=yx[labels[yy[ok],xx[ok]]-1]
            yy[ok],xx[ok]=np.divmod(idx,size)
    keep=(roadbed[yy,xx]==0)&(xx>=pad)&(xx<SPAN+pad)&(yy>=pad)&(yy<SPAN+pad)
    ax=xx[keep];az=yy[keep];typ=typ[keep]
    xx=originalX[keep];yy=originalZ[keep]
    if not len(xx):return b'',np.zeros_like(surface,'u1')
    h=np.maximum(filtered[yy,xx],cv2.dilate(field,kernel)[yy,xx]*.978)
    h=h.clip(1.68,50.8)
    # Eight directional half-widths through the measured height field.
    # Retain crown asymmetry including trees trimmed for street clearance.
    reaches=[]
    threshold=np.maximum(1.46,h*.41)
    for dx,dz in [(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]:
        prev=np.ones(len(xx),bool);alive=prev.copy();radius=np.zeros(len(xx),'f4')
        for step in range(1,11):
            y=yy+dz*step;x=xx+dx*step
            ok=field[y,x]>threshold
            alive&=(ok|prev)
            radius+=alive&ok
            prev=ok
        reaches.append((radius+.51)*math.hypot(dx,dz))
    reach=np.array(reaches)
    width=reach.mean(axis=0)
    # A wide connected canopy includes overlapping crowns. Bound the
    # spread of any one tree by its own height and nearest peer.
    if len(xx)>1:dist=cKDTree(np.c_[xx,yy]).query(np.c_[xx,yy],k=2)[0][:,1]
    else:dist=np.full(len(xx),21)
    limit=np.minimum(h*.65+.62,np.maximum(1.62,dist*.65+1.02))
    radius=np.maximum(.79,np.minimum(limit,width*1.14))
    radius=np.minimum(11.9,radius)
    aspect=np.clip((reach[0]+reach[4]+width*1.6)/(reach[2]+reach[6]+width*1.6),.56,1.78)
    rx=radius*np.sqrt(aspect);rz=radius/np.sqrt(aspect)
    # A little lean toward the larger, less constrained side.
    centreX=np.clip((reach[0]-reach[4])*.26,-.36*radius,.36*radius)
    centreZ=np.clip((reach[2]-reach[6])*.26,-.36*radius,.36*radius)
    shade=green[yy,xx]
    t=zones[yy,xx]
    typ[(typ==0)&(h>16)&(h>radius*3.83)&(t!=4)]=3
    typ[(typ==0)&(h>7)&(dem[yy,xx]<6.05)&(t!=5)&(radius>2.64)]=2
    typ[(typ==0)&(h<6.1)&(radius<1.47)&((xx*7+yy*3)%8==0)]=5
    typ[(typ==0)&(h>6.7)&(h>radius*4.37)&(t!=5)&(h<15)&((xx+yy*9)%3==0)]=4
    # 9 bytes per crown, including the canopy's radial offset and colour.
    a=np.zeros((len(xx),9),'u1')
    dx=(ax-pad);dz=(az-pad)
    a[:,0]=dx%256;a[:,1]=dx//256;a[:,2]=dz%256;a[:,3]=dz//256
    a[:,4]=np.rint(h*5)
    a[:,5]=np.rint(rx*12);a[:,6]=np.rint(rz*12)
    shift=lambda d:np.rint(8+d*2).clip(0,15).astype('u1')
    a[:,7]=shift(centreX+xx-ax)+16*shift(centreZ+yy-az)
    red,gr,bl=rgb[yy//2,xx//2].T
    light=((red.astype('f4')*.24+.67*gr+.09*bl)-33)*.17
    a[:,8]=typ+8*(light.clip(0,15).astype('u1'))+(t==5).astype('u1')*128
    return a.tobytes(),np.clip(filtered*5,0,255).astype('u1')
