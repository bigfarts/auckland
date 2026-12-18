"""Fit local road and trail grades to bare earth without changing source tiles.

Build the geometry library with
  clang++ -std=c++17 -O3 -shared -fPIC -o formation.so formation.cpp
then run formation.py <survey workspace> <path to formation.so>.
"""
import ctypes as c
from roadbed import widths
from pack import *
from collections import Counter
from underpasses import detect

def prepare(root,lib):
    keys=[tuple(map(int,path.stem.split('_'))) for path in (DEST/'sheets').glob('*.js')]
    keys.sort(key=lambda t:t[0]**2+t[1]**2)
    for i,j in keys:
        base=decode(DEST/'sheets'/(tag((i,j))+'.js'),False)[0]
        lib.terrain(i,j,c.c_void_p(base.ctypes.data))
    print('DEM grids',len(keys),flush=True)
    ceilings=detect(root)
    # Single high returns at a bridge rail or tree are not the road.
    # Keep a cap only where there is a connected, coherent roof surface.
    caps={(x,z):y for x,z,y in ceilings}
    for (x,z),y in caps.items():
        coherent=sum(abs(caps.get((x+a,z+b),1e6)-y)<1.097
                     for a in range(-8,9,4) for b in range(-8,9,4) if a*a+b*b<=80)
        if coherent>=5:lib.cap(int(x),int(z),c.c_double(y))
    # Maioro Street. The shallow service tunnel cuts through both
    # carriageways and the cycle path. A 1 m scan shows a single roof
    # from chainage 4–44 m. Complete the laterally interrupted returns
    # at each portal using the measured plane of the dry approaches.
    for x in range(-2444,-2376,4):
        for z in range(5108,5168,4):
            a,b=x+2433.35,z-5122.45
            s=.828*a+.56*b
            t=.56*a-.828*b
            if -.412<=s<=47.5 and -12.61<t<12.84:
                lib.cap(x,z,c.c_double(54.963-.013*s-.0587*t))
    for _,k,_,_,f,_,_,p in json.loads(read_data(DEST/'bridges.js')):
        if f&2:continue
        a=np.reshape(p,(-1,3))
        length=np.linalg.norm(np.diff(a[:,:2],axis=0),axis=1).sum()*.05
        lib.linkLevel(*map(c.c_double,[p[0]*.05,p[1]*.05,p[2]*.01,length]))
    full=widths(root)
    seen=Counter()
    for uid,pts,t in lines(root/'ways.gz'):
        if 'highway' not in t or uid not in full or len(pts)<2:continue
        width,flags=full[uid]
        if flags&6 or width<=0 or width>3900:continue
        info=route(t,pts,True)
        if not info:continue
        k=info[0]
        if k in {1,14,17,18,19,20,21} or k==9 and flags&8:continue
        p=np.ascontiguousarray(pts,'f8')
        if p.shape!=(len(pts),2):raise ValueError(uid)
        lib.way(k,width,flags,len(p),c.c_void_p(p.ctypes.data))
        seen[k]+=1
    print('Centre lines',sum(seen.values()),dict(seen),flush=True)
    print('Profile stations with collars',lib.prepare(),flush=True)
    return keys

def encode(row):
    # The mask and each byte plane compress separately, and can be read
    # straight off the wire even where the count has odd parity.
    active=row!=0
    mask=np.packbits(active,bitorder='little')
    d=row[active].view('u1').reshape(-1,2).T
    return mask.tobytes()+d.tobytes()

def main(root,lib,folder,selected):
    begin=time.monotonic()
    keys=prepare(root,lib)
    started=time.monotonic()
    if selected:keys=[tuple(map(int,p.split('_'))) for p in selected]
    total=covered=size=0
    print('Profiles fitted after',round(started-begin,1),'seconds',flush=True)
    first={}
    for k,(i,j) in enumerate(keys):
        data=np.zeros((601,601),'<i2')
        n=lib.raster(i,j,c.c_void_p(data.ctypes.data))
        if n:
            raw=encode(data)
            covered+=1
        else:raw=b''
        # Each edge must contain bit-identical height offsets.
        for edge,offset in [((i*2,j*2+1),data[:,0]),((i*2+2,j*2+1),data[:,-1]),
                            ((i*2+1,j*2),data[0]),((i*2+1,j*2+2),data[-1])]:
            if edge not in first:first[edge]=offset.copy()
            else:
                diff=np.abs(first.pop(edge)-offset)
                assert not diff.any(),(i,j,edge,diff.max(),np.count_nonzero(diff))
        packed=gzip.compress(raw,compresslevel=4,mtime=0)
        save_data(folder,tag((i,j)),packed)
        total+=n
        size+=len(packed)
        if k<4 or k%250==0 or selected:
            print('Tile',k,(i,j),n,'changed. Extrema',data.min()/128,data.max()/128,'MiB',round(size/2**20,1),'time',round(time.monotonic()-started,1),flush=True)
    print('Sheets',len(keys),'active',covered,'heights',total,'compressed',size,'time',round(time.monotonic()-begin,1))

if __name__=='__main__':main(Path(sys.argv[1]),c.CDLL(sys.argv[2]),Path(sys.argv[3]),sys.argv[4:])
