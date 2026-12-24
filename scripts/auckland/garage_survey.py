"""Identify paved approaches to low rectangles from the local survey."""
import argparse
from pathlib import Path
import base64
import io
import json
import numpy as np
from PIL import Image

def colour(q, image):
    x,z,nx,nz,w,d,gap=q['edge']
    left,north=[1200*int(i) for i in q['key'].split('_')]
    half=w*.5
    # Duplicated 1 px edge. Pixel centres sit half a 60 cm cell in.
    u,v=int((x-left)/.6)+1,int((z-north)/.6)+1
    R=int(np.hypot(half,max(d,gap))/.6)+2
    if u<R or v<R or u+R>=len(image) or v+R>=len(image):return
    chip=image[v-R:v+R,u-R:u+R].astype('f4')
    yi,xi=np.mgrid[v-R:v+R,u-R:u+R]
    dx,dz=(xi-.5)*.6+left-x,(yi-.5)*.6+north-z
    t=dx*nz-dz*nx
    s=dx*nx+dz*nz
    r,g,b=chip.transpose(2,0,1)
    clear=(g>36)&(g<237)&(b>=g*.73)&(r>=g*.82)&(np.maximum.reduce([r,g,b])-np.minimum.reduce([r,g,b])<38)
    greens=(g>r*1.11)&(g>b*1.16)
    inside=(abs(t)<half-.66)&(s<-.75)&(s>-d+.76)
    entrance=(abs(t)<half-.33)&(s>.47)&(s<gap-.06)
    if inside.sum()<7 or entrance.sum()<5 or not chip[inside].any():
        return
    pixels=chip[inside]
    tone=np.median(pixels,axis=0)
    sides=[clear[entrance&(t*i>0)] for i in [-1,1]]
    if any(not len(p) for p in sides):return
    side=min(p.mean() for p in sides)
    other=np.median(chip[entrance],axis=0)
    return dict(bare=clear[entrance].mean(),side=side,veg=greens[entrance].mean(),
                roof_green=greens[inside].mean(),shade=float(np.median(abs(pixels-tone))),
                paint=int(tone.astype(int)@[65536,256,1]),apron=int(other.astype(int)@[65536,256,1]))

def candidates(records,allow):
    last=None
    for line in open(records):
        q=json.loads(line)
        if allow is not None and q['id'] not in allow:continue
        key=q['key']
        if key!=last:
            p=Path('Auckland-data/detail')/(key+'.js')
            if not p.exists():continue
            image=np.asarray(Image.open(io.BytesIO(base64.b64decode(p.read_bytes().split(b'"')[3]))))
            assert image.shape==(2002,2002,3)
            last=key
        result=colour(q,image)
        if not result:continue
        q.update(result)
        if q['bare']>.66 and q['side']>.55 and q['veg']<.076 and q['roof_green']<.125 and q['shade']<23:
            yield q

def measure(q,chip):
    x,z,nx,nz,width,depth,gap=q['edge']
    half=width*.5
    ground,top=chip['ground'],chip['top']
    dz,dx=np.indices(ground.shape)
    dx+=int(chip['left'])
    dz+=int(chip['north'])
    a=(dx+.5-x)*nz-(dz+.5-z)*nx
    b=(dx+.5-x)*nx+(dz+.5-z)*nz
    roof=(abs(a)<half-.64)&(b<-.74)&(b>=-depth+.67)
    paved=(abs(a)<half-.52)&(b>.74)&(b<gap+.2)
    check=roof&((dx+dz*3)%5==0)
    fit=roof&~check
    if min(paved.sum(),fit.sum())<7 or check.sum()<4:return
    roofY=float(np.median(top[fit]))
    scatter=np.abs(top[fit]-roofY)
    grade=float(np.median(ground[paved]))
    above=top-ground
    support=((above[paved]>-.22)&(above[paved]<.38)).mean()
    height=roofY-grade
    controls=[[int(u),int(v),round(float(y),3)] for u,v,y in zip(dx[check],dz[check],top[check])]
    return dict(height=round(height,3),roof=round(roofY,3),floor=round(grade,3),
                relief=round(float(np.median(above[fit])),3),heightMAD=round(float(np.median(scatter)),3),
                tight=round(float((scatter<.34).mean()),3),clear=round(float(support),3),
                control=controls)

def verified(q):
    return (2.09<=q['height']<=3.08 and q['relief']>.8 and q['heightMAD']<.181
            and q['tight']>=.7 and q['clear']>.79)

def inspect(q,folder):
    file=folder/str(q['id'])
    with np.load(file.with_suffix('.npz')) as chip:
        info=measure(q,chip)
    if not info or not verified(info):return
    q.update(info)
    tone=q['r'][5]
    if not tone:
        # The aligned chip has the apron below the roof. Omit edge
        # shadows and vegetation when inferring a missing roof colour.
        image=np.asarray(Image.open(file.with_suffix('.png')))
        tone=int(np.median(image[86:149,122:238],axis=(0,1)).astype(int)@[65536,256,1])
    q['tone']=tone
    return q

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input')
    parser.add_argument('--reviewed',action='store_true',help='restrict to the curated source IDs')
    parser.add_argument('--chips',type=Path,help='directory of aligned COG windows to fit')
    parser.add_argument('--check',action='store_true',help='verify saved survey observations')
    args=parser.parse_args()
    if args.check and not args.chips:parser.error('--check needs --chips')
    reviewed=None
    if args.reviewed or args.check:
        approved=json.loads(Path(__file__).with_name('garage-rows.json').read_text())
        reviewed={q['id']:q for q in approved}
    seen=set()
    for q in candidates(args.input,reviewed):
        if args.chips and not inspect(q,args.chips):continue
        key=q['id']
        if args.check:
            plan=reviewed[key]
            for k in ['key','stamp','way','lane','tone','control']:
                if q[k]!=plan[k]:raise ValueError((key,k,q[k],plan[k]))
            surface=[q[k] for k in ['floor','roof','heightMAD','tight','clear']]
            if surface!=plan['surface'] or q['front']!=plan['face']:
                raise ValueError((key,surface,q['front']))
        seen.add(key)
        print(json.dumps(q,separators=(',',':')))
    if reviewed and reviewed.keys()-seen:
        raise ValueError(('Missing reviewed sources',reviewed.keys()-seen))

if __name__=='__main__':
    main()
