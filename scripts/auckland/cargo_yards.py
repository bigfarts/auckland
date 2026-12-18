"""Measured Fergusson and Bledisloe yard slots in the BA32 3506/7 and
3606/7 urban photographs. The renderer and reducer share grid origins.
A record stores x, z in dm, ground in cm, a format bit field, tiers and
top paint. The optional seventh field is the heading in 0.1 mrad.
"""
import json
import math
from pathlib import Path
import numpy as np

grid=json.loads((Path(__file__).resolve().parents[2]/'src/auckland/quay-yard-grid.json').read_bytes())
ACROSS,FORTY,COLD,HIGH=1,2,4,8
# OSM rack widths. Leads use the distance to the face of the rack,
# including a small allowance for connection hardware.
width={-1050249814:1.14,-1050249813:1.49,-952188656:2.84,-952188657:3.04,-952188659:2.33}


def yard_strip(root,main):
    # Extend the western edge by one sheet and retain 360 m of the quays.
    def read(name):
        with np.load(root/'harbour'/('BA32_1000_'+name+'.npz')) as tile:
            return tile['rgb'].transpose(1,2,0)
    return np.hstack([np.vstack([read('3506')[-160:],read('3606')[:1040]]),main[2240:3440,:1600]])


def project(x,z,r,u,v):
    a,b=math.cos(r),math.sin(r)
    return x+u*a-v*b,z+u*b+v*a


def tray(img,x,z,r,full=False):
    span=5.19 if full else 2.247
    a,b=np.meshgrid(np.arange(-span,span,.342),np.arange(-.751,.764,.232))
    u,v=project(x,z,r,a,b)
    return img[np.floor((v+1248)/.3).astype(int),np.floor((u-2400)/.3).astype(int)].reshape(-1,3)


def stack(survey,x,z,r,kind,colour,estimate):
    i,j,ground,a=survey.sample(x,z)
    if a is None or ground<1.42:
        return
    length=4.997 if kind&FORTY else 2.3
    u,v=np.meshgrid(np.arange(-length,length+.18,.643),[-.662,0,.662])
    X,Z=project(x%1,z%1,r,u,v)
    dsm=a[np.clip(j+np.floor(Z).astype(int),0,len(a)-1),
          np.clip(i+np.floor(X).astype(int),0,a.shape[1]-1)].astype(float)
    roof=float(np.median(dsm**2/128+.16))
    pitch=2.896 if kind&HIGH else 2.59
    # At an empty survey slot use its photographed neighbours' heights.
    tiers=max(1,min(4,round(roof/pitch))) if 1.94<roof<13.45 else estimate
    h=min(4.48,max(2.53,ground))
    return [round(float(x)*10),round(float(z)*10),round(h*100),kind,tiers,colour,round(r*10000)]


def white(rgb):
    return ((rgb.mean(axis=1)>169)&(np.ptp(rgb,axis=1)<63)).mean()


def reefers(img,survey,paint):
    # The broad eastern racks have four catwalks. On their western side
    # the overhead gallery casts a shadow across half the roof. Sample the
    # exposed end as well. Point refrigeration units towards the sockets.
    for fid,x,z,r,start,count,offsets in grid['reefers']:
        tall=fid>=-952188659
        for v in offsets:
            full=abs(v)<15
            angle=r+math.copysign(math.pi*.5,-v)
            for j in range(count):
                t=start+4.209*j
                u,w=project(x,z,r,t,v)
                rgb=tray(img,u,w,angle,full)
                exposed=white(rgb)
                if tall and v>0:
                    a,b=project(u,w,angle,-3.451,0)
                    exposed=max(exposed,white(tray(img,a,b,angle)))
                if exposed<(.376 if full else .463):
                    continue
                colour=paint(np.percentile(rgb,83,axis=0))
                kind=COLD|(FORTY|HIGH if full else 0)
                box=stack(survey,u,w,angle,kind,colour,2 if full else 1)
                if full and box is not None:
                    box.append(round((abs(v)-6.096-width[fid]*.5+.025)*100))
                yield box


def west(img,survey,paint):
    x,z,r,start,first,lanes,slots,du,dv=grid['western']
    angle=r+math.pi*.5
    for i in range(lanes):
        row=[]
        for j in range(slots):
            a,b=project(x,z,r,start+du*i,first+dv*j)
            pixels=tray(img,a,b,angle)
            rgb=np.median(pixels,axis=0)
            level=np.mean(rgb)
            occupied=(level>159 or (level>48 and np.ptp(rgb)>18))
            if np.median(np.abs(pixels-rgb))>16:
                occupied=False
            row.append((a,b,rgb,occupied))
        j=0
        while j<slots:
            u,v,rgb,occupied=row[j]
            if not occupied:
                j+=1
                continue
            pair=(j%2==0 and j+1<slots and row[j+1][3] and np.linalg.norm(row[j+1][2]-rgb)<28)
            a,b,_,_=row[j+int(pair)]
            yield stack(survey,(u+a)*.5,(v+b)*.5,angle,ACROSS|(FORTY if pair else 0),paint(rgb),1)
            j+=1+int(pair)


# Staging areas between the older sheds do not use a single grid.
# Survey roof centres within each short row, then use the same 20/40 ft
# shells as at the northern berth. The last field is a fallback stack
# height where the LiDAR stripe captured an empty slot.
staging=[
    # Western paired rows and individual white, orange and blue units
    (-105.083,-28.59,2,2.761,3,1),(-105.518,-15.03,3,2.719,3,1),
    (-105.107,-1.249,2,2.751,3,2),(-113.94,13.359,7,2.779,3,3),
    (-109.992,26.984,7,2.746,3,3),(-66.026,-28.371,1,0,3,1),
    (-73.32,-14.791,3,2.752,3,2),(-65.957,-.952,1,0,3,1),
    # Marked lanes visible through the taller groups
    (-40.77,-27.193,7,2.752,3,3),(-31.44,-14.029,3,2.72,3,2),
    (-37.921,13.501,11,2.679,3,3),(-35.064,23.921,6,2.68,1,2),
    (-22.816,-56.481,13,4.204,3,3),
    # Central mixed rows
    (19.984,-31.435,2,2.718,3,1),(17.532,-17.97,2,2.747,3,1),
    (11.881,-3.747,8,2.685,3,2),(22.495,9.557,3,2.738,3,3),
    (20.328,19.678,5,2.721,1,3),
    (64.002,-31.24,2,2.714,3,1),(61.052,-20.945,4,2.732,1,2),
    (48.742,-10.877,11,2.735,3,4),(58.178,2.544,3,2.762,3,2),
    (48.616,16.081,5,2.742,3,3),(69.731,26.462,4,2.773,2,3),
    # Inspection lane beside the older carrier depot
    (93.173,-26.126,6,2.742,1,1),(93.173,-19.62,6,2.742,1,1),
    (98.674,-6.442,1,0,1,1),(93.173,13.119,6,2.742,1,2),
    (93.173,26.287,6,2.742,1,3),
    # Quay Street staging, behind the sidings
    (-112.855,57.595,2,2.745,0,2),(-106.349,57.612,3,2.743,0,2),
    (-82.088,60.628,2,2.731,2,2),(-69.072,52.958,2,2.761,2,3),
    (-42.115,51.941,2,2.72,2,1),(-31.666,54.89,2,2.689,0,1),
    (53.529,63.718,1,0,2,2),(53.529,69.29,1,0,2,2),(53.529,73.769,1,0,2,2),
    (69.394,61.735,6,2.711,2,3),(84.623,59.561,6,2.736,2,3)
]


def groups(img,survey,paint):
    for u,v,n,step,kind,tier in staging:
        for i in range(n):
            t=i*step
            angle=grid['inner'][2]+math.pi*.5*(kind&ACROSS)
            x,z=project(*grid['inner'],u+(t if kind&ACROSS else 0),v+(0 if kind&ACROSS else t))
            rgb=np.median(tray(img,x,z,angle,kind&FORTY),axis=0)
            yield stack(survey,x,z,angle,kind,paint(rgb),tier)
    # The two nearly east-west columns are turned relative to the outer road.
    for x,z,n in [(2972.34,-985.212,7),(2988.411,-981.864,6)]:
        for j in range(n):
            v=z+2.733*j
            rgb=np.median(tray(img,x,v,0,True),axis=0)
            yield stack(survey,x,v,0,FORTY,paint(rgb),2)
    for u,v,n in [(153.07,-93.791,4),(157.233,-93.839,7)]:
        r=grid['inner'][2]+math.pi*.5
        for i in range(n):
            x,z=project(*grid['inner'],u,v+i*6.466)
            rgb=np.median(tray(img,x,z,r),axis=0)
            yield stack(survey,x,z,r,ACROSS,paint(rgb),1)


def southern(root,survey,main,paint):
    img=yard_strip(root,main)
    for generator in (reefers,west,groups):
        for item in generator(img,survey,paint):
            if item is not None:
                yield item
