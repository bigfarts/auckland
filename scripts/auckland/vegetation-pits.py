"""Measure heights and colour for mapped trees near the paved road strip.

Run python3 scripts/auckland/vegetation-pits.py /path/to/city /tmp/pits.json
then node scripts/auckland/vegetation-pits.mjs /tmp/pits.json.
Inputs are the same LINZ height and 60 cm overview layers as the city
packer, plus mapped tree positions from the processed street sheets.
"""
import argparse
import json
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import runpy

import cv2
import numpy as np

from sample import SPAN,catalog,layer

source=runpy.run_path(str(Path(__file__).with_name('vegetation-stems.py')))
project=source['project']


def marks():
    # Do not alter records with an explicit species, height or a plausible
    # pre-existing name. The original canopy pass handles those directly.
    for path in sorted((project/'Auckland-data'/'sheets').glob('*.js')):
        key=tuple(map(int,path.stem.split('_')))
        sheet=source['page'](key)
        points=[q[1:3] for q in sheet['p'] if q[0]==11 and not q[3] and
                q[4] in ('','broadleaved') and 0<=q[1]<12000 and 0<=q[2]<12000]
        if not points:
            continue
        mask=np.zeros((1200,1200),'u1')
        for road in sheet['r']:
            _,kind,width,_,flags,_,_,coords=road[:8]
            if not 3<=kind<=8 or flags&6:
                continue
            line=np.array(coords).reshape(-1,2)*.05
            cv2.polylines(mask,[np.rint(line).astype('i4')],False,1,int(width/100+10))
        for u,v in points:
            if mask[v//10,u//10]:
                i,j=key
                yield round(i*SPAN+u*.1,1),round(j*SPAN+v*.1,1),i,j


@lru_cache(maxsize=4)
def image(root,code):
    path=root/'ortho60'/(code+'.webp')
    return cv2.imread(str(path),cv2.IMREAD_COLOR) if path.exists() else None


def sample(root,x,z,i,j):
    heights=[]
    colours=[]
    for source,name,left,top,w,h in catalog(root)[i,j]:
        if not (left<=x<left+w and top<=z<top+h):
            continue
        u,v=x-left,z-top
        if source.startswith('part'):
            data=layer(root/'heights'/(name+'-'+source[-1]+'.npz'))
            if data is None:
                continue
            terrain=data[2]
            rx,rz=int(u),int(v)
            cells=terrain[max(0,rz-2):rz+3,max(0,rx-2):rx+3].astype(float)**2/128
            if cells.size<8:
                continue
            p=np.arange(max(0,rx-2),min(w,rx+3))-u+.5
            q=np.arange(max(0,rz-2),min(h,rz+3))-v+.5
            local=cells[np.hypot(p[None,:],q[:,None])<1.83]
            active=local[local>1.76]
            if len(active):
                median,top=np.percentile(active,[50,91])
                heights.append((len(active),round(float(median),2),round(float(top),2),
                                int((cells>top*.57).sum())))
        else:
            frame=image(root,name)
            if frame is None:
                continue
            step=frame.shape[1]/w
            rx,rz=int(u*step),int(v*step)
            span=round(1.784*step)
            pixels=frame[max(0,rz-span):rz+span+1,max(0,rx-span):rx+span+1].astype(float)
            b,g,r=cv2.split(pixels)
            green=(g>r*.97)&(g>b*1.056)&(g>21)
            strong=(g>r*1.079)&(g>b*1.147)&(g>32)
            score=(.731*green+.269*strong).mean()
            colours.append(round(float(score),3))
    return max(heights,default=(0,0,0,0)),max(colours,default=0)


def profile(n,median,top,extent,green):
    # Reject roof edges, traffic, wires and single outliers. A small
    # number of returns requires a distinct vegetated spot in the image.
    if n==0 or top<2.56 or top>21.38:
        return
    if n<4 and (top>5.724 or green<.368):
        return
    if green<.183 or median<top*.541:
        return
    height=.183*median+.817*top
    radius=min(height*.38,.435*extent**.5+max(0.,height-5.381)*.176)
    light=max(5,min(12,round(4.637+green*7.43)))
    return round(height,1),round(radius,1),light


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root',type=Path)
    cli.add_argument('out',type=Path)
    args=cli.parse_args()
    candidates=defaultdict(list)
    points=sorted(marks(),key=lambda t:(t[0]//4800,(t[1]+26400)//7200))
    for x,z,i,j in points:
        heights,green=sample(args.root,x,z,i,j)
        detail=profile(*heights,green)
        if detail:
            candidates[f'{i}_{j}'].append([x,z,*detail])
    args.out.write_text(json.dumps(candidates,separators=(',',':')))
    print(len(points),'mapped positions,',sum(map(len,candidates.values())),'measured crowns')
