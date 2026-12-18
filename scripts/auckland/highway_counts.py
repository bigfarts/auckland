"""Directional state highway demand for simulated off-peak traffic.

NZ Transport Agency Waka Kotahi, State highway traffic monitoring sites,
CC BY 4.0. https://www.arcgis.com/home/item.html?id=b90f8908910f44a493c6501c3565ed2d
Build after freeway.py and its connectivity pass. Match point observations
to a travelled direction, avoiding the opposite ramp or another highway
in the same interchange. Annual average daily counts are not live traffic.
"""
from common import *
from source import get
from transit import records
import sys,struct,base64
from collections import Counter,defaultdict

url='https://services.arcgis.com/CXBb7LAjgIIdcsPt/arcgis/rest/services/Assets_SHTrafficMonitoringSites/FeatureServer/0/query'
def survey(root):
    dst=root/'at'/'highway'/'0000.json.gz'
    if not dst.exists():
        data=json.loads(get(url,params=dict(f='json',where="region like '%Auckland%'",
            outFields='*',orderByFields='OBJECTID',geometryPrecision=2,outSR=2193)))
        assert data.get('features') and not data.get('exceededTransferLimit')
        store(gzip.compress(pack(data),mtime=0),dst)
    # Records in this extract occur twice with different site reference
    # lengths. The later series has the previous AADT in aadt2yearsago.
    unique={}
    for a,p in records(root,'highway'):
        if not a['aadt1yearago']:continue
        key=(a['sh'],a['siteref'][-5:])
        old=unique.get(key)
        if old and a['aadt1yearago']==old[0]['aadt2yearsago']:continue
        unique[key]=a,p
    return list(unique.values())

def network(folder):
    src=folder/'freeways.js'
    blob=gzip.decompress(base64.b64decode(src.read_text().split('"')[3]))
    magic,n,count,step=struct.unpack_from('<4sIII',blob)
    assert magic==b'AKM1' and step==36
    xy=np.ndarray((count,2),dtype='<i4',buffer=blob,offset=16+n,strides=(step,4))*.01
    roads=[]
    for row in json.loads(blob[16:16+n]):
        uid,kind,nlane,flags,_,name,first,num=row[:8]
        if kind!=1:continue
        part=xy[first:first+num]
        route=(re.findall(r'SH\s*(\w+)',row[12]) or [''])[0]
        roads.append((uid,route,bool(flags&16),shp.LineString(part)))
    return roads

def direction(a):
    # Increasing route position is south for SH 1 but north for SH 20.
    if a['lane']=='Both':return None
    d=re.search(r'\b([NEWS])B\b',a['description'],re.I)
    if d:return dict(N=(0,-1),S=(0,1),W=(-1,0),E=(1,0))[d[1].upper()]
    if a['lane']=='Ramp':return None
    inc={'1N':(0,1),'20':(0,-1),'20A':(-1,0),'16':(-1,0),'18':(-1,0)}.get(a['sh'])
    if inc is None:return None
    return np.array(inc)*(1 if a['lane']=='Inc' else -1)

def match(root,folder):
    ways=network(folder)
    index=shp.STRtree([r[3] for r in ways])
    data=survey(root)
    stats=Counter()
    matched=[]
    for a,p in data:
        if re.search(r'bus(?:way|lane| station)',a['description'],re.I):
            stats['bus only']+=1
            continue
        code=a['siteref'][-5:]
        road=a['sh'].removesuffix('N')
        ramp=a['lane']=='Ramp'
        both=a['lane']=='Both'
        pt=shp.Point(p['x']-E,N-p['y'])
        v=direction(a)
        count=a['aadt1yearago']
        percentage=round(a['percentheavy'] or 0,1)
        # Four directional carriageways occupy a single location. The
        # classifier sites also cover the clip-ons so exclude those totals.
        if 'harbour bridge' in a['description'].lower() and road=='1':
            for k in {'00424':[-5,-6],'10424':[-4],'20424':[-7]}.get(code,[]):
                matched.append([k,count/2 if both else count,percentage,1,code])
                stats['span']+=1
            continue
        choices=[]
        for j in index.query(pt,predicate='dwithin',distance=44 if ramp else 64):
            uid,ref,link,line=ways[j]
            if link!=ramp or (not ramp and ref!=road):continue
            d=pt.distance(line)
            along=line.project(pt)
            start=line.interpolate(max(along-19,0));end=line.interpolate(along+19)
            if start.distance(end)<.01:continue
            agreement=((end.x-start.x)*v[0]+(end.y-start.y)*v[1])/start.distance(end) if v is not None else 1
            if agreement<(-.59 if ramp else -.28):continue
            penalty=(1-agreement)*(7 if ramp else 15)
            score=d+penalty+.22*max(0,11-min(along,line.length-along))
            choices.append((score,uid,d,agreement))
        if not choices:
            stats['outside or ambiguous']+=1
            continue
        cost,uid,d,agreement=min(choices)
        confidence=1/(1+(cost/17)**2)
        if 'virtual' in a['description'].lower():confidence*=.69
        if both:confidence*=.67
        matched.append([uid,count/2 if both else count,percentage,round(confidence,3),code])
        stats['ramps' if ramp else 'mainline']+=1
    print(len(data),'directional records',dict(stats),len(set(p[0] for p in matched)),'distinct sections')
    store(pack(matched),root/'highway-demand.json')
if __name__=='__main__':
    match(Path(sys.argv[1]),Path(__file__).resolve().parents[2]/'Auckland-data')
