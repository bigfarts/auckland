"""Independent pitch reorientation for the survey-aligned infill pass.

node scripts/auckland/roof-shape-infill.mjs proposals.json > infill-rows.jsonl
c++ -std=c++17 -O3 -fPIC -shared scripts/auckland/architecture-roofs.cpp -o refit.so
python scripts/auckland/roof-shape-infill.py CACHE ./refit.so infill-rows.jsonl infill.json
"""
import ctypes as ct
import json
import math
import sys
from collections import Counter
from pathlib import Path

import numpy as np
import shapely as sh
from roof_shape_grid import PAD, survey, roof, plant_ok


def relative(prior, original, proposed):
    # Retain the old physical roof, including the exact sub-dm coordinates
    # architecture-reconcile uses when it translates the plan origin.
    data = prior[:]
    x,z = np.asarray(original).reshape(-1,2).min(axis=0) - np.asarray(proposed).reshape(-1,2).min(axis=0)
    a = math.pi*data[0]/720
    u = x*math.cos(a) + z*math.sin(a)
    v = z*math.cos(a) - x*math.sin(a)
    for k in range(1,len(data),5):
        turn = data[k]<0
        data[k+2] += v if turn else u
        data[k+3] += v if turn else u
        data[k+4] += u if turn else v
    return data


def fit(field, mask, fn, row, tally, metrics):
    fid, old, path, base, wall, peak, form, shape, plant, drop = row
    ring = np.asarray(path).reshape(-1,2)*.1
    x0,z0 = np.floor(ring.min(axis=0)).astype(int)
    x1,z1 = np.ceil(ring.max(axis=0)).astype(int)
    if min(x0,z0)<-PAD or max(x1,z1)>=field.shape[0]-PAD or form not in (1,2,3):
        return
    move = relative(shape,old,path)
    # Keep one in six measurements in a spatial lattice out of the fit.
    # Restore this window immediately so a later footprint cannot inherit it.
    x,z = np.meshgrid(np.arange(x0,x1),np.arange(z0,z1))
    u,v = x+PAD,z+PAD
    test = (x+z*2)%6==0
    y = (base+wall)*.1
    obs = field[v,u]-y
    valid = (mask[v,u]>0) & (obs>=-.71) & (obs<=(peak-wall)*.1+1.)
    valid &= sh.contains_xy(sh.Polygon(ring).buffer(-.44),x+.5,z+.5)
    if valid.sum()<42 or (test&valid).sum()<6:
        return
    pts = np.asarray(path,np.int32)
    d = np.zeros(48,np.int32)
    stats = np.zeros(12,np.float32)
    backup = mask[v[test],u[test]].copy()
    mask[v[test],u[test]]=0
    try:
        for style in (form,2 if form==1 else 1):
            n = fn(field.ctypes.data,mask.ctypes.data,field.shape[0],PAD,pts.ctypes.data,len(pts)//2,
                   y,(peak-wall)*.1,style,4,d.ctypes.data,stats.ctypes.data)
            if n:
                break
    finally:
        mask[v[test],u[test]] = backup
    if not n:
        return
    tally['solver'] += 1
    candidate = d[:n].tolist()
    if abs((candidate[0]-shape[0]+180)%360-180)<=32:
        return
    offset = max(shape[2::5])-max(candidate[2::5])
    if abs(offset)>4:
        return
    for k in range(2,n,5):
        candidate[k] += offset
    if min(candidate[2::5])<4 or not plant_ok(ring,move,candidate,drop,plant):
        return
    tally['peak_and_fixture'] += 1
    before, after = [roof(ring,arr,drop,x+.5,z+.5) for arr in (move,candidate)]
    train, hold = valid&~test, valid&test
    a,b = np.abs(obs-before),np.abs(obs-after)
    first,second = np.mean(a[train]),np.mean(b[train])
    if first-second<.067 or second>.78*first or second>.282 or (b[train]<.27).mean()<.644:
        return
    tally['train_ok'] += 1
    # This is a guard on individual, already frozen models. Keep track of
    # the full holdout distribution before requiring verification per site.
    metrics.append([int(hold.sum()),a[hold].sum(),b[hold].sum(),int(train.sum()),a[train].sum(),b[train].sum()])
    if np.mean(a[hold]-b[hold])<.030 or np.mean(b[hold])>.334:
        return
    tally['selected'] += 1
    return [fid,shape,candidate]


def main(root, library, records, output):
    p,i,f = ct.c_void_p,ct.c_int,ct.c_float
    fn=ct.CDLL(str(library.resolve())).roof_survey
    fn.argtypes=[p,p,i,i,p,i,f,f,i,i,p,p]
    fn.restype=i
    tally=Counter()
    selected,metrics=[],[]
    with records.open() as handle:
        for line in handle:
            key,page=json.loads(line)
            height,valid=survey(root,key)
            for row in page:
                tally['assessed']+=1
                result=fit(height,valid,fn,row,tally,metrics)
                if result:
                    selected.append(result)
    print(tally)
    if metrics:
        n,a,b,m,c,d = np.sum(metrics,axis=0)
        print('Change in MAE on all training-qualified roofs',int(n),round(a/n,4),round(b/n,4),
              'train',int(m),round(c/m,4),round(d/m,4))
    output.write_text(json.dumps(sorted(selected),separators=(',',':'))+'\n')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
