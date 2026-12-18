"""Retire estimated footpaths where the street already has surveyed ones.

The same side is removed for the whole mapped way, including when that way
crosses a sheet boundary. A parallel path must cover most of the length.
Crossings and short approaches at junctions are insufficient evidence.
"""
import math
import numpy as np
from scipy.spatial import cKDTree
from vectors import lines
from common import E, N


def stations(p, step, offset):
    for (u,v),(x,z) in zip(p,p[1:]):
        dx, dz = x-u, v-z
        length = math.hypot(dx,dz)
        if length < .01:
            continue
        tx, tz = dx/length, dz/length
        n = max(1,math.ceil(length/step))
        for j in range(n):
            f = (j+.5)/n
            yield u-E+f*dx+tz*offset, N-v+f*dz-tx*offset, tx, tz, length/n


def reconcile(root, codes):
    paths, lanes, sections = [], [], []
    for ident, p, tags in lines(root/'ways.gz'):
        if ident not in codes or 'highway' not in tags:
            continue
        width, flags = codes[ident]
        if flags & (2|4|8|16|64):
            continue
        if tags.get('footway') == 'sidewalk' and tags['highway'] == 'footway':
            paths.extend(stations(p,2.21,0))
        elif flags & 768:
            spacing = 1.27 if tags['highway'] in ('primary','secondary') else 2.23
            for sign, bit in ((1,256),(-1,512)):
                if not flags & bit:
                    continue
                start = len(lanes)
                lanes.extend(stations(p,4.08,sign*(width*.005+spacing)))
                if start != len(lanes):
                    sections.append((start,ident,bit))
    if not paths or not lanes:
        return
    track = np.array(paths)
    del paths
    points = np.array(lanes)
    del lanes
    tree = cKDTree(track[:,:2])
    hit = np.zeros(len(points))
    for start in range(0,len(points),100000):
        group = points[start:start+100000]
        d, k = tree.query(group[:,:2],k=3,distance_upper_bound=3.25)
        nearby = track[np.minimum(k,len(track)-1)]
        cosine = np.einsum('ijk,ik->ij',nearby[:,:,2:4],group[:,2:4])
        eligible = (np.abs(cosine)>.883) & (d<3.14)
        hit[start:start+len(group)] = np.any(eligible,axis=1)
    start, ids, sides = np.array(sections).T
    length = np.add.reduceat(points[:,4],start)
    overlap = np.add.reduceat(points[:,4]*hit,start)
    cut = (overlap > length*.78) & (overlap > 8.54)
    for ident, bit in zip(ids[cut],sides[cut]):
        codes[int(ident)][1] &= ~int(bit)
    print('Parallel paths removed',int(cut.sum()),'sides on',len(set(ids[cut])),
          'ways covering',round(length[cut].sum()/1000,1),'km')
