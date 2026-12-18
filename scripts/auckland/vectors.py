"""Classify surveyed road, park, coastal and civic features on one sheet."""
from split import sheet
from retail_walls import tenancy_walls
from sample import *
from collections import defaultdict,Counter
import math
import zlib

# Stable road classes stored in the street sheets. The Region reader in
# src/auckland/world.js keeps this value as road.k and reads names separately.
roadCodes = {
    'motorway':1,'trunk':2,'primary':3,'secondary':4,'tertiary':5,
    'unclassified':6,'residential':7,'living_street':8,'service':9,
    'pedestrian':10,'cycleway':11,'footway':12,'path':13,'steps':14,
    'track':15,'bridleway':15,'road':7,'busway':16,'bus_guideway':16,
    'crossing':17,'corridor':18,'construction':19,'raceway':20
}
heights={'pier':1,'quay':2,'breakwater':3,'groyne':4,'embankment':5}
usage={
    'retail':1,'commercial':1,'industrial':2,'port':2,'landfill':2,'quarry':2,
    'park':3,'grass':3,'garden':3,'meadow':3,'recreation_ground':3,'common':3,
    'playground':4,'pitch':4,'golf_course':4,'sports_centre':4,'stadium':4,'track':4,
    'scrub':5,'forest':5,'wood':5,'heath':5,'orchard':5,
    'farmland':6,'farmyard':6,'vineyard':6,'plant_nursery':6,
    'parking':7,'parking_space':7,'fuel':7,'depot':7,'square':7,'platform':7,
    'beach':8,'sand':8,'shingle':8,'bare_rock':8,'dune':8,'shoal':8,'mud':8,
    'cemetery':9,'grave_yard':9,
    'school':10,'college':10,'university':10,'kindergarten':10,'hospital':10,
    'water':11,'reservoir':11,'dock':11,'basin':11,'marina':11,'pond':11,
    'swimming_pool':12,'fountain':12,'wetland':13,'mangrove':13,
    'construction':14,'brownfield':14,'railway':15,'residential':16,
    'aerodrome':17,'runway':17,'taxiway':17,'apron':17,'helipad':17
}
buildTypes={
    'house':1,'detached':1,'villa':1,'bungalow':1,
    'terrace':2,'semidetached_house':2,'townhouse':2,'residential':2,
    'apartments':3,'dormitory':3,'hotel':3,
    'shop':4,'retail':4,'supermarket':4,'kiosk':4,
    'office':5,'commercial':5,'civic':5,'public':5,'government':5,
    'industrial':6,'warehouse':6,'factory':6,'manufacture':6,'hangar':6,'train_station':6,
    'school':7,'college':7,'university':7,'hospital':7,'sports_hall':7,'kindergarten':7,
    'church':8,'chapel':8,'cathedral':8,'place_of_worship':8,'mosque':8,'temple':8,
    'garage':9,'garages':9,'carport':9,'hut':9,'shed':9,'barn':9,'farm_auxiliary':9,
    'parking':10,'multi-storey':10,'roof':11,'grandstand':11,'stadium':12
}
def qpath(p,scale=10):
    v=[]
    for x,y,*_ in p:
        a,b=round(x*scale),round(y*scale)
        if not v or v[-2]!=a or v[-1]!=b:v.extend([a,b])
    return v
def inside(x,z):
    return 0<=x<SPAN and 0<=z<SPAN
def in_frame(path,margin=0):
    x,z=zip(*path)
    return min(x)<SPAN+margin and min(z)<SPAN+margin and max(x)>=-margin and max(z)>=-margin
def shorten(name,n=70):
    return street(str(name))[:n] if name else ''
def group(tags):
    for a in ('natural','landuse','leisure','amenity','aeroway','water','waterway','man_made'):
        if tags.get(a) in usage:return usage[tags[a]]
    if tags.get('area:highway') in ('pedestrian','footway','path','cycleway','service'):return 7
    if tags.get('area')=='yes' and tags.get('highway') in ('pedestrian','cycleway','footway','path'):return 7
    return 0

def route(t,xy,dense):
    name=shorten(t.get('name'))
    k=t['highway']
    link=k.endswith('_link')
    if link:k=k[:-5]
    code=roadCodes.get(k,0)
    if code==0:return None
    junction=t.get('junction')
    single=t.get('oneway') in ('yes','1','-1','true') or junction=='roundabout' or k=='motorway'
    private=t.get('access') in ('no','private','customers','permit','agricultural','delivery')
    driveway=t.get('service') in ('driveway','drive-through','parking_aisle')
    crossing=t.get('footway')=='crossing' or k=='crossing' or t.get('cycleway')=='crossing'
    if crossing:code=17
    if driveway:code=21
    if code==18 or t.get('tunnel')=='building_passage' and code>9:return None
    if code==19:return None
    lanes=int(metric(t.get('lanes'),0)) or (1 if single else 2)
    if code in (1,2,3) and single and not link and 'lanes' not in t:lanes=2
    lanes=min(9,max(1,lanes))
    sidewalk=t.get('sidewalk') or t.get('sidewalk:both')
    paved=t.get('surface','')
    gravel=paved in ('gravel','compacted','dirt','fine_gravel','pebblestone','unpaved','mud','sand','earth','grass','ground','woodchips')
    paved=2 if gravel or code in (13,15) and not paved and not dense else 3 if paved=='wood' else 1 if paved in ('concrete','concrete:plates','paving_stones','sett','cobblestone','brick') else 0
    speed=metric(t.get('maxspeed'),50 if dense else 80)
    parking=t.get('parking:both') or t.get('parking:lane:both') or t.get('parking:right') or t.get('parking:left')
    unrestricted=not parking or parking not in ('no','no_parking','no_stopping','no_standing')
    deck=t.get('bridge','no')!='no'
    under=t.get('tunnel','no') not in ('no','building_passage') or t.get('layer')=='-2'
    if code<=8 or code==16:
        motorway=code==1
        shoulder=(2.05 if motorway and not link else 1.33 if code<=3 else .82)
        carriageway=lanes*(3.52 if motorway else 3.20 if code<=4 else 2.96)
        bays=unrestricted and speed<=60 and code>=3 and not (link or deck)
        if bays and dense and not single:shoulder=1.69 if code<=6 else 1.312
        if bays and parking:shoulder=max(shoulder,1.958)
        if not dense and not motorway:shoulder=.29 if code>=5 else 1.06
        if single and junction not in ('roundabout','circular') and code!=1 and not link:
            shoulder=.49 if code<=4 else .79
        width=carriageway+2*shoulder
        if code==8:width=5.35
        if link:width=carriageway+(2 if motorway else .92)
        if junction in ('roundabout','circular'):width=lanes*3.49+.84
    else:width={9:4.37 if name else 3.81,10:5.35,11:2.65,12:1.56,13:1.74,14:1.63,15:2.67,17:2.1,21:2.87}.get(code,3)
    width=max(.43,min(38,metric(t.get('width'),width)))
    foot=t.get('footway')=='sidewalk'
    footside=(0 if sidewalk in ('no','none','separate') or t.get('foot') in ('use_sidepath','no') else
               1 if sidewalk=='left' else 2 if sidewalk=='right' else
               3 if sidewalk in ('both','yes') or dense and code in (3,4,5,6,7,8) and speed<=60 else 0)
    flags=(int(single)|int(deck)<<1|int(under)<<2|int(private)<<3|int(link)<<4|
           int(foot)<<5|int(junction in ('roundabout','circular'))<<6|int(dense)<<7|
           footside<<8|paved<<10|int(not unrestricted)<<12|int(t.get('oneway')=='-1')<<13|
           int(t.get('foot')=='no')<<14|int(t.get('access')=='destination')<<15|
           int('width' in t)<<16)
    return [code,round(width*100),lanes,flags,int(speed),name]

point_keys={
    'highway':{'traffic_signals':1,'crossing':2,'bus_stop':3,'street_lamp':4,'stop':5,'give_way':6,
               'mini_roundabout':7,'turning_circle':8,'motorway_junction':9,'speed_camera':10},
    'natural':{'tree':11,'peak':12,'spring':13,'rock':14,'boulder':14},
    'power':{'pole':15,'tower':16,'substation':17,'transformer':17},
    'railway':{'station':18,'halt':18,'level_crossing':19,'crossing':19},
    'barrier':{'bollard':20,'gate':21,'lift_gate':21,'cycle_barrier':20,'swing_gate':21},
    'amenity':{'bench':22,'waste_basket':23,'post_box':24,'telephone':25,'drinking_water':26,'shelter':27,
               'ferry_terminal':28,'bicycle_parking':29,'parking_entrance':30,'toilets':31,'recycling':32,
               'atm':33,'charging_station':34,'parking':35,'taxi':36,'fountain':37,'post_office':38},
    'man_made':{'mast':39,'flagpole':40,'water_tower':41,'tower':42,'survey_point':43,'lighthouse':44,
                'street_cabinet':45,'utility_pole':15,'monitoring_station':45,'windmill':46,'chimney':47},
    'tourism':{'viewpoint':48,'artwork':49,'attraction':50,'museum':51,'picnic_site':52},
    'historic':{'memorial':53,'monument':53,'ruins':54},
    'public_transport':{'platform':3,'station':18},
    'emergency':{'fire_hydrant':55,'lifebuoy':56}
}
places={'city':1,'town':2,'suburb':3,'village':4,'neighbourhood':5,'hamlet':6,'locality':7,'island':8,'islet':9,'square':10}
lines_by_key={
    'railway':{'rail':1,'light_rail':1,'tram':2,'narrow_gauge':2,'disused':3},
    'barrier':{'fence':4,'wall':5,'retaining_wall':6,'hedge':7,'guard_rail':8,'kerb':9,'handrail':10,'city_wall':5},
    'natural':{'cliff':11,'coastline':12,'tree_row':13},
    'power':{'line':14,'minor_line':15,'cable':15},
    'waterway':{'stream':16,'river':17,'ditch':18,'canal':19,'drain':18},
    'man_made':{'pier':20,'quay':21,'groyne':22,'breakwater':22,'embankment':23},
    'aeroway':{'runway':24,'taxiway':25,'taxilane':25}
}
def what(t,groups):
    for name,values in groups.items():
        code=values.get(t.get(name))
        if code:return code
    return 0

def beach_kind(tags):
    # Surface over natural when beach polygons distinguish gravel,
    # lava benches and sand. Keep "8" as the broad land use category.
    names={'bare_rock':1,'rock':1,'mud':2,'shingle':3,'pebblestone':3,
           'gravel':3,'shells':3,'shoal':4,'dune':5,'sand':0}
    return names.get(tags.get('surface'),names.get(tags.get('natural'),0))

def outcrops(raw):
    result=[]
    for _,i,p,t in raw:
        k={'cliff':0,'scree':1,'rock':2}.get(t.get('natural'))
        if k is None or len(p)<2 or not in_frame(p,18):continue
        points=qpath(p)
        if len(points)>=4:result.append([i,k,points])
    return result

class Vector:
    def __init__(self,root,key,pad):
        self.root=root;self.key=key;self.pad=pad;self.beach={}
        self.roads=[];self.areas=[];self.lines=[];self.points=[];self.signs=[]
        self.zones=[];self.places=[];self.blocks=[];self.addresses=[];self.labels=[]
        raw=sheet(root,key,'way')
        internal=tenancy_walls(raw)
        self.outcrops=outcrops(raw)
        population=len(sheet(root,key,'building'))
        self.dense=population>180
        ix,iy=key
        # Real parcel addresses support the search and letterbox numbers.
        self.addresses=sheet(root,key,'address')
        for feature,i,p,t in raw:
            if len(p)<2:continue
            name=shorten(t.get('name'))
            x,y=p[0];closed=len(p)>3 and p[0]==p[-1]
            # A surveyed site boundary can enclose several actual buildings.
            # An explicit negative tag must not create walls around the site.
            if closed and 'building' in t and t['building'] != 'no':
                k=0
                for a in ('building','amenity','shop','tourism','parking','office','landuse'):
                    k=buildTypes.get(t.get(a),0)
                    if k:break
                h=metric(t.get('height'),0)
                levels=metric(t.get('building:levels'),0)
                if k or h or levels or name or len(p)>3:
                    self.blocks.append((p,k,h,int(levels),name,t.get('roof:shape'),i))
                if name and inside(x,y):self.labels.append([round(x),round(y),name,6])
                continue
            if closed:
                k=group(t)
                if k:
                    self.areas.append((p,k,name))
                    if k==8:self.beach[id(p)]=beach_kind(t)
                    if name and inside(x,y):self.labels.append([round(x),round(y),name,3 if k in (3,4,5,8,11) else 5])
                    if 'highway' not in t or t.get('area')=='yes':continue
            if 'highway' in t:
                r=route(t,p,self.dense)
                if r:
                    path=qpath(p,20)
                    if len(path)>=4:self.roads.append([i,*r,path])
            code=what(t,lines_by_key)
            if code==5 and i in internal:continue
            if code and in_frame(p,16):
                if t.get('tunnel') in ('yes','culvert') and code in (16,17,18,19):continue
                spec=shorten(t.get('fence_type') or t.get('material') or t.get('species') or name,40)
                wide=metric(t.get('width') if code>=16 else t.get('height'),0)
                path=qpath(p)
                if len(path)>=4:self.lines.append([code,round(wide*10),spec,path])
        for i,x,y,t in sheet(root,key,'node'):
            name=shorten(t.get('name'))
            if name and t.get('place') in places:
                self.places.append([round(x),round(y),name,places[t['place']]])
            k=what(t,point_keys)
            if k:
                h=round(metric(t.get('height'),0)*10)
                if k==11:
                    spec=shorten(t.get('species') or t.get('genus') or t.get('leaf_type'))
                elif k==2:spec=shorten(t.get('crossing') or t.get('crossing_ref'))
                elif k==3:spec=t.get('ref','')+'|'+name
                else:spec=name
                self.points.append([k,round(x*10),round(y*10),h,spec])
            label=t.get('shop') or t.get('amenity') or t.get('tourism')
            if name and label and k not in (3,11,22,23,24,25,26,27,29,32,33,35,36):
                self.labels.append([round(x),round(y),name,1 if label in ('cafe','restaurant','fast_food','bar','pub','bakery') else 2,shorten(label,30)])
            elif name and k in (12,18,28,44,48,49,50,51,53):
                self.labels.append([round(x),round(y),name,4])
        for x,y,sign,note,category,side,road in sheet(root,key,'sign'):
            note=shorten(note,56)
            if 'Street Name' not in category and not sign.startswith(('G-SNB','RG 1-','RP','IG','PW','A-')):
                if len(note)>32 or 'Symbol' in note:note=''
            self.signs.append([round(x*10),round(y*10),sign,note])
        self.raw=raw

    def zone_mask(self):
        n=SPAN+2*self.pad
        mask=np.zeros((n,n),np.uint8)
        for p,k,_ in sorted(self.areas,key=lambda a:([2,1,1,3,5,3,1,5,6,4,4,7,8,6,2,1,0,5][a[1]],-len(a[0]))):
            cv2.fillPoly(mask,[np.rint(np.array(p)+self.pad-.5).astype('i4')],int(k))
        return mask

if __name__=='__main__':
    import sys,time
    root=Path(sys.argv[1])
    for arg in sys.argv[2:] or ['-1,-1','1,-1','0,0']:
        key=tuple(map(int,arg.split(',')))
        t=time.monotonic();v=Vector(root,key,80)
        print(key,len(v.roads),Counter(r[1] for r in v.roads),len(v.labels),len(v.blocks),round(time.monotonic()-t,3))
        print([r[:7] for r in v.roads[:3]])
