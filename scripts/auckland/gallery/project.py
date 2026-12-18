"""Approximate camera pose and metric elevations from surveyed control points."""
import numpy as np
from scipy.optimize import least_squares
import math

def frame(theta,pitch,roll):
    s,c=np.sin(theta),np.cos(theta)
    a,b=np.sin(pitch),np.cos(pitch)
    right=np.array([-c,-s,0])
    up=np.array([s*a,-c*a,b])
    fore=np.array([-s*b,c*b,a])
    d,e=np.sin(roll),np.cos(roll)
    return np.stack([e*right+d*up, d*right-e*up, fore])

def project(points,camera,w,h):
    q=(np.asarray(points)-camera[:3])@frame(*camera[3:6]).T
    xy=q[...,:2]/np.maximum(.01,q[...,2,None])
    return xy*camera[6]+np.array([w,h])*.5

def fit(rows,initial,w=1600,h=1200):
    xyz=np.asarray([r[:3] for r in rows])
    xy=np.asarray([r[3:5] for r in rows])
    sigma=np.asarray([r[5] for r in rows])[:,None]
    def residual(cam):
        error=(project(xyz,cam,w,h)-xy)/sigma
        prior=(cam-initial)/np.asarray([5,5,1.3,.39,.24,.048,w*.37])
        return np.r_[error.ravel(),prior]
    camera=least_squares(residual,initial,x_scale='jac',loss='soft_l1',f_scale=1.7)
    return camera.x,project(xyz,camera.x,w,h)-xy

def backproject(xy,camera,plane,axis=1,w=1600,h=1200):
    ray=np.column_stack([(np.asarray(xy)-np.array([w,h])*.5)/camera[6], np.ones(len(xy))])
    directions=ray@frame(*camera[3:6])
    t=(np.asarray(plane)-camera[axis])/directions[:,axis]
    return camera[:3]+directions*t[:,None]

def metric(sample):
    w,h=sample['dimensions']
    q,d=fit(sample['controls'],np.asarray(sample['initial']),w,h)
    err=np.linalg.norm(d,axis=1)
    if len(err)<6 or np.median(err)>w*.013 or np.mean(err<w*.025)<.7 or q[6]<=0:
        raise ValueError("Insufficient alignment for "+sample['file'])
    report=dict(image=sample['file'],pixels=round(float(np.median(err)),2),
        p90=round(float(np.percentile(err,90)),2),observations=len(err))
    x,z,bearing=sample['origin']
    c,s=math.cos(bearing),math.sin(bearing)
    yaw=math.pi-bearing-q[3]
    report['pose']=[x+c*q[0]-s*q[1],z+s*q[0]+c*q[1],yaw,q[4],q[2],
                    math.degrees(2*math.atan2(h*.5,q[6]))]
    out={k:int(v[1:],16) if isinstance(v,str) and v.startswith('#') else v
         for k,v in sample.get('finish',{}).items()}
    # Measurements remain ratios or intervals. Let the current LiDAR
    # eaves, entry chain and local ground set their final placement.
    if 'arcade' in sample:
        a=sample['arcade']
        def at(p):
            return backproject(p,q,a['plane'],w=w,h=h)[:,[0,2]]
        y=at([a['apex']])[0,1]
        pitch=np.abs(np.diff(at(a['heads'])[:,0]))
        unit=np.median(pitch)
        pitch=pitch/np.maximum(1,np.round(pitch/unit))
        out['spacing']=round(float(np.median(pitch)),2)
        out['pediment']=round(float((y-a['eave'])/(a['eave']-a['sill'])),3)
        if not 1.8<=out['spacing']<=5 or not .25<=out['pediment']<=2.6:
            raise ValueError("Arcade dimensions inconsistent")
    return out,report

def main():
    import json,sys
    from pathlib import Path
    rows=json.loads(Path(sys.argv[1]).read_text())
    entries={}
    for r in rows:
        data,report=metric(r)
        print(json.dumps(report))
        entries[r['plan']]=[r['stamp'],data]
    header='// Recovered intervals and estimated finishes from registered public reference views.\n'
    Path(sys.argv[2]).write_text(header+'export const observations='+json.dumps(entries,separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
