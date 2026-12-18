"""Reconstruct the one-metre surface and reproduce the measured roof envelope."""
import math
import cv2
import numpy as np
from sample import gather

PAD = 80
cv2.setNumThreads(1)


def survey(root, key):
    dem, above, rgb = gather(root, tuple(map(int,key.split('_'))), PAD, False)
    height = above + cv2.resize(dem, above.shape[::-1]) + .16
    r,g,b = cv2.split(rgb)
    foliage = ((g>r*1.105)&(g>b*1.26)).astype(np.uint8)
    leaves = cv2.resize(foliage, above.shape[::-1], interpolation=cv2.INTER_NEAREST)
    valid = np.isfinite(height) & (above>1.76) & (leaves==0)
    return height,valid.view(np.uint8)


def roof(ring, shape, drop, x, z):
    """As in architecture-ridges.js, with the lower corner of this ring as origin."""
    center = ring.min(axis=0)
    dx,dz = x-center[0],z-center[1]
    angle = math.pi*shape[0]/720
    c,s = math.cos(angle),math.sin(angle)
    result = np.full_like(x, -drop, dtype=np.float64)
    for i in range(1,len(shape),5):
        d,h,start,end,off = shape[i:i+5]
        ux,uz,vx,vz = (-s,c,c,s) if d<0 else (c,s,-s,c)
        q = (ring-center) @ [ux,uz]
        u,v = dx*ux+dz*uz,dx*vx+dz*vz
        dist = np.abs(v-.1*off)
        if .1*start>q.min()+.052:
            dist = np.maximum(dist,.1*start-u)
        if .1*end<q.max()-.052:
            dist = np.maximum(dist,u-.1*end)
        result = np.maximum(result,.1*h-.01*abs(d)*dist)
    return result


def plant_ok(ring, before, after, drop, plant):
    if not plant:
        return True
    angle = plant[0]*math.pi/720
    c,s = math.cos(angle),math.sin(angle)
    for i in range(1,len(plant),5):
        x,z,w,b,_ = plant[i:i+5]
        a = np.array([0,-1,1,1,-1])*max(.64,.05*w)
        d = np.array([0,-1,-1,1,1])*max(.64,.05*b)
        xx = .1*x + c*a - s*d
        zz = .1*z + c*d + s*a
        delta = roof(ring,before,drop,xx,zz)-roof(ring,after,drop,xx,zz)
        if max(abs(delta))>.021:
            return False
    return True
