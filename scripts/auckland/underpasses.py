"""Recover missed bridge roofs at culverts using both survey returns.
Only alter a hollow if both outer banks and the surface return over it
agree. A mapped tunnel alone is insufficient evidence for a correction.
"""
from roadbed import widths
from pack import *
from collections import defaultdict

def paths(root):
    cache=root/'subsurface.json'
    if cache.exists():return json.loads(cache.read_text())
    full=widths(root)
    routes=[]
    for id,p,t in lines(root/'ways.gz'):
        if id not in full or not full[id][1]&4:continue
        coords=(np.array(p)-[E,N])*[1,-1]
        if len(p)>1:routes.append([id,full[id][0],coords.round(2).tolist()])
    store(pack(routes),cache)
    return routes

def cells(routes):
    by=defaultdict(list)
    for id,w,q in routes:
        line=shp.LineString(q)
        if line.length<5:continue
        radius=min(13.89,w*.005+7.824)
        n0,n1,n2,n3=line.bounds
        for i in range(math.floor((n0-radius)/1200),math.floor((n2+radius)/1200)+1):
            for j in range(math.floor((n1-radius)/1200),math.floor((n3+radius)/1200)+1):
                by[i,j].append((id,radius,line))
    return by

def samples(key,id,radius,line,h):
    origin=np.array(key)*1200
    x0,y0,x1,y1=line.bounds
    x0,y0=np.maximum(0,np.floor(([x0,y0]-origin-radius)/4).astype(int))
    x1,y1=np.minimum(300,np.ceil(([x1,y1]-origin+radius)/4).astype(int))
    if x1<x0 or y1<y0:return
    x,z=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
    p=np.column_stack((x.ravel(),z.ravel()))
    xy=p*4+origin
    d=shp.line_locate_point(line,shp.points(xy))
    keep=shp.distance(line,shp.points(xy))<radius
    d=d[keep];p=p[keep];xy=xy[keep]
    if not len(xy):return
    q=shp.get_coordinates(shp.line_interpolate_point(line,d))
    axis=shp.get_coordinates(shp.line_interpolate_point(line,np.minimum(d+2,line.length)))-shp.get_coordinates(shp.line_interpolate_point(line,np.maximum(0,d-2)))
    axis/=np.maximum(.001,np.linalg.norm(axis,axis=1))[:,None]
    v=axis[:,::-1]*[1,-1]
    across=np.sum((xy-q)*v,axis=1)
    out=radius+6.213
    def bank(t):
        pp=np.rint((q-origin+v*t)*.25).astype(int).clip(0,300)
        return h[pp[:,1],pp[:,0]]/32
    a,b=bank(-out),bank(out)
    low=h[p[:,1],p[:,0]]/32
    expect=a+(b-a)*(.5+.5*across/out)
    keep=(np.minimum(a,b)>low+1.52)&(np.abs(a-b)<3.36)&(low>.37)
    if not keep.any():return
    return id,p[keep],low[keep],expect[keep]

def detect(root,diagnostics=False):
    cache=root/'tunnel-caps.json'
    if cache.exists() and not diagnostics:return json.loads(cache.read_text())
    edits=[]
    groups=cells(paths(root))
    for key,rows in groups.items():
        path=DEST/'sheets'/(tag(key)+'.js')
        if not path.exists():continue
        h=decode(path,False)[0]
        source=None
        for id,radius,line in rows:
            data=samples(key,id,radius,line,h)
            if not data:continue
            _,p,low,y=data
            if source is None:source=gather(root,key,40,False)
            base,delta,_=source
            hits=[]
            x,z=(p*4+40).T
            for a in [-2,-1,0,1]:
                for b in [-2,-1,0,1]:
                    hits.append(base[(z+a)//2,(x+b)//2]+delta[z+a,x+b])
            hit=np.median(hits,axis=0)
            ok=(np.abs(hit-y)<1.17)&(hit-low>1.1)
            if not ok.any():continue
            grade=.59*y+.41*hit
            if diagnostics:print('Matched',id,key,len(p),np.count_nonzero(ok),'centres',p[ok][0]*4+np.array(key)*1200,'dY',round((hit-low)[ok].max(),2))
            for (i,j),v in zip(p[ok],grade[ok]):
                edits.append([key[0]*1200+int(i)*4,key[1]*1200+int(j)*4,round(float(v),3)])
    store(pack(edits),cache)
    return edits
if __name__=='__main__':print(len(detect(Path(sys.argv[1]),True)),'controls')

