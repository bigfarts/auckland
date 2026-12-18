"""Build the view beyond the detailed street in two levels.

Four-by-four sheet groups are independently seekable in Auckland-data.
Store complete edges and validate the source survey on both sides of each
shared boundary. The outer horizon travels as one low frequency relief.
"""
from pack import *
from collections import defaultdict,Counter
from shapely.geometry import Polygon
from math import atan2

def reduced(m):
    fid,p,eave,wall,top,tint,k,floors,roof=m[:9]
    if k in (9,11) or len(p)<6:return
    pts=np.array(p,'f4').reshape(-1,2)*.1
    if cv2.contourArea(pts)<24 and top<82:return
    ((x,z),(w,d),angle)=cv2.minAreaRect(pts)
    if w<2 or d<2:return
    return [round(x*2),round(z*2),round(w*2),round(d*2),round(angle*2),eave,wall,top,tint or 0,k,roof]

def delta(a):
    x=a.astype('<i2')
    x[1:]-=x[:-1]
    x[:,1:]-=x[:,:-1]
    return x
def crop_tint(rgb):
    r=(rgb>>11)*8
    g=((rgb>>5)&63)*4
    b=(rgb&31)*8
    im=cv2.resize(np.stack([r,g,b],axis=-1).astype('u1'),(100,100),interpolation=cv2.INTER_AREA).astype('u2')
    R,G,B=im.transpose(2,0,1)
    return (R>>3)*2048+(G>>2)*32+(B>>3)
def main(root):
    folder=DEST/'landform'
    folder.mkdir(exist_ok=True,parents=True)
    manifest=json.loads(read_data(DEST/'guide.js'))['cells']
    keys=sorted(set(map(tuple,manifest)))
    assert len(keys)==len(manifest)
    groups=defaultdict(list)
    for i,j in keys:groups[i//4,j//4].append((i,j))
    for key in keys:
        if not (DEST/'sheets'/(tag(key)+'.js')).exists():raise FileNotFoundError(key)
    edges={}
    total=np.zeros(10,'i8')
    tiny=[];counts=Counter()
    fail=[];forest=[];tower=[]
    for num,(group,items) in enumerate(sorted(groups.items(),key=lambda r:r[0][0]**2+r[0][1]**2)):
        tiles=[]
        for i,j in items:
            status=np.array(json.loads((root/'status'/(tag((i,j))+'.json')).read_bytes()))
            total+=status
            h,trees,tint,plants,d=decode(DEST/'sheets'/(tag((i,j))+'.js'))
            values=[len(plants),len(d['b']),len(d['r']),len(d['d']),len(d['s'])]
            assert list(status[1:6])==values
            for axis,x,z,line in [(0,i,j,h[0]),(0,i,j+1,h[-1]),(1,i,j,h[:,0]),(1,i+1,j,h[:,-1])]:
                code=(axis,x,z)
                if code in edges:
                    before=edges.pop(code)
                    k=np.abs(before.astype('i4')-line).max()
                    if k>0:fail.append([code,int(k)])
                    counts['shared']+=1
                else:edges[code]=line.copy()
            counts['land']+=int(np.sum(h[:-1,:-1]>0))
            counts['villas']+=sum(m[6] in [1,2] for m in d['b'])
            c=0
            houses=[]
            for m in d['b']:
                if m[0]==3972670:continue
                a=reduced(m)
                if a:
                    houses.append(a)
                    if a[6]>220:
                        tower.append([i,j]+a)
            counts['simple']+=len(houses)
            data=pack(houses)
            gh=delta(h[::3,::3])
            canopy=np.rint(cv2.resize(trees,(100,100),interpolation=cv2.INTER_AREA)).clip(0,255).astype('u1')
            col=crop_tint(tint).astype('<u2')
            record=struct.pack('<hhI',i,j,len(data))+gh.tobytes()+canopy.tobytes()+col.tobytes()+data
            tiles.append(record)
            # 120 m grid. Pack 10 x 10 land colour and 11 x 11 true heights.
            rough=delta(h[::30,::30])
            avg=col.reshape((10,10,10,10))
            r=(avg>>11).mean(axis=(1,3)).round().astype('u2')
            g=((avg>>5)&63).mean(axis=(1,3)).round().astype('u2')
            b=(avg&31).mean(axis=(1,3)).round().astype('u2')
            bald=(r*2048+g*32+b).astype('<u2')
            tiny.append(struct.pack('<hh',i,j)+rough.tobytes()+bald.tobytes())
        buf=struct.pack('<I',len(tiles))+b''.join(tiles)
        compressed=gzip.compress(buf,compresslevel=5,mtime=0)
        counts['local']+=len(compressed)
        save_data(folder,tag(group),compressed)
        if num%25==0:print(num,len(groups),dict(counts),flush=True)
    title=pack(tower)
    buf=struct.pack('<II',len(keys),len(title))+b''.join(tiny)+title
    save_data(DEST,'distant',gzip.compress(buf,compresslevel=8,mtime=0))
    print('sheets',len(keys),'groups',len(groups),'high rises',len(tower))
    print('fields',total.tolist(),'counts',dict(counts),'irregular seams',len(fail),sorted(fail,key=lambda a:-a[1])[:8])
    store(pack(dict(total=total.tolist(),counts=dict(counts),edges=fail)),root/'coverage.json')
if __name__=='__main__':main(Path(sys.argv[1]))
