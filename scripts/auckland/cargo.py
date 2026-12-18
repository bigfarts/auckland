"""Fergusson Container Terminal, using the same local NZTM axes as docks.py.
Model a representative day. The orthophoto and laser strips were flown at
different times. Trust the former for occupied slots and the latter for
gantry dimensions and plausible stack heights, not an inventory of cargo.
"""
import math
import numpy as np

angle=-.187
c=math.cos(angle)
s=math.sin(angle)

def quay(u,v):
    return 3040+u*c-v*s,-1730+u*s+v*c

def source(root):
    def read(i):
        with np.load(root/'harbour'/f'BA32_1000_{i}.npz') as tile:
            return tile['rgb'].transpose(1,2,0)
    return np.vstack([np.hstack([read(i),read(i+1)]) for i in [3507,3607]])

def rows():
    # Grid surveyed in the orthophoto by the period of the line markings.
    # Bay numbering along the northern block runs towards the sea.
    for j in range(2):
        for i in range(22 if j==0 else 20):
            u=27.69+4.208*i+100.92*j
            yield [(u,206.64-k*6.496,1) for k in range(32)]
    for start,count in [(240.21,37),(416.84,40)]:
        for j in range(2):
            for i in range(count):
                v=start+i*4.208-j*.18
                yield [(32.57+k*6.523+j*125.16,v,0) for k in range(16)]

def roofs(img,row):
    # Median of a strip inset from the edges avoids counting the painted
    # lines and straddle-carrier shadows as freight. Retain faded colours.
    u,v,axis=np.array(row).T
    du,dv=np.meshgrid(np.arange(-2.19,2.25,.282),np.arange(-.743,.75,.246))
    U=u[:,None]+np.where(axis[:,None],dv.ravel(),du.ravel())
    V=v[:,None]+np.where(axis[:,None],du.ravel(),dv.ravel())
    x,z=quay(U,V)
    samples=img[((z+1920)/.3).astype(int),((x-2880)/.3).astype(int)]
    top=np.median(samples,1)
    scatter=np.median(np.abs(samples-top[:,None]),axis=(1,2))
    brightness=top.mean(axis=1)
    sat=np.ptp(top,axis=1)
    occupied=((sat>19)|(brightness>146)|((brightness<81)&(sat>8)))&(scatter<14)
    # The back reach swings over the first few slots. Keep the rail
    # corridor clear, excluding roofs and shadows of the crane house.
    occupied&=(axis==0)|(v>6+.3*(u-24))
    occupied&=(axis==1)|(v<569)&((v<544)|(u<145))
    return occupied,top

def profile(survey,x,z,north,full):
    i,j,g,a=survey.sample(x,z)
    heading=angle+math.pi*.5*north
    length=4.94 if full else 2.31
    u=np.arange(-length,length+.2,.75)
    v=np.array([-.59,0,.59])[:,None]
    row=(z%1+u*math.sin(heading)+v*math.cos(heading))
    col=(x%1+u*math.cos(heading)-v*math.sin(heading))
    heights=a[j+np.floor(row).astype(int),i+np.floor(col).astype(int)].astype(float)**2/128+.16
    roof=float(np.median(heights))
    if not 1.94<roof<9.6:
        # Inconsistent strips and shadows at high machinery.
        roof=5.48 if north or np.count_nonzero((heights>4)&(heights<10))>=6 else 2.6
    return max(1,min(3,round(roof/2.72))),g

def paint(rgb):
    # Unveil the faded top colours in sRGB. Side panels use a more
    # saturated version for the areas shaded from overhead sun.
    level=np.mean(rgb)
    rgb=(rgb-level)*1.356+level*.919-19
    r,g,b=np.rint(np.clip(rgb,21,220)).astype(int)
    return int(r*65536+g*256+b)

def cargo(root,survey):
    img=source(root)
    for row in rows():
        occupied,rgb=roofs(img,row)
        j=0
        while j<len(row):
            if not occupied[j]:
                j+=1
                continue
            # A forty-foot container spans two slots. Favour a pair of
            # short boxes where roof colours disagree or ends are offset.
            both=(j%2==0 and j+1<len(row) and occupied[j+1] and
                  np.linalg.norm(rgb[j]-rgb[j+1])<26)
            u,v,k=row[j]
            m,n,_=row[j+int(both)]
            x,z=quay((u+m)/2,(v+n)/2)
            tiers,ground=profile(survey,x,z,k,both)
            y=max(2.42,min(4.14,ground))
            yield [round(x*10),round(z*10),round(y*100),k+int(both)*2,tiers,paint(rgb[j])]
            j+=1+int(both)

def floodlights(survey):
    # Isolated 30-32 m plateaux at the sides of the rows in the DSM.
    for x,z in [
        (3052,-1735),(3169,-1728),(3296,-1716),(3312,-1636),(3391,-1636),
        (3188,-1630),(3203,-1551),(3334,-1543),(3091,-1529),(2879,-1454),
        (3257,-1437),(3131,-1427),(3152,-1324),(3281,-1313),(2872,-1293),
        (2879,-1262),(2912,-1230),(2858,-1227),(3172,-1221),(2971,-1210),
        (3301,-1201),(3006,-1200),(3078,-1173),(3085,-1143),(2957,-1140),
        (3193,-1119),(2884,-1076),(3356,-1065),(3001,-1044),(3097,-1040)]:
        i,j,g,h=survey.sample(x,z)
        if g<1:continue
        height=round(np.max(h[j-3:j+4,i-3:i+4].astype(float)**2/128))
        yield [x,z,round(100*g),max(29,min(32,height))]

