"""Address lookup, map lines and locality labels. Use small on-demand
number pages so the street browser need not parse every civic number."""
import sys, unicodedata
from pack import *
from collections import defaultdict

def squash(path,tol,close=False):
    a=np.asarray(path,np.float32)
    if len(a)<2:return []
    p=cv2.approxPolyDP(a,tol,close)[:,0]
    return qpath(p,1)

def point_label(t):
    high=0
    for field,tag in t.items():
        if field=='tourism' and tag in ('viewpoint','attraction','museum','gallery','zoo','theme_park'):return 1
        if field=='historic' and tag in ('memorial','monument','ruins','castle'):return 2
        if field=='amenity' and tag in ('library','townhall','cinema','theatre','school','hospital','university','college','ferry_terminal','arts_centre'):return 3
        if field=='natural' and tag in ('beach','peak','volcano','bay','water','cape','headland'):return 4
        if field=='leisure' and tag in ('park','garden','golf_course','sports_centre','stadium','nature_reserve','marina'):high=5
        if field=='railway' and tag in ('station','halt'):return 6
        if field=='aeroway' and tag in ('aerodrome','terminal'):return 6
        if field=='man_made' and tag in ('tower','lighthouse','pier','bridge'):return 7
        if field=='shop' and tag in ('mall','supermarket'):high=8
        if field=='building' and tag in ('commercial','office','church','hotel','civic'):high=8
    return high

def ascii_name(n):
    return ''.join(a for a in unicodedata.normalize('NFKD',n.lower()) if 'a'<=a<='z' or '0'<=a<='9')

def run(root):
    t0=time.monotonic()
    shore=land(root);cells=all_cells(root);valid=set(cells)
    w=shp.simplify(shp.buffer(shp.simplify(shore,14),280),3)
    shp.prepare(w)
    def included(x,y):
        return (int(x//SPAN),int(y//SPAN)) in valid and shp.contains_xy(w,x+E,N-y)
    coast=[]
    for p in shp.get_parts(shore):
        if p.geom_type!='Polygon':continue
        a=squash(localize(p.exterior.coords,E,N),6,True)
        if len(a)>4:coast.append(a)
    print(len(cells),'cells',len(coast),'coasts')
    byname=defaultdict(set);area=defaultdict(list)
    for a,g in features(root,'addresses'):
        x,z=round(g['x']-E),round(N-g['y'])
        place=street(a['suburb_locality'])
        streetname=street(a['full_road_name'])
        unit=a['address_number']
        if not streetname or not unit:continue
        number=str(unit)+(a.get('address_number_suffix') or '')
        goal=(streetname,place)
        byname[goal].add((number,x,z))
        if place:area[place].append((x,z))
    print('streets',len(byname),'suburbs',len(area),round(time.monotonic()-t0))
    def middle(a):
        p=np.asarray(a,dtype='i4')
        d=np.median(p,axis=0)
        return list(map(int,p[np.argmin(np.sum((p-d)**2,axis=1))]))
    streets=[];pages=defaultdict(dict);names=set()
    for i,((name,sub),places_) in enumerate(sorted(byname.items())):
        places_=sorted(places_)
        x,y=middle([(p[1],p[2]) for p in places_])
        streets.append([name,sub,x,y,len(places_)])
        names.add(ascii_name(name))
        listing=[]
        for n,a,b in places_:
            listing.extend([int(n) if n.isdigit() else n,a-x,b-y])
        pages[i%128][i]=listing
    for n,data in pages.items():
        save_data(DEST/'numbers',str(n),gzip.compress(pack(data),compresslevel=6,mtime=0))
    places_={ascii_name(name):[name,3,*middle(points),len(points)] for name,points in area.items() if points}
    print('number pages',len(pages),round(time.monotonic()-t0))
    sites={}
    for ident,x,y,t in lines(root/'nodes.gz'):
        if not t.get('name'):continue
        name=street(t['name'])
        x,y=round(x-E),round(N-y)
        if not included(x,y):continue
        k=ascii_name(name)
        p=places.get(t.get('place'))
        if p and k and p!=10:
            # An OSM locality marker can lie inside a shop or on water.
            # For a dense locality, prefer a representative street address.
            loc=places_.get(k,[name,p,x,y,0])
            if p<4 or not loc[-1]:loc[1]=p
            if p!=1 and math.hypot(x-loc[2],y-loc[3])<1600:loc[2:4]=[x,y]
            places_[k]=loc
        c=point_label(t)
        if c:sites[k]=(name,c,x,y)
    major=[];parks=[];misc=set();roadCnt=0
    labels={'':0}
    for ident,p,t in lines(root/'ways.gz'):
        name=street(t.get('name'))
        q=t.get('highway','')
        kind=roadCodes.get(q.split('_link')[0],0)
        if t.get('area')=='yes':kind=0
        rail=t.get('railway')=='rail'
        zone=group(t) if p[0]==p[-1] else None
        marker=point_label(t) if name else 0
        if not (1<=kind<=8 or name and kind==9 or marker or rail or zone in (3,4,5,8,11,13)):continue
        path=localize(p,E,N)
        x,z=path[len(p)//2]
        if len(p)==2:x,z=(x+path[0][0])*.5,(z+path[0][1])*.5
        # A long bridge can be further from the shore than the place
        # filter allows. Keep whole spans and marine structures wherever
        # a survey cell covers their midpoint.
        marine=t.get('bridge','no')!='no' or t.get('man_made') in ('pier','wharf','breakwater')
        if not included(x,z) and not (marine and (int(x//SPAN),int(z//SPAN)) in valid):continue
        if kind:
            roadCnt+=1
            if (k:=ascii_name(name)) and k not in names and k not in misc and name:
                streets.append([name,'',round(x),round(z),0]);misc.add(k)
            if 1<=kind<=8 or kind in (9,10,11,12,13,16) and name:
                coords=squash(path,.72)
                if len(coords)>=4:
                    title=name or (street(t.get('ref')) if kind<=2 and not q.endswith('_link') else '')
                    if kind==1 and t.get('bridge') and 'Harbour Bridge' in t.get('bridge:name',''):
                        title='Auckland Harbour Bridge'
                    if title not in labels:labels[title]=len(labels)
                    deck=1 if t.get('bridge','no')!='no' else -1 if t.get('tunnel','no')!='no' else 0
                    major.append([kind if kind<=9 else 16 if kind==16 else 11,coords,labels[title],deck])
        elif rail:
            coords=squash(path,2.5)
            if len(coords)>=4:major.append([10,coords])
        if zone in (3,4,5,8,11,13) and len(path)>=4:
            if cv2.contourArea(np.array(path,'f4'))>15500:
                a=squash(path,6,True)
                if len(a)>=6:parks.append([zone,a])
        if marker and name and (k:=ascii_name(name)) and k not in sites:
            x,y=middle(path)
            sites[k]=(name,marker,x,y)
    print('display',len(streets),'roads',len(major),'paths',len(sites),'sites',round(time.monotonic()-t0))
    for name,d in [('guide',dict(cells=cells,coast=coast,roads=major,roadNames=list(labels),open=parks)),
                   ('names',dict(areas=sorted(places_.values(),key=lambda p:-p[4]),streets=streets,landmarks=list(sites.values())))]:
        compressed=gzip.compress(pack(d),compresslevel=7,mtime=0)
        save_data(DEST,name,compressed)
        print(name,len(compressed))
if __name__=='__main__':run(Path(sys.argv[1]))
