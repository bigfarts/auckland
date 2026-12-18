"""Survey-to-photo registration. Coordinates in local wall frame u (right), d (inward), y (NZVD)."""
import json, math, argparse
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

def basis(edge):
    a,b=np.array([edge['start'],edge['end']],float)
    dx,dz=(b-a)/np.linalg.norm(b-a)
    return a,np.array([[dx,dz],[dz,-dx]])

def matrix(p):
    u,d,y,yaw,pitch,roll,fx,aspect,cx,cy=p[:10]
    shear=p[10] if len(p)>10 else 0
    s,c=np.sin(yaw),np.cos(yaw)
    a,b=np.sin(pitch),np.cos(pitch)
    k,r=np.sin(roll),np.cos(roll)
    right=np.array([c,-s,0.])
    fore=np.array([s*b,c*b,a])
    up=np.array([-s*a,-c*a,b])
    rot=np.stack([r*right+k*up,k*right-r*up,fore])
    k=np.array([[fx,fx*aspect*shear,cx],[0,fx*aspect,cy],[0,0,1.]])
    return k@np.column_stack([rot,-rot@p[:3]])

def map2(M,points):
    p=np.asarray(points)
    proj=p@M[:,:-1].T+M[:,-1]
    return proj[...,:2]/proj[...,2:]

def wallmap(p,wall):
    # [u0,d0,u1,d1] anchors the physical wall face. Keep u in original outline metres.
    a,b,c,d=wall
    slope=(d-b)/(c-a)
    return matrix(p)@np.array([[1.,0,0],[slope,0,b-slope*a],[0,1.,0],[0,0,1.]])

def rows_of(ctrl):
    # [u,d,y,px,py,measurement sigma]. A null U or Y defines a whole line, not a fabricated corner.
    rows=np.asarray(ctrl,float)
    row=rows[:,:3].copy()
    axis=np.isnan(row)
    if (axis[:,1].any() or (axis.sum(axis=1)>1).any() or
          not np.isfinite(rows[:,3:]).all() or not (rows[:,5]>0).all()):
        raise ValueError('Each control requires a point or single-axis line and a positive uncertainty')
    row[axis]=0
    return row,axis,rows[:,3:5],rows[:,5]

def errors(cam,parts):
    row,axis,xy,sigma=parts
    M=matrix(cam)
    ph=row@M[:,:3].T+M[:,3]
    diff=ph[:,:2]/ph[:,2:]-xy
    moving=axis.any(axis=1)
    # A projected survey line supplies a perpendicular residual only.
    h=axis[moving]@M[:,:3].T
    r=ph[moving]
    n=np.column_stack([r[:,1]*h[:,2]-r[:,2]*h[:,1],r[:,2]*h[:,0]-r[:,0]*h[:,2]])
    n/=np.maximum(1.e-9,np.linalg.norm(n,axis=1,keepdims=True))
    diff[moving]=n*np.sum(diff[moving]*n,axis=1,keepdims=True)
    return diff

def directions(cam,lines):
    # Residual in radians for each observed projected axis. The dot product with
    # the line normal also works for points at infinity on rectified pictures.
    vectors=lines[:,:3]@matrix(cam)[:,:3].T
    v=vectors[:,:2]-lines[:,3:5]*vectors[:,2,None]
    length=np.maximum(np.linalg.norm(v,axis=1),1e-7)
    return (lines[:,5]*v[:,1]-lines[:,6]*v[:,0])/length

def fit(ctrl,initial,scale,axes=None):
    p0=np.asarray(initial,float)
    scale=np.asarray(scale,float)
    parts=rows_of(ctrl)
    lines=np.asarray(axes,float) if axes else None
    def loss(t):
        cam=p0+t*scale
        raw=errors(cam,parts)/parts[-1][:,None]
        axis=[] if lines is None else directions(cam,lines)/lines[:,7]
        return np.r_[raw.ravel(), t,axis]
    sol=least_squares(loss,np.zeros(len(p0)),bounds=(-3.5,3.5),x_scale='jac',loss='soft_l1',f_scale=1.8)
    p=p0+scale*sol.x
    if not sol.success or p[6]<=0 or p[1]>=0:
        raise ValueError('The fitted camera is inadmissible')
    return p,np.linalg.norm(errors(p,parts),axis=1)

def coordinates(q,p):
    a,b,c,d=q['wall']
    o,A=basis(q['outline'])
    convert=lambda coords: np.asarray(coords)@A+o
    def depth(u): return b+(d-b)*(u-a)/(c-a)
    ends=convert([[a,b],[c,d]])
    eye=convert(p[:2])
    x0,z0=A[0]
    yaw=-(math.atan2(z0,x0)+p[3])
    yaw=(yaw+math.pi)%(2*math.pi)-math.pi
    W,H=q['dimensions']
    pose=[*eye,yaw,p[4],p[2],math.degrees(2*math.atan2(H/2,p[6]*p[7]))]
    homography=wallmap(p,q['wall'])
    homography/=homography[2,2]
    return dict(pose=pose,roll=p[5],fx=p[6],fy=p[6]*p[7],principal=p[8:10].tolist(),
                **({'shear':p[10]} if len(p)>10 else {}),
                start=ends[0].tolist(),end=ends[1].tolist(),wallToPixel=homography.tolist())

def measure_result(q,measure,cam):
    a,b,c,d=q['wall']
    per=math.hypot(c-a,d-b)/(c-a)
    inv=np.linalg.inv(wallmap(cam,q['wall']))
    obs=[]
    for rn,row in enumerate(measure['rows']):
        centers=[]
        for an,ap in enumerate(row['apertures']):
            quad=map2(inv,ap['quad'])
            u=(quad[0,0]+quad[3,0])*0.5
            v=(quad[1,0]+quad[2,0])*0.5
            head=quad[:2,1].mean()
            sill=quad[2:,1].mean()
            centers.append((u+v)*.5)
            obs.append(dict(row=rn,unit=an,u0=float(u),u1=float(v),width=(v-u)*per,height=head-sill,
                            sill=sill,head=head,skew=max(np.ptp(quad[:2,1]),np.ptp(quad[2:,1]),np.ptp(quad[[0,3],0]),np.ptp(quad[1:3,0]))))
    arches=[]
    for an,arc in enumerate(measure['arches']):
        x,y=arc['crown']
        rx,ry=arc['radii']
        pc,pl,pr=map2(inv,[[x,y],[x-rx,y+ry],[x+rx,y+ry]])
        arches.append(dict(unit=an,u=pc[0],width=(pr[0]-pl[0])*per,crown=pc[1],rise=pc[1]-(pl[1]+pr[1])*.5))
    return obs,arches

def load(p):
    return json.loads(Path(p).read_text())

def summarize(ctrls):
    for q in ctrls:
        p,e=fit(q['controls'],q['initial'],q['prior'],q.get('directions'))
        result=coordinates(q,p)
        hold=np.linalg.norm(errors(p,rows_of(q['check'])),axis=1) if q.get('check') else []
        print(q['fid'],'cam',np.round(p,4),'viewer',np.round(result['pose'],4))
        print('e',np.round(e,1),'median/p90',np.percentile(e,[50,90]).round(1),'check',np.round(hold,1))
