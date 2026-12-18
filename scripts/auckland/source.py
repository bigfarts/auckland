"""Download Auckland data to an intermediate, resumable cache. No API keys."""
import gzip, io, json, os, sys, time, threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests
import numpy as np
import rasterio as rio
import tifffile
import cv2

LINZ = 'https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0/query'
NZ = 'https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-{}_2024/{}_1m/2193'
RGB = 'https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_{}m/rgb/2193'
session = threading.local()
cv2.setNumThreads(1)

def get(url, amount=None, params=None):
    if not hasattr(session,'client'):
        session.client=requests.Session()
        session.client.headers.update({'User-Agent':'AucklandWalk/1.0 geodata-preprocessing'})
    headers={'Range':f'bytes=0-{amount-1}'} if amount else {}
    for i in range(5):
        try:
            r=session.client.get(url,headers=headers,params=params,timeout=(14,90))
            r.raise_for_status()
            return r.content
        except Exception:
            if i==4: raise
            time.sleep(2**i)
            session.client.close()

def save(path,data):
    partial = path.with_suffix('.new')
    partial.write_bytes(data)
    partial.replace(path)

def outlines(root,name):
    addresses=name=='addresses'
    layer=LINZ.replace('Building_Outlines','Addresses') if addresses else LINZ
    columns='OBJECTID,address_number,address_number_suffix,full_road_name,suburb_locality' if addresses else 'OBJECTID,building_id,suburb_locality,use_,name'
    out=root/name
    out.mkdir(exist_ok=True)
    common={'f':'json','where':"territorial_authority='Auckland'"}
    layers=['signs','bridges','signals','centrelines']
    if name in layers:
        layer='https://services2.arcgis.com/JkPEgZJGxhSjYOo0/arcgis/rest/services/RoadingService/FeatureServer/'+str(layers.index(name))+'/query'
        common['where']='1=1'
        columns='*'
    def query(**opts):
        for i in range(5):
            data=json.loads(get(layer,params={**common,**opts}))
            if 'error' not in data: return data
            print(data['error'],flush=True)
            time.sleep(2**i)
        raise RuntimeError(data['error'])
    count=query(returnCountOnly='true')['count']
    print(out.name,count)
    # Stable, indexed cursor even on large tables. Retain metric rings,
    # including interior courtyards, and locality names.
    cursor=n=index=0
    while n<count:
        path=out/f'{index:04}.json.gz'
        if path.exists():
            features=json.loads(gzip.decompress(path.read_bytes()))
        else:
            d=query(where=common['where']+f' AND OBJECTID>{cursor}',
                orderByFields='OBJECTID ASC',outFields=columns,
                outSR=2193,geometryPrecision=2,resultRecordCount=2000,returnGeometry='true')
            features=d['features']
            if not features:break
            save(path,gzip.compress(json.dumps(features,separators=(',',':')).encode(),compresslevel=3))
        assert features[0]['attributes']['OBJECTID']>cursor
        cursor=features[-1]['attributes']['OBJECTID']
        index+=1
        n+=len(features)
        if index<3 or index%25==0 or n>=count:
            print(index,n,cursor,features[-1].get('geometry',{}).get('rings',[[[]]])[0][0])
    if n!=count:raise RuntimeError((n,count))

def keys(root,name,url):
    path=root/(name+'.json')
    if not path.exists():save(path,get(url+'/collection.json'))
    d=json.loads(path.read_bytes())
    return [p['href'][2:-5] for p in d['links'] if p['rel']=='item']

def raster(url,factor,estimate=0):
    raw=get(url,estimate if factor>1 else None)
    if factor>1:
        # Cloud Optimized GeoTIFFs store the overview first. Read only
        # through the last block of the requested image pyramid level.
        with tifffile.TiffFile(io.BytesIO(raw)) as tif:
            idx=(factor.bit_length()-1)
            pg=tif.pages[idx]
            need=max(o+n for o,n in zip(pg.dataoffsets,pg.databytecounts))+4
            if len(raw)<need:raw=get(url,need)
    with rio.MemoryFile(raw) as f, f.open() as ds:
        h,w=ds.height//factor,ds.width//factor
        x=ds.read(out_shape=(ds.count,h,w))
        return x,len(raw),tuple(map(round,ds.bounds)),ds.nodata

def heights(dest,k,part):
    file=dest/f'{k}-{part}.npz'
    if file.exists():return 0
    path=lambda z:NZ.format(part,z)+f'/{k}.tiff'
    # Preserve all 1 m first returns. DEM overview is 2 m. Centimetre
    # quantisation near sea level, with a signed offset and 2 cm step.
    dem,b,bounds,bad=raster(path('dem'),2,11_000_000)
    dsm,c,db,dbad=raster(path('dsm'),1)
    assert db==bounds and dem.shape[1:]==(3600,2400) and dsm.shape[1:]==(7200,4800)
    dem=dem[0];dsm=dsm[0]
    mask=(dem==bad)|~np.isfinite(dem)|(dem<-150)
    dem[mask]=0
    valid=(dsm!=dbad)&np.isfinite(dsm)&(dsm>-150)
    # Nearest valid cells resolve edges of the survey. A return from a
    # partial flight strip must not generate a cliff in the road below.
    dm=np.rint(dem*50).clip(-32767,32767).astype(np.int16)
    dm[mask]=-32768
    dh=dsm-cv2.resize(dem,(4800,7200))
    valid &= cv2.resize(mask.view(np.uint8),(4800,7200),interpolation=cv2.INTER_NEAREST)==0
    dh[~valid]=0
    np.clip(dh-.16,0,510,out=dh)
    # Nonlinear decimetre-scale foliage/roof height steps. Keep the
    # absolute tall-building maxima separately to 10 cm.
    tall=dh>40
    ti=np.flatnonzero(tall).astype(np.uint32)
    tv=np.rint(dh.ravel()[ti]*10).astype(np.uint16)
    height=np.rint(np.sqrt(dh*128)).astype(np.uint8)
    with file.with_suffix('.new').open('wb') as f:
        np.savez_compressed(f,bounds=bounds,terrain=dm,surface=height,ti=ti,tv=tv)
    file.with_suffix('.new').replace(file)
    return b+c

def photograph(dest,k,kind):
    file=dest/(k+'.webp')
    if file.exists():return 0
    urban=kind=='urban'
    factor=16 if urban else 8
    x,n,bounds,_=raster(RGB.format('0.075' if urban else '0.25')+'/'+k+'.tiff',
                         factor,210000 if urban else 900000)
    # Preserve measured RGB with an explicit no-data channel. Coordinates
    # are stored as NZTM independently of file naming conventions.
    data=x[[2,1,0,3] if x.shape[0]>3 else [2,1,0]].transpose(1,2,0)
    if data.shape[2]==3:
        data=np.dstack([data,np.any(data,axis=2).astype('u1')*255])
    blob=cv2.imencode('.webp',data,[cv2.IMWRITE_WEBP_QUALITY,89])[1].tobytes()
    save(file.with_suffix('.json'),json.dumps(bounds).encode())
    save(file,blob)
    return n

def collect(root,kind,threads=3,limit=0):
    dest=root/kind
    dest.mkdir(exist_ok=True)
    if kind=='heights':
        tasks=[(k,p) for p in (1,2) for k in keys(root,f'part{p}',NZ.format(p,'dem'))]
        fetch=heights
    else:
        tasks=[(k,kind) for k in keys(root,kind,RGB.format('0.075' if kind=='urban' else '0.25'))]
        fetch=photograph
    def priority(item):
        cell,scale,q=item[0].split('_')
        step=int(scale)//1000
        x=(int(cell[-2:])-31)*50+(int(q[2:])-.5)*step-50
        y=(ord(cell[0])-66)*1300+(ord(cell[1])-65)*50+(int(q[:2])-.5)*step-36
        return (0 if cell=='BA31' and q=='0405' and step==10 else 1,abs(x)+abs(y))
    tasks=sorted(tasks,key=priority)
    if limit:tasks=tasks[:limit]
    print(kind,len(tasks),tasks[:2])
    t0=time.monotonic()
    errors=[];size=done=0
    with ThreadPoolExecutor(max_workers=threads) as pool:
        futures={pool.submit(fetch,dest,*item):item for item in tasks}
        for i,t in enumerate(as_completed(futures)):
            try:n=t.result()
            except Exception as e:
                errors.append((futures[t],str(e)))
                print('Failure:',errors[-1])
                if len(errors)>10:os._exit(1)
                continue
            if not n:continue
            done+=1;size+=n
            if done<=2 or done%(10 if kind!='urban' else 300)==0:
                print(kind,i+1,futures[t],round(size/1e6,1),'MB',round(time.monotonic()-t0,1),'s')
    print(kind,done,round(size/1e6,1),'MB',len(errors),'errors')
    if errors:raise RuntimeError(errors)

def relief(root):
    # Islands outside the airborne survey, plus hill silhouettes across
    # both regional boundaries. Preserve 8 m in the islands themselves.
    url='https://nz-elevation.s3.ap-southeast-2.amazonaws.com/new-zealand/new-zealand-contour/dem_8m/2193'
    out=root/'relief'
    out.mkdir(exist_ok=True)
    def fetch(k):
        path=out/(k+'.npz')
        if path.exists():return 0
        scale=1 if k in ('AX33','AY33') else 4
        a,n,bounds,bad=raster(url+'/'+k+'.tiff',scale,2_000_000)
        z=np.rint(a[0]*10).clip(-600,32766).astype('i2')
        z[(a[0]==bad)|~np.isfinite(a[0])]=-32768
        with path.with_suffix('.new').open('wb') as f:
            np.savez_compressed(f,bounds=bounds,z=z)
        path.with_suffix('.new').replace(path)
        return n
    selected=[k for k in keys(root,'contour',url) if k[:2] in ('AW','AX','AY','AZ','BA','BB','BC','BD') and 28<=int(k[2:])<=36]
    with ThreadPoolExecutor(3) as pool:
        print('Regional context',len(selected),'sheets,',round(sum(pool.map(fetch,selected))/1e6,2),'MB')

if __name__=='__main__':
    root=Path(sys.argv[1])
    root.mkdir(exist_ok=True,parents=True)
    if sys.argv[2]=='relief':relief(root)
    elif sys.argv[2]=='transport':
        for name in ['signals','bridges','signs','centrelines']:outlines(root,name)
    elif sys.argv[2] in ['addresses','outlines']:outlines(root,sys.argv[2])
    else:collect(root,sys.argv[2],*map(int,sys.argv[3:]))
