"""Resolve shared 4 m border samples of tiny offshore sheets.

Only an unmeasured islet uses the shoreline approximation in pack.py.
Where it touches a measured tile, prefer the measured elevation at the
common row. Reconstructing those border samples makes the interpolation
identical whichever side the viewer approaches from.
"""
from pack import *
from collections import defaultdict
def merge(root):
    folder=DEST/'sheets'
    points=defaultdict(list)
    tiles={}
    coverage=json.loads((root/'coverage.json').read_bytes())
    cells={tuple(v) for v in json.loads(read_data(DEST/'guide.js'))['cells']}
    todo=set()
    for (orient,i,j),m in coverage['edges']:
        for x in range(i-1,i+2):
            for y in range(j-1,j+2):
                if (x,y) in cells:todo.add((x,y))
    for i,j in sorted(todo):
        file=folder/(tag((i,j))+'.js')
        dem,*_,d=decode(file)
        tiles[i,j]=dem
        priority=1 if d.get('f') else 0
        for t in range(301):
            for u,v in [(0,t),(300,t),(t,0),(t,300)]:
                points[i*300+u,j*300+v].append((priority,i,j,u,v,int(dem[v,u])))
    dirty=set()
    for group in points.values():
        target=sorted(group)[0][-1]
        for _,i,j,u,v,h in group:
            if h==target:continue
            tiles[i,j][v,u]=target
            dirty.add((i,j))
    print('Shared edge corrections',sorted(dirty))
    for key in sorted(dirty):
        name=tag(key)
        file=folder/(name+'.js')
        data=bytearray(read_data(file))
        h=tiles[key].copy()
        h[1:]-=h[:-1];h[:,1:]-=h[:,:-1]
        data[20:20+h.nbytes]=h.astype('<i2').tobytes()
        zipped=gzip.compress(data,compresslevel=5,mtime=0)
        save_data(folder,name,zipped)
        s=root/'status'/(name+'.json')
        info=json.loads(s.read_bytes())
        info[0]=len(zipped)
        store(pack(info),s)
if __name__=='__main__':merge(Path(sys.argv[1]))
