"""Augment existing survey sheets without rebuilding geometry or heights.
The optional fourth field on area type 8 is a material code. Join by the
packed path itself, since an OSM area may span more than one sheet.
"""
from pack import read_data,save_data,DEST,MAGIC
from vectors import qpath,group,beach_kind,outcrops
from split import sheet
from common import tag,pack
from pathlib import Path
from collections import Counter
import json,sys,struct,gzip

def update(root,key,path):
    kind={}
    raw=sheet(root,key,'way')
    cliffs=outcrops(raw)
    for _,_,p,t in raw:
        if len(p)<4 or p[0]!=p[-1] or 'building' in t:continue
        if group(t)!=8:continue
        a=beach_kind(t)
        if a:kind[tuple(qpath(p))]=a
    if not kind and not cliffs:return
    data=read_data(path)
    magic,i,j,l,n=struct.unpack_from('<4siiII',data)
    assert magic==MAGIC and (i,j)==key
    obj=json.loads(data[-n:])
    change=Counter()
    if cliffs and obj.get('cliffs')!=cliffs:
        obj['cliffs']=cliffs
        change[6]+=len(cliffs)
    for area in obj['a']:
        if area[0]!=8:continue
        code=kind.get(tuple(area[2]),0)
        if not code or area[3:]==[code]:continue
        change[code]+=1
        area[3:]=[code]
    if not change:return
    payload=pack(obj)
    result=data[:16]+struct.pack('<I',len(payload))+data[20:-n]+payload
    # Check round-trip of every new classification and leave the entire
    # binary prefix (terrain and trees) byte-identical.
    assert result[20:-len(payload)]==data[20:-n]
    assert json.loads(result[-len(payload):])==obj
    encoded=gzip.compress(result,compresslevel=5,mtime=0)
    assert gzip.decompress(encoded)==result
    save_data(path.parent,tag(key),encoded)
    return change

if __name__=='__main__':
    root=Path(sys.argv[1])
    total=Counter()
    count=0
    for file in sorted((DEST/'sheets').glob('*.js')):
        key=tuple(map(int,file.stem.split('_')))
        changed=update(root,key,file)
        if changed:
            count+=1
            total.update(changed)
            if count%100==0:print(count,total,flush=True)
    print(count,'sheets',sum(total.values()),'surfaces',total)
