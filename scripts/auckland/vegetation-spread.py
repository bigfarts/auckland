"""Extract 33 m DSM windows for the existing roadside crown instances.

Use vegetation-spread-rows.mjs first and vegetation-spread-fit.mjs last.
Survey files and any roof-primary supplementary blocks are read locally.
"""
from pathlib import Path
import argparse
import json
import struct
import numpy as np
import rasterio
from roof_primary_blocks import groups, surface

def sources(dsm,blocks):
    if blocks:
        for name,parts in groups():
            yield surface(blocks,name,parts)
    for path in sorted(dsm.glob('*_10000_*.tiff')):
        with rasterio.open(path) as src:
            assert src.crs.to_epsg()==2193 and src.res==(1,1)
            yield src.bounds.left-1756000,5919600-src.bounds.top,src.read(1,out_dtype='f4')

def extract(rows,cache,dsm,blocks):
    u,v=np.meshgrid(np.arange(-16,17),np.arange(-16,17))
    radius=u*u+v*v
    count=total=0
    for left,top,grid in sources(dsm,blocks):
        depth,width=grid.shape
        for i in range(int(left//1200),int((left+width)//1200)):
            for j in range(int(top//1200),int((top+depth)//1200)):
                for x,z,key,h,rx,rz,ground in rows.get(f'{i}_{j}',()):
                    a,b=int(x-left),int(z-top)
                    if a<16 or b<16 or a+16>=width or b+16>=depth or grid[b,a]==-9999:continue
                    chip=grid[b-16:b+17,a-16:a+17]
                    # The fifth bin is always held out, even when screening
                    # candidate trees. The fourth is reserved for confirmation.
                    fit=(u+int(x-.5)+3*(v+int(z-.5)))%5<3
                    if np.any(chip[fit]==-9999):continue
                    total+=1
                    cap=fit&(chip>ground+max(2.15,h*.42))
                    area=(cap&(radius<(np.sqrt(rx*rz)+1.65)**2)).sum()
                    if area<9 or area>np.pi*rx*rz*.53:continue
                    if not np.any(fit&(radius<9)&(chip>ground+.66*h)&(chip<ground+1.26*h)):continue
                    count+=1
                    cache.write(struct.pack('<ffI',x,z,key))
                    cache.write(chip.astype('<f4',copy=False).tobytes())
    print(total,'surveyed,',count,'open crowns to check')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('index',type=Path)
    parser.add_argument('dsm',type=Path)
    parser.add_argument('cache',type=Path)
    parser.add_argument('--blocks',type=Path)
    args=parser.parse_args()
    with args.index.open() as source, args.cache.open('wb') as target:
        extract(dict(map(json.loads,source)),target,args.dsm,args.blocks)
