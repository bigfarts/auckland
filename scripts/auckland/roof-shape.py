"""Find corroborated hip planes at the ends of existing measured ridges.

node scripts/auckland/roof-shape-rows.mjs > rows.jsonl
c++ -std=c++17 -O3 -fPIC -shared scripts/auckland/roof-shape.cpp -o shape.so
python scripts/auckland/roof-shape.py CACHE ./shape.so rows.jsonl pitches.jsonl
"""
from collections import Counter
import ctypes as ct
import json
from pathlib import Path
import sys
import time
import numpy as np
from roof_shape_grid import PAD, survey, plant_ok


def solve(fn, height, valid, row, out, metrics, stats):
    fid, ring, base, wall, peak, kind, levels, form, shape, tolerance, stamp, plant = row
    pts = np.asarray(ring, np.int32)
    prior = np.asarray(shape,np.int32)
    count = fn(height.ctypes.data,valid.ctypes.data,height.shape[0],PAD,
               pts.ctypes.data,pts.size//2,(base+wall)*.1,(peak-wall)*.1,
               prior.ctypes.data,prior.size,tolerance/1e4,out.ctypes.data)
    if not count:
        return
    # One change per roof, to avoid interactions between independently
    # fitted ends. The largest well-supported area wins without using any
    # of the held-out samples for parameter selection.
    best = max(out[:count], key=lambda r:r[9]-r[10])
    wing,side,stop,old,chosen,span,bias,train,test,a,b,c,d,high = best
    index = int(wing+2+(side>0))
    if side*(shape[index]-stop)<=0:
        return
    proposed = shape[:]
    proposed[index] = int(stop)
    if proposed[int(wing+2)]>=proposed[int(wing+3)]:
        return
    outline = pts.reshape(-1,2)*.1
    if not plant_ok(outline,shape,proposed,tolerance/1e4,plant):
        stats['protected_chimney'] += 1
        return
    # Report the test population before requiring final per-roof support.
    metrics.append([fid,train,a,b,test,c,d,high,old,chosen,span,bias])
    if test<1 or d>c-.018*test or d>.44*test:
        return
    return [fid,stamp,base,wall,peak,kind,levels,form,shape,index,int(stop),ring,
            [round(q,4) for q in best[3:]]]


def main(root,library,records,output):
    p,i,d=ct.c_void_p,ct.c_int,ct.c_double
    fn=ct.CDLL(str(library.resolve())).roof_shape
    fn.argtypes=[p,p,i,i,p,i,d,d,p,i,d,p]
    fn.restype=i
    out=np.empty((8,14),np.float64)
    stats=Counter()
    metrics=[]
    start=time.monotonic()
    with records.open() as f, output.open('w') as g:
        for k,line in enumerate(f):
            key,page=json.loads(line)
            if not page:
                continue
            height,valid=survey(root,key)
            results=[]
            for row in page:
                stats['measured']+=1
                change=solve(fn,height,valid,row,out,metrics,stats)
                if change:
                    results.append(change)
            if results:
                g.write(json.dumps([key,results],separators=(',',':'))+'\n')
                stats['accepted']+=len(results)
                stats['pages']+=1
            if k%60==0:
                print(k,round(time.monotonic()-start,2),stats,len(metrics),flush=True)
    print(stats,len(metrics))
    if metrics:
        a=np.asarray(metrics)
        np.save(output.with_suffix('.metrics.npy'),a)
        n,b,c,m,d,e=a[:,1:7].sum(axis=0)
        print('Training cells',int(n),round(b/n,4),round(c/n,4))
        print('Holdout cells',int(m),round(d/m,4),round(e/m,4))
        print('Median changed height',round(float(np.median(a[:,7])),3))


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
