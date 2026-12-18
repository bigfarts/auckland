"""Partition the vector sources by 1.2 km sheet for out-of-core processing."""
import sys, re, time
from collections import defaultdict,Counter
from common import *

def split(root,kind):
    parts=defaultdict(bytearray)
    def push(key,d):
        buf=parts[key]
        if buf:buf.extend(b',')
        buf.extend(pack(d))
    def line(feature,path,entry,tags,margin):
        # Keep full ways at block borders. Very long highways, coastlines
        # and forests are cut before replication across neighbouring cells.
        xs,ys=zip(*path)
        bounds=min(xs),min(ys),max(xs),max(ys)
        simple=len(path)<100 or max(bounds[2]-bounds[0],bounds[3]-bounds[1])<1100
        geo=None
        for key in hashes(bounds,margin):
            x,y=origin(*key)
            if simple:
                push(key,[feature,entry,localize(path,x,y),tags])
            else:
                pad=margin+1
                if geo is None:
                    closed=path[0]==path[-1] and ('highway' not in tags or tags.get('area')=='yes')
                    geo=shp.Polygon(path) if closed and len(path)>3 else shp.LineString(path)
                clip=shp.clip_by_rect(geo,x-pad,y-SPAN-pad,x+SPAN+pad,y+pad)
                for bit in shp.get_parts(clip):
                    if bit.is_empty:continue
                    if bit.geom_type=='Polygon':p=list(bit.exterior.coords)
                    elif bit.geom_type=='LineString':p=list(bit.coords)
                    else:continue
                    if len(p)>1:push(key,[feature,entry,localize(p,x,y),tags])
    if kind=='building':
        for t,g in features(root,'outlines'):
            rings=g.get('rings')
            if not rings:continue
            poly=max(rings,key=len)
            x,y=zip(*poly)
            key=cell((min(x)+max(x))*.5,(min(y)+max(y))*.5)
            x,y=origin(*key)
            push(key,[t['building_id'],[localize(p,x,y) for p in rings if len(p)>3],
                       street(t['suburb_locality']),t.get('name') or ''])
    elif kind=='address':
        known=set()
        for t,g in features(root,'addresses'):
            number=t.get('address_number')
            if not number or not t['full_road_name']:continue
            x,y=g['x'],g['y']
            key=cell(x,y)
            i,j=origin(*key)
            name=street(t['full_road_name'])
            suburb=street(t['suburb_locality'])
            num=str(number)+(t.get('address_number_suffix') or '')
            k=(num,name,suburb,round(x),round(y))
            if k in known:continue
            known.add(k)
            push(key,[round(x-i,1),round(j-y,1),num,name,suburb])
    elif kind=='sign':
        for mode in ['signs','signals']:
            for t,g in features(root,mode):
                x,y=g['x'],g['y']
                key=cell(x,y)
                i,j=origin(*key)
                name=street(t.get('legend_note') or '')
                if re.search(r'Duplicate|Do Not Use',name,re.I):continue
                glyph=t.get('sign_type') if mode=='signs' else 'signal'
                if not glyph:continue
                push(key,[round(x-i,2),round(j-y,2),glyph,name[:80],t.get('sign_class') or t.get('intersection_type') or '',
                          t.get('side') or '',t.get('road_name') or ''])
    elif kind=='road':
        for t,g in features(root,'centrelines'):
            for p in g.get('paths',[]):
                if len(p)>1:line(1,p,t['carr_way_no'],{'name':t['road_name']},90)
        for t,g in features(root,'bridges'):
            for p in g.get('rings',[]):
                if len(p)>3:line(2,p,t['bridge_id'],{'name':t['bridge_name'],'type':t['bridge_type']},45)
    elif kind=='node':
        for fid,x,y,t in lines(root/'nodes.gz'):
            key=cell(x,y)
            i,j=origin(*key)
            push(key,[fid,round(x-i,2),round(j-y,2),t])
    elif kind=='way':
        for fid,path,t in lines(root/'ways.gz'):
            line(0,path,fid,t,80 if 'highway' in t else 20)
    else:raise ValueError(kind)
    size=0
    target=root/'sheets'/kind
    for key,d in parts.items():
        data=gzip.compress(b'['+d+b']',compresslevel=2)
        store(data,target/(tag(key)+'.gz'))
        size+=len(data)
    print(kind,len(parts),'sheets',round(size/1024**2,2),'MB')
def sheet(root,key,kind):
    return unpack(root,key,'sheets/'+kind) or []

if __name__=='__main__':
    root=Path(sys.argv[1])
    print('region',len(all_cells(root)),'tiles')
    for kind in sys.argv[2:] or ['address','building','sign','road','node','way']:
        t=time.monotonic()
        split(root,kind)
        print('elapsed %.1f s'%(time.monotonic()-t))

