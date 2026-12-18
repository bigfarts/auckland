"""Consistent road dimensions and address access coordinates across sheets."""
from vectors import *
from sidepaths import reconcile
from scipy.spatial import cKDTree
from collections import defaultdict
import unicodedata
import time
import sys

def dense_cells(root):
    # A way on a boundary gets the same width from both directions.
    a=np.zeros((1800,1800),np.uint16)
    for t,p in features(root,'addresses'):
        i=int((p['x']-E)//100)+824
        j=int((N-p['y'])//100)+1152
        if 0<=i<a.shape[1] and 0<=j<a.shape[0]:a[j,i]+=1
    return cv2.boxFilter(a,-1,(7,7),normalize=False)

def make_network(root, archive=None):
    a=dense_cells(root)
    tags={};footways=[];segments=[];roadinfo=[]
    stats=Counter()
    t0=time.monotonic()
    for ident,p,t in lines(root/'ways.gz'):
        if 'highway' not in t or t.get('area')=='yes':continue
        l=len(p)
        px,py=p[l//2]
        if l==2:px=(px+p[0][0])*.5;py=(py+p[0][1])*.5
        x=px-E;y=N-py
        i=int(x//100)+824
        j=int(y//100)+1152
        dense=0<=i<a.shape[1] and 0<=j<a.shape[0] and (a[j,i]>=52 or a[j,i]>=21 and t.get('maxspeed') in ('40','30','50'))
        if t.get('sidewalk') in ('separate','yes','both','left','right') or t.get('foot')=='use_sidepath':dense=True
        r=route(t,p,dense)
        if r is None:continue
        kind,width,lanes,flags,speed,name=r
        stats[kind]+=1
        tags[ident]=[width,flags]
        path=[(e-E,N-n) for e,n in p]
        if kind==12 and flags&32:
            for j in range(1,l):
                x0,y0=path[j-1];x1,y1=path[j]
                count=int(math.hypot(x1-x0,y1-y0)/2.3)+1
                for h in range(count):
                    f=(h+.5)/count
                    footways.append((x0+(x1-x0)*f,y0+(y1-y0)*f))
        if not 2<=kind<=9 or flags&(1|2|4|16|64|65536):continue
        if (flags>>8)&3 or kind==9 and not name:continue
        start=len(segments)
        for j in range(1,l):
            x0,y0=path[j-1];x1,y1=path[j]
            count=int(math.hypot(x1-x0,y1-y0)/5)+1
            for h in range(count):
                f=(h+.5)/count
                segments.append((x0+(x1-x0)*f,y0+(y1-y0)*f))
        roadinfo.append((ident,start,len(segments),lanes,kind))
    print('network',len(tags),len(footways),len(segments),'in',round(time.monotonic()-t0,1))
    tree=cKDTree(footways)
    d=tree.query(segments,distance_upper_bound=18)[0]
    for fid,i,j,lanes,k in roadinfo:
        w=tags[fid][0]
        s=d[i:j]
        s=s[(s>lanes*1.195+1.11)&(s<w*.005+4.25)]
        if len(s)<2:continue
        d0=np.median(s)
        proposed=d0-(1.44 if k<=5 else 1.52)
        est=w*.005
        lower=max(lanes*1.246+.17,est*.72)
        if k==9:lower=1.56
        proposed=min(est+1.63,max(lower,proposed))
        tags[fid][0]=round((est*.16+proposed*.84)*200)
    reconcile(root,tags)
    # The fitted archive is checked against all way IDs, flags and original
    # widths before applying the measured kerb-to-kerb cross sections.
    if archive is not None:
        from roadwidth import apply as apply_widths
        print('measured road widths',apply_widths(tags,archive))
    data=np.array([[k,*v] for k,v in tags.items()],np.uint32)
    np.save(root/'widths.npy',data)
    print('road types',stats)

if __name__=='__main__':
    import argparse
    cli = argparse.ArgumentParser()
    cli.add_argument('root', type=Path)
    cli.add_argument('--widths', type=Path, help='Use a fitted roadwidth.py archive')
    args = cli.parse_args()
    make_network(args.root, args.widths)
