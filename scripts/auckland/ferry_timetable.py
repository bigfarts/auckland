"""Compile AT's published ferry runs for the Auckland viewer.

Use python scripts/auckland/ferry_timetable.py /path/to/gtfs.zip
Archive source https://gtfs.at.govt.nz/gtfs.zip (Auckland Transport, CC BY 4.0).
All travelling and waiting times use civil service-day seconds in Auckland.
The validity window is the feed's own, including its calendar exceptions.
"""
from argparse import ArgumentParser
from base64 import b64encode
from bisect import bisect_left,bisect_right
from collections import defaultdict
import csv
import gzip
from io import TextIOWrapper
import json
import math
from pathlib import Path
from zipfile import ZipFile
from pyproj import Transformer
from rail_feed import days,seconds

HOME=Path(__file__).resolve().parents[2]
VEHICLES={'KPHM','KPHS'}
TRANSFORM=Transformer.from_crs(4326,2193,always_xy=True)
MARINA='9740'

def local(lon,lat):
    x,y=TRANSFORM.transform(float(lon),float(lat))
    if not math.isfinite(x+y):raise ValueError(('invalid coordinate',lon,lat))
    return round(x-1756000,3),round(5919600-y,3)

def read_feed(archive):
    with ZipFile(archive) as source:
        def read(name):
            with source.open(name+'.txt') as f:
                yield from csv.DictReader(TextIOWrapper(f,encoding='utf-8-sig'))
        info=next(read('feed_info'))
        lines={row['route_id']:row for row in read('routes') if row['route_type']=='4'}
        trips={row['trip_id']:row for row in read('trips') if row['route_id'] in lines}
        active=days({r['service_id']:r for r in read('calendar')},read('calendar_dates'),
                    info['feed_start_date'],info['feed_end_date'])
        included=set().union(*active.values())
        trips={k:v for k,v in trips.items() if v['service_id'] in included}
        shapes={q['shape_id']:[] for q in trips.values()}
        for row in read('shapes'):
            shape=shapes.get(row['shape_id'])
            if shape is not None:
                shape.append((int(row['shape_pt_sequence']),float(row['shape_dist_traveled']),
                              local(row['shape_pt_lon'],row['shape_pt_lat'])))
        used=set()
        calls=defaultdict(list)
        for row in read('stop_times'):
            if row['trip_id'] in trips:
                used.add(row['stop_id'])
                calls[row['trip_id']].append(row)
        stops={r['stop_id']:r for r in read('stops') if r['stop_id'] in used}
        if stops.keys()!=used:raise ValueError('Missing terminal')
        for row in calls.values():row.sort(key=lambda q:int(q['stop_sequence']))
        for points in shapes.values():
            points.sort()
            if len(points)<2 or any(a[1]>b[1] for a,b in zip(points,points[1:])):
                raise ValueError('Invalid ferry shape chainage')
        return lines,trips,calls,stops,shapes,active

def soften(points,reach,minimum=0):
    """Replace surveyed channel control points by tangent quadratic bends."""
    result=[points[0]]
    def lerp(a,b,t):return (a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
    for a,b,c in zip(points,points[1:],points[2:]):
        left=math.dist(a,b);right=math.dist(b,c)
        r=min(reach,.48*min(left,right))
        if r<.4:continue
        p=lerp(b,a,r/left);q=lerp(b,c,r/right)
        delta=math.dist(lerp(p,q,.5),b)
        if delta<max(.16,r*math.sin(math.radians(minimum*.5))):
            result.append(b)
            continue
        n=max(3,math.ceil(math.sqrt(delta/.18)))
        for i in range(n+1):
            u=i/n
            result.append(lerp(lerp(p,b,u),lerp(b,q,u),u))
    result.append(points[-1])
    return result

# Pine Harbour. The GTFS straight line crosses the northern breakwater
# (OSM 90070437) and the western shore. Approach between the surveyed
# red and green beacon pairs, then follow the entrance channel around
# piers H and A. The very last point remains the AT boarding location.
INLET=[
    (19503,3513.5),(19940.5,3640.5),(20154,3702),(20376.5,3764.5),
    (20667.5,3848),(20788,3882),(20808,3888),(20838,3883),
    (20895,3867),(20932,3865),(20960,3875),(20985,3911),
    (21017,3918),(21054,3913),(21088,3914),(21112,3917),
    (21145,3924),(21177,3931),(21207,3934),(21231,3935),
    (21245,3941),(21252,3954),(21262,3999),
    (21280,4075),(21284.8,4093),(21286.45,4102),(21287.88,4107)
]
def pine(points,arriving,route):
    if not arriving:points=points[::-1]
    if route=='PINE':
        # Join at the last complete arc of the eastbound route.
        outer=[p for p in points if p[0]<18863]
        turn=[(19151,1698),(19246,2184),(19243,2966),(19281,3288),(19337,3414)]
    else:
        outer=[p for p in points if p[1]<-2900]
        turn=[(20844,1186),(19742,2666),(19420,3112),(19390,3350),(19443,3489)]
    path=outer[:-1]+soften([outer[-1]]+turn+INLET,147)+[points[-1]]
    return path if arriving else path[::-1]

# The simplified ferry trace cuts across an intertidal bank south of
# Hobsonville. Keep it in the adjacent channel through the same bend.
CHANNEL=[
    (-6465,-7300),(-6411,-7100),(-6310,-6870),(-6207,-6580),
    (-6162,-6409),(-6168,-6254),(-6240,-6058),(-6332,-5862),
    (-6372,-5689),(-6344,-5520)
]
def hobsonville(points):
    south=points[-1][1]>points[0][1]
    if not south:points=points[::-1]
    a=[p for p in points if p[1]<-7310]
    b=[p for p in points if p[1]>-5510]
    result=a[:-1]+soften([a[-1]]+CHANNEL+[b[0]],136)+b[1:]
    return result if south else result[::-1]

# The published trace to the eastern islands makes a sharp reversal
# south of Devonport. Turn through the basin beyond the landing instead.
DEVONPORT=[
    (4092,-2496.41),(4050,-2495.69),(4010,-2490),(3976,-2480),(3921,-2458),
    (3884,-2430),(3868,-2395),(3867,-2358),(3885,-2317),(3921,-2281),
    (3972,-2259),(4026,-2256),(4128,-2262),(4400,-2280)
]
def devonport(points,arriving):
    if arriving:points=points[::-1]
    onward=next(i for i,p in enumerate(points) if p[0]>4900)
    arc=soften([points[0]]+DEVONPORT+[points[onward]],90)+points[onward+1:]
    return arc[::-1] if arriving else arc

def between(points,first,last,start,finish,route):
    # Split at distance travelled, not nearest XY. Some sailings call
    # at Hobsonville twice or return to the same downtown berth.
    chain=[p[1] for p in points]
    left=float(first['shape_dist_traveled']);right=float(last['shape_dist_traveled'])
    if right<=left:raise ValueError(('reversed shape',route,left,right))
    section=[start]
    for _,_,p in points[bisect_right(chain,left):bisect_left(chain,right)]:
        if math.dist(p,section[-1])>6 and math.dist(p,finish)>6:section.append(p)
    section.append(finish)
    a,b=first['stop_id'].split('-')[0],last['stop_id'].split('-')[0]
    if MARINA in (a,b):section=pine(section,b==MARINA,route)
    if route=='HOBS' and '9707' in (a,b):section=hobsonville(section)
    if '9672' in (a,b) and {'9760','9790'}.intersection((a,b)):
        section=devonport(section,b=='9672')
    # Remove the short reverse stub occasionally caused by a surveyed
    # pier stop being slightly further along than the shape endpoint.
    for _ in range(2):
        if len(section)>2 and math.dist(*section[:2])<33 and math.dist(section[0],section[2])<math.dist(*section[1:3]):
            section.pop(1)
        section.reverse()
    return soften(section,170,22)

def compress(path):
    # The exact stop centres are already in the stop table.
    out=[]
    x,z=(round(v*10) for v in path[0])
    for p in path[1:-1]:
        a,b=(round(v*10) for v in p)
        if (x,z)!=(a,b):out.extend((a-x,b-z))
        x,z=a,b
    return out

def compile_data(archive):
    lines,trips,calls,stops,shapes,calendar=read_feed(archive)
    terminals=[]
    locations={}
    ids={k:i for i,k in enumerate(sorted(stops))}
    for key in ids:
        p=stops[key]
        x,z=locations[key]=local(p['stop_lon'],p['stop_lat'])
        terminals.append([key,p['stop_code'],p['stop_name'],p['platform_code'],p['parent_station'],x,z])
    tracks=[];track_ids={}
    routes=[];patterns={}
    days=[];sets={};runs=[]
    names=[];headsign={}
    keys=sorted(trips)
    if len(keys)>2048:raise ValueError("Increase the daily trip ID stride in ferry-schedule.js")
    for key in keys:
        trip=trips[key];line=lines[trip['route_id']];route=line['route_short_name']
        shape=trip['shape_id']
        order=calls[key]
        if not 2<=len(order)<=9:raise ValueError(("Invalid leg count",key))
        signature=(shape,route,tuple((r['stop_id'],r['shape_dist_traveled']) for r in order))
        if signature not in patterns:
            legs=[]
            for first,last in zip(order,order[1:]):
                a=first['stop_id'];b=last['stop_id']
                path=between(shapes[shape],first,last,locations[a],locations[b],route)
                values=compress(path);tag=(a,b,tuple(values))
                if tag not in track_ids:
                    track_ids[tag]=len(tracks)
                    tracks.append([ids[a],ids[b],values])
                legs.append(track_ids[tag])
            patterns[signature]=len(routes)
            routes.append([route,line['agency_id'],int(route in VEHICLES),shape,legs])
        times=[]
        for r in order:
            arrival=seconds(r['arrival_time'])
            departure=seconds(r['departure_time'])
            if arrival>departure or times and times[-1][1]>=arrival:
                raise ValueError(('inconsistent call times',key,r))
            name=r['stop_headsign'] or trip['trip_headsign']
            if name not in headsign:
                headsign[name]=len(names);names.append(name)
            times.append([arrival,departure,headsign[name],int(r['pickup_type'] or 0),int(r['drop_off_type'] or 0)])
        runs.append([patterns[signature],times])
    first=min(calendar)
    for date,services in calendar.items():
        active=tuple(sorted((i for i,k in enumerate(keys) if trips[k]['service_id'] in services),
                            key=lambda n:runs[n][1][0][1]))
        if active not in sets:sets[active]=len(sets)
        days.append(sets[active])
    return dict(version=1,first=first,days=days,calendars=list(sets),stops=terminals,names=names,
                tracks=tracks,routes=routes,runs=runs)

if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('archive',type=Path)
    parser.add_argument('--output',type=Path,default=HOME/'Auckland-data'/'ferries.js')
    args=parser.parse_args()
    data=compile_data(args.archive)
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
    packed=b64encode(gzip.compress(raw,compresslevel=9,mtime=0))
    args.output.write_bytes(b'globalThis.loadAuckland("ferries","'+packed+b'");\n')
    print(len(data['stops']),'terminals and piers,',len(data['routes']),'shapes,',
          len(data['tracks']),'paths,',len(data['runs']),'timetabled sailings,',
          len(data['days']),'days,',len(data['calendars']),'distinct timetables')
    print(args.output,args.output.stat().st_size,'bytes')
