"""Create Auckland bus flag legends and a dominant direction at each stop.

Run python scripts/auckland/stop_services.py path/to/gtfs.zip using the
same archive as the route shapes. Auckland Transport GTFS Static, CC BY 4.0
https://at.govt.nz/about-us/at-data-sources/
https://gtfs.at.govt.nz/gtfs.zip
"""
import base64
from bisect import bisect_right
from collections import Counter,defaultdict
import csv
from datetime import date,datetime,timedelta
from functools import lru_cache
import io
import math
from pathlib import Path
import re
import struct
import sys
from zipfile import ZipFile
from pyproj import Transformer
from common import pack,store

ROOT=Path(__file__).resolve().parents[2]
DEST=ROOT/'src/auckland/streetscape-services.js'
# The static AT coordinates and the published service change do not
# switch on the same day. Render the week containing the survey.
WEEK=date(2026,12,13)

def table(feed,name):
    with feed.open(name+'.txt') as f:
        yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig'))

def service_weights(feed):
    # Count active days in the survey week, including exceptions,
    # so a detour or weekend-only pattern cannot dominate a stop heading.
    active=defaultdict(set)
    def day(s):return datetime.strptime(s,'%Y%m%d').date()
    week='monday tuesday wednesday thursday friday saturday sunday'.split()
    for r in table(feed,'calendar'):
        d=day(r['start_date'])
        last=day(r['end_date'])
        while d<=last:
            if r[week[d.weekday()]]=='1':active[r['service_id']].add(d)
            d+=timedelta(days=1)
    for r in table(feed,'calendar_dates'):
        days=active[r['service_id']]
        d=day(r['date'])
        if r['exception_type']=='1':days.add(d)
        else:days.discard(d)
    days={WEEK+timedelta(days=d) for d in range(7)}
    return {k:len(dates&days) for k,dates in active.items()}

def directions(feed,trips):
    # The AT GTFS distance columns are in kilometres. Interpolate a
    # short chord through the platform in the local NZTM coordinate grid.
    relevant={shape for _,shape,_ in trips.values()}
    paths=defaultdict(list)
    for r in table(feed,'shapes'):
        key=r['shape_id']
        if key in relevant and r['shape_dist_traveled']:
            paths[key].append((int(r['shape_pt_sequence']),float(r['shape_dist_traveled']),
                               float(r['shape_pt_lon']),float(r['shape_pt_lat'])))
    project=Transformer.from_crs(4326,2193,always_xy=True).transform
    curves={}
    for key,rows in paths.items():
        _,s,lon,lat=zip(*sorted(rows))
        curves[key]=(s,*project(lon,lat))
    @lru_cache(maxsize=80000)
    def tangent(key,d):
        if key not in curves or not d:return (0,0)
        s,x,y=curves[key]
        def at(t):
            i=bisect_right(s,t)
            if i==0:return x[0],y[0]
            if i==len(s):return x[-1],y[-1]
            u=(t-s[i-1])/(s[i]-s[i-1])
            return x[i-1]*(1-u)+x[i]*u,y[i-1]*(1-u)+y[i]*u
        a,b=at(float(d)-.011)
        c,e=at(float(d)+.011)
        length=math.hypot(c-a,e-b)
        return ((c-a)/length,(b-e)/length) if length>3 else (0,0)
    return tangent

def service_list(feed):
    routes={r['route_id']:r['route_short_name'] for r in table(feed,'routes') if r['route_type']=='3'}
    days=service_weights(feed)
    trips={r['trip_id']:(routes[r['route_id']],r['shape_id'],days[r['service_id']])
           for r in table(feed,'trips') if r['route_id'] in routes and days.get(r['service_id'])}
    stops={r['stop_id']:int(r['stop_code']) for r in table(feed,'stops') if r['stop_code'].isdigit()}
    tangent=directions(feed,trips)
    seen=defaultdict(Counter)
    destinations=defaultdict(Counter)
    bearing=defaultdict(Counter)
    following=defaultdict(Counter)
    previous={}
    for r in table(feed,'stop_times'):
        trip=trips.get(r['trip_id'])
        k=stops.get(r['stop_id'])
        if not k or not trip:continue
        route,shape,weight=trip
        bearing[k][tangent(shape,r['shape_dist_traveled'])]+=weight
        index=int(r['stop_sequence'])
        if r['trip_id'] in previous:
            seq,prior=previous[r['trip_id']]
            if index>seq and prior!=k:following[prior,route][k]+=weight
        previous[r['trip_id']]=index,k
        if r['pickup_type']=='1':continue
        seen[k][route]+=weight
        if r['stop_headsign']:destinations[k,route][r['stop_headsign']]+=weight
    for code in sorted(bearing):
        vector=bearing[code]
        x=sum(a*w for (a,_),w in vector.items())
        z=sum(b*w for (_,b),w in vector.items())
        heading=255
        if math.hypot(x,z)>.5*sum(vector.values()):
            heading=round(math.atan2(x,z)*255/math.tau)%255
        def rank(label):
            m=re.match(r'\d+',label)
            return int(m[0]) if m else 9999,label
        routes=seen[code]
        roster=sorted(routes,key=rank)
        targets=[]
        for r in roster:
            main=destinations[code,r].most_common(1)
            targets.append(main[0][0] if main else '')
        top=routes.most_common(1)
        first=roster.index(top[0][0]) if top else 0
        next_stop=following[code,roster[first]].most_common(1) if top else []
        yield code,heading,' '.join(roster),'|'.join(targets),first,next_stop[0][0] if next_stop else 0

def write(feed):
    codes={}
    rows=bytearray()
    for stop,heading,roster,headsign,first,next_stop in service_list(feed):
        legend=codes.setdefault((roster,headsign,first),len(codes))
        rows.extend(struct.pack('<HBHH',stop,heading,legend,next_stop))
    meta=next(table(feed,'feed_info'))
    info=meta['feed_start_date']+' to '+meta['feed_end_date']
    if not (meta['feed_start_date']<=WEEK.strftime('%Y%m%d') and meta['feed_end_date']>=(WEEK+timedelta(days=6)).strftime('%Y%m%d')):
        raise ValueError('GTFS feed must cover the survey week')
    payload=base64.b64encode(rows).decode()
    js=f"""// Auckland Transport GTFS {info}, CC BY 4.0.
// Generated by scripts/auckland/stop_services.py, week of {WEEK}.
const legends={pack(list(codes)).decode()}
const data=atob('{payload}')
const word=i=>data.charCodeAt(i)|(data.charCodeAt(i+1)<<8)

// Records sorted by the numeric stop code. The 255th value denotes
// divergent services with no single prevailing direction of travel.
export function services(code){{
  let lo=0,hi=data.length/7
  while(lo<hi){{
    const m=(lo+hi)>>1,i=m*7,k=word(i)
    if(code<k)hi=m
    else if(code>k)lo=m+1
    else{{
      const d=data.charCodeAt(i+2),a=d*2*Math.PI/255
      const [routes,target,first]=legends[word(i+3)]
      return {{routes,target,first,next:word(i+5),tx:d===255?0:Math.sin(a),tz:d===255?0:Math.cos(a)}}
    }}
  }}
}}
"""
    store(js.encode(),DEST)
    print(info,len(rows)//7,'stops',len(codes),'legends',len(js.encode()),'bytes')

if __name__=='__main__':
    with ZipFile(sys.argv[1]) as feed:write(feed)
