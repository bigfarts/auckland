"""Opt-in public reference photographs for checking measured streets.

Use the KartaView photo API (https://kartaview.org/doc/photos). Cache
locally, never in the distributed viewer. Only publicly released, processed
images with automatic blurring are requested. Respect service rate limits.
Record author, date, link and license when using a reference. Photos are
CC BY-SA 4.0, https://kartaview.org/terms.
"""
import argparse, json, math, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse
from pyproj import Transformer
import requests

to_map=Transformer.from_crs(4326,2193,always_xy=True)
to_lat=Transformer.from_crs(2193,4326,always_xy=True)
site='https://api.kartaview.org/2.0/photo/'
def xy(p):
    x,y=to_map.transform(float(p['lng']),float(p['lat']))
    return x-1756000,5919600-y

def metadata(folder,name,params):
    file=folder/(name+'.json')
    if file.exists():
        obj=json.loads(file.read_bytes())
    else:
        response=requests.get(site,params=params,timeout=30)
        response.raise_for_status()
        obj=response.json()
        if obj.get('status',{}).get('httpCode')!=200 or 'data' not in obj.get('result',{}): raise ValueError(str(obj.get('status')))
        file.write_bytes(response.content)
    return obj['result']['data']

def reference(folder,p):
    i=str(int(p['id']))
    out=folder/(i+'.jpg')
    if out.exists():return True
    if p.get('status')!='active' or p.get('visibility')!='public' or p.get('autoImgProcessingResult')!='BLURRED':return False
    for key in ('imageProcUrl','fileurlProc'):
        url=p.get(key,'')
        host=urlparse(url).hostname or ''
        if not url.startswith('https://') or not (host=='cdn.kartaview.org' or host.endswith('.openstreetcam.org')):continue
        try:
            res=requests.get(url,timeout=27)
            if res.status_code==429:break
            if res.status_code==200 and res.content[:2]==b'\xff\xd8':
                out.write_bytes(res.content)
                return True
        except requests.RequestException: pass
    return False

def obtain(args):
    folder=args.folder
    folder.mkdir(exist_ok=True,parents=True)
    if args.sequence:
        data=metadata(folder,'sequence-'+str(args.sequence)+'-'+str(args.page),{
            'sequenceId':args.sequence,'page':args.page,'itemsPerPage':150,'join':'sequence'})
    else:
        lon,lat=to_lat.transform(1756000+args.x,5919600-args.z)
        # The API rejects decimal radii, even an integral float like
        # 105.0. Query the enclosing metre and filter to the exact range.
        data=metadata(folder,args.name,dict(lat=round(lat,6),lng=round(lon,6),radius=math.ceil(args.radius),
            zoomLevel=16,join='sequence',itemsPerPage=50))
    def distance(p):
        x,z=xy(p)
        return math.hypot(x-args.x,z-args.z)
    ordered=sorted(data,key=distance)
    rows=[]
    for p in ordered:
        if p.get('autoImgProcessingResult')!='BLURRED' or p.get('visibility')!='public':continue
        if distance(p)>args.radius:continue
        x,z=xy(p)
        if args.ids and p['id'] not in args.ids.split(','):continue
        if args.spacing and rows and min(math.dist(xy(a),(x,z)) for a in rows)<args.spacing:continue
        rows.append(p)
        if len(rows)>=args.count:break
    if args.fetch:
        with ThreadPoolExecutor(max_workers=2) as pool:state=list(pool.map(lambda p:reference(folder,p),rows))
    else:state=[None]*len(rows)
    print(args.name,len(data),'records,',len(rows),'near.')
    for p,ok in zip(rows,state):
        x,z=xy(p)
        print(p['id'],p['shotDate'][:10],round(x,1),round(z,1),p['heading'],p['sequenceId'],p['sequenceIndex'],'✓' if ok else '-' if ok==False else '')

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('name')
    cli.add_argument('x',type=float)
    cli.add_argument('z',type=float)
    cli.add_argument('--count',type=int,default=12)
    cli.add_argument('--ids')
    cli.add_argument('--radius',type=float,default=320)
    cli.add_argument('--fetch',action='store_true')
    cli.add_argument('--spacing',type=float,default=0)
    cli.add_argument('--sequence',type=int)
    cli.add_argument('--page',type=int,default=1)
    obtain(cli.parse_args())
