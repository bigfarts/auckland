"""Read 2024 1 m survey and optional 7.5 cm visual review chips via public COGs."""
from pathlib import Path
import json
from urllib.request import urlopen
import sys
import math
import numpy as np
import rasterio as rio
from PIL import Image

elev="https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-{}_2024/{}_1m/2193/"
rgb="https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/"
def catalog(name,url):
    path=Path(name+'.json')
    if not path.exists():
        with urlopen(url+'collection.json',timeout=45) as response:
            path.write_bytes(response.read())
    index=json.loads(path.read_text())
    assert index['license']=='CC-BY-4.0'
    return {item['href'][2:-5] for item in index['links'] if item['rel']=='item'}

def key_at(x,z,step=10000):
    row,z=divmod(int(math.floor(z))+26400,36000)
    col,x=divmod(int(math.floor(x)),24000)
    assert -2<=row<=2
    return f"{('AY','AZ','BA','BB','BC')[row+2]}{32+col}_{step}_{1+z//(72*step//100):02}{1+x//(48*step//100):02}"

def raster(q):
    x,z,nx,nz,w,d,gap=q['edge']
    u,v=math.floor(x),math.floor(z)
    radius=math.ceil(math.hypot(.5*w,max(gap,d)))+2
    key=key_at(x,z)
    left,top=u-radius,v-radius
    for i,keys in enumerate(alt):
        if key not in keys:continue
        data=[]
        for name in ['dem','dsm']:
            url=elev.format(i+1,name)+key+'.tiff'
            with rio.open('/vsicurl/'+url) as src:
                assert src.res==(1,1)
                j,k=src.index(left+1756000.5,5919600-top-.5)
                window=rio.windows.Window(k,j,2*radius,2*radius)
                heights=src.read(1,window=window,masked=True).filled(np.nan)
                data.append(heights)
        g,h=data
        if g.shape!=(2*radius,2*radius) or h.shape!=g.shape or np.any(~np.isfinite(g)) or np.any(~np.isfinite(h)):continue
        return g,h,left,top,key,i+1

def native_photo(q):
    x,z,nx,nz,w,d,gap=q['edge']
    key=key_at(x,z,1000)
    if key not in native:return
    with rio.open('/vsicurl/'+rgb+key+'.tiff') as src:
        step=max(21,w+7)/360
        v,u=np.mgrid[-160:160,-180:180]*step
        rx,rz=(x+1756000+u*nz+v*nx-src.bounds.left)/.075,(src.bounds.top+z-5919600-u*nx+v*nz)/.075
        i0,j0=max(0,math.floor(rx.min())-2),max(0,math.floor(rz.min())-2)
        i1,j1=min(src.width,math.ceil(rx.max())+2),min(src.height,math.ceil(rz.max())+2)
        assert 0<i1-i0<800 and 0<j1-j0<800
        region=src.read([1,2,3],window=rio.windows.Window(i0,j0,i1-i0,j1-j0)).transpose(1,2,0)
        t=step/.075;c,d=rx[0,0]-i0,rz[0,0]-j0
        params=(nz*t,nx*t,c,-nx*t,nz*t,d)
        return Image.fromarray(region).transform((360,320),Image.Transform.AFFINE,params,Image.Resampling.BICUBIC)

def download(q,mode):
    dest=Path('chips')/str(q['id'])
    if mode=='surface':
        file=dest.with_suffix('.npz')
        if file.exists():return
        data=raster(q)
        if data is None:raise ValueError(('missing',mode,q['id']))
        g,h,x,z,key,i=data
        np.savez_compressed(file,ground=g,top=h,left=x,north=z,key=key,part=i)
    else:
        file=dest.with_suffix('.png')
        if file.exists():return
        image=native_photo(q)
        if image is None:raise ValueError(('missing',mode,q['id']))
        image.save(file)
    print(file,flush=True)

if __name__=='__main__':
    if len(sys.argv)<3 or any(m not in ('colour','surface') for m in sys.argv[2:]):
        sys.exit('Usage: garage_chips.py records.jsonl [colour] [surface]')
    alt=[catalog('elev-'+str(i),elev.format(i,'dsm')) for i in [1,2]] if 'surface' in sys.argv[2:] else []
    native=catalog('aerial',rgb) if 'colour' in sys.argv[2:] else set()
    Path('chips').mkdir(exist_ok=True)
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIRANGE='YES',GDAL_HTTP_TIMEOUT='20',GDAL_HTTP_MAX_RETRY='1',GDAL_HTTP_RETRY_DELAY='1',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tiff'):
        for line in open(sys.argv[1]):
            q=json.loads(line)
            for mode in sys.argv[2:]:
                download(q,mode)
