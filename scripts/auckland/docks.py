"""Reduce measured marine structures, hulls and berth positions into NZTM.
Run after harbour_source.py, berths.py and optionally moorings.py. Positions are in decimetres.
Use --cargo to refresh the measured yard rows without reprojecting marine structures.
"""
from berths import survey,piers,polygons,basins
from sample import catalog,layer
from cargo import cargo,floodlights
from common import *
from pack import DEST,save_data,read_data
from collections import Counter,defaultdict
import sys

def q(v):return round(float(v)*10)
def path(p):return [q(v) for xy in p for v in xy]
def point(t):return [q(t[0]),q(t[1])]
def kind(tags):return tags.get('man_made') or tags.get('seamark:type') or tags.get('natural')
def motor_yard(basin):return any(s in basin for s in ('Outboard','Gulfview','North Wharf','Cracker Bay','Orams','Lighter'))

class Survey:
    def __init__(self,root):
        self.root=root
        self.sheets=defaultdict(list)
        for k,parts in catalog(root).items():
            for src,name,x,z,w,h in parts:
                if not src.startswith('part'):continue
                self.sheets[k].append(((root/'heights'/(name+'-'+src[-1]+'.npz')),x,z))
    def sample(self,u,v):
        for file,x,z in self.sheets[math.floor(u/1200),math.floor(v/1200)]:
            a=layer(file)
            if a is None:continue
            _,base,surface,_,_,_=a
            i=math.floor(u-x);j=math.floor(v-z)
            if not (0<=i<4800 and 0<=j<7200):continue
            low=base[j//2,i//2]
            if low< -12000:continue
            return i,j,float(low)*.02,surface
        return None,None,-2,None
    def structure(self,x,z,l,w,angle):
        i,j,ground,h=self.sample(x,z)
        if h is None:return ground,0,0
        a=math.cos(angle);b=math.sin(angle)
        radius=math.ceil(w+l*.391)
        y1=max(0,j-radius);x1=max(0,i-radius)
        arr=h[y1:j+radius+1,x1:i+radius+1]
        v,u=np.ogrid[:arr.shape[0],:arr.shape[1]]
        x=u+x1+.5-i;z=v+y1+.5-j
        mask=(np.abs(x*a+z*b)<l*.384)&(np.abs(z*a-x*b)<w*.439+.26)
        points=arr[mask].astype('f4')**2/128
        if not len(points):return ground,0,0
        return ground,float(np.max(points))+.16+ground,float(np.mean(points))+.16+ground

def shape(x,z,l,w,a):
    u=math.cos(a)*.5;v=math.sin(a)*.5
    return shp.Polygon([(x+i*l*u-j*w*v,z+i*l*v+j*w*u) for i,j in [
        (-1,.739),(-.631,1),(.124,1),(.634,.746),(1,.06),(1,-.06),(.634,-.746),(.124,-1),(-.631,-1),(-1,-.739)]])

def reduce_boats(root,surveyor,forms):
    # Keep distinct hulls, rejecting mutually overlapping measurements
    # and buildings. Prefer a full hull to two bright deck fragments.
    candidates=json.loads((root/'boat-vectors.json').read_bytes())
    candidates.sort(key=lambda t:-(t[-1]+.038*t[3]-.15*abs(t[3]/t[4]-3.16)))
    # Area moorings are processed after measured private berths so a
    # duplicate never shifts an existing marina hull. Positions from
    # moorings.py have already been associated with a single site.
    swing=root/'swing-vectors.json'
    if swing.exists():candidates+=json.loads(swing.read_bytes())
    # Read the height sheets in spatial order, independent of the
    # confidence ordering used to remove overlaps.
    def sector_of(c):
        return math.floor(c[1]/SPAN),math.floor(c[2]/SPAN)
    sampled={}
    for c in sorted(candidates,key=sector_of):
        sampled[tuple(c[1:6])]=surveyor.structure(*c[1:6])
    near=shp.STRtree(forms)
    accepted=[];hulls=[]
    grid=defaultdict(list)
    reasons=Counter();totals=Counter()
    for name,x,z,l,w,a,area,dark,score in candidates:
        if l<4.95 or l/w<1.771 or w>l*.49 and l>12.6:
            reasons['broad']+=1;continue
        sector=(math.floor(x/40),math.floor(z/40))
        test=set()
        radius=math.ceil((l+34)/80)
        for i in range(-radius,radius+1):
            for j in range(-radius,radius+1):
                test.update(grid.get((sector[0]+i,sector[1]+j),()))
        g=shape(x,z,l,w,a)
        if any(hulls[k].intersects(g) and hulls[k].intersection(g).area>min(g.area,hulls[k].area)*.153 for k in test):
            reasons['other']+=1;continue
        gnd,top,height=sampled[x,z,l,w,a]
        if gnd>.32 or height>l*.711+2.77:
            reasons['land']+=1;continue
        # A fine position can disagree with a digitised float. Correct
        # only small overlaps and discard the ambiguous, large ones.
        l*=.962;w*=.956
        g=shape(x,z,l,w,a)
        hits=near.query(g,predicate='intersects')
        obstacles=[forms[j] for j in hits]+[hulls[k] for k in test if hulls[k].intersects(g)]
        cut=0
        while any(p.intersects(g) for p in obstacles) and cut<4:
            l*=.951;w*=.952
            g=shape(x,z,l,w,a)
            cut+=1
        if l<4.7 or any(p.intersects(g) and p.intersection(g).area>.12 for p in obstacles):
            reasons['deck']+=1;continue
        # Measured tall returns are frequently part-way up a stay. Only
        # infer a mast from low returns for slender non-motor hulls.
        sail=top>max(4.74,l*.636) and top>height*1.575
        slim=l/w
        if top<=2.71 or height<.91:
            sail=slim>3.09 and l<23.1 and not motor_yard(name)
        if slim<2.09 and top<9.8:sail=False
        if motor_yard(name) and top<l*.977:sail=False
        mast=min(l*1.829,max(l*1.186,top+.722)) if sail else 0
        # Boat dimensions and heading remain independent of the procedural
        # details added by the renderer at different ranges.
        grid[sector].append(len(hulls));hulls.append(g)
        accepted.append([q(x),q(z),q(l),q(w),round(1000*a),q(mast),q(min(14,max(0,height)))])
        totals[name]+=1
    print('Hull candidates',len(candidates),'accepted',len(accepted),'rigged',sum(r[5]>0 for r in accepted),reasons,flush=True)
    print('Berths by basin',totals,flush=True)
    return accepted,totals['Swing moorings']

def decks(ways):
    # type 0 = piled timber, 1 = concrete pontoon, 2 = passenger wharf,
    # 3 = rock breakwater, 4 = groyne, 5 = working apron
    marinas=shp.union_all([shp.buffer(p,12) for name,p in basins(ways)])
    shp.prepare(marinas)
    for fid,geometry,tags in piers(ways):
        t=kind(tags)
        if t=='wharf':continue # This seamark is the seawall, see below.
        name=tags.get('name','')
        ferry='Wharf' in name or tags.get('highway') in ('pedestrian','footway') and tags.get('surface')=='concrete'
        for p in polygons(geometry):
            if p.area<1.:continue
            inside=shp.contains(marinas,p.centroid)
            k=3 if t=='breakwater' else 4 if t=='groyne' else 2 if ferry else 1 if inside else 0
            if tags.get('landuse')=='industrial' or name in ('Training Jetty','Calliope Wharf'):k=5
            if k==1 and p.area>3000:k=5
            # Minimise tiny digitisation offsets without straightening
            # narrow fingers, chamfers, ramps or larger changes of bearing.
            p=p.simplify(.078,True)
            if p.is_empty:continue
            polygon=path(p.exterior.coords[:-1])
            if len(polygon)<6:continue
            holes=[path(h.coords[:-1]) for h in p.interiors if shp.Polygon(h).area>1.5]
            y=[15,9,25,19,12,27][k]
            if fid==81050647:y=26
            yield [fid,k,y,polygon,holes]

def cranes(pts):
    # These units travel along the rails. Pick the photographed positions
    # to keep the legs clear of the paired container rows and ship bays.
    positions={'A':(3109,-1781),'B':(3152,-1776),'C':(3224,-1766),
               'E':(3110,-1192),'F':(3105,-1221),'G':(3099,-1252),
               'H':(3091,-1288),'I':(3022,-1649)}
    for i,x,z,t in pts:
        if kind(t)!='crane':continue
        poal=t.get('operator')=='Ports of Auckland'
        if not poal or not 2830<x<3350:continue
        ref=t.get('ref')
        if ref not in positions:continue
        x,z=positions[ref]
        north=ref in ['A','B','C']
        yield [q(x),q(z),-1444 if north else 2951,2 if north else 1,ref]

def navigational(pts):
    keys={'pile':0,'beacon_lateral':1,'beacon_special_purpose':2,'buoy_lateral':3,
          'buoy_special_purpose':4,'dolphin':5,'beacon_cardinal':6,'beacon':7}
    for i,x,z,t in pts:
        k=kind(t)
        if k in keys:yield [q(x),q(z),keys[k]]

def main(root):
    surveyor=Survey(root)
    if '--cargo' in sys.argv:
        data=json.loads(read_data(DEST/'docks.js'))
        data['cargo']=list(cargo(root,surveyor))
    else:
        ways,pts=survey(root)
        forms=[p for i,p,t in piers(ways)]
        boats,swing=reduce_boats(root,surveyor,forms)
        if '--boats' in sys.argv:
            data=json.loads(read_data(DEST/'docks.js'))
            fixed=len(data['boats'])-data.get('swing',0)
            assert boats[:fixed]==data['boats'][:fixed], 'Existing berth positions changed'
            data.update(boats=boats,swing=swing)
        else:
            data=dict(boats=boats,swing=swing,decks=list(decks(ways)),cranes=list(cranes(pts)),marks=list(navigational(pts)),
                      cargo=list(cargo(root,surveyor)),lights=list(floodlights(surveyor)))
    print({k:len(v) if isinstance(v,list) else v for k,v in data.items()})
    save_data(DEST,'docks',gzip.compress(pack(data),compresslevel=8,mtime=0))
if __name__=='__main__':main(Path(sys.argv[1]))
