"""Snap Auckland Transport platforms to the exact rails under the train.

Arcs are directed in the order of travel. A turn must leave a switch in
the same direction as the approach, including at heavily branched yards.
Both endpoints are selected independently of a feed's metre-rounded
latitude and longitude by matching its platform code to the survey.
"""
from collections import defaultdict
from heapq import heappush,heappop
import gzip
import json
import math
import re
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from rail_feed import track_segments

BRIDGE,TUNNEL,TRAM,SERVICE,WIRE,CROSSOVER,COVER=1,2,4,8,16,32,64
BORDER={'north':[15178.9,43223.45],'south':[15180.85,43212.05]}

def osm(root):
    ways={}
    for row in gzip.open(root/'ways.gz','rb'):
        if b'"railway":"rail"' not in row:continue
        uid,path,tags=json.loads(row)
        if len(path)<2:continue
        def point(p):return (round(p[0]-1756000,2),round(5919600-p[1],2))
        ways[uid]=(point(path[0]),point(path[-1]),tags)
    return ways

def normalize(v):
    n=math.hypot(v[0],v[1])
    return v[0]/n,v[1]/n
def dot(a,b):
    return a[0]*b[0]+a[1]*b[1]
def dist(a,b):
    return math.hypot(a[0]-b[0],a[1]-b[1])

class Arc:
    __slots__=('id','a','b','length','uv','way','mask','speed','wrong','weight','adj')
    def __init__(self,index,a,b,way,mask,speed,wrong):
        self.id=index
        self.a=a
        self.b=b
        self.length=dist(a,b)
        self.uv=normalize((b[0]-a[0],b[1]-a[1]))
        self.way=way
        self.mask=mask
        self.speed=speed
        self.wrong=wrong
        self.weight=self.length*(1+1.43*wrong+(.52 if mask&CROSSOVER else 5.4 if mask&SERVICE else 0))
        # The two approaches east of Waitematā allow either direction.
        # Preserve ordinary left-hand operation through this throat,
        # crossing to a middle platform only on the final fan of points.
        if ((way in (841378044,13719715,1126819297,373726068) and self.uv[0]<0) or
                (way in (373726067,13719723,1126819298) and self.uv[0]>0)):
            self.weight+=(4.71 if way==373726068 else 1.24)*self.length
        self.adj=[]

class Network:
    def __init__(self,ways,segments=None):
        segments=list(segments if segments is not None else track_segments())
        # The track atlas joins through-runs before emitting tiles and
        # can reverse an OSM way to preserve phase through a switch.
        start=defaultdict(set)
        end=defaultdict(set)
        for uid,mask,(a,b) in segments:
            start[uid].add(a[:2]);end[uid].add(b[:2])
        sign={}
        speeds={}
        for uid,s in start.items():
            a,b,tags=ways[uid]
            one=tags.get('oneway')
            via=s-end[uid]
            reverse=b in via or (a not in via and via and dist(next(iter(via)),b)<dist(next(iter(via)),a))
            sign[uid]=(1 if one in ('yes','1') else -1 if one=='-1' else 0)*(-1 if reverse else 1)
            speed=tags.get('maxspeed','')
            speeds[uid]=int(speed) if speed.isdecimal() else 0
        self.arcs=[]
        self.starts=defaultdict(list)
        self.ends=defaultdict(list)
        for uid,mask,(a,b) in segments:
            for u,v,dir in ((a,b,1),(b,a,-1)):
                arc=Arc(len(self.arcs),u,v,uid,mask,speeds[uid],sign[uid]*dir<0)
                self.arcs.append(arc)
                self.starts[u].append(arc)
                self.ends[v].append(arc)
        for a in self.arcs:
            for b in self.starts[a.b]:
                angle=dot(a.uv,b.uv)
                if angle>.88:
                    # Favour the smoother through alignment over a
                    # crossover that needlessly cuts to a parallel track.
                    penalty=485*(1-angle)+(74 if b.mask&CROSSOVER and not a.mask&CROSSOVER else 0)
                    a.adj.append((b,b.weight+penalty))
        self.mids=cKDTree([(np.array(e.a[:2])+e.b[:2])*.5 for e in self.arcs[::2]])
        self.pairs={}

    def near(self,x,z,r=21):
        found=[]
        for index in self.mids.query_ball_point((x,z),r+24):
            e=self.arcs[2*index]
            along=max(0,min(e.length,dot((x-e.a[0],z-e.a[1]),e.uv)))
            p=(e.a[0]+along*e.uv[0],e.a[1]+along*e.uv[1],
               e.a[2]+(e.b[2]-e.a[2])*along/e.length)
            d=dist((x,z),p)
            if d<=r:found.append((d,e,along,p))
        return sorted(found,key=lambda r:r[0])

    def vertex(self,point):
        d,e,s,p=self.near(*point[:2],r=40)[0]
        return (e.a if s<e.length*.5 else e.b),d,e

    def route(self,start,end):
        pair=(start,end)
        if pair in self.pairs:return self.pairs[pair]
        best={}
        queue=[]
        def reach(e,d,prev):
            if best.get(e.id,(math.inf,))[0]<=d:return
            best[e.id]=(d,prev)
            heappush(queue,(d+dist(e.b,end),d,e.id))
        for e in self.starts[start]:reach(e,e.weight,None)
        while queue:
            _,d,k=heappop(queue)
            if d>best[k][0]:continue
            arc=self.arcs[k]
            if arc.b==end:
                path=[]
                while k is not None:
                    path.append(self.arcs[k])
                    k=best[k][1]
                self.pairs[pair]=path[::-1]
                return self.pairs[pair]
            for a,cost in arc.adj:reach(a,d+cost,k)
        self.pairs[pair]=[]
        return []

    def run(self,u,v):
        # Inter-regional services are non-stopping on the Eastern line.
        # Via Sylvia Park constrains the graph to the published alignment
        # and avoids the shorter route through Newmarket.
        via={('9216','9241'):'9408',('9241','9217'):'9409'}.get((u,v))
        a,b=self.stops[u],self.stops[v]
        if via:
            m=self.stops[via]
            return self.route(a,m)+self.route(m,b)
        return self.route(a,b)

    def extension(self,arc,length):
        """Remainder of a terminal platform behind or ahead of the cab."""
        result=[]
        while length>0 and arc.adj:
            arc=min(arc.adj,key=lambda q:(1-dot(arc.uv,q[0].uv))+
                   (.03 if q[0].mask&CROSSOVER else 0))[0]
            result.append(arc)
            length-=arc.length
        return result

    def reverse(self,arc):
        return self.arcs[arc.id^1]

    @classmethod
    def fitted(cls,ways,centres):
        """Insert boarding marks on the same 5 cm grid polylines that
        support the wheels. This retains quite long straight segments in
        the atlas without rounding the centre of a platform to a vertex.
        """
        raw=list(track_segments())
        network=cls(ways,raw)
        sites={}
        split=defaultdict(list)
        for code,stop in sorted(centres.items()):
            near=network.near(stop['x'],stop['z'],1)
            if not near:raise ValueError(('platform detached',code,stop))
            d,e,s,p=min(near,key=lambda r:(r[1].way!=stop['uid'],r[0]))
            if d>.15:raise ValueError(('alignment',code,d))
            if s<.08:p=e.a
            elif e.length-s<.08:p=e.b
            else:
                p=tuple(round(x,3) for x in p)
                split[e.id//2].append((s,p))
            sites[code]=p
        for code,p in BORDER.items():
            sites[code]=network.vertex(p)[0]
        data=[]
        for j,(uid,mask,(a,b)) in enumerate(raw):
            for _,p in sorted(split.get(j,[])):
                if p!=a:data.append((uid,mask,(a,p)))
                a=p
            data.append((uid,mask,(a,b)))
        new=cls(ways,data)
        new.stops=sites
        return new
