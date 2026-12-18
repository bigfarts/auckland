"""Collect harbour features from the cached NZTM survey and OSM extract.
The 30 cm COG level is used only to measure the locations and scale of
moorings, hulls, shore structures and vegetation. It is not a billboard.
"""
from common import *
from sample import catalog,extents
from source import raster,RGB
import sys,time,os
from collections import Counter

def extract(root):
    ways=[];pts=[]
    structures={'pier','breakwater','quay','groyne','dolphin','crane','mooring','jetty','gantry',
        'slipway','dock','floating_dock','lighthouse','seawall','tower','beacon','wharf','mast'}
    for i,p,t in lines(root/'ways.gz'):
        if (t.get('man_made') in structures or t.get('leisure')=='marina' or t.get('seamark:type') or
            t.get('waterway') in ('dock','boatyard') or t.get('natural')=='coastline' or t.get('harbour')):
            ways.append([i,p,t])
    for i,x,y,t in lines(root/'nodes.gz'):
        if t.get('man_made') in ('crane','mooring','dolphin','lighthouse','beacon') or t.get('seamark:type'):
            pts.append([i,x,y,t])
    (root/'marine.json').write_text(json.dumps({'ways':ways,'points':pts},separators=(',',':')))

def survey(root):
    if not (root/'marine.json').exists():extract(root)
    data=json.loads((root/'marine.json').read_bytes())
    ways=[(i,[(round(x-E,2),round(N-y,2)) for x,y in p],t) for i,p,t in data['ways']]
    pts=[(i,round(x-E,2),round(N-y,2),t) for i,x,y,t in data['points']]
    return ways,pts

def areas(root):
    ways,pts=survey(root)
    zones=[shp.box(-775,-2520,1470,-1240),shp.box(2710,-1950,3520,-1040),shp.box(-408,-3730,155,-3170)]
    for fid,pts,t in ways:
        if t.get('leisure')=='marina' and len(pts)>3:
            zones.append(shp.buffer(shp.make_valid(shp.Polygon(pts)),38))
    return shp.union_all(zones)

def shots(root,area):
    tiles=catalog(root)
    parts={v[1]:v for items in tiles.values() for v in items if v[0]=='urban'}
    for k,(_,_,x,z,w,h) in parts.items():
        if shp.intersects(shp.box(x,z,x+w,z+h),area):yield k

def run(root):
    os.nice(11)
    dest=root/'harbour'
    dest.mkdir(exist_ok=True)
    tiles=list(shots(root,areas(root)))
    tiles.sort(key=lambda k:math.hypot(extents(k)[0]+190,extents(k)[1]+2360))
    total=0;start=time.monotonic()
    for j,k in enumerate(tiles):
        file=dest/(k+'.npz')
        if file.exists():continue
        x,z,w,h=extents(k)
        rgb,n,bounds,_=raster(RGB.format('0.075')+'/'+k+'.tiff',4,260000)
        assert bounds==(E+x,N-z-h,E+x+w,N-z)
        assert rgb.shape[1:]==(2400,1600)
        tmp=file.with_suffix('.part')
        with tmp.open('wb') as stream:np.savez_compressed(stream,rgb=rgb[:3])
        tmp.replace(file)
        total+=n
        if not j%4 or j+1==len(tiles):print(k,j+1,len(tiles),round(total/2**20),'MB',round(time.monotonic()-start),'s')

if __name__=='__main__':run(Path(sys.argv[1]))

