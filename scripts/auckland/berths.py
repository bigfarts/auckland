"""Extract hull centres, headings and dimensions from the 2024–25 survey.

The high albedo deck the sensor sees is normally smaller than a boat.
Keep only water-surrounded components in Marina polygons or near berths.
A tapered end is evidence of the bow. The rig and hull form are inferred.
The underlying orthophoto stays in the survey cache.
"""
from harbour_source import survey
from sample import extents
from common import *
import sys
import cv2
from collections import Counter,defaultdict
cv2.setNumThreads(1)
step=.30

def basins(ways):
    items=[]
    for i,p,t in ways:
        if t.get('leisure')=='marina' and len(p)>3:
            items.append((t.get('name') or str(i),shp.make_valid(shp.Polygon(p))))
    # Public piers beyond the private marina curves
    for name,bounds in [
            ('Princess Wharf',(788,-1800,1260,-1269)),('North Wharf',(525,-1830,793,-1427)),
            ('Jellicoe',(400,-2147,592,-1824)),('Wynyard',(809,-2265,990,-1794)),
            ('Bayswater North',(1230,-4200,1720,-3660))]:
        items.append((name,shp.box(*bounds)))
    items.sort(key=lambda v:-v[1].area)
    return items

def grid(root):
    return [(extents(path.stem),path) for path in sorted((root/'harbour').glob('*.npz'))]

def rgb_field(tiles,c):
    l,t,r,b=c.bounds
    u,v=math.floor(l/step)-38,math.floor(t/step)-38
    w,h=math.ceil(r/step)-u+38,math.ceil(b/step)-v+38
    rgb=None
    for (x,z,width,height),file in tiles:
        dx=round(x/step)-u;dz=round(z/step)-v
        x0=max(0,dx);z0=max(0,dz);x1=min(w,dx+round(width/step));z1=min(h,dz+round(height/step))
        if x1<=x0 or z1<=z0:continue
        with np.load(file) as a:
            if rgb is None:rgb=np.zeros((3,h,w),'u1')
            rgb[:,z0:z1,x0:x1]=a['rgb'][:,z0-dz:z1-dz,x0-dx:x1-dx]
    return u*step,v*step,rgb

def piers(ways):
    for i,p,t in ways:
        if len(p)<2 or t.get('man_made') not in ('breakwater','groyne','pier','jetty','wharf','quay'):continue
        if len(p)>=4 and p[0]==p[-1]:
            shpPier=shp.make_valid(shp.Polygon(p))
        else:
            try:w=float(t.get('width',0))
            except ValueError:w=0
            w=clamp_width(w,t)
            shpPier=shp.buffer(shp.LineString(p),w/2,cap_style='flat',join_style='bevel')
        if shpPier.area<1:continue
        yield i,shpPier,t

def clamp_width(w,t):
    if w>0:return min(w,46)
    if t.get('man_made')=='breakwater':return 3.8
    if t.get('man_made')=='groyne':return 1.5
    if t.get('highway') in ('footway','path','pedestrian'):return 2.15
    return 1.31

def polygons(s):
    if s.geom_type=='Polygon':
        yield s
    elif hasattr(s,'geoms'):
        for a in s.geoms:yield from polygons(a)

def fit(u,v,rows,labels,a,lum,water,region,river,loose):
    left,top,w,h,pixels=rows[a]
    if pixels<52 or pixels>36200 or min(w,h)<6 or max(w,h)>446:return
    ys,xs=np.where(labels[top:top+h,left:left+w]==a)
    ys+=top;xs+=left
    (x,z),(l,b),angle=cv2.minAreaRect(np.stack([xs,ys],1).astype('f4'))
    if b>l:l,b,angle=b,l,angle+90
    if b<5.05 or l<14 or l>410 or b>71 or l<b*1.63 or l>b*6.51:return
    area=pixels/((l+1)*(b+1))
    if area<.286 or area>.983:return
    centreX=u+step*(x+.5);centreZ=v+step*(z+.5)
    if not shp.contains_xy(region,centreX,centreZ):return
    if river is not None and shp.contains_xy(river,centreX,centreZ):return
    q=math.radians(angle)
    co=math.cos(q);si=math.sin(q)
    # Measure an apron on each side of the oriented rectangle. Adjacent
    # pontoons can hide the water along one side but not on both.
    def at(t,y):
        r=np.rint(z+t*si+y*co).astype('i4').clip(0,lum.shape[0]-1)
        c=np.rint(x+t*co-y*si).astype('i4').clip(0,lum.shape[1]-1)
        return r,c
    length=np.linspace(-l*.46,l*.46,21,dtype='f4')
    width=np.linspace(-b*.46,b*.46,11,dtype='f4')
    border=np.array([1.75,3.1,5.3,7.5])[:,None]
    sides=[water[at(length,f*(.5*b+border))].mean() for f in [-1,1]]
    ends=[water[at(f*(.5*l+border),width)].mean() for f in [-1,1]]
    wet=max(sides)
    if wet<.261 or sum(sides)+sum(ends)<(1.69 if loose else 1.11):return
    if l/b>4.117 and min(sides)<.16 and area>.81:return
    along=((xs-x)*co+(ys-z)*si)/l
    across=((ys-z)*co-(xs-x)*si)/b
    def taper(sign):
        tip=across[along*sign>.293]
        tip2=across[along*sign>.396]
        if len(tip)<3:return 0
        return float(np.ptp(tip)+.51*(np.ptp(tip2) if len(tip2)>3 else 0))
    back,front=taper(-1),taper(1)
    if back<front:q+=math.pi
    dark=(lum[at(length[:,None],width)]<114).mean()
    # Reject quay steps, pontoon decking and parking. Cool or saturated
    # canvas and underlit cockpit roofs are retained inside valid hulls.
    if max(ends)<.17 and min(sides)<.38:return
    if dark>.51 or (dark<.016 and area>.848 and max(front,back)>1.28):return
    if min(sides)<.033 and min(ends)<.33 and area>.801:return
    score=wet+sum(sides)*.55+sum(ends)*.31+min(l,55)*.016+.26*min(area,.791)
    return [round(float(k),3) for k in [centreX,centreZ,(l+1.62)*step,(b+.61)*step,q%math.tau,area,dark,score]]

def measure(root,western=False):
    ways,_=survey(root)
    tiles=grid(root)
    docks=[p for _,p,_ in piers(ways)]
    index=shp.STRtree(docks)
    runs=[]
    for name,reg in basins(ways):
        if western and name!='Westhaven Marina':continue
        x,z,rgb=rgb_field(tiles,reg)
        if rgb is None:continue
        # A minimal spectral test rather than a geometric assumption about
        # north-facing slips. Deep and muddy water both pass this mask.
        r,g,b=rgb
        lum=cv2.cvtColor(rgb.transpose(1,2,0),cv2.COLOR_RGB2GRAY)
        water=(lum>11)&(lum<138)&(r.astype('i2')<g.astype('i2')-9)&(g.astype('i2')<b.astype('i2')+55)
        s=np.zeros(lum.shape,'u1')
        near=index.query(reg,predicate='intersects')
        if not len(near):continue
        river=shp.union_all([docks[j] for j in near])
        for poly in polygons(river):
            ring=(np.array(poly.exterior.coords)-[x,z])/step
            cv2.fillPoly(s,[np.rint(ring-.5).astype('i4')],1)
        shp.prepare(river);shp.prepare(reg)
        def pass_at(limit,kernelSize):
            top=((lum>=limit)&(s==0)).astype('u1')
            kernel=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(kernelSize,kernelSize))
            cleaned=cv2.morphologyEx(top,cv2.MORPH_CLOSE,np.ones((3,3),'u1'))
            cleaned=cv2.morphologyEx(cleaned,cv2.MORPH_OPEN,kernel)
            count,labels,rows,centres=cv2.connectedComponentsWithStats(cleaned,8)
            found=[]
            for j in range(1,count):
                m=fit(x,z,rows,labels,j,lum,water,reg,river,name in ['Jellicoe','North Wharf','Wynyard','Bayswater North','Princess Wharf'])
                if m:found.append(m)
            return found
        found=pass_at(191,3)+pass_at(148,5)
        print('Measured',name,len(found),flush=True)
        runs.extend([[name]+a for a in found])
        del rgb
    (root/('west-vectors.json' if western else 'boat-vectors.json')).write_text(json.dumps(runs))
    print('Candidates',len(runs))

if __name__=='__main__':measure(Path(sys.argv[1]),'--west' in sys.argv)
