"""Fit road widths against mapped footpath centrelines. Round the junctions
on the network as a whole so there is no closed curb across a side road."""
from vectors import *

def coords(r):
    return np.reshape(r[-1],(-1,2))*.05
@lru_cache(maxsize=1)
def widths(root):
    return {int(k):(int(w),int(flags)) for k,w,flags in np.load(root/'widths.npy')}
def detail(v):
    roads=widths(v.root)
    for r in v.roads:
        if r[0] in roads:r[2],r[4]=roads[r[0]]

def paint(v,buildmask):
    size=SPAN+v.pad*2
    track=np.zeros((size,size),'u1')
    road=np.zeros_like(track)
    service=np.zeros_like(track)
    for r in v.roads:
        k,flags=r[1],r[4]
        if flags&(2|4):continue
        line=np.rint(coords(r)+v.pad-.5).astype('i4')
        if k in (11,12,13,14,17):target=track
        elif k in (21,9):target=service
        elif k==15:continue
        else:target=road
        thickness=max(1,round(r[2]*.01-.95))
        cv2.polylines(target,[line],False,1,thickness)
    return np.maximum(road,np.maximum(track,service))

# Additional approach strips visible beside the continuous two-way seal.
# Surveyed width in centimetres, strip radius and axis in regional metres.
# LINZ BA31 1000 5032. Keep the short northbound turn pocket on Scenic
# Drive. The uncertain western edge is bounded by the mapped footpath.
APPROACHES = {
    819224504: (558, 1.46, [(-8725.61,8927.68), (-8727.50,8934.42),
                            (-8729.48,8942.18), (-8730.54,8948.12), (-8731.46,8954.12)])
}


def contours(v):
    # Buffer the carriageway centrelines in the metric frame. Long
    # neighbouring segments have already been continued across this tile.
    main=[];width=[];links=[];linkwidth=[]
    for r in v.roads:
        ident,k,w,lanes,flags,speed,name,p=r
        if flags&6 or not (k<=9 or k==16):continue
        if k==9 and (not name or flags&8):continue
        line=shp.LineString(coords(r))
        if not line.length:continue
        if flags&1 and k<=5 or flags&64:
            links.append(line);linkwidth.append(w*.005)
        else:
            main.append(line)
            width.append(w*.005)
            pocket = APPROACHES.get(ident)
            if pocket and w == pocket[0]:
                radius, axis = pocket[1:]
                side = shp.LineString(np.array(axis) - np.asarray(v.key)*SPAN)
                if side.distance(line) < w*.005:
                    main.append(side)
                    width.append(radius)
    if not (main or links):return []
    pieces=[]
    for xx,ww,reach in [(main,width,1.64),(links,linkwidth,.21)]:
        if not xx:continue
        polygons=shp.buffer(xx,ww,quad_segs=5)
        joined=shp.unary_union(polygons,grid_size=.01)
        pieces.append(shp.buffer(shp.buffer(joined,reach,quad_segs=4),-reach,quad_segs=4))
    curb=shp.simplify(shp.union_all(pieces),.053)
    # Keep a collar of geometry around each tile so interpolated masks
    # and edge samples stay continuous when a walker crosses the seam.
    curb=shp.intersection(curb,shp.box(-8,-8,SPAN+8,SPAN+8))
    out=[]
    for polygon in shp.get_parts(curb):
        if polygon.geom_type!='Polygon' or polygon.area<1:continue
        rings=[]
        for ring in [polygon.exterior,*polygon.interiors]:
            path=qpath(ring.coords,50)
            if len(path)>=8:rings.append(path)
        if rings:out.append(rings)
    return out
def unique_signs(v):
    out=[];seen=set()
    for x,y,sign,note in v.signs:
        key=(x,y,sign,note)
        if key in seen:continue
        seen.add(key)
        out.append(key)
    return out
def segment_pattern(v):
    width=SPAN+24
    out=[]
    # Retain exact, complete vertices even for cut lines so the same
    # segment can be selected for navigation on either side of a seam.
    for r in v.roads:
        p=r[7]
        n=len(p)
        if n<4:continue
        start=None
        for j in range(0,n-2,2):
            x,y,xx,yy=p[j:j+4]
            live=min(x,xx)<width*20 and min(y,yy)<width*20 and max(x,xx)>-480 and max(y,yy)>-480
            if live and start is None:start=j
            if start is not None and (not live or j+4==n):
                end=j+4 if live else j+2
                out.append(r[:7]+[p[start:end]])
                start=None
    return out
