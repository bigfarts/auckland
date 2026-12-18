"""Bake map corridors from the same matched GTFS and OSM tracks as the trains.

Run python scripts/auckland/rail_map.py after rail_network.py. No timetable,
survey tiles or station models are loaded by the map itself.
"""
from base64 import b64decode
from collections import Counter,defaultdict
from dataclasses import dataclass
import gzip
import json
from pathlib import Path
import numpy as np
from shapely.geometry import LineString

ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'Auckland-data'/'rail.js'
OUTPUT=ROOT/'src'/'auckland'/'rail-map-data.js'
CENTRES=Path(__file__).with_name('station-centres.json')
ORDER=('E-W','S-C','O-W','HUIA')
# Left-to-right lanes in travel order on the shared trunks. This keeps
# the branch colours outside the turn at Wiri, Westfield and Mount Eden.
LANES=('O-W','S-C','HUIA','E-W')

def keys(lines):
    return [line for line in ORDER if line in lines]

def chain(path):
    return np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]

def at(path,metres):
    s=chain(path)
    return np.column_stack([np.interp(metres,s,v) for v in path.T])

def average(paths):
    # Opposing approaches can end at staggered positions on the same
    # platform. Normalised chainage resolves this without doubling back.
    n=max(3,round(max(chain(p)[-1] for p in paths)/6)+1)
    return np.mean([at(p,np.linspace(0,chain(p)[-1],n)) for p in paths],axis=0)

@dataclass
class Edge:
    points:np.ndarray
    lines:dict
    def reverse(self):
        return Edge(self.points[::-1],{k:-v for k,v in self.lines.items()})

def align(path,start):
    d=chain(path)
    t=np.clip(1-d/min(98,d[-1]*.48),0,1)
    path+=(start-path[0])*(t*t*(3-2*t))[:,None]

class Network:
    def __init__(self):
        self.edges={}

    def add(self,a,b,edge):
        if (a,b) in self.edges or (b,a) in self.edges:raise ValueError(('duplicate edge',a,b))
        self.edges[a,b]=edge

    def take(self,a,b):
        if (a,b) in self.edges:return self.edges.pop((a,b))
        return self.edges.pop((b,a)).reverse()

    def share(self,a,b,c,junction):
        # Branches often share a track well past their last common stop.
        # Recover the shared throat up to the start of the diverging curve.
        left=self.take(a,b)
        right=self.take(a,c)
        p,q=left.points,right.points
        length=min(chain(p)[-1],chain(q)[-1])
        d=np.arange(0,length-42,3)
        distance=np.linalg.norm(at(p,d)-at(q,d),axis=1)
        hits=np.flatnonzero(distance>10)
        cut=d[hits[0]-1] if len(hits) else d[-1]
        if cut<30 or distance[0]>1:raise ValueError(('missing throat',a,b,c))
        def split(points):
            s=chain(points)
            joint=at(points,[cut])
            return np.vstack((points[s<cut],joint)),np.vstack((joint,points[s>cut]))
        l,tail=split(p)
        r,other=split(q)
        common=average([l,r])
        align(tail,common[-1])
        align(other,common[-1])
        self.add(a,junction,Edge(common,{**left.lines,**right.lines}))
        self.add(junction,b,Edge(tail,left.lines))
        self.add(junction,c,Edge(other,right.lines))

    def compress(self):
        # Assemble continuous runs so parallel strokes and dash phases
        # survive intermediate stops. A line merge is always a boundary.
        while True:
            adjacent=defaultdict(list)
            for a,b in self.edges:
                adjacent[a].append(b)
                adjacent[b].append(a)
            for u,neighbours in adjacent.items():
                if len(neighbours)!=2:continue
                a,b=neighbours
                p=self.edges.get((a,u)) or self.edges[u,a]
                q=self.edges.get((b,u)) or self.edges[u,b]
                if set(p.lines)!=set(q.lines):continue
                left=self.take(a,u)
                right=self.take(u,b)
                self.add(a,b,Edge(np.vstack((left.points[:-1],right.points)),left.lines))
                break
            else:break
        result=[]
        for e in self.edges.values():
            lines=keys(e.lines)
            p=e.points if e.lines[lines[0]]>0 else e.points[::-1]
            track=np.rint(LineString(p).simplify(.66).coords).astype(int).tolist()
            if len(track)<2:raise ValueError('Degenerate map segment')
            result.append(dict(lines=[line for line in LANES if line in lines],track=track))
        return result

def compile_map():
    data=json.loads(gzip.decompress(b64decode(SOURCE.read_bytes().split(b'"')[3])))
    centres=json.loads(CENTRES.read_text())
    labels=data['labels']
    points=np.array(data['points'])[:,:2]/1000
    patterns=data['patterns']
    uses=Counter(p[0] for p in data['trips'])
    sources=defaultdict(list)
    served=defaultdict(set)
    by_code=defaultdict(set)
    line_order={}
    lines=defaultdict(dict)
    for line in ORDER:
        for direction in range(2):
            # Use each regular end-to-end service, retaining both directions
            # through the City Rail Link. Holiday diversions, yard moves and
            # platform turnbacks do not define additional coloured lines.
            pool=[i for i,(l,d,*_) in enumerate(patterns) if l==line and d==direction]
            best=max(pool,key=lambda i:(len(patterns[i][3]),uses[i]))
            order=[]
            for j in patterns[best][3]:
                start,end,ids,_=data['legs'][j]
                def node(code):
                    title=labels[code][0]
                    if code in centres:served[title].add(line)
                    # These stations have distinct platform alignments on
                    # the two branches, joined by a pedestrian connection.
                    return title+'/'+line if title in ('Penrose','Maungawhau') else title
                a,b=node(start),node(end)
                order.append(a)
                path=points[ids]
                if direction:a,b,path=b,a,path[::-1]
                if (b,a) in sources:
                    sources[b,a].append(path[::-1])
                    lines[b,a][line]=-1
                else:
                    sources[a,b].append(path)
                    lines[a,b][line]=1
            if not direction:line_order[line]=order+[b]
    for line,direction,_,moves,*_ in patterns:
        for move in moves:
            for code in data['legs'][move][:2]:
                if code in centres and line in served[labels[code][0]]:by_code[code].add(line)
    graph=Network()
    for edge,paths in sources.items():graph.add(*edge,Edge(average(paths),lines[edge]))

    # Te Huia runs express. Share the main-line track with metro services
    # while adding its colour only to the three stations where it calls.
    graph.take('Pukekohe','Puhinui')
    city=graph.take('Puhinui','The Strand')
    for line,a,b in [('S-C','Pukekohe','Puhinui'),('E-W','Puhinui','Ōrākei')]:
        route=line_order[line]
        for i in range(route.index(a),route.index(b)):
            graph.edges[route[i],route[i+1]].lines['HUIA']=1
    reference=graph.edges['Ōrākei','Waitematā'].points[0]
    j=np.argmin(np.linalg.norm(city.points-reference,axis=1))
    graph.add('Ōrākei','The Strand',Edge(city.points[j:],city.lines))

    ends=defaultdict(list)
    for (a,b),edge in graph.edges.items():
        ends[a].append(edge.points)
        ends[b].append(edge.points[::-1])
    # Spread staggered stops over the straight approach, avoiding a short
    # spur at the joined Pukekohe metro and regional platform centrelines.
    for paths in ends.values():
        centre=np.mean([p[0] for p in paths],axis=0)
        for p in paths:align(p,centre)
    graph.share('Waitematā','Ōrākei','Parnell','Britomart east')
    graph.share('Ōrākei','Britomart east','The Strand','Strand east')
    graph.share('Karanga-a-Hape','Maungawhau/E-W','Grafton','CRL junction')
    graph.share('Grafton','CRL junction','Maungawhau/O-W','Mount Eden east')
    graph.share('Kingsland','Maungawhau/E-W','Maungawhau/O-W','Mount Eden west')
    graph.share('Newmarket','Parnell','Grafton','Newmarket north')
    graph.share('Ellerslie','Penrose/S-C','Penrose/O-W','Penrose north')
    graph.share('Ōtāhuhu','Penrose/S-C','Sylvia Park','Westfield')
    graph.share('Puhinui','Homai','Manukau','Wiri')
    station={k:keys(v) for k,v in sorted(served.items())}
    for code,record in centres.items():
        title=labels[code][0]
        station[record['name']]=station[title]
        station[code]=keys(by_code[code]) or station[title]
    return graph.compress(),station

if __name__=='__main__':
    corridors,stations=compile_map()
    def pack(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False)
    OUTPUT.write_text('// Generated by scripts/auckland/rail_map.py from the regular GTFS services and surveyed track alignments.\n'
      +'export const corridors=[\n  '+',\n  '.join(map(pack,corridors))+'\n]\n'
      +'export const stationLines='+pack(stations)+'\n')
    print(len(corridors),'corridors,',sum(len(p['track']) for p in corridors),'points,',OUTPUT.stat().st_size,'bytes')
