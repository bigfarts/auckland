"""Fit measured primary roof sections to LINZ 2024 surveys in NZTM and NZVD2016.
Each metre bin is assigned to exactly one split. The first three groups
drive the fit. The fourth checks support. The fifth is withheld from both.
"""
import argparse
import ctypes as ct
from collections import defaultdict
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import time
import numpy as np
import rasterio

def build(d,refine=False):
    lib=Path(d)/'roof.dylib'
    files=[Path(__file__).with_suffix('.cpp')]
    if refine:
        files.append(Path(__file__).with_name('roof-primary-ends.cpp'))
    subprocess.run(['c++','-O3','-std=c++17','-shared','-fPIC',*files,'-o',lib],check=True)
    kernel=ct.CDLL(str(lib))
    func=kernel.primary_roof
    f=ct.c_float
    i=ct.c_int
    ptr=ct.c_void_p
    func.argtypes=[ptr,i,i,i,i,ptr,i,f,i,i,i,f,ptr,i,f,ptr,i,ptr,ptr,i]
    func.restype=i
    func.refine=refine
    if refine:
        func.end=kernel.survey_end
        func.end.argtypes=[ptr,i,i,i,i,ptr,i,ct.c_double,ptr,i,ct.c_double,ptr,ptr]
        func.end.restype=i
    return func

def rows(directory):
    for line in directory.open():
        key,rows=json.loads(line)
        x,z=(1200*int(a) for a in key.split('_'))
        yield key,x,z,rows

def solve(f,row,source,width,height,x,z):
    fid,ring,base,wall,peak,kind,n,shape,pitch,drop,stamp,planes,wa=row
    polygon=np.asarray(ring,dtype='i4')
    pitches=np.asarray(pitch or [],dtype='i4')
    flat=np.asarray(planes or [],dtype='f8')
    stats=np.zeros(44 if f.refine else 28,dtype='f4')
    result=np.zeros(23 if f.refine else 13,dtype='i4')
    size=f(source.ctypes.data,width,height,x,z,polygon.ctypes.data,len(ring)//2,base*.1,wall,peak,n,wa,
           pitches.ctypes.data,len(pitches),drop*.0001,flat.ctypes.data,len(flat),result.ctypes.data,stats.ctypes.data,int(f.refine))
    if size:
        record=[fid,stamp,base,wall,peak,kind,n,shape,pitch,ring,result[:size].tolist(),
                np.round(stats.astype(float),4).tolist(),int(width==0)]
        if not f.refine or trusted(record):
            return record
    if not f.refine or not pitch or wall<24*n:
        return
    # Local endpoint test. This cannot move the wall, apex or any other
    # ridge. Its metrics keep the three separate sets of six statistics.
    data=np.zeros(18,dtype='f8')
    if f.end(source.ctypes.data,width,height,x,z,polygon.ctypes.data,len(ring)//2,
             (base+wall)*.1,pitches.ctypes.data,len(pitch),drop*.0001,
             result.ctypes.data,data.ctypes.data):
        revised=pitch.copy()
        revised[result[0]]=int(result[1])
        return [fid,stamp,base,wall,peak,kind,n,shape,pitch,ring,
                [wall,peak,*revised],data.round(4).tolist(),0]

def raster(path,inventory,f):
    with rasterio.open(path) as src:
        assert src.crs.to_epsg()==2193 and src.res==(1,1)
        left,top=src.bounds.left-1756000,5919600-src.bounds.top
        assert left%1200==top%1200==0
        image=src.read(1,out_dtype='float32')
    yield from raster_fits(image,left,top,inventory,f)


def raster_fits(image,left,top,inventory,f,partial=False):
    h,w=image.shape
    candidates=0
    for key,x,z,records in inventory:
        i,j=int(x-left),int(z-top)
        if i<0 or j<0 or i>=w or j>=h:continue
        for rec in records:
            if partial:
                # Require the full bounding box, including every boundary
                # block. A clipped roof must never favour a different fit.
                xx,zz=rec[1][::2],rec[1][1::2]
                x0,x1=i+min(xx)//10,i+(max(xx)+9)//10
                z0,z1=j+min(zz)//10,j+(max(zz)+9)//10
                if x0<0 or x1>w or z0<0 or z1>h or (image[z0:z1,x0:x1]==-9999).any():
                    continue
                candidates+=1
            answer=solve(f,rec,image,w,h,i,j)
            if answer:yield key,answer
    if partial:
        print('complete bounds',candidates,flush=True)

def cloud(path,inventory,f):
    import laspy
    from scipy.spatial import cKDTree
    a=laspy.read(path)
    keep=(a.classification==6)&(a.number_of_returns==1)
    xyz=np.column_stack((np.asarray(a.x)[keep]-1756000,
                         5919600-np.asarray(a.y)[keep],np.asarray(a.z)[keep]))
    tree=cKDTree(xyz[:,:2])
    left,top=np.min(xyz[:,:2],axis=0)
    right,end=np.max(xyz[:,:2],axis=0)
    for key,x,z,records in inventory:
        if x+1200<left or z+1200<top or x>right or z>end:continue
        for rec in records:
            p=np.asarray(rec[1]).reshape(-1,2)*.1+[x,z]
            lo=np.min(p,axis=0);hi=np.max(p,axis=0)
            if lo[0]<left or lo[1]<top or hi[0]>right or hi[1]>end:continue
            subset=tree.query_ball_point((lo+hi)*.5,np.linalg.norm(hi-lo)*.506)
            if len(subset)<95:continue
            points=np.asarray(xyz[subset]-[x,z,0],dtype='f4')
            answer=solve(f,rec,points,0,len(points),0,0)
            if answer:yield key,answer

def trusted(record):
    # The last evidence group is kept blind, including for eligibility.
    _,_,_,wall,peak,_,n,_,pitch,_,proposal,metrics,direct=record
    fit,inside,old,current,old_clip,new_clip,guard,agree,prior,revised,first,second=metrics[:12]
    low,high=proposal[:2]
    if fit<29 or guard<11 or not 8<=high-low<=56 or low<24*n or high>151:
        return False
    if abs(low-wall)>8 or high>peak+8 or not direct and high<peak-29:
        return False
    if pitch and (abs(peak-high)>11 or abs(wall-low)>7):
        return False
    if direct and (fit<185 or guard<60):
        return False
    # A tree-contaminated crest can be several metres higher than the
    # roof. Only a substantial single-return set with strong support on
    # both planes can displace a crest by that much. The shadowed eave
    # may retain residual canopy returns even after the class filter.
    canopy=(direct and not pitch and fit>=350 and guard>=90
            and old>2.9*fit and prior>2.9*guard
            and current<fit*.725 and revised<guard*.775
            and inside>fit*.45 and agree>guard*.45)
    if not canopy:
        if inside<fit*(.63 if direct else .72) or agree<guard*(.59 if direct else .63):
            return False
        if current>fit*(.40 if direct else .265) or revised>guard*(.49 if direct else .345):
            return False
    if current>old*.72 or revised>prior*.81:
        return False
    if old_clip-new_clip<(.091 if pitch else .11)*fit or first-second<.056*guard:
        return False
    for i in range((len(proposal)-3)//5):
        slope,h,lo,hi,_=proposal[3+5*i:8+5*i]
        if not 16<=abs(slope)<=91 or h<7 or hi-lo<19:
            return False
        left,right,crest,length,span=metrics[18+5*i:23+5*i]
        if min(left,right)<max(5,.051*fit) or crest<max(4,(hi-lo)*.044) or length<3.39 or span<1.25:
            return False
    return True


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('rows',type=Path)
    parser.add_argument('files',nargs='*',type=Path)
    parser.add_argument('--refine',action='store_true',
                        help='Refine the existing pitched profiles with the DSM alone')
    parser.add_argument('--blocks',type=Path,help='Cache from roof_primary_blocks.py')
    parser.add_argument('--output',required=True,type=Path)
    args=parser.parse_args()
    if not args.files and not args.blocks:
        parser.error('Supply the original DSM and point files or the cached blocks')
    if args.refine and (args.blocks or any(p.suffix.lower()=='.laz' for p in args.files)):
        parser.error('Use surface GeoTIFFs for --refine, keeping point tiles separate')
    start=time.monotonic()
    selected=defaultdict(dict)
    inventory=list(rows(args.rows))
    with TemporaryDirectory() as temp:
        f=build(temp,args.refine)
        if args.blocks:
            from roof_primary_blocks import groups,surface
            for name,parts in groups():
                left,top,grid=surface(args.blocks,name,parts)
                for key,q in raster_fits(grid,left,top,inventory,f,partial=True):
                    selected[key][q[0]]=q
                del grid
        for path in sorted(args.files,key=lambda p:(p.suffix.lower()=='.laz',p.name)):
            method=cloud if path.suffix.lower()=='.laz' else raster
            count=0
            for key,q in method(path,inventory,f):
                count+=1;selected[key][q[0]]=q
            print(path,count,round(time.monotonic()-start,1),flush=True)
    with args.output.open('w') as out:
        for key,v in sorted(selected.items()):
            # The refinement applies trusted() inside solve so a failed
            # whole profile can still be tested for a single local end.
            accepted=list(v.values()) if args.refine else [q for q in v.values() if trusted(q)]
            if accepted:
                out.write(json.dumps([key,accepted],separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
