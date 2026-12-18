"""Cross-check infill footprints against the finished 3-D transport network.

A long level return can be a bridge, a canopy or a roof. Compare against
the complete elevated network, including small cycle and walkway bridges.
"""
from collections import Counter,defaultdict
from pack import *

def corridors():
    raw=read_data(DEST/'freeways.js')
    length=struct.unpack_from('<I',raw,4)[0]
    header=json.loads(raw[16:16+length])
    frame=np.ndarray((struct.unpack_from('<I',raw,8)[0],18),dtype='<i2',buffer=raw,offset=16+length)
    xz=frame[:,:4].view('<i4')*.01
    sections=[]
    for fid,k,n,f,speed,name,a,count,*_ in header:
        p=slice(a,a+count)
        half=frame[p,8]*.001
        sections.append([fid,k,float(np.median(half)),xz[p],frame[p,4]*.01])
    bridge=json.loads(read_data(DEST/'bridges.js'))
    for fid,k,w,n,f,speed,name,p in bridge:
        if k==1 or not f&2:continue
        pts=np.asarray(p).reshape(-1,3)*[.05,.05,.01]
        sections.append([fid,k,3. if fid==341356646 else w*.005,pts[:,:2],pts[:,2]])
    return sections

def test():
    ways=corridors()
    paths=[];buffers=[];data=[]
    for fid,k,half,xz,y in ways:
        line=shp.LineString(xz)
        l=np.r_[0,np.cumsum(np.hypot(*np.diff(xz,axis=0).T))]
        paths.append(line)
        radius=max(.45,half-.12)
        buffers.append(line.buffer(radius,quad_segs=4,cap_style=2))
        data.append([fid,k,half,l,y])
    print('Spans',len(paths),flush=True)
    regions=defaultdict(list)
    for i,p in enumerate(buffers):
        left,top,right,bottom=p.bounds
        for a in range(math.floor((left-151)/1200),math.floor((right+151)/1200)+1):
            for c in range(math.floor((top-151)/1200),math.floor((bottom+151)/1200)+1):
                regions[(a,c)].append(i)
    flagged=[]
    for (i,j),ids in sorted(regions.items(),key=lambda k:k[0][0]**2+k[0][1]**2):
        path=DEST/'sheets'/('%d_%d.js'%(i,j))
        if not path.exists():continue
        _,_,_,_,v=decode(path)
        if not v['b']:continue
        polygons=[]
        for r in v['b']:
            p=np.array(r[1]).reshape(-1,2)*.1+[i*1200,j*1200]
            holes=[np.array(q).reshape(-1,2)*.1+[i*1200,j*1200] for q in r[11]] if len(r)>11 else []
            footprint=shp.Polygon(p,holes=holes)
            if not footprint.is_valid:footprint=footprint.buffer(0)
            polygons.append(footprint)
        tree=shp.STRtree(polygons)
        for idx in ids:
            fid,k,half,u,y=data[idx]
            buf=buffers[idx]
            for m in tree.query(buf,predicate='intersects'):
                r=v['b'][int(m)]
                shape=polygons[m]
                target=shape.intersection(buf)
                share=target.area/max(shape.area,1.)
                if share<.025 and target.area<8:continue
                if target.area<1.35:continue
                centre=target.centroid
                h=float(np.interp(paths[idx].project(centre),u,y))
                if h> (r[2]+r[4])*.1+2. or h<r[2]*.1-6.2:continue
                flagged.append([r[0],fid,k,r[6],round(share,2),round(target.area,1),round(h,2),
                                round(r[2]*.1,1),round((r[2]+r[4])*.1,1),round(centre.x,1),round(centre.y,1),r[9] if len(r)>9 else ''])
    return flagged

def identify(root):
    obj=test()
    store(pack(obj),root/'overlap.json')
    print(len(obj),'conflicts',len(set(r[0] for r in obj)),Counter(r[2] for r in obj))
    print('types',Counter(r[3] for r in obj))
    for row in sorted(obj,key=lambda x:-x[5])[:16]:print(*row)

def annotate(root):
    obj=json.loads((root/'overlap.json').read_bytes())
    shelters={};plain=set()
    for fid,p,t in lines(root/'ways.gz'):
        if t.get('amenity')=='shelter' and t.get('building'):
            shelters[-fid]=1 if t.get('bus')=='yes' or t.get('public_transport') else 0
        if t.get('building')=='roof' or t.get('man_made')=='bridge':plain.add(-fid)
    omit={-779090625,-804089100,-841140183,-841140184}
    # Fergusson cranes. The footprint survey picked up two pairs of feet
    # and the automated elevation pass extrapolated the high gantry over
    # each one. The working port supplies the full gantry separately.
    omit.update({3923918,3923919,3923920,3923921})
    # Remaining Fergusson yard. LINZ BA32_1000_3507, 3606 and 3607
    # show mobile steel cargo stacks and hardstand here. These objects
    # are represented by yard machinery, containers and the reefer rows.
    omit.update({
        3923914,3923915,3923916,3923917,3947418,3947419,
        -166254913103,-166254859897,-166254838894,-166255428233,
        -166254913034,-166255380627,-166255354019,-166254855629,
        -166254885001,-166254735212,-166255346993,-166254634393,
        -166255369382,-166255407157,-166254789738,-166255227915,
    })
    # Orams yard after the new haul-out hall opened. Superseded huts,
    # warehouse records now inside -1022714326 and the clear forecourt.
    omit.update({
        3954616,3955050,3955051,3955052,3955053,3955055,3955056,3955074,3955075,3955093,
    })
    # Northern Wynyard Point tank farm. Some original footprints persist
    # after demolition. Exclude only confirmed clear parcels (DSM minus
    # terrain below 1.45 m over at least 95 percent of the former footprint).
    # https://www.audo.co.nz/projects/wynyard-point-bioremediation-works/
    omit.update({
        3954618,3954619,3954620,3954621,3954663,3954665,3954667,3954671,3954681,
        3954709,3954710,3954712,3954714,3954715,3954716,3954717,3954718,3954719,
        3954720,3954721,3954722,3954725,3955066,3955067,3955068,3955069,3955070,
        3955071,3955072,3955073,3955076,3955077,3955078,3955080,3955081,3955082,
        3955083,3955084,3955085,
    })
    # Former oil tanks cleared for Tank Park and the public court, verified
    # against BA32_1000_3502 and the 2024 surface. The three offshore
    # polygons coincide with pier decks already traced in docks.
    omit.update({
        3954617,3954644,3954645,3954646,3954647,3954648,3954649,3954650,3954651,
        3954706,3954707,3954708,3955014,3955015,3955016,3955018,3955019,3955020,
        3955021,3955022,3955023,3955024,3955025,3955026,3955027,3955028,3955029,
        3955031,3955032,3955035,3955036,3955037,3955038,3955039,3955040,3955041,
        3955042,3955043,3955044,3955045,3955046,3955049,3955079,-164253236745,-164252636150,
        -164252707484,
    })
    # Karanga. One absorbed in the Park Hyatt podium, two former site
    # containers now removed, with a clear DSM and a paved public walk.
    omit.update({
        3954640,3954641,3954642,
    })
    # The two Porters Avenue service rooms sit inside the stair flights.
    # The former warehouse east of Mount Eden Road is now an open rail cut.
    omit.update({-1041573349,-1343715439,3926867})
    # The Manukau Branch enters the Lambie Drive portal here. Both LINZ
    # surface returns and the two OSM tracks pass through this footprint.
    # Its front and wings belong to the rail tunnel.
    omit.add(4140388)
    # A canopy shelters the City Campus Northern Underpass stair. Its
    # shallow roof is modelled on posts, clear of the footpath below.
    omit.add(-434843667)
    # Current ortho and surface agree that the planar return at Corbett
    # Scott Avenue is an overhanging broadleaf tree. Hema Road has been
    # built across the old shed site, now at grade on the public path.
    # Two further retired small-garage footprints here lie under
    # measured new terrace entrances and their paved end court.
    omit.update({-165261212226,3657533,3657979,3720967})
    # The old house east of Dress Smart is a vacant grass plot in
    # BA32_1000_4707. No returns rise above the 2024 terrain there.
    omit.add(3957731)
    # The OSM amenity ring encloses the Kohimarama School grounds.
    # LINZ records separate buildings within the playing fields.
    omit.add(-32347239)
    # City Works Depot sheds 15 and 16 are under open parking spaces.
    # BA32_1000_3602, 2024 ortho and laser. Rebuild the lower shopfronts
    # and canopy against the retaining face, keeping the roof open.
    # The circular footprint 1085497989 is the steel spiral staircase.
    omit.update({-1085497989,-1085497991,-1085497992})
    lift={}
    for fid,road,k,kind,ratio,area,running,base,top,x,z,title in obj:
        if fid in shelters or fid in plain or kind==11:
            if k in (1,2) and running>base-.15:
                lift[fid]=max(lift.get(fid,-1),round((running+5.6)*10))
            continue
        if fid< -100_000_000_000 and ratio>.06:
            omit.add(fid)
            continue
        if k>2:continue
        if fid==3936999:
            # The ventilation building straddles the stacked portals.
            lift[fid]=305
            continue
        if fid in (3836052,3983700):
            # The maintenance facilities are alongside the reversible
            # lanes. Retain the buildings and model the opening separately.
            continue
        if ratio>.042 or area>6:omit.add(fid)
    annotations=dict(shelters=sorted(shelters),omit=sorted(omit),lift=sorted(lift.items()))
    print('Transport annotations',len(shelters),len(omit),len(lift),flush=True)
    store(pack(annotations),DEST.parent/'src'/'auckland'/'structures.json')

if __name__=='__main__':
    root=Path(sys.argv[1])
    if '--reuse' not in sys.argv:identify(root)
    annotate(root)
