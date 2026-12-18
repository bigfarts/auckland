"""Swing moorings around the Waitematā, islands and Auckland coastline.

Auckland Transport publishes individual mooring positions and permitted
lengths (CC BY 4.0). A licence doesn't mean a boat was actually there.
Match measured bright hulls to these sites on the LINZ urban COGs. The
small boat count deliberately omits ambiguous and unsurveyed positions.

Run after pack.py. Use --fetch to cache the public data for this script.
"""
import argparse, math, json, os
from pathlib import Path
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import cv2
import shapely as shp
from common import E,N,SPAN
from sample import catalog,extents
from pack import DEST,read_data
from source import RGB,get,raster,save
from berths import fit,step

SOURCE='https://services2.arcgis.com/JkPEgZJGxhSjYOo0/arcgis/rest/services/MooringLocations/FeatureServer/0/query'
PAD=38.4
side=round(2*PAD/step)
assert step==.3 and side==256

def sites(root,fetch):
    path=root/'mooring-sites.json'
    if fetch and not path.exists():
        save(path,get(SOURCE,params=dict(where='1=1',outFields='M_LENGTH',
            returnGeometry='true',outSR=2193,geometryPrecision=2,f='json')))
    data=json.loads(path.read_bytes())
    assert not data.get('exceededTransferLimit')
    assert data['spatialReference']['wkid']==2193
    pages={tuple(k) for k in json.loads(read_data(DEST/'guide.js'))['cells']}
    points=[]
    for e in data['features']:
        if not e.get('geometry'):continue
        x=round(e['geometry']['x']-E,2)
        z=round(N-e['geometry']['y'],2)
        if (math.floor(x/SPAN),math.floor(z/SPAN)) not in pages:continue
        points.append((x,z,e['attributes']['M_LENGTH'] or 0))
    return sorted(points)

def samples(root,places):
    # Each mooring has a 76.8 m measurement window. Store the overlapping
    # blocks exactly as supplied, with enough apron for a complete hull
    # even when a mooring is right on an orthophoto sheet boundary.
    parts={k:(x,z) for r in catalog(root).values() for kind,k,x,z,w,h in r if kind=='urban'}
    geo=shp.points(np.array(places)[:,:2])
    tree=shp.STRtree(geo)
    out={}
    for key,(x,z) in parts.items():
        region=shp.box(x-PAD,z-PAD,x+480+PAD,z+720+PAD)
        ids=tree.query(region)
        if not len(ids):continue
        win={}
        for i in ids:
            u,v,_=places[i]
            a=round((u-x-PAD)/step);b=round((v-z-PAD)/step)
            l=max(0,a);t=max(0,b)
            r=min(1600,a+side);d=min(2400,b+side)
            if l<r and t<d:win[int(i)]=(l-a,t-b,l,t,r,d)
        if win:out[key]=win
    return out

def fields(root,win):
    cache=root/'mooring-samples'
    cache.mkdir(exist_ok=True)
    keys=sorted(win,key=lambda k:math.hypot(extents(k)[0],extents(k)[1]+3550))
    def request(key):
        path=cache/(key+'.npz')
        if path.exists():return 0
        other=root/'harbour'/(key+'.npz')
        if other.exists():
            with np.load(other) as ref:rgb=ref['rgb']
            size=0
        else:
            x,z,w,h=extents(key)
            rgb,size,bounds,_=raster(RGB.format('0.075')+'/'+key+'.tiff',4,465000)
            assert bounds==(E+x,N-z-h,E+x+w,N-z)
        assert rgb.shape[1:]==(2400,1600)
        tmp=path.with_suffix('.part')
        blocks={str(i):rgb[:3,t:b,l:r] for i,(_,_,l,t,r,b) in win[key].items()}
        with tmp.open('wb') as file:np.savez_compressed(file,**blocks)
        tmp.replace(path)
        return size
    total=0
    with ThreadPoolExecutor(max_workers=3) as pool:
        for j,n in enumerate(pool.map(request,keys)):
            total+=n
            if (j+1)%20==0 or j in [0,3,9,len(keys)-1]:
                print('Survey windows',j+1,'/',len(keys),round(total/2**20,2),'MiB')

def windows(root,win):
    group=defaultdict(list)
    for key,d in win.items():
        for i,crop in d.items():group[i].append((key,crop))
    prev={}
    for i in sorted(group):
        rgb=np.zeros((3,side,side),'u1')
        for key,(dx,dz,l,t,r,b) in group[i]:
            file=root/'mooring-samples'/(key+'.npz')
            if not file.exists():continue
            if key not in prev:
                if len(prev)>=6:prev.pop(next(iter(prev))).close()
                prev[key]=np.load(file)
            rgb[:,dz:dz+b-t,dx:dx+r-l]=prev[key][str(i)]
        if rgb.any():yield i,rgb
    for f in prev.values():f.close()


def identify(site,rgb):
    sx,sz,limit=site
    u,v=sx-PAD,sz-PAD
    lum=cv2.cvtColor(rgb.transpose(1,2,0),cv2.COLOR_RGB2GRAY)
    r,g,b=rgb.astype('i2')
    water=(lum>12)&(lum<139)&(r+4<g)&(g<b+37)&(b<g+52)
    if water.mean()<.168:return
    valid=shp.box(u+3,v+3,u+2*PAD-3,v+2*PAD-3)
    for limitLum,size in [(183,3),(142,3),(118,5)]:
        peaks=(lum>limitLum).astype('u1')
        marks=cv2.morphologyEx(peaks,cv2.MORPH_CLOSE,np.ones((3,3),'u1'))
        marks=cv2.morphologyEx(marks,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(size,size)))
        count,idx,rows,_=cv2.connectedComponentsWithStats(marks,8)
        for j in range(1,count):
            part=fit(u,v,rows,idx,j,lum,water,valid,None,True)
            if not part:continue
            x,z,l,w,a,area,dark,score=part
            if 1390<x<1600 and -1640<z<-1490:continue
            if l<4.97 or l>(limit*1.24+1.23 if limit>=5 else 23):continue
            if not (1.802<l/w<5.19) or score<2.37 or area<.36:continue
            # A swinging boat may be upstream or downstream of its
            # mooring. The same measured hull is seen by neighbouring
            # windows. Prefer the closest compatible station, taking
            # length and the line to the bow into account.
            dx=sx-x;dz=sz-z
            distance=math.hypot(dx,dz)
            if distance>min(33,11.8+1.38*l):continue
            bearing=abs(dx*math.sin(a)-dz*math.cos(a))
            error=abs(l-.915*limit)/limit if limit>5 else .109
            weight=score+.018*l+.141*area-.038*distance-.042*bearing-1.58*error
            yield weight,part

def run(root,fetch=False,preview=False):
    places=sites(root,fetch)
    win=samples(root,places)
    print('Sites',len(places),'Sheets',len(win))
    if fetch:fields(root,win)
    matches=[]
    total=0
    for i,rgb in windows(root,win):
        total+=1
        if preview and not (-255<places[i][0]<1600 and -4560<places[i][1]<-3150):continue
        for w,p in identify(places[i],rgb):matches.append((w,i,p))
    used=set();picked=[];grid=defaultdict(list)
    for w,i,p in sorted(matches,reverse=True):
        if i in used or w<.82:continue
        x,z,l,b,a,area,dark,score=p
        j,k=math.floor(x/25),math.floor(z/25)
        if any(math.hypot(x-X,z-Z)<max(5,.726*(b+B),.373*(l+L))
               for c in range(j-1,j+2) for d in range(k-1,k+2) for X,Z,L,B in grid[c,d]):continue
        grid[j,k].append((x,z,l,b))
        used.add(i)
        picked.append(['Swing moorings']+p)
    local=[p for p in picked if -255<p[1]<1070 and -4480<p[2]<-3070]
    print('Covered sites',total,'raw hits',len(matches),'measured hulls',len(picked),'Northcote area',len(local))
    print('Length histogram, 2 m bins',sorted(Counter(int(p[3]/2)*2 for p in picked).items()))
    if preview:
        print('Sample',local[:4])
    else:
        save(root/'swing-vectors.json',json.dumps(picked).encode())

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('root',type=Path)
    p.add_argument('--fetch',action='store_true')
    p.add_argument('--preview',action='store_true')
    opts=p.parse_args()
    try:os.nice(12)
    except (PermissionError,AttributeError):pass
    run(opts.root,opts.fetch,opts.preview)
