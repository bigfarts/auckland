"""Extract outdoor court surfaces from the Auckland scene's existing surveys.

Usage after scripts/auckland/osm.py and source.py:
    python scripts/auckland/sports_courts.py /path/to/city

OpenStreetMap contributors (ODbL): pitch outlines, sports and surface tags.
Toitū Te Whenua LINZ Data Service, Auckland orthophotos 2024–25 and LiDAR
2024 (CC BY 4.0): colour, surrounding apron and obstacle estimates. See
the main source register for acquisition details. Coordinates in NZTM2000.
No individual photographs are embedded. The pitch and its surrounding
run-off area are separate, since some polygons contain both and some
trace only the painted perimeter. Do not infer outdoor nets under roofs.
"""
import argparse
import base64
import struct
from collections import Counter,defaultdict

from common import E,N,SPAN,Path,math,np,shp,gzip,json,localize,store
from sample import gather,lookup
from tennis_frames import register

TENNIS,NETBALL,BASKET,VOLLEY=1,2,4,8
SINGLE,JOINT=16,32

def readCourts(root):
    for line in gzip.open(root/'ways.gz','rb'):
        if b'"pitch"' not in line:continue
        i,p,t=json.loads(line)
        if t.get('leisure')!='pitch' or p[0]!=p[-1] or len(p)<4:continue
        sports=set(t.get('sport','').split(';'))
        kind=sum((1<<n) for n,s in enumerate(['tennis','netball','basketball','volleyball','futsal']) if s in sports)
        if not kind:continue
        poly=shp.Polygon(localize(p,E,N))
        frame=shp.oriented_envelope(poly)
        if frame.geom_type!='Polygon' or frame.area<=.001:continue
        x,z=frame.centroid.coords[0]
        pts=np.array(frame.exterior.coords)[:3]
        u,v=pts[1]-pts[0],pts[2]-pts[1]
        length,width=np.linalg.norm(u),np.linalg.norm(v)
        if length<width:u,v,length,width=v,u,width,length
        yield [i,x,z,float(length),float(width),math.atan2(u[1],u[0])%math.pi,kind,t.get('surface',''),round(poly.area/frame.area,3),t.get('covered',''),t.get('layer',''),t.get('name','')]

def inspectCourt(row,origin,dem,height,rgb):
    """Survey markers and playing surface. The tags lack matching margins."""
    ident,x,z,l,w,yaw,*_=row
    tx,tz=math.cos(yaw),math.sin(yaw)
    def point(a,b):
        return x+tx*a-tz*b-origin[0],z+tz*a+tx*b-origin[1]
    u,v=np.mgrid[-.42:.4201:15j,-.371:.3711:9j]
    pos=point(u*l,v*w)
    y=lookup(dem,*pos)
    h=lookup(height,*pos,unit=1)
    tone=lookup(rgb,*pos)
    low=h<1.4
    colour=np.median(tone[low] if low.any() else tone.reshape((-1,3)),axis=0)
    high=round(float(np.mean(h>2.5)),3)
    grade=round(float(np.percentile(y,95)-np.percentile(y,5)),3)
    # At half courts, use a positive height return for the backboard
    # above either baseline rather than guessing nearest North or East.
    goal=[]
    offsets=np.mgrid[-2.6:2.7:.45,-1.06:1.07:.435]
    for t in (1,-1):
        for s in (0,1):
            a,b=offsets
            uv=point(t*(l*.5+a),b) if not s else point(b,t*(w*.5+a))
            hh=lookup(height,*uv,unit=1)
            hits=np.count_nonzero((hh>2.4)&(hh<4.8))-np.count_nonzero(hh>5.65)
            goal.append([int(hits),float(np.max(hh))])
    # Extend asphalt only where returns stay level with the pitch and
    # the aerial colour remains consistent. Shrinks against grass banks.
    reach=[]
    for s in (1,-1):
        for j in (0,1):
            a,b=np.mgrid[.275:5.9:.448,-.39:.3901:9j]
            uv=point(s*(l*.5+a),b*w) if not j else point(b*l,s*(w*.5+a))
            c=lookup(rgb,*uv).astype(float)
            yy=lookup(dem,*uv)
            hh=lookup(height,*uv,unit=1)
            dy=np.abs(yy-np.median(y))
            ok=(np.sum((c-colour)**2,axis=2)<53**2)&(dy<.39)&(hh<1.782)
            count=0
            for valid in ok.mean(axis=1):
                if valid<.61:break
                count+=1
            reach.append(count)
    return [ident,colour.round().astype(int).tolist(),high,grade,goal,reach]
def observations(root,rows):
    groups=defaultdict(list)
    for r in rows:groups[(int(r[1]//SPAN),int(r[2]//SPAN))].append(r)
    for i,key in enumerate(sorted(groups,key=lambda p:(p[1]//4,p[0],p[1]))):
        if i%135==0:print('courts',i,'of',len(groups),flush=True)
        dem,height,colours=gather(root,key,40,False)
        ox,oz=key[0]*SPAN-40,key[1]*SPAN-40
        for row in groups[key]:yield inspectCourt(row,(ox,oz),dem,height,colours)

def classOfSurface(rgb,surface):
    r,g,b=rgb
    if r>g+15 and r>b+14:return 9
    if b>r+17 and g>b-8:return 8
    if b>r+17 and b>g+5:return 6 if b<161 else 7
    if surface=='artificial_turf' or g>r+10 and g>b+7:
        if g>r+28 and g>b+12:return 5
        return 3 if g<143 else 4
    if abs(r-g)<16 and g>b+18:return 10
    if r+g+b<322:return 0
    if surface=='concrete' or r+g+b>523:return 2
    return 1

def record(row,obs):
    ident,x,z,l,w,yaw,kind,surface,coverage,roof,layer,_=row
    _,rgb,height,grade,goals,ends=obs
    # Mixed indoor pitches are frequently tagged twice. Preserve the
    # mapped Silo Park surface and its installed hoops, not a second set.
    if 526<x<610 and -1940<z<-1863:return
    kind&=15
    if not kind or coverage<.895 or roof=='yes' or layer or surface in ['grass','sand']:return
    if height>.207 or grade>.81 or min(l,w)<3.94 or l>44 or w>23.2:return
    if kind&TENNIS and (l<13.9 or w<6.1 or l<1.34*w):return
    if kind&NETBALL and (l<14.2 or w<7.33 or l<1.34*w):return
    if kind==VOLLEY and (l<14 or l>24.83 or w<6.72 or w>12.82):return
    if kind==BASKET and l<6.47:return
    # Smaller school courts sometimes have only one end. Take the
    # baseline from the strongest isolated 2.4–4.8 m return if available.
    if kind==BASKET and (l<16.34 or l<1.352*w):
        kind|=SINGLE
        g=[s-.334*max(0,h-4.8) for s,h in goals]
        options=4 if l<1.357*w else 2
        best=max((0,1,2,3) if options==4 else (0,2),key=lambda j:g[j])
        if g[best]<4:best=0
        if best%2:l,w=w,l
        yaw=(yaw+best*math.pi*.5)%math.tau
        ends=ends[best:]+ends[:best]
    # Schools with a slotted key and a third line retain both sports.
    # 710772121 is a white and yellow dual-use surface in the Auckland
    # 2024-25 orthophoto, despite the netball-only tag (St Joseph’s).
    if ident==710772121:kind|=BASKET
    # Limit the extension at each edge. A large rectangle can include
    # the full safety margin in its own geometry. Do not add it twice.
    standard=(23.77,10.97) if kind&TENNIS else (30.5,15.25) if kind&NETBALL else (18,9) if kind&VOLLEY else (28,15)
    limit=(4.706,2.964) if kind&TENNIS else (2.928,2.347)
    reach=[]
    for j,n in enumerate(ends):
        extra=max(0,(l,w)[j%2]-standard[j%2])*.5
        margin=min(max(.125,limit[j%2]-extra),max(.125,n*.448-.179))
        reach.append(max(1,min(15,round(margin/.32))))
    return [int(ident),x,z,l,w,yaw,kind,classOfSurface(rgb,surface),reach]

def overlap(rows):
    """Resolve separately tagged, coincident outlines before packing."""
    keep=[]
    grid=defaultdict(list)
    for q in sorted(rows,key=lambda r:(-(r[3]*r[4]),r[0])):
        ident,x,z,l,w,yaw,kind,colour,edges=q
        c,s=math.cos(yaw),math.sin(yaw)
        poly=shp.Polygon([(x+i*l*c-j*w*s,z+i*l*s+j*w*c) for i,j in
                          ((.5,.5),(-.5,.5),(-.5,-.5),(.5,-.5))])
        ix=int(x//48);iz=int(z//48)
        matched=False
        for i in range(ix-1,ix+2):
            for j in range(iz-1,iz+2):
                for p,r in grid.get((i,j),[]):
                    if p.intersection(poly).area<.67*poly.area:continue
                    if abs(math.cos(yaw-r[5]))>.984 and math.hypot(x-r[1],z-r[2])<2.03:
                        r[6]|=kind&15
                        r[6]|=JOINT
                    matched=True
        if matched:continue
        keep.append(q)
        grid[ix,iz].append((poly,q))
    return keep

def output(data):
    # Relative x,z at 2.5 cm. Lengths at 1 cm, angle at 1/65536 turn.
    # A bit mask describes the sports. Margins are four 32 cm nibbles.
    pages=defaultdict(bytearray)
    records=overlap(data)
    for ident,x,z,l,w,rot,kind,colour,limits in sorted(records):
        i,j=int(x//SPAN),int(z//SPAN)
        edge=sum(v<<(n*4) for n,v in enumerate(limits))
        pages[i,j].extend(struct.pack('<I5H2BH',ident,round((x-i*SPAN)*40),round((z-j*SPAN)*40),
            round(l*100),round(w*100),round(rot*65536/math.tau)%65536,kind,colour,edge))
    register(pages)
    print('outdoor courts',len(records),'sheets',len(pages),'kinds',dict(Counter(r[6] for r in records)))
    print('colours',dict(Counter(r[7] for r in records)))
    result={str(i*32768+j):base64.b64encode(b).decode() for (i,j),b in sorted(pages.items())}
    heading="""// Generated by scripts/auckland/sports_courts.py from OSM pitch
// geometry (ODbL) and LINZ 2024–25 aerial and elevation data (CC BY 4.0).
// Each cell decodes only when needed, retaining the source OSM way ID.
export default """
    return (heading+json.dumps(result,indent=2)+'\n').encode('utf8')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    parser.add_argument('out',type=Path,nargs='?',default=Path('src/auckland/streetscape-court-survey.js'))
    args=parser.parse_args()
    with np.errstate(divide='ignore',invalid='ignore'):
        rows=list(readCourts(args.root))
    measured={r[0]:r for r in observations(args.root,rows)}
    data=[a for r in rows if (a:=record(r,measured[r[0]]))]
    store(output(data),args.out)

if __name__=='__main__':main()
