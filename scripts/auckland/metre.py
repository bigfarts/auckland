"""Get the native LINZ bare earth pixels (2024, Part 1 and Part 2).
The first pass uses 2 m COG overviews. Here the full-resolution DEMs
are processed one at a time and recut into NZTM 1.2 km pages. Preserve
nodata and the original pixel centres, including across flight strips.
"""
import os,sys,time,zlib,shutil
import rasterio as rio
from common import *
from sample import extents
from source import NZ,get,keys

blank=-32768
def encode(y):
    a=y.copy()
    a[:,1:]-=a[:,:-1]
    a[1:]-=a[:-1]
    a=a.view('u1').reshape(-1,2).T
    return zlib.compress(a.tobytes(),4)

def decode_page(path):
    a=np.frombuffer(zlib.decompress(path.read_bytes()),np.uint8).reshape(2,-1).T
    v=np.ascontiguousarray(a).view('<i2').reshape(SPAN,SPAN)
    np.cumsum(v,axis=0,dtype=np.int16,out=v)
    np.cumsum(v,axis=1,dtype=np.int16,out=v)
    return v

def source(root,part,name):
    dest=root/'bare'/str(part)
    marker=dest/(name+'.json')
    if marker.exists():return 0,0
    x,z,w,h=extents(name)
    assert x%SPAN==z%SPAN==w%SPAN==h%SPAN==0
    body=get(NZ.format(part,'dem')+'/'+name+'.tiff')
    pages=[];size=0
    with rio.MemoryFile(body) as f,f.open() as src:
        assert round(src.bounds.left)==E+x and round(src.bounds.top)==N-z
        assert src.width==w and src.height==h
        for j in range(0,h,SPAN):
            for i in range(0,w,SPAN):
                a=src.read(1,window=rio.windows.Window(i,j,SPAN,SPAN))
                mask=~np.isfinite(a)|(a==src.nodata)|(a< -150)
                if np.all(mask):continue
                a[mask]=0
                v=np.rint(a*50).clip(-32767,32767).astype('<i2')
                v[mask]=blank
                data=encode(v)
                ij=((x+i)//SPAN,(z+j)//SPAN)
                out=dest/(tag(ij)+'.z')
                store(data,out)
                size+=len(data)
                pages.append(tag(ij))
    store(pack(pages),marker)
    return len(body),size

def main(root):
    os.nice(13)
    start=time.monotonic()
    items=[(n,k) for n in [1,2] for k in keys(root,'part'+str(n),NZ.format(n,'dem'))]
    def rank(item):
        x,z,w,h=extents(item[1])
        return math.hypot(x+w/2-200,z+h/2-350)
    items.sort(key=rank)
    limit=int(sys.argv[2]) if len(sys.argv)>2 else len(items)
    total=size=0;bad=[]
    for i,(n,k) in enumerate(items[:limit]):
        if shutil.disk_usage(root).free<7*2**30:raise OSError('Low storage during survey staging')
        try:
            b,s=source(root,n,k)
            total+=b;size+=s
        except Exception as e:
            print(k,n,'error',str(e)[:185],flush=True);bad.append((n,k));continue
        if i<5 or (i+1)%10==0 or i==len(items)-1:
            print(i+1,'/',len(items),k,n,'source MiB',round(total/2**20),'pages MiB',round(size/2**20),
                round(time.monotonic()-start),'s',flush=True)
    if bad:raise RuntimeError(bad)
if __name__=='__main__':main(Path(sys.argv[1]))
