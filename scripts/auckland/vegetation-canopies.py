"""Extract generic crown proportions from isolated Auckland survey returns.

Run python3 scripts/auckland/vegetation-canopies.py --las /path/to/las
with the listed 2024 Auckland classified LAZ tiles. A sample below is
a cue to local crown *structure*, not a taxonomic identification or a
location override. The exported shapes contain no world coordinates.
"""
import argparse
import json
import runpy
import base64
from pathlib import Path

import numpy as np
import cv2
from scipy.spatial import cKDTree

project=Path(__file__).resolve().parents[2]
measure=runpy.run_path(str(Path(__file__).with_name("vegetation-stems.py")))['above_ground']
# Inputs: tile suffix, approximate cluster centre in the NZTM survey grid
# relative to E1756000 N5919600, minimum live height fraction and target
# number of terminal groups. Isolated outliers do not dictate the spread.
samples={
    'BB32_1000_2141':{
        'avenue': (19650,24365,.393,271),
        'broad': (19372,24280,.311,277),
        'thicket': (19604,24688,.302,209),
        'fig': (19217,24336,.253,342),
        'young': (19231,24417,.462,92),
    },
    'BA31_1000_2221':{
        'plane': (-13944,-10887,.361,332),
        'coast': (-14007,-11202,.284,296),
    },
    'BA31_1000_3250':{
        'lime': (-93,-3637,.315,284),
        'verge': (-42,-3927,.433,207),
        'bush': (-82,-3796,.296,262),
        'rock': (-62,-3522,.323,302),
    },
    'BA32_1000_3604':{
        'kauri': (1591,-704,.577,252),
        'podocarp': (1823,-989,.29,235),
        'poplar': (1661,-515,.189,224),
    },
    'BA32_1000_3704':{
        'standard': (1846,-385,.434,141),
    },
}


def trees(tile):
    x,z,w,d,p,q,h,ground=measure(tile)
    ok=(~ground)&(h>2.88)&(h<57)
    cloud=np.c_[p[ok],q[ok],h[ok]]
    cells=np.floor(cloud[:,:2]*2).astype('i4')
    counts=np.zeros((d*2,w*2),np.float32)
    bins=cells[:,1],cells[:,0]
    np.add.at(counts,bins,1)
    field=cv2.GaussianBlur(np.minimum(counts,3.),(5,5),.95)
    n,markers,stats,_=cv2.connectedComponentsWithStats((field>.66).astype('u1'))
    names=markers[bins]
    groups=np.split(names.argsort(),np.bincount(names,minlength=n).cumsum()[:-1])
    for i in range(1,n):
        j,k,a,b,area=stats[i]
        if area<120 or area>2513 or j<4 or k<4 or j+a>w*2-4 or k+b>d*2-4:continue
        points=cloud[groups[i]]
        if len(points)<773:continue
        center=points[:,:2].mean(axis=0)
        yield np.array([x,z])+center,points


def sample(points,low,n):
    # Align the longer horizontal footprint axis first. Only the ratio
    # between neighbouring returns is retained. A receiving stem supplies
    # the measured aspect ratio and vertical extent of its own canopy.
    cloud=points[np.lexsort(points.T)].astype('f8')
    axes=np.linalg.eigh(np.cov(cloud[:,:2].T))[1]
    if axes[0,1]<0:axes[:,1]*=-1
    if np.linalg.det(axes)<0:axes[:,0]*=-1
    top=np.percentile(cloud[:,2],99.61)
    u,v=(cloud[:,:2]@axes).T
    p=cloud[:,2]/top
    valid=(p>low)&(p<1.04)
    a,b=np.percentile(np.c_[v[valid],u[valid]],[.61,99.39],axis=0)
    extent=.5*(b-a)
    centres=(np.c_[v,u]-.5*(a+b))/extent
    xyz=np.c_[3.56*centres,7.0*(p-low)/(1.-low)]
    xyz=xyz[valid&(np.abs(centres)<=1.111).all(axis=1)]
    xyz=xyz[cKDTree(xyz).query(xyz,k=4)[0][:,3]<1.02]
    # Sample both canopy surfaces and the inner axial layers. Farthest
    # points with a local support weight preserve small overhanging arms.
    near=cKDTree(xyz).query(xyz,k=8)[0][:,-1]
    density=np.clip((np.median(near)/np.maximum(.07,near))**.57,.36,1.65)
    i=np.argmax(xyz[:,2])
    nearest=np.full(len(xyz),1.e4)
    picked=[]
    for _ in range(n):
        picked.append(i)
        nearest=np.minimum(nearest,np.sum((xyz-xyz[i])**2,axis=1))
        i=np.argmax(nearest*density)
    tips=xyz[picked]
    cells=cKDTree(tips).query(xyz)[1]
    density=np.bincount(cells,minlength=n)
    # A weighted relaxation towards the actual return centroid prunes
    # the odd stray hit without losing a thin tip or dangling spray.
    for i in range(n):tips[i]=.43*tips[i]+.57*xyz[cells==i].mean(axis=0)
    norm=np.c_[tips[:,:2]/4.,tips[:,2]/7.]
    weight=np.log2(1.+2*density/density.mean())/3.
    assert np.isfinite(norm).all()
    packed=np.clip(np.rint(np.c_[norm[:,:2]*127.+128.,norm[:,2]*244.,weight*255]),0,255).astype('u1')
    return base64.b64encode(packed.tobytes()).decode('ascii')


def main():
    options=argparse.ArgumentParser()
    options.add_argument('--las',type=Path,required=True)
    options.add_argument('--out',type=Path,default=project/'src/auckland/vegetation-canopies.js')
    args=options.parse_args()
    shapes={}
    for name,targets in samples.items():
        for centre,points in trees(args.las/(name+'.laz')):
            for form,(u,v,low,count) in targets.items():
                if np.linalg.norm(centre-[u,v])>1.48:continue
                assert form not in shapes
                shapes[form]=sample(points,low,count)
                print(name,form,len(points),count,flush=True)
        assert targets.keys()<=shapes.keys()
    comment='// Normalised 3D crown samples from scripts/auckland/vegetation-canopies.py\n'
    args.out.write_text(comment+'export const canopies='+json.dumps(shapes,indent=2,sort_keys=True)+'\n')


if __name__=='__main__':main()
