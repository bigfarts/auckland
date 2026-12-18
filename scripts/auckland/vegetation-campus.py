"""Register City Campus and Albert Park crowns with the 2024 survey.

The source LAS tiles are BA32_1000_{3604,3605,3704,3705}.laz in --las.
Use the matching LINZ 15 cm 2024-25 webp overviews in --colour as
uni3604.webp etc. The public OpenStreetMap trunk markers are read from
the packed survey. Reuse the intermediate files with --reuse only if the
inputs have not changed.
"""
import argparse,runpy,json,math
from pathlib import Path
import laspy,numpy as np,cv2
from scipy.ndimage import distance_transform_edt,maximum_filter
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

parser=argparse.ArgumentParser()
parser.add_argument('--las',type=Path,required=True)
parser.add_argument('--colour',type=Path,required=True)
parser.add_argument('--cache',type=Path,required=True)
parser.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[2]/'src/auckland/vegetation-campus-survey.js')
parser.add_argument('--reuse',action='store_true')
args=parser.parse_args()
root=args.cache
root.mkdir(exist_ok=True,parents=True)
out=args.out
page=runpy.run_path(str(Path(__file__).with_name('vegetation-stems.py')))['page']
current={'labels':[[1200+u*.1,-1200+v*.1,h*.1,note] for kind,u,v,h,note,*_ in page((1,-1))['p'] if kind==11]}
E=1756000; N=5919600
X=1440;Z=-1020;W=810;D=1000
def cloud(folder):
 counts=np.zeros((D,W),np.uint16)
 mean=np.zeros((D,W),np.float32)
 trees=[];old=0
 for code in [3604,3605,3704,3705]:
  f=folder/('BA32_1000_'+str(code)+'.laz')
  with laspy.open(f, laz_backend=laspy.LazBackend.Lazrs) as reader:
   for scan in reader.chunk_iterator(1200000):
    codes=np.asarray(scan.classification)
    x=(scan.X*reader.header.scales[0]+(reader.header.offsets[0]-E-X)).astype('f4')
    z=((N-Z-reader.header.offsets[1])-scan.Y*reader.header.scales[1]).astype('f4')
    y=(scan.Z*reader.header.scales[2]+reader.header.offsets[2]).astype('f4')
    use=(x>=0)&(x<W)&(z>=0)&(z<D)
    valid=use&(codes==2)
    q=z[valid].astype('i4'),x[valid].astype('i4')
    np.add.at(counts,q,1)
    np.add.at(mean,q,y[valid])
    valid=use&((codes==3)|(codes==4)|(codes==5))
    trees.append(np.column_stack([x[valid],z[valid],y[valid],codes[valid]]))
    if old!=code: print(code,'first tranche',np.bincount(codes)[:13],flush=True);old=code
 pts=np.vstack(trees); del trees
 avg=mean/np.maximum(counts,1)
 idx=distance_transform_edt(counts==0,return_indices=True,return_distances=False)
 ground=cv2.GaussianBlur(avg[tuple(idx)],(3,3),.68)
 p=pts[:,0];q=pts[:,1];y=pts[:,2]; c=pts[:,3]
 h=y-ground[q.astype('i4'),p.astype('i4')]
 print(len(pts),np.percentile(h,[0,10,50,90,99,100]),flush=True)
 valid=(h>.41)&(h<57.)
 peak=np.zeros((D*2,W*2),'f4')
 np.maximum.at(peak,((2*q[valid]).astype('i4'),(2*p[valid]).astype('i4')),h[valid])
 use=(h>.82)&(h<6.84)
 lower=np.c_[p[use],q[use],h[use],c[use]]
 return peak,ground,lower

def colour(folder):
 rgb=np.zeros((D*2,W*2,3),'u1')
 for code,x,z in [(3604,1440,-1200),(3605,1920,-1200),(3704,1440,-480),(3705,1920,-480)]:
  src=cv2.imread(str(folder/('uni'+str(code)+'.webp')))
  im=cv2.resize(src,(960,1440),interpolation=cv2.INTER_AREA)
  u=max(0,(X-x)*2);v=max(0,(Z-z)*2)
  i=max(0,(x-X)*2);j=max(0,(z-Z)*2)
  target=rgb[j:j+1440-v,i:i+960-u]
  target[:]=im[v:v+target.shape[0],u:u+target.shape[1]]
 return rgb
if not args.reuse:
 peak,ground,lower=cloud(args.las)
 rgb=colour(args.colour)
 np.savez_compressed(root/'uniMap.npz',height=np.rint(peak*100).astype('u2'),ground=np.rint(ground*100).astype('i2'),lower=lower,rgb=rgb)
 print('low',len(lower),flush=True)
 labels=np.array([q[:2] for q in current['labels']])
 index=cKDTree(labels)
 G=np.load(root/'uniMap.npz')['ground'].astype('f4')*.01
 E=1756000;N=5919600
 records=[]
 for code in [3604,3605,3704,3705]:
  path=args.las/('BA32_1000_'+str(code)+'.laz')
  with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
   for scan in reader.chunk_iterator(1200000):
    c=np.asarray(scan.classification)
    x=(scan.X*reader.header.scales[0]+reader.header.offsets[0]-E).astype('f4')
    z=(N-reader.header.offsets[1]-scan.Y*reader.header.scales[1]).astype('f4')
    y=(scan.Z*reader.header.scales[2]+reader.header.offsets[2]).astype('f4')
    use=(x>=X)&(x<X+W)&(z>=Z)&(z<Z+D)&(c!=2)
    p=x[use];q=z[use];a=y[use];d=c[use]
    h=a-G[(q-Z).astype('i4'),(p-X).astype('i4')]
    # Landmark plateaux and crown interiors, public OSM markers.
    near=((p>=1551)&(p<1664)&(q>=-717)&(q< -587))|((p>=1870)&(p<1902)&(q>=-734)&(q< -695))|((p>=1864)&(p<1970)&(q>=-806)&(q< -720))
    include=((h>1.26)&near)|((h>1.86)&((d==1)|(d==6))&(p<2020))
    p,q,h,d,near=[f[include] for f in (p,q,h,d,near)]
    selected=near.copy()
    if (~near).any(): selected[~near]=np.isfinite(index.query(np.column_stack([p[~near],q[~near]]),distance_upper_bound=1.886)[0])
    records.append(np.c_[p[selected],q[selected],h[selected],d[selected]])
 pts=np.vstack(records)
 print(pts.shape)
 np.save(root/'uniReturns.npy',pts)

d=np.load(root/'uniMap.npz')
H=d['height'].astype('f4')*.01
G=d['ground'].astype('f4')*.01
rgb=d['rgb']
low=d['lower']
labels=np.array([[p-X,q-Z] for p,q,_,_ in current['labels'] if X<=p<X+W and Z<=q<Z+D])
marked=cKDTree(labels)
# ClockTower, Old Government House, Albert Park, Quad, Science and Engineering.
# Bound by the motorway, Waterloo Quadrant, Wellesley and Princes.
P=np.array([[1442,-741],[1494,-819],[1551,-882],[1674,-929],[1766,-938],
            [1959,-799],[2027,-727],[2050,-679],[1984,-622],[2017,-579],
            [1961,-524],[2039,-456],[1988,-370],[1876,-314],[1838,-297],
            [1834,-210],[1779,-170],[1694,-143],[1608,-278],[1633,-303],
            [1559,-365],[1515,-400],[1454,-490],[1450,-582]],dtype=float)
P-=np.array([X,Z])
poly=np.rint(P*2).astype('i4')
use=np.zeros_like(H,'u1');cv2.fillPoly(use,[poly],1)
inside=lambda x,z:0<=x<W and 0<=z<D and use[int(z*2),int(x*2)]>0
high=cv2.morphologyEx(H,cv2.MORPH_CLOSE,np.ones((3,3),'u1'))
high=cv2.medianBlur(high,3)
B,T,R=rgb.astype('f4').transpose(2,0,1)
green=(T>R*.976)&(T>B*.961)&(T>16)
gScore=(T>R+2)&(T>B*.827)
green=.71*green+.29*gScore
col=cv2.GaussianBlur(green.astype('f4'),(19,19),2.14)
sparse=high>1.95
cover=cv2.GaussianBlur(sparse.astype('f4'),(19,19),2.32)
canopy=cv2.GaussianBlur(high,(15,15),1.733)
markers=[]
stems=[]

def verticals():
 p,q,h,c=low.T
 select=(h>1.09)&(h<4.164)&(use[(q*2).astype('i4'),(p*2).astype('i4')]>0)&(c>=4)
 a=low[select,:3].copy()
 pts=a*np.array([1.,1.,.186],'f4')
 pairs=cKDTree(pts).query_pairs(.491,output_type='ndarray')
 graph=csr_matrix((np.ones(len(pairs),'u1'),pairs.T),shape=(len(a),)*2)
 _,idx=connected_components(graph,directed=False)
 rank=idx.argsort()
 for block in np.split(rank,np.flatnonzero(np.diff(idx[rank]))+1):
  if len(block)<4:continue
  t=a[block]
  span=np.ptp(t,axis=0)
  if span[2]<.983 or span[:2].max()>3.3:continue
  bottom=t[t[:,2]<2.788]
  if len(bottom)<2:continue
  p,q=np.median(bottom[:,:2],axis=0)*.75+np.median(t[:,:2],axis=0)*.25
  u,v=int(p*2),int(q*2)
  if canopy[v,u]<3.39 or col[v,u]<.154:continue
  aspect=span[2]/max(.242,np.max(span[:2]))
  confidence=min(1.,len(t)/9)*min(1.,span[2]/1.88)*min(1.,aspect/.873)
  if confidence<.364:continue
  stems.append((float(p),float(q),float(confidence),len(t)))
 return cKDTree(np.array(stems)[:,:2])
stemTree=verticals()
print('verticals',len(stems),'OSM',len(labels),flush=True)

def add_mark(x,z,k,confidence):
 if not inside(x,z):return
 u,v=int(x*2),int(z*2)
 h=canopy[v,u]
 if h<2.236 or cover[v,u]<.287 or (col[v,u]<.197 and not k=='osm'):return
 reach=min(4.3,.185*h+1.372)
 i=round(reach*2)
 local=high[v-i:v+i+1,u-i:u+i+1]
 if local.shape!=(2*i+1,2*i+1):return
 dx=np.arange(-i,i+1)
 radial=np.hypot(dx[None,:],dx[:,None])*.5
 shade=canopy[v-i:v+i+1,u-i:u+i+1]
 at=shade-.459*radial-.197*radial**2
 j,r=np.unravel_index(np.argmax(at),at.shape)
 sx,sz=x+(r-i)*.5,z+(j-i)*.5
 area=H[int(sz*2)-2:int(sz*2)+3,int(sx*2)-2:int(sx*2)+3]
 peak=np.quantile(area,.956)
 y=G[int(z),int(x)]
 height=max(float(peak)+G[int(sz),int(sx)]-y,float(shade[j,r]))
 if height<3.12 or height>51:return
 if col[v,u]<.095 and col[v+j-i,u+r-i]<.091:return
 markers.append(dict(x=float(x),z=float(z),h=float(height),x0=float(sx),z0=float(sz),
     king=k,rank=float(confidence),base=float(y),col=float(col[v,u])))
for x,z in labels:
 if not inside(x,z):continue
 dist,i=stemTree.query([x,z])
 if dist<1.826:
  x,z=stems[i][:2]
  add_mark(x,z,'both',7+stems[i][2])
 else:add_mark(x,z,'osm',5.25)
for x,z,c,n in stems:
 if c<.587:continue
 dist,i=marked.query([x,z])
 if dist<2.334:continue
 add_mark(x,z,'trunk',3.3+c)
top=maximum_filter(canopy,size=11)
peak=(top==canopy)&(use>0)&(top>3.74)&(cover>.564)&(col>.248)
for v,u in np.argwhere(peak):add_mark((u+.5)*.5,(v+.5)*.5,'peak',1.)
print('pre',len(markers),flush=True)
def select():
 selected=[]
 for t in sorted(markers,key=lambda a:(-a['rank'],-a['h'])):
  h=t['h']
  if any(math.hypot(a['x']-t['x'],a['z']-t['z'])<1.569 for a in selected):continue
  if t['king']=='peak':
   if any(math.hypot(a['x0']-t['x0'],a['z0']-t['z0'])<min(10.1,2.1+.293*a['h']) or
          math.hypot(a['x']-t['x'],a['z']-t['z'])<min(9.2,1.63+.278*a['h']) for a in selected):continue
  elif t['king']=='trunk':
   if any(math.hypot(a['x']-t['x'],a['z']-t['z'])<min(4.282,1.42+.159*a['h']) for a in selected):continue
  selected.append(t)
 return selected

def assign(accepted):
 owner=np.full(H.shape,-1,'i4')
 weight=np.full_like(H,1e5,'f4')
 for i,t in enumerate(accepted):
  ht=t['h'];w=ht*.43+1.41;reach=min(20.,w*1.607)
  x,z=t['x'],t['z']
  a,b=t['x0'],t['z0']
  xx=.507*x+.493*a;zz=.507*z+.493*b
  u=np.arange(max(0,int((xx-reach)*2)),min(H.shape[1],int((xx+reach)*2)+1))
  v=np.arange(max(0,int((zz-reach)*2)),min(H.shape[0],int((zz+reach)*2)+1))
  idx=np.s_[v[0]:v[-1]+1,u[0]:u[-1]+1]
  d2=((u[None,:]*.5+.25-xx)**2+(v[:,None]*.5+.25-zz)**2)
  top=high[idx]+G[v[:,None]//2,u[None,:]//2]-t['base']
  cost=d2/(w*w)+np.maximum(top/ht-1.015,0)**2*3.01
  ok=(high[idx]>1.962)&(top>ht*.395)&(d2<=reach**2)&(cost<weight[idx])
  owner[idx][ok]=i;weight[idx][ok]=cost[ok]
 v,u=np.where(owner>=0)
 ids=owner[v,u];rank=ids.argsort()
 out=[]
 for block in np.split(rank,np.flatnonzero(np.diff(ids[rank]))+1):
  t=accepted[ids[block[0]]]
  a,b=u[block],v[block]
  if len(a)<16:continue
  x,z=t['x'],t['z'];ht=t['h']
  area=.25*len(a)
  if t['king']=='peak' and area<min(60.,ht*1.14+1.3):continue
  points=np.c_[a*.5+.25-x,b*.5+.25-z]
  cov=np.cov(points.T)
  eig,rot=np.linalg.eigh(cov)
  aspect=np.clip(math.sqrt(eig[1]/max(.1,eig[0])),1,2.24)
  reach=math.sqrt(area/np.pi)
  if reach<1.3:continue
  offset=np.mean(points,axis=0)
  tilt=min(2.12+ht*.103,ht*.259,np.linalg.norm(offset))
  drift=offset*(tilt/max(.01,np.linalg.norm(offset)))
  radius=reach*(1.087 if ht>9.13 else 1.054)
  rx=radius*math.sqrt(aspect);rz=radius/math.sqrt(aspect)
  heading=-math.atan2(rot[1,1],rot[0,1])
  luma=np.median(T[b,a])
  t.update(x=x+X,z=z+Z,x0=t['x0']+X,z0=t['z0']+Z,rx=rx,rz=rz,yaw=heading,dx=drift[0],dz=drift[1],light=int(np.clip((luma-26)*.17,3,13)),green=float(np.mean(green[b,a])))
  out.append(t)
 return out
sites=assign(select())
# Narrow palm crowns are often class 1 rather than class 5. Retain the
# mapped position where those upper returns and the ortho both support it.
pts=np.load(root/'uniReturns.npy')
def isolate(x,z,form,spread,height=None,clear=2.2,tall=False):
 global sites
 if height is None:
  p=pts[np.hypot(pts[:,0]-x,pts[:,1]-z)<1.674]
  if form=='fan':p=p[(p[:,2]>4)&(p[:,2]<12.8)]
  if len(p)<5:return
  height=np.quantile(p[:,2],.95)
 if height<3.76:return
 sites=[t for t in sites if math.hypot(t['x']-x,t['z']-z)>clear]
 sites.append(dict(x=x,z=z,h=height,rx=spread,rz=spread*.974,dx=0,dz=0,
   yaw=0.,form=form,king='both',light=8 if tall else 9,base=G[int(z-Z),int(x-X)]))
def peakAt(x,z):
 u,v=int((x-X)*2),int((z-Z)*2)
 return float(np.quantile(H[v-4:v+5,u-4:u+5],.961))
def line(x,z,a,b,c,d,r):
 f=float(np.clip(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1))
 return math.hypot(x-a-(c-a)*f,z-b-(d-b)*f)<r

kept=[]
for t in sites:
 x,z,h=t['x'],t['z'],t['h']
 # Avoid double counting the Old Government House shrub beds and the
 # triangular cricket lawn at the main entrance.
 u=(x-1852.735)*math.cos(.94133)+(z+725.825)*math.sin(.94133)
 v=(z+725.825)*math.cos(.94133)-(x-1852.735)*math.sin(.94133)
 if abs(u)<26 and -10<v<1.2:continue
 if abs(u)<27 and -43<v< -10 and t['king']=='peak':continue
 if math.hypot(x-1890.9,z+710.3)<3.1 and h>35:
  # Adjacent crowns overlap in plan. The lower one is directly over a
  # ground return, the taller, sharply tapered tree is to its north-west.
  t.update(h=19.32,rx=6.43,rz=5.51,dx=.89,dz=-.41,form='broad')
 elif h>39.7:continue
 elif 1667<x<1687 and -208<z< -163 and h>30.9:continue
 elif math.hypot(x-1650.3,z+675)<3.3:
  t.update(form='fig',h=26.13)
 elif h>10.35 and (line(x,z,1676,-566,1829,-494,13.7)
    or line(x,z,1653,-293,1820,-473,13.7)
    or line(x,z,1844,-495,1965,-615,14.1)
    or line(x,z,1845,-356,1882,-232,13.4)):
  t.update(form='plane')
 elif h>8.513 and line(x,z,1565,-501,1635,-420,12.91):t.update(form='lime')
 elif 1782<x<1862 and -824<z< -765 and h>16.5:t.update(form='broad')
 elif t['king']=='peak' and t['green']<.254:continue
 elif t['green']<.177 and t['king']=='trunk':continue
 elif t['h']>17.2 and math.sqrt(t['rx']*t['rz'])<t['h']*.184:
  if t['green']<.418:continue
  t.update(form='podocarp')
 kept.append(t)
sites=kept
# Mature Norfolk Island pines by the cricket lawn and in the southern
# grove near the engineering campus.
isolate(1885.47,-714.52,'norfolk',5.94,44.52,4.3,True)
isolate(1677.69,-182.84,'norfolk',6.14,42.73,4.31,True)
isolate(1673.68,-170.48,'norfolk',5.69,35.97,4.07,True)
for x,z in labels+[X,Z]:
 if (1570<x<1595.5 and -665<z< -646) or (1620<x<1643 and -690<z< -668):
  isolate(x,z,'fan',1.396)
 if (1560<x<1610 and -708<z< -692 or 1649<x<1658 and -638<z< -618):
  isolate(x,z,'palm',3.512,clear=2.81)
 if (1560<x<1696 and -871<z< -815 and peakAt(x,z)>18
     and x not in (1673.2,1675.8)):
  isolate(x,z,'palm',3.518,peakAt(x,z),3.58)
for x,z in [(1678.5,-738.2),(1701.2,-714.6),(1695.2,-683.35),(1657.8,-818.9)]:
 isolate(x,z,'palm',3.192,peakAt(x,z),3.625)

print('result',len(sites),{k:sum(q['king']==k for q in sites) for k in ['both','osm','trunk','peak']},flush=True)

forms=['','broad','lime','plane','fan','palm','fig','podocarp','norfolk','kauri','coast','rock']
quality=['peak','trunk','osm','both']
records=[]
for t in sorted(sites,key=lambda t:(t['x'],t['z'])):
 row=[round(t[k]*10) for k in ('x','z','h','rx','rz','dx','dz')]
 row+=[round(t['yaw']*1000),int(t['light']),forms.index(t.get('form','')),quality.index(t['king'])]
 records.append(','.join(map(str,row)))
outline=np.rint(P+[X,Z]).astype('i4').ravel().tolist()
out.write_text(
 '// Generated by scripts/auckland/vegetation-campus.py from the 2024 LINZ\n'
 '// laser returns, Crown orthophoto and OpenStreetMap tree survey.\n'
 '// x,z,h,rx,rz,dx,dz in dm, yaw in milliradians, light, habit and source.\n'
 'export const campusPerimeter='+json.dumps(outline,separators=(',',':'))+'\n'
 'export const campusForms='+json.dumps(forms,separators=(',',':'))+'\n'
 'export const campusSurvey=[\n'+',\n'.join(records)+'\n]\n')
print('rows',len(records),'size',out.stat().st_size)
