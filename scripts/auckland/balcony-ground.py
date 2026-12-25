"""Reject inferred cantilevers over clear ground with a measured roof behind.

Pass the output of balcony-sites.mjs and the LINZ Auckland 2024 dsm/dem
directories used by roof-cell-max.py. Measurements are signed centimetres
in the wall frame, relative to the proposed landing.
"""
import argparse
from collections import Counter
from pathlib import Path
from importlib import import_module
import json
import numpy as np

grids=import_module("roof-cell-max")

def sample(a, g, view):
    px,pz,y,nx,nz,width=view
    u,v=int(px),int(pz)
    if min(u,v,1199-u,1199-v)<8:return
    iz,ix=np.mgrid[v-7:v+8,u-7:u+8]
    dx,dz=ix+.5-px,iz+.5-pz
    along,off=nz*dx-nx*dz,nx*dx+nz*dz
    hit=(abs(along)<width*.5-.16)&(off> -2)&(off<2.6)
    top=a[iz[hit],ix[hit]]
    bot=g[iz[hit],ix[hit]]
    if (top<-40).any() or (bot<-40).any() or (top>800).any() or (bot>800).any():return
    along,off=along[hit],off[hit]
    rows=[along,off,top-y,bot-y]
    if not all(np.isfinite(q).all() for q in rows):return
    return np.rint(np.column_stack(rows)*100).astype(int).tolist()

def check(row,stats):
    stats['attempted']+=1
    _,_,_,b0,w0,p0,k,levels,deck,profile=row
    _,_,height,_,_,w=deck
    if levels not in (2,3) or not 2.05<height-b0/10<4.6:return
    stats['size']+=1
    # A roof is required immediately behind the proposed first-floor slab.
    inner=[q for q in profile if -173<=q[1]<=-45]
    if len(inner)<3:return
    if any(h<101 or h<g+259 or abs(h+height*100-w0*10-b0*10)>max(155,(p0-w0)*10+89) for _,_,h,g in inner):return
    stats['roof']+=1
    # Every surface cell inside the test footprint must be far below the
    # landing and close to bare ground. Exclude parapets, fences, trees
    # and interpolation at the wall. Require at least three independent
    # cells well inside the 1.164 m projection spanning 47% of its length.
    floor=[q for q in profile if 14<=q[1]<=108]
    if len(floor)<4 or any(h> -117 or h-g>68 or h-g< -28 for _,_,h,g in floor):return
    stats['allLow']+=1
    core=[q for q in floor if 26<=q[1]<=89 and abs(q[0])<w*50-29]
    if len(core)<3:return
    stats['three']+=1
    wide=max(q[0] for q in core)-min(q[0] for q in core)
    if wide<.47*w*100 or max(q[1] for q in core)<48:return
    stats['span']+=1
    # Keep a second control strip beyond the railing.
    apron=[q for q in profile if 113<=q[1]<=219]
    if len(apron)<2 or sum(h-g<88 and h< -98 for _,_,h,g in apron)<len(apron)*.67:return
    stats['apron']+=1
    stats['cells']+=len(core)
    stats['plans'+str(k)]+=1
    return (len(core),wide,min(q[1] for q in core),max(q[1] for q in core),max(q[2] for q in core))

def observations(source, terrain, stats):
    pages=grids.fit.catalogue(terrain/'dsm')
    with source.open() as src:
        for line in src:
            key,rows=json.loads(line)
            if key not in pages:continue
            ox,oz=[int(e)*1200 for e in key.split('_')]
            a,g=grids.grids(pages[key],terrain/'dem')
            stats['pages']+=1
            for fid,stamp,base,wall,peak,kind,levels,decks in rows:
                stats['plans']+=1
                for view in decks:
                    px,pz,y,nx,nz,width=view
                    local=(px-ox,pz-oz,y,nx,nz,width)
                    pts=sample(a,g,local)
                    if pts is not None:
                        yield [key,fid,stamp,base,wall,peak,kind,levels,view,pts]


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('proposals',type=Path)
    p.add_argument('terrain',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('--profiles',type=Path,help='Save all local measurements for validation.')
    args=p.parse_args()
    stats=Counter()
    keep=[]
    from contextlib import nullcontext
    with (args.profiles.open('w') if args.profiles else nullcontext()) as dst:
        for row in observations(args.proposals,args.terrain,stats):
            if dst:print(json.dumps(row,separators=(',',':')),file=dst)
            score=check(row,stats)
            if score:keep.append([row[:-1],score])
    args.dest.write_text(json.dumps(keep))
    print(stats, len(set(row[1] for row,s in keep)), 'buildings')


if __name__=='__main__':main()
