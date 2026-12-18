"""Measure additional street-level elements and panel divisions on registered planes."""
from pathlib import Path
import argparse
import json
import numpy as np
from pose_fit import fit, map2, wallmap, basis, load

HERE=Path(__file__).resolve().parent

def emit(q,readings):
    p,_=fit(q['controls'],q['initial'],q['prior'],q.get('directions'))
    t0,d0,t1,d1=wall=q['wall']
    m=(d1-d0)/(t1-t0)
    factor=np.hypot(1,m)
    origin,axes=basis(q['outline'])
    def locate(u,depth=None):
        if depth is None:
            depth=d0+(u-t0)*m
        x,z=[u,depth]@axes+origin
        return dict(u=u,s=(u-t0)*factor,inset=depth,x=x,z=z)
    def project(points,depth=None):
        plane=wall if depth is None else [t0,depth,t1,depth]
        return map2(np.linalg.inv(wallmap(p,plane)),points)
    def span(u,v):
        if not(t0-.25<u<v<t1+.25):
            raise ValueError(f'Outside measured frontage {q["fid"]} {u}..{v}')
        return dict(**locate((u+v)*.5),width=(v-u)*factor)
    def area(item):
        tl,tr,bl,br=project(item['quad'])
        loc=span((tl[0]+bl[0])*.5,(tr[0]+br[0])*.5)
        bottom=(bl[1]+br[1])*.5
        top=(tl[1]+tr[1])*.5
        if top<=bottom:
            raise ValueError('Jamb measurements are inverted')
        info={k:v for k,v in item.items() if k!='quad'}
        return dict(**info,**loc,sill=bottom,head=top,height=top-bottom,
                    sillEnds=[bl[1],br[1]],jambSpread=max(abs(tl[0]-bl[0]),abs(tr[0]-br[0]))*factor)
    def band(item):
        depth=item.get('inset')
        a,b=project(item['pixels'],depth)
        return dict(type=item['type'],ends=[dict(**locate(u,depth),y=y) for u,y in [a,b]])
    def rhythm(item):
        _,y=project(item['transomPixel'])
        return dict(**{k:v for k,v in item.items() if k!='transomPixel'},transom=y)
    return dict(fid=q['fid'],stamp=q['stamp'],photo=q['photo'],
                features=[area(item) for item in readings['areas']],
                courses=[band(item) for item in readings['bands']],
                upper=[rhythm(item) for item in readings['upper']])

def rounded(x):
    if isinstance(x,dict):
        return {k:rounded(v) for k,v in x.items()}
    if isinstance(x,list):
        return [rounded(v) for v in x]
    return round(float(x),4) if isinstance(x,(float,np.floating)) else x

if __name__=='__main__':
    cmd=argparse.ArgumentParser(description=__doc__)
    cmd.add_argument('--out',type=Path,required=True)
    args=cmd.parse_args()
    refs={r['fid']:r for r in load(HERE/'controls.json')}
    result=[emit(refs[r['fid']],r) for r in load(HERE/'street-picks.json')]
    args.out.write_text(json.dumps(rounded(result),separators=(',',':'),allow_nan=False)+'\n')
