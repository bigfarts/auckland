"""Prepare higher resolution LINZ survey pages for nearby urban surfaces.

Run after pack.py, source.py and orthos.py. Only read COG overviews
intersecting the selected sheets. On sparse rural and water pages keep the
standard 1.2 or 2 m coverage. One adjacent pixel on the same grid as the
coarser page keeps bilinear samples at a join valid.
"""
from argparse import ArgumentParser
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, sys, subprocess, time

import cv2
import numpy as np

from common import tag, E, N
from source import RGB,raster,save
from pack import DEST,read_data,save_data,pack,gzip
from sample import catalog

def take(root,key,minimum):
    i,j=key
    buildings,roads,addresses=json.loads((root/'status'/(tag(key)+'.json')).read_text())[2:5]
    return (buildings>=minimum or addresses>=minimum or
            (i+.5)**2+(j+.5)**2<25 or roads>=max(64,minimum))

def select(root,minimum,limit):
    pages=json.loads(read_data(DEST/'guide.js'))['cells']
    lookup=catalog(root)
    keys=[(i,j) for i,j in pages if take(root,(i,j),minimum) and any(k[0]=='urban' for k in lookup[i,j])]
    keys.sort(key=lambda p:((p[0]+.5)**2+(p[1]+.5)**2,p[0],p[1]))
    return keys[:limit or None]

def request(root,keys):
    lookup=catalog(root)
    need={}
    for i,j in keys:
        for kind,name,x,z,w,h in lookup[i,j]:
            if kind=='urban':
                assert w==480 and h==720
                need[name]=(x,z)
    return need

def gather(root,keys,step,threads=3):
    start=time.monotonic()
    target=root/f'ortho{step}'
    target.mkdir(parents=True,exist_ok=True)
    need=request(root,keys)
    todo=[(k,x,z) for k,(x,z) in need.items() if not (target/(k+'.webp')).exists()]
    print(f'{len(keys)} pages at {step} cm. {len(todo)} of {len(need)} survey overviews pending.',flush=True)
    def overview(item):
        k,x,z=item
        url=RGB.format('0.075')+'/'+k+'.tiff'
        tile,n,bounds,_=raster(url,8 if step==60 else 4,525000 if step==60 else 1670000)
        assert (bounds[0]-E,N-bounds[3])==(x,z)
        assert tile.shape[1:]==(72000//step,48000//step)
        pixels=tile[[2,1,0,3] if tile.shape[0]>3 else [2,1,0]].transpose(1,2,0)
        if pixels.shape[2]==3:
            pixels=np.dstack([pixels,np.any(pixels,axis=2).astype('u1')*255])
        ok,blob=cv2.imencode('.webp',pixels,[cv2.IMWRITE_WEBP_QUALITY,92])
        if not ok:raise RuntimeError(k)
        save(target/(k+'.webp'),blob.tobytes())
        return n,len(blob)
    raw=packed=0
    with ThreadPoolExecutor(max_workers=threads) as pool:
        for i,(n,b) in enumerate(pool.map(overview,todo),1):
            raw+=n
            packed+=b
            if i<=2 or i%150==0 or i==len(todo):
                print(i,'of',len(todo),round(raw/1e6,1),'MB read',round(packed/1e6,1),'MB cached',round(time.monotonic()-start,2),'s',flush=True)

def assemble(root,keys,step,mosaic,output,threads=3,force=False):
    lookup=catalog(root)
    lines=[]
    for i,j in keys:
        left=i*1200;top=j*1200
        parts=set()
        for a in range(i-1,i+2):
            for b in range(j-1,j+2):
                for src,name,u,v,w,h in lookup[a,b]:
                    if src not in ('urban','rural'):continue
                    if u+w<=left-2 or v+h<=top-2 or u>=left+1202 or v>=top+1202:continue
                    file=root/src/(name+'.webp')
                    if src=='urban':
                        fine=root/f'ortho{step}'/file.name
                        if fine.exists():file=fine
                        elif (u+w>left and v+h>top and u<left+1200 and v<top+1200):
                            raise RuntimeError(f'Missing {fine}')
                    parts.add((src,u,v,w,h,file))
        lines.append(f'{tag((i,j))} {left} {top} {120000//step} {len(parts)}')
        for src,x,z,w,h,path in sorted(parts):lines.append(f'{x} {z} {w} {h} {path}')
    subprocess.run([str(mosaic),str(output),str(threads)]+(['force'] if force else []),
                   input='\n'.join(lines)+'\n',check=True,text=True)
    sheets=[]
    for path in output.glob('*.js'):
        i,j=map(int,path.stem.split('_'))
        sheets.append((i,j))
    # Compact manifest of shells with an optional high-resolution image.
    manifest=output.parent/'texture.js'
    save_data(manifest.parent,manifest.stem,gzip.compress(pack(sorted(sheets)),mtime=0))

if __name__=='__main__':
    p=ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('--threads',type=int,default=3)
    p.add_argument('--minimum',type=int,default=64)
    p.add_argument('--limit',type=int,default=0)
    p.add_argument('--step',type=int,choices=[30,60],default=60)
    p.add_argument('--keys',nargs='+')
    p.add_argument('--download',action='store_true')
    p.add_argument('--force',action='store_true')
    p.add_argument('--mosaic',type=Path)
    p.add_argument('--output',type=Path,default=DEST/'detail')
    a=p.parse_args()
    keys=[tuple(map(int,v.split('_'))) for v in a.keys] if a.keys else select(a.root,a.minimum,a.limit)
    print(len(keys),'planned pages,',len(request(a.root,keys)),'LINZ survey overviews',flush=True)
    if a.download:gather(a.root,keys,a.step,a.threads)
    if a.mosaic:assemble(a.root,keys,a.step,a.mosaic,a.output,a.threads,a.force)
