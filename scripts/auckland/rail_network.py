"""Compile Auckland's rail timetable into a portable simulation.

Run after rail_profiles.py and station_platforms.py:
  python scripts/auckland/rail_network.py /path/to/city /path/to/gtfs.zip
An AT schedule is specific to its service period. It can be replaced by a
later feed if it references the same platform codes. Unmapped stations and
poor fits cause a build error so a changed route cannot silently cut across
the digital terrain.
"""
from argparse import ArgumentParser
from collections import defaultdict
from datetime import datetime
import gzip
import json
import math
import statistics
import subprocess
from pathlib import Path

from rail_feed import DATE, HERE, seconds, timetable
from rail_align import BORDER, Network, dist, dot, osm
from rail_motion import speed_profile, fit

CENTRES=Path(__file__).with_name('station-centres.json')
REGIONAL='HUIA'

def station_rows(data):
    stops=data['stops']
    return {k:s['code'] for k,s in stops.items()}

def public_calls(data):
    """Store exceptions to the ordinary all-stops metro pattern.

    Te Huia has one-way permissions in Auckland. Keep the complete
    published trip for line information beyond the surveyed track.
    """
    records={}
    for index,key in enumerate(sorted(data['trips'])):
        times=data['times'][key]
        regional=data['trips'][key]['line']==REGIONAL
        if any(arr!=dep or board not in (0,1) or leave not in (0,1)
               for _,_,arr,dep,_,board,leave in times):
            raise ValueError(('unexpected rail stop permissions or layover',key))
        if not regional and all(board==(i==len(times)-1) and leave==0
                                for i,(*_,board,leave) in enumerate(times)):
            continue
        rows=records[str(index)]=[]
        for _,sid,_,dep,_,board,leave in times:
            s=data['stops'][sid]
            name=display_name(s['name'].split(' Train Station')[0])
            rows.append([s['code'],name,s['platform'],seconds(dep),1-board,1-leave])
    return records

def display_name(name):
    return {'Waitemata':'Waitematā','Otahuhu':'Ōtāhuhu','Takaanini':'Takaanini','Orakei':'Ōrākei',
        'Ranui':'Rānui','Mt Albert':'Mount Albert','Te Mahia':'Te Mahia','Baldwin Ave':'Baldwin Avenue',
        'Fruitvale':'Fruitvale Road','Sturges Rd':'Sturges Road','Paerata':'Paerātā'}.get(name,name)

class Compiler:
    def __init__(self,data,network,centres):
        self.data=data
        self.m=network
        self.centres=centres
        self.codes=station_rows(data)
        self.pattern_ids={}
        self.leg_ids={}
        self.point_ids={}
        self.points=[]
        self.patterns=[]
        self.legs=[]
        self.speed={}
        self.trips=[]
        self.issues=[]
        self.delta=[]
        self.route_errors=[]
        self.schedules=[]
        self.calendar={}
        self.labels={k:[display_name(r['name']),str(r['platform'])] for k,r in centres.items()}
        self.labels['north']=self.labels['south']=['Hamilton','']

    def vertex(self,q,mask):
        p=tuple(round(v*1000) for v in q)+(mask,)
        if p not in self.point_ids:
            self.point_ids[p]=len(self.points)
            self.points.append(p)
        return self.point_ids[p]

    def strip(self,arcs):
        if not arcs:return []
        return [self.vertex(e.a,e.mask) for e in arcs]+[self.vertex(arcs[-1].b,arcs[-1].mask)]

    def strand(self):
        """Two surveyed paths sharing both leads at The Strand.

        GTFS covers revenue trains only. Retain the non-passenger
        loop alongside platform 1 for the locomotive to change ends.
        """
        ways=(387988211,37021676,87470311,1033360501)
        segments={uid:[] for uid in ways}
        for e in self.m.arcs:
            if e.way in segments and e.uv[0]>0:segments[e.way].append(e)
        west,platform,bypass,east=(sorted(segments[k],key=lambda e:e.a[0]) for k in ways)
        through=west+platform
        loop=west+bypass+east+[e for e in platform if e.a[0]>=east[-1].b[0]]
        for path in (through,loop):
            if any(a.b!=b.a or dot(a.uv,b.uv)<.96 for a,b in zip(path,path[1:])):
                raise ValueError('Disconnected track in The Strand yard')
        return [self.strip(through),self.strip(loop)]

    def leg(self,a,b,regional,expected):
        key=(a,b,regional)
        if key in self.leg_ids:return self.leg_ids[key]
        path=self.m.run(a,b)
        if not path:raise ValueError(('no rail path',a,b))
        length=sum(e.length for e in path)
        error=length-expected
        self.route_errors.append(error)
        if abs(error)>max(.032*expected,330):raise ValueError(('unmapped route',a,b,length,expected))
        for left,right in zip(path,path[1:]):
            if left.b!=right.a or dot(left.uv,right.uv)<.86:
                raise ValueError(('disconnected',a,b,left.b,right.a))
        v,t=speed_profile(path,regional,a in BORDER,b in BORDER)
        k=len(self.legs)
        self.leg_ids[key]=k
        self.legs.append([a,b,self.strip(path),v])
        self.speed[k]=(t,path)
        return k

    def mapped_calls(self,trip):
        t=self.data['trips'][trip]
        codes=[]
        for _,sid,arr,dep,km,_,_ in self.data['times'][trip]:
            code=self.codes[sid]
            if code not in self.m.stops:
                if t['line']!=REGIONAL:raise ValueError(('missing platform',code))
                continue
            codes.append((code,seconds(dep),round(km*1000)))
        # This is the edge of the Auckland survey. Interpolate a through
        # movement there instead of fabricating Waikato terrain.
        if t['line']==REGIONAL:
            if t['direction_id']=='1':
                _,sec,metres=codes[-1]
                codes.append(('south',sec+258,metres+4940))
            else:
                _,sec,metres=codes[0]
                codes.insert(0,('north',sec-258,metres-4940))
        # The special 23:06 Newmarket 4 to Maungawhau 2 trip explicitly
        # heads for platform 2, yet its stop list duplicates the opposing
        # clockwise train on platform 1. Use the stated platform and the
        # corresponding anticlockwise CRL road. Retain all call times.
        if (t['line']=='S-C' and t['direction_id']=='1' and
                t['trip_headsign'].endswith('To Maungawhau 2') and
                [c[0] for c in codes]==['9104','9105','9001','9297','9295','9291']):
            codes=[(k,sec,m) for k,(_,sec,m) in zip(
                ['9104','9105','9004','9298','9296','9292'],codes)]
        if len(codes)<2:raise ValueError(trip)
        return list(zip(*codes))

    def door(self,code,arc):
        if code in BORDER:return 0
        c=self.centres[code]
        # Positive is to the driver's left, in the metric east/south map.
        lateral=dot((c['px']-c['x'],c['pz']-c['z']),(arc.uv[1],-arc.uv[0]))
        if abs(lateral)<1.3:raise ValueError(('ambiguous door side',code,lateral))
        return 1 if lateral>0 else -1

    def pattern(self,t,codes,metres):
        line=t['line'];direction=int(t['direction_id'])
        key=(line,direction,codes)
        if key in self.pattern_ids:return self.pattern_ids[key]
        legs=[self.leg(a,b,line==REGIONAL,r-l)
              for a,b,l,r in zip(codes,codes[1:],metres,metres[1:])]
        paths=[self.speed[k][1] for k in legs]
        for k,(p,q) in enumerate(zip(paths,paths[1:])):
            if p[-1].b!=q[0].a or dot(p[-1].uv,q[0].uv)<.83:
                raise ValueError(('reversal',codes[k:k+3]))
        first=paths[0][0];last=paths[-1][-1]
        approach=self.m.extension(self.m.reverse(first),99)
        exit=self.m.extension(last,99)
        before=self.strip([self.m.reverse(e) for e in reversed(approach)])
        after=self.strip(exit)
        signatures=[self.door(k,e) for k,e in zip(codes,[p[0] for p in paths]+[last])]
        # The Onehunga branch serves short platforms. Elsewhere a pair of
        # AM sets is typical. Restrict any other short terminal similarly.
        units=0 if line==REGIONAL else 1 if line=='O-W' else 2
        if units==2 and min(sum(e.length for e in part) for part in (approach,exit))<74:units=1
        for code,part in ((codes[0],approach),(codes[-1],exit)):
            if code not in BORDER and sum(e.length for e in part)<(units*36.015 if units else 50)+.6:
                raise ValueError(('buffer',code))
        i=len(self.patterns)
        self.pattern_ids[key]=i
        self.patterns.append([line,direction,units,legs,signatures,before,after])
        return i

    def trip(self,key):
        t=self.data['trips'][key]
        codes,calls,metres=self.mapped_calls(key)
        index=self.pattern(t,codes,metres)
        times=[self.speed[k][0] for k in self.patterns[index][3]]
        stop,hold=fit(codes,calls,times,t['line']==REGIONAL)
        for a,b,u,sec in zip(stop,stop[1:],hold[1:],times):
            if b-u-a<sec:raise ValueError(('travel time',key))
        delta=[a-b for a,b in zip(calls,stop)]
        self.delta+=delta
        if max(map(abs,delta))>185:self.issues.append((key,codes,delta))
        return [index,stop,hold,delta if any(delta) else []]

    def compile(self):
        table=self.data['trips']
        keys=sorted(table)
        self.trips=[self.trip(k) for k in keys]
        index={}
        fallback=[-1]*7
        active=[0]*7
        for stamp,services in self.data['calendar'].items():
            ids=tuple(sorted([j for j,k in enumerate(keys) if table[k]['service_id'] in services],
                       key=lambda j:self.trips[j][1][0]))
            if ids not in index:
                index[ids]=len(self.schedules)
                self.schedules.append(ids)
            self.calendar[stamp]=index[ids]
            w=(datetime.strptime(stamp,DATE).weekday()+1)%7
            # Dates outside the GTFS period use a typical unmodified
            # service day of the same weekday, not a holiday replacement.
            if len(ids)>active[w]:
                active[w]=len(ids);fallback[w]=index[ids]
        if min(fallback)<0:raise ValueError('Missing service week')
        return dict(version=1,labels=self.labels,calendar=self.calendar,weekly=fallback,
            schedules=self.schedules,points=self.points,legs=self.legs,
            patterns=self.patterns,trips=self.trips,strand=self.strand(),publicCalls=public_calls(self.data))

    def report(self):
        print(len(self.labels)-2,'platforms,',len(self.legs),'movements,',len(self.patterns),
            'patterns,',len(self.points),'vertices,',len(self.trips),'trips,',
            len(self.calendar),'days,',len(self.schedules),'schedules')
        print('Inter-stop discrepancy (GTFS vs track centres, metres) median',
            round(statistics.median(map(abs,self.route_errors)),2),
            'max',round(max(map(abs,self.route_errors)),2))
        print('Timetable fit',len(self.delta),'calls,',sum(bool(q) for q in self.delta),
            'adjusted by',max(map(abs,self.delta)),'s or less')
        if self.issues:
            print('Large timetable shifts',len(self.issues),self.issues[0])
            raise ValueError('Investigate rail timing')

def dispatch(data):
    # Reuse the viewer's exact travel curves when reserving points.
    path=Path(__file__).with_name('rail_clearance.mjs')
    result=subprocess.run(['node',str(path)],input=json.dumps(data,separators=(',',':')),
                          text=True,capture_output=True)
    if result.returncode:raise RuntimeError(result.stderr)
    report=json.loads(result.stdout)
    if report['remaining']:
        raise ValueError(('conflicting rail reservations',report['remaining'][:6]))
    offsets=report['offsets']
    print('Checked',report['sites'],'track sites,',
          sum(bool(x) for x in offsets),'trips retimed by at most',max(map(abs,offsets)),'s')
    for row,shift in zip(data['trips'],offsets,strict=True):
        if not shift:continue
        published=row[3] if row[3] else [0]*len(row[1])
        row[1]=[x+shift for x in row[1]]
        row[3]=[x-shift for x in published]

def publish(data,output):
    from pack import pack,save_data
    name=output.stem
    save_data(output.parent,name,gzip.compress(pack(data),compresslevel=9,mtime=0))
    print(output,output.stat().st_size,'bytes')

if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('city',type=Path)
    parser.add_argument('gtfs',type=Path)
    parser.add_argument('--output',type=Path,default=HERE/'Auckland-data'/'rail.js')
    args=parser.parse_args()
    centres=json.loads(CENTRES.read_text())
    network=Network.fitted(osm(args.city),centres)
    compiler=Compiler(timetable(args.gtfs),network,centres)
    result=compiler.compile()
    compiler.report()
    dispatch(result)
    publish(result,args.output)
