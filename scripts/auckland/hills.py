"""Extract the 24 m lattice for the distant ridges from the local 12 m pages.

Every post is a measured elevation. Keep the metre datum, stored colour
and canopy samples identical on the two meshes in the shared annulus.
"""
import struct
import gzip
import json
import numpy as np
from pack import DEST,read_data,save_data
from distant import delta


def build(base=DEST):
    dest=base/'hills'
    dest.mkdir(exist_ok=True)
    expected=set(map(tuple,json.loads(read_data(base/'guide.js'))['cells']))
    seen=set()
    edges={}
    stats=dict(groups=0,matched=0,land=0,bytes=0)
    for path in sorted((base/'landform').glob('*.js')):
        data=read_data(path)
        n,=struct.unpack_from('<I',data)
        out=[struct.pack('<4sI',b'AKR1',n)]
        pos=4
        for _ in range(n):
            i,j,size=struct.unpack_from('<hhI',data,pos)
            assert (i,j) not in seen and path.stem==f'{i//4}_{j//4}'
            seen.add((i,j))
            dem=np.frombuffer(data,'<i2',10201,pos+8).reshape(101,101)
            dem=dem.cumsum(1,dtype='<i2').cumsum(0,dtype='<i2')
            cover=np.frombuffer(data,'u1',10000,pos+20410).reshape(100,100)
            tint=np.frombuffer(data,'<u2',10000,pos+30410).reshape(100,100)
            h=dem[::2,::2]
            for k,edge in [((0,i,j),h[0]),((0,i,j+1),h[-1]),
                           ((1,i,j),h[:,0]),((1,i+1,j),h[:,-1])]:
                if k in edges:
                    assert np.array_equal(edge,edges.pop(k)),k
                    stats['matched']+=1
                else:
                    edges[k]=edge.copy()
            stats['land']+=int((h>0).sum())
            at=np.minimum(99,np.arange(0,101,2))
            pick=np.ix_(at,at)
            out.extend([struct.pack('<hh',i,j),delta(h).tobytes(),
                        tint[pick].tobytes(),cover[pick].tobytes()])
            pos+=50410+size
        assert pos==len(data)
        raw=gzip.compress(b''.join(out),compresslevel=7,mtime=0)
        stats['groups']+=1
        stats['bytes']+=len(raw)
        save_data(dest,path.stem,raw)
    assert expected==seen
    print(dict(stats,sheets=len(seen),samples=len(seen)*51*51))


if __name__=='__main__':
    build()
