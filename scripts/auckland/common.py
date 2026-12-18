"""Coordinate convention for the street packs. X east, Z south, units metres."""
import gzip, json, math, re
from pathlib import Path
from functools import lru_cache
import numpy as np
import shapely as shp

E,N,SPAN=1756000,5919600,1200
def cell(x,y):
    return (math.floor((x-E)/SPAN),math.floor((N-y)/SPAN))
def origin(i,j):
    return (E+i*SPAN,N-j*SPAN)
def tag(key):
    return f'{key[0]}_{key[1]}'
def hashes(box,margin=0):
    l,b,r,t=box
    x0,y0=cell(l-margin,t+margin)
    x1,y1=cell(r+margin,b-margin)
    for j in range(y0,y1+1):
        for i in range(x0,x1+1):yield i,j

def features(root,name):
    for path in sorted((root/name).glob('*.json.gz')):
        for record in json.loads(gzip.decompress(path.read_bytes())):
            if record.get('geometry'):yield record['attributes'],record['geometry']
def lines(path):
    with gzip.open(path,'rb') as stream:
        for row in stream:yield json.loads(row)
def store(data,filename):
    file=Path(filename)
    file.parent.mkdir(exist_ok=True,parents=True)
    tmp=file.with_suffix('.part')
    tmp.write_bytes(data)
    tmp.replace(file)
def pack(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def unpack(root,key,field='vectors'):
    f=root/field/(tag(key)+'.gz')
    return json.loads(gzip.decompress(f.read_bytes())) if f.exists() else {}
def localize(coords,x,y):
    return [[round(a-x,2),round(y-b,2)] for a,b in coords]

def metric(value,default=None):
    try:return float(re.split('[^0-9.]+',str(value).strip())[0])
    except:return default
def street(text):
    if not text:return ''
    return ' '.join(text.replace('’',"'").replace('`',"'").strip().split())

@lru_cache(maxsize=1)
def land(root):
    d=json.loads((root/'region.json').read_bytes())
    rings=d['features'][0]['geometry']['rings']
    polys=[shp.Polygon(a) for a in rings if len(a)>3]
    return shp.make_valid(shp.MultiPolygon([p for p in polys if not p.exterior.is_ccw]))
def all_cells(root):
    shore=land(root)
    shp.prepare(shore)
    return sorted([(i,j) for i,j in hashes(shore.bounds) if
        shp.intersects(shore,shp.box(E+i*SPAN,N-(j+1)*SPAN,E+(i+1)*SPAN,N-j*SPAN))],
        key=lambda t:t[0]**2+t[1]**2)

