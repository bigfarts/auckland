"""Find a surveyed change of level where a single roof cannot fit both wings."""
from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh

survey=import_module('architecture-tiers')
base=import_module('roof-primary-control')


def area(r):
    p=np.roll(r,-1,axis=0)
    return abs(r[:,0]@p[:,1]-r[:,1]@p[:,0])*.5

def position(row,grid,ox,oz):
    polygon=np.asarray(row[1]).reshape(-1,2)*.1
    offset=polygon.min(0)
    p,q=np.floor(offset).astype(int)
    s,t=np.ceil(polygon.max(0)).astype(int)
    x,z=ox+p,oz+q
    if min(x,z)<0 or x+s-p>grid.shape[1] or z+t-q>grid.shape[0]:return
    if min(s-p,t-q)<6 or max(s-p,t-q)>49:return
    y=grid[z:z+t-q,x:x+s-p]-.1*row[2]
    if y.min()< -990:return
    local=polygon-offset
    if not 62<=area(local)<=625:return
    Z,X=np.mgrid[q:t,p:s]
    grp=(X+3*Z)%5
    inside=sh.contains_xy(sh.Polygon(polygon).buffer(-.49),X+.5,Z+.5)
    train=inside&(grp<3)&(y>1.64)&(y<.1*row[4]+.74)
    if train.sum()<max(26,.27*area(local)):return
    # The fifth group is withheld from both cut detection and fitting.
    # Across one- and two-metre baselines, use pairs where both pixels
    # belong to the first three groups. This works along either grid axis.
    pairs=[]
    for axis in (0,1):
        for d in (1,2):
            a,b=(np.s_[:,:-d],np.s_[:,d:]) if not axis else (np.s_[:-d,:],np.s_[d:,:])
            delta=y[b]-y[a]
            yes=(abs(delta)>(1.28 if d==1 else 1.72))&train[a]&train[b]
            if yes.any():
                sign=np.sign(delta[yes])
                pairs.append(np.column_stack([(X[a][yes]+X[b][yes]+1)*.5-offset[0],
                       (Z[a][yes]+Z[b][yes]+1)*.5-offset[1],sign*(1-axis),sign*axis]))
    if not pairs or sum(map(len,pairs))<5:return
    return local,np.vstack(pairs),np.column_stack([X[inside]+.5,Z[inside]+.5])-offset,y[inside],grp[inside],offset


def refine(row,roof,stats):
    poly,pairs,p,Y,grp,offset=roof
    stats['jumps']+=1
    train=grp<3
    guard=grp==3
    test=grp==4
    if min(train.sum(),guard.sum())<11:return
    for _,angle,cut,v0,v1,count in survey.cuts(poly,pairs):
        if count<.45*len(pairs):continue
        join=survey.ends(poly,angle,cut,v0,v1)
        if not join:continue
        a,b,A,B,normal,upper,lower=join
        delta=(p-A)@normal
        uv=survey.axis(angle)
        xy=p@uv
        seam=(A+np.arange(13)[:,None]/12*(B-A))@uv
        high=delta>.42
        low=delta<-.42
        if min((high&train).sum(),(low&train).sum())<10:continue
        if np.median(Y[high&train])-np.median(Y[low&train])<1.524:continue
        stats['jump']+=1
        models=[]
        for group,ring in ((high,upper),(low,lower)):
            fit=train&group
            check=guard&group
            if fit.sum()<.23*area(ring) or check.sum()<3:break
            params=survey.model(xy[fit],Y[fit],ring@uv)
            if params[0]<24 or params[0]>115 or params[2]>row[4]+8:break
            errors=abs(survey.predict(xy,params)-Y)
            if (errors[fit]>.736).sum()>max(1,fit.sum()*.12) or np.mean(np.minimum(errors[fit],.88))>.248:break
            if np.mean(np.minimum(errors[check],.88))>.326:break
            models.append(params)
        if len(models)<2:continue
        gap=survey.predict(seam,models[0])-survey.predict(seam,models[1])
        if np.min(gap)<.929 or np.median(gap)<1.454:continue
        stats['models']+=1
        old=np.abs(base.elevation(row,p+offset,row[8],row[3])-Y)
        new=np.abs(np.where(delta>=0,survey.predict(xy,models[0]),survey.predict(xy,models[1]))-Y)
        ok=True
        for mask in [train,guard]:
            first,last=old[mask],new[mask]
            if np.minimum(last,1.5).mean()>.335 or last.mean()>.516 or last.sum()>first.sum()*.761 or first.mean()-last.mean()<.109:ok=False
        if not ok:return
        stats['qualified']+=1
        metrics=[int(test.sum()),round(float(old[test].sum()),5),round(float(new[test].sum()),5)]
        return [row[0],row[10],row[1],[a,b,angle,*models],metrics]


def main():
    parser=ArgumentParser()
    parser.add_argument('plans',type=Path)
    parser.add_argument('registered',type=Path)
    parser.add_argument('survey',type=Path)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    prior={q['id'] for q in json.loads(args.registered.read_text())}
    data={}
    for key,records in map(json.loads,args.plans.open()):
        plans=[q for q in records if q[0] not in prior and 24<=q[4]-q[3]<=79 and
               21<=q[3]<=84 and 50<=q[4]<=139 and len(q[1])<=50]
        if plans:
            data[tuple(int(n)*1200 for n in key.split('_'))]=key,plans
    stats=Counter()
    with args.output.open('w') as out:
        for path in sorted(args.survey.glob('*.tiff')):
            with rasterio.open(path) as src:
                assert src.crs.to_epsg()==2193 and src.res==(1,1)
                left,top=src.bounds.left-1756000,5919600-src.bounds.top
                assert left%1200==top%1200==0
                h=src.read(1,out_dtype='float32')
                for (x,z),(key,rows) in data.items():
                    if not (left<=x<left+h.shape[1] and top<=z<top+h.shape[0]):
                        continue
                    candidates=[]
                    for row in rows:
                        stats['eligible']+=1
                        samples=position(row,h,int(x-left),int(z-top))
                        if samples:
                            result=refine(row,samples,stats)
                            if result:
                                candidates.append(result)
                    if candidates:
                        out.write(json.dumps([key,candidates],separators=(',',':'))+'\n')
            print(path.stem,stats,flush=True)


if __name__=='__main__':
    main()
