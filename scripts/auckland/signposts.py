"""Recover motorway exits and directional lettering at the original OSM junctions.
The map snapshot used by osm.py is also needed for the direction-of-travel
way endpoints and junction-node tags, which are absent from the small atlas.
"""
from pathlib import Path
import sys,json,osmium,collections,struct
from pack import read_data,DEST,pack,save_data
from sample import catalog,layer
from collections import defaultdict
import numpy as np, gzip, math, re

def extract(root):
    from carriageway import network
    ways={r[0] for r in network(root)}
    routes={}
    nodes={}
    for o in osmium.FileProcessor(root/'nz.osm.pbf',osmium.osm.WAY).with_filter(osmium.filter.IdFilter(list(ways))):
        ids=[n.ref for n in o.nodes]
        routes[o.id]=[ids[0],ids[-1],dict(o.tags)]
    ends=set(x for a,b,t in routes.values() for x in (a,b))
    for o in osmium.FileProcessor(root/'nz.osm.pbf',osmium.osm.NODE).with_filter(osmium.filter.IdFilter(list(ends))):
        if len(o.tags):nodes[o.id]=dict(o.tags)
    print('routes and junctions',len(routes),len(nodes))
    counts=collections.Counter(k for a,b,t in routes.values() for k in t)
    print('direction tags',[(k,c) for k,c in counts.items() if 'dest' in k or 'exit' in k])
    (root/'exits.json').write_bytes(pack([routes,nodes]))
    return routes,nodes

fmt=np.dtype([('xz','<i4',(2,)),('short','<i2',(9,)),('gore','i1',(2,)),('wall','u1'),('ink','u1',(2,)),('roof','u1'),('distance','<f4')])
def roads():
    data=read_data(DEST/'freeways.js')
    length=struct.unpack_from('<I',data,4)[0]
    ways={r[0]:r[:15] for r in json.loads(data[16:16+length])}
    stations=np.frombuffer(data,offset=16+length,dtype=fmt)
    return ways,stations

def gantries(root,p):
    # Sample the vertical profile along the surveyed centre and 13
    # lateral lines. A narrow band elevated 6 to 12 m above the lane
    # is more likely a gantry than a vehicle or the deck of a viaduct.
    path=root/'gantries.npz'
    if path.exists():
        cache=np.load(path)
        if np.array_equal(cache['xz'],p['xz']):return cache['rows']
    cells=defaultdict(list)
    c=catalog(root)
    for idx,(u,v) in enumerate(p['xz']):
        for src,key,x,z,w,h in c.get((u//120000,v//120000),[]):
            if not src.startswith('part') or not (x<=u*.01<x+w and z<=v*.01<z+h):continue
            cells[src,key,x,z].append(idx)
    rows=np.zeros((len(p),7,13),'i2')
    for (src,key,x,z),ids in sorted(cells.items()):
        raster=layer(root/'heights'/(key+'-'+src[-1]+'.npz'))
        if raster is None:continue
        _,dem,dsm,_,_,_=raster
        ids=np.asarray(ids)
        pos=p['xz'][ids]*.01-[x,z]
        delta=p['short'][ids]
        axis=delta[:,1:3]*.0001
        tan=axis[:,::-1]*[-1,1]
        t=np.linspace(-.88,.88,13)[None,:,None]*delta[:,4,None,None]*.001
        across=pos[:,None,:]+t*axis[:,None,:]
        for j,offset in enumerate(np.arange(-1.5,1.51,.5)):
            uv=across+offset*tan[:,None,:]
            a=np.floor(uv[:,:,0]).astype('i4').clip(0,4799)
            b=np.floor(uv[:,:,1]).astype('i4').clip(0,7199)
            earth=dem[b//2,a//2].astype('f4')*.02
            earth[earth< -15]=-2.15
            surf=earth+dsm[b,a].astype('f4')**2/128.+.128
            h=np.rint(100*surf-delta[:,0,None])
            rows[ids,j,:]=h.clip(-32767,32767).astype('i2')
    np.savez_compressed(path,xz=p['xz'],rows=rows)
    return rows

# Spelling variants and inconsistent long vowels in the destination tags.
# Keep raw tags intact. These substitutions only affect the plates.
PLACE_NAMES = {
    'Te Atatu':'Te Atatū', 'Whangarei':'Whangārei', 'Waitakere':'Waitākere',
    'Otahuhu':'Ōtāhuhu', 'Otara':'Ōtara', 'Mangere':'Māngere', 'Orewa':'Ōrewa',
    'Grevelle Rd':'Greville Rd', 'Nielson St':'Neilson St', 'Maukau':'Manukau',
    'Rainbows End':"Rainbow’s End", 'Museum of Transport and Technology':'MOTAT',
}
PLACE_PATTERN=re.compile(r'\b(?:'+'|'.join(map(re.escape,PLACE_NAMES))+r')\b')

def plate_name(name):
    return PLACE_PATTERN.sub(lambda m:PLACE_NAMES[m[0]],name)

def panel(t,ref,exit_number,slots,direction):
    text=t.get('destination',t.get('destination:street',''))
    if not text:return
    refs=t.get('destination:ref',ref)
    number=re.search(r'SH\s*(\d+[AB]?)',refs)
    bearing=t.get('destination:ref:direction','').upper()
    if not bearing:
        m=re.search('NORTH|SOUTH|EAST|WEST',refs.upper())
        if m:bearing=m[0]
    if bearing not in ['NORTH','SOUTH','EAST','WEST']:bearing=''
    shield=number[1] if number else ''
    labels=[]
    for s in text.split(';'):
        s=s.strip()
        for name,short in [(' Street',' St'),(' Road',' Rd'),(' Avenue',' Ave'),(' Highway',' Hwy'),
                (' Drive',' Dr'),(' Extension',' Ext'),(' International',' Int’l')]:
            s=s.replace(name,short)
        s=plate_name(s)
        if s and s not in labels:labels.append(s)
    if not labels:return
    return dict(text=labels[:3],number=shield,bearing=bearing,exit=exit_number.replace(' ',''),
                slots=int(slots),side=direction,airport='airport' in t.get('destination:symbol',''))

def exits(root,ways,p,rows):
    tags,ns=json.loads((root/'exits.json').read_bytes())
    routes={int(k):r for k,r in tags.items()}
    nodes={int(k):v for k,v in ns.items()}
    split=json.loads((root/'splits.json').read_bytes()) if (root/'splits.json').exists() else {}
    before,after=defaultdict(list),defaultdict(list)
    for fid,row in ways.items():
        if str(fid) in split:
            parent,a,b=split[str(fid)]
            t=routes[parent][2]
            routes[fid]=[a,b,t]
        else:
            a,b,t=routes[fid]
            if row[3]&8192:a,b=b,a;routes[fid]=[a,b,t]
        before[b].append(fid);after[a].append(fid)
        row[13:15]=[t.get('destination',''),t.get('destination:ref','')]
    for fid,row in ways.items():
        row.extend([after.get(routes[fid][1],[]),[]])
    def first(fid):return ways[fid][6]
    def end(fid):return first(fid)+ways[fid][7]-1
    def prior(node):
        return sorted(before.get(node,[]),key=lambda i:(bool(ways[i][3]&16),-ways[i][2]))
    def walkback(node):
        d=0
        while d<348:
            ids=prior(node)
            if not ids:break
            k=ids[0]
            a,b=first(k),end(k)
            for idx in range(b-1,a,-1):
                u=d+float(p['distance'][b]-p['distance'][idx])
                if u>348:break
                yield k,idx,u
            d+=p['distance'][b]
            node=routes[k][0]
            if len(after.get(node,[]))>1:break
    occ=np.sum((rows>555)&(rows<1245),axis=-1)
    peak=occ.max(axis=-1)
    count=collections.Counter()
    used=[]
    for node in sorted(after):
        if node not in before or len(after[node])!=2:continue
        target=nodes.get(node,{})
        src=prior(node)[0]
        a,b=after[node]
        if ways[src][1]!=1 or ways[src][2]<2:continue
        if not (target.get('highway')=='motorway_junction' or
            all(ways[k][13] for k in [a,b]) and ways[a][13]!=ways[b][13]):continue
        # The positive transverse coordinate always points to the left in
        # the direction of traffic, independent of OSM digitisation order.
        side=p['short'][end(src),1:3]*.0001
        def lateral(id):
            j=min(end(id),first(id)+3)
            return (p['xz'][j]-p['xz'][end(src)])@side
        left,right=sorted([a,b],key=lateral,reverse=True)
        exit_num=target.get('ref','')
        branch=right if ways[right][3]&16 and not ways[left][3]&16 else left
        def number(q):
            k='ref:left' if q==left else 'ref:right'
            return target.get(k,exit_num if q==branch else '')
        panels=[panel(routes[q][2],ways[q][12],number(q),ways[q][2],1 if q==left else -1) for q in [left,right]]
        if not any(panels):continue
        candidates=[]
        for k,i,d in walkback(node):
            if d<21.5 or p['roof'][i] or ways[k][2]<2:continue
            if p['wall'][i]==0 and d>30:continue
            if min(p['short'][i,6:8])<295:continue
            pos=p['xz'][i]*.01
            if any(np.linalg.norm(q-pos)<42 for q in used):continue
            # A narrow, high crossbar in profile between clear samples.
            line=occ[i-2:i+3].reshape(-1)
            if len(line)<35:continue
            return_count=np.sum(line>=6)
            if np.any(line[:4]>7) or np.any(line[-4:]>7) or return_count>10:continue
            if np.any(rows[i,2:5,2:11]>1250):continue
            covered=(p['roof'][i-1] or p['roof'][i+1])
            if covered:continue
            measured=bool(peak[i]>=6 and return_count>=1)
            value=(abs(d-74)*.285 if d<105 else (d-74)*.194)+int(p['wall'][i]!=3)*21
            if measured:value-=68+peak[i]*1.6
            if not measured and (d>186 or p['wall'][i]!=3):continue
            candidates.append((value,k,i,d,measured,pos))
        if not candidates:
            count['skipped']+=1
            continue
        _,k,i,d,measured,pos=min(candidates,key=lambda c:c[0])
        if ways[k][3]&16 and not any(r and r['exit'] for r in panels) and not measured:continue
        count['surveyed' if measured else 'inferred']+=1
        used.append(pos)
        ways[k][16].append(dict(station=int(i)-first(k),panels=panels,mapped=measured,dist=round(d)))
    print('Exit assemblies',dict(count))

def store(ways,p):
    header=pack(list(ways.values()))
    data=struct.pack('<4sIII',b'AKM1',len(header),len(p),fmt.itemsize)+header+p.tobytes()
    save_data(DEST,'freeways',gzip.compress(data,compresslevel=7,mtime=0))

if __name__=='__main__':
    root=Path(sys.argv[1])
    if not (root/'exits.json').exists():extract(root)
    ways,p=roads()
    rows=gantries(root,p)
    exits(root,ways,p,rows)
    store(ways,p)
