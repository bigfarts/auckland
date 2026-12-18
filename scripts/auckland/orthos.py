"""Build the list of raw aerial survey tiles intersecting each metric page.
Pipe stdout to mosaic.cpp. Primary sources and licence are in credits.txt.
"""
from sample import catalog
from pack import read_data,DEST,tag
import sys,json
from pathlib import Path
def pages(root):
    lookup=catalog(root)
    cells=json.loads(read_data(DEST/'guide.js'))['cells']
    for i,j in sorted(cells,key=lambda p:p[0]**2+p[1]**2):
        left=i*1200
        top=j*1200
        inner=lookup[(i,j)]
        size=1000 if any(a[0]=='urban' for a in inner) else 600
        parts=set()
        for x in range(i-1,i+2):
            for y in range(j-1,j+2):
                for src,name,u,v,w,h in lookup.get((x,y),()):
                    if src not in ('urban','rural'):continue
                    if u+w<=left-2 or v+h<=top-2 or u>=left+1202 or v>=top+1202:continue
                    parts.add((src,u,v,w,h,root/src/(name+'.webp')))
        print(tag((i,j)),left,top,size,len(parts))
        for src,x,z,w,h,path in sorted(parts):print(x,z,w,h,path)
if __name__=='__main__':pages(Path(sys.argv[1]))
