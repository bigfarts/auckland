"""Read Auckland Transport's rail-only timetable and common survey alignments.

Source https://gtfs.at.govt.nz/gtfs.zip (AT General Transit Feed Specification,
CC BY 4.0). The archive used for this city was published on 17 December 2026.
Run this module through rail_network.py, after generating the track atlas with
rail_profiles.py. The viewer keeps station names, permissions, local
service times and the measured running lines.
"""
import base64
from collections import defaultdict
import csv
from datetime import datetime, timedelta
from io import TextIOWrapper
import math
from pathlib import Path
import re
import struct
import zipfile
from pyproj import Transformer

HERE = Path(__file__).resolve().parents[2]
TRACKS = HERE/'src'/'auckland'/'streetscape-tracks-data.js'
DATE = '%Y%m%d'
WEEK = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday']

def seconds(hms):
    h,m,s = map(int,hms.split(':'))
    return (h*60+m)*60+s

def days(table,exceptions,start,end):
    """Offset-to-service-id sets, applying additions and exclusions last."""
    date = datetime.strptime(start,DATE)
    result={}
    while (v:=date.strftime(DATE))<=end:
        result[v]={k for k,r in table.items() if
          r['start_date']<=v<=r['end_date'] and r[WEEK[date.weekday()]]=='1'}
        date += timedelta(days=1)
    for ex in exceptions:
        k=ex['date']
        if k not in result:continue
        if ex['exception_type']=='1':result[k].add(ex['service_id'])
        else:result[k].discard(ex['service_id'])
    return result

def timetable(archive):
    """Train platform positions and shapes in the same metric frame as OSM."""
    transform=Transformer.from_crs(4326,2193,always_xy=True).transform
    def local(lat,lon):
        x,y=transform(float(lon),float(lat))
        return [round(x-1756000,3),round(5919600-y,3)]
    with zipfile.ZipFile(archive) as z:
        def read(name):
            with z.open(name+'.txt') as file:
                yield from csv.DictReader(TextIOWrapper(file,encoding='utf-8-sig'))
        feed=next(read('feed_info'))
        lines={r['route_id']:r['route_short_name'] for r in read('routes') if r['route_type']=='2'}
        trips={t['trip_id']:t for t in read('trips') if t['route_id'] in lines}
        for t in trips.values():
            t['line']=lines[t['route_id']]
        shapes={t['shape_id']:[] for t in trips.values()}
        for row in read('shapes'):
            if row['shape_id'] in shapes:
                shapes[row['shape_id']].append([int(row['shape_pt_sequence']),
                    *local(row['shape_pt_lat'],row['shape_pt_lon']),float(row['shape_dist_traveled'] or 0)])
        stops={}
        times=defaultdict(list)
        for r in read('stop_times'):
            if r['trip_id'] in trips:
                stops[r['stop_id']]=None
                times[r['trip_id']].append([int(r['stop_sequence']),r['stop_id'],
                   r['arrival_time'],r['departure_time'],float(r['shape_dist_traveled'] or 0),
                   int(r.get('pickup_type') or 0),int(r.get('drop_off_type') or 0)])
        for r in read('stops'):
            if r['stop_id'] in stops:
                stops[r['stop_id']]=dict(name=r['stop_name'],code=r['stop_code'],parent=r['parent_station'],
                   platform=r['platform_code'],xy=local(r['stop_lon'],r['stop_lat']))
        for a in shapes.values():a.sort()
        for a in times.values():a.sort()
        calendar=days({r['service_id']:r for r in read('calendar')},read('calendar_dates'),
                      feed['feed_start_date'],feed['feed_end_date'])
        return dict(trips=trips,shapes=shapes,times=times,stops=stops,calendar=calendar)

def track_segments(file=TRACKS):
    """Use the same rounded positions as trackIndex(). Repeated segments
    on adjoining sheets are one edge of the routing graph. Omit trams."""
    seen=set()
    for key,encoded in re.findall("'([-0-9_]+)':'([^']+)'",Path(file).read_text()):
        i,j=map(int,key.split('_'))
        buf=base64.b64decode(encoded)
        off=0
        while off<len(buf):
            uid,mask,count,chain=struct.unpack_from('<IBHI',buf,off)
            off+=11
            a=None
            for _ in range(count):
                x,z,y,az=struct.unpack_from('<hhhh',buf,off)
                off+=8
                b=(x+i*24000,z+j*24000,y)
                if a and a[:2]!=b[:2] and not mask&4:
                    token=(uid,a,b)
                    if token not in seen:
                        seen.add(token)
                        yield uid,mask,[(p[0]/20,p[1]/20,p[2]/100) for p in (a,b)]
                a=b

