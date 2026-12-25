"""Compare exported path profiles against local LINZ class-2 ground points."""
import argparse
from collections import defaultdict
import json
from pathlib import Path

import laspy
import numpy as np


def on_slope(x, z, mesh):
    # Same diagonal and barycentric weights as contours.js.
    a, b = x.astype(int), z.astype(int)
    u, v = x-a, z-b
    return np.where(u+v<=1,
                    mesh[b,a]*(1-u-v)+mesh[b,a+1]*u+mesh[b+1,a]*v,
                    mesh[b+1,a+1]*(u+v-1)+mesh[b,a+1]*(1-v)+mesh[b+1,a]*(1-u))


def collect(src, profiles):
    selected = []
    for chunk in src.chunk_iterator(250000):
        ok = (np.asarray(chunk.classification)==2) & ~np.asarray(chunk.withheld,dtype=bool)
        if not ok.any():
            continue
        x, z = np.asarray(chunk.x)[ok]-1756000, 5919600-np.asarray(chunk.y)[ok]
        keep = np.zeros(len(x),bool)
        for _, _, (a,b,w,h), *_ in profiles:
            keep |= (x>=a)&(x<a+w-1)&(z>=b)&(z<b+h-1)
        if keep.any():
            selected.append(np.column_stack((x[keep],z[keep],np.asarray(chunk.z)[ok][keep])))
    if selected:
        return np.vstack(selected)


def validate(profiles, files):
    rows = defaultdict(list)
    for line in profiles:
        record = json.loads(line)
        x,z,tx,tz,length,_ = record[1]
        # Assign each interval once, to its midpoint's 480 x 720 m tile.
        origin = ((x+tx*length/2)//480*480,(z+tz*length/2+26400)//720*720-26400)
        rows[origin].append(record)
    samples, slopes = [], []
    for path in files:
        with laspy.open(path,laz_backend=laspy.LazBackend.Lazrs) as src:
            h = src.header
            if (round(h.x_max-h.x_min),round(h.y_max-h.y_min))!=(480,720):
                continue
            key = (round(h.x_min-1756000),round(5919600-h.y_max))
            page = rows.pop(key,[])
            if not page:
                continue
            cloud = collect(src,page)
        if cloud is None:
            continue
        for road,(x0,z0,tx,tz,length,half),(a,b,w,h),old,new in page:
            x,z,y = cloud.T
            u = (x-x0)*tx+(z-z0)*tz
            v = (x-x0)*tz-(z-z0)*tx
            mask = (u>=0)&(u<length)&(abs(v)<min(.713,half*.84))
            x,z,y,u,v = (arr[mask] for arr in (x,z,y,u,v))
            if len(x)<5:
                continue
            prior, after = [on_slope(x-a,z-b,np.array(g).reshape(h,w)/64) for g in (old,new)]
            errors = np.column_stack([abs(prior-y),abs(after-y)])
            samples.append(errors)
            print(path.name, road, len(x), np.round(errors.mean(axis=0),4))
            for m in range(int(np.ceil(length))):
                group = (u>=m)&(u<m+1)
                if group.sum()<6 or min((group&(v>0)).sum(),(group&(v<0)).sum())<2:
                    continue
                if np.ptp(v[group])<=.81:
                    continue
                A = np.column_stack((np.ones(group.sum()),u[group],v[group]))
                real, p, q = [np.linalg.lstsq(A,val[group],rcond=None)[0][2] for val in (y,prior,after)]
                slopes.append([abs(real-p),abs(real-q)])
    if not samples:
        raise ValueError('No overlapping class-2 ground samples')
    points = np.vstack(samples)
    better = sum(e[:,1].mean()<e[:,0].mean() for e in samples)
    print(better, 'improved of', len(samples), 'runs')
    print(len(points), 'points with mean absolute height error (m)', points.mean(axis=0))
    if slopes:
        print(len(slopes), 'sections with mean absolute crossfall error', np.mean(slopes,axis=0))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('profiles', type=Path)
    parser.add_argument('laz', nargs='+', type=Path)
    args = parser.parse_args()
    with args.profiles.open() as input_file:
        validate(input_file,args.laz)
