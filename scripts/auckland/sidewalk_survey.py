"""Measure kerbside footpaths with turf behind, using the LINZ Auckland
urban ortho60 cache. Measure the full signed way in its OSM direction.
Do not store imagery. Run before sidewalk-fit.mjs.

python scripts/auckland/sidewalk_survey.py CACHE /tmp/walks.json
"""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np

from forecourt_survey import catalog, image, objects, SPAN, tiles

# Distances from the seal, in metres. The .30 m stencil interpolates
# the .60 m survey. It is not an estimate of survey precision.
step = 1.53
d = np.arange(-6, 24, dtype=np.float32) * .3
options = np.arange(3, 17, dtype=np.int32)


def sample(root, key, x, z):
    rgb = np.zeros((*x.shape, 3), np.uint8)
    xlow, xhigh, zlow, zhigh = x.min(), x.max(), z.min(), z.max()
    for layer, name, left, top, w, h in catalog(root)[key]:
        if layer != 'urban' or xhigh < left or xlow >= left+w or zhigh < top or zlow >= top+h:
            continue
        tile = image(root / 'ortho60' / (name + '.webp'))
        if tile is None:
            continue
        ok = ((x >= left) & (x < left+w) & (z >= top) & (z < top+h)).any(axis=1)
        if not ok.any():
            continue
        a = (x[ok]-left)*(tile.shape[1]/w)-.5
        b = (z[ok]-top)*(tile.shape[0]/h)-.5
        dst = rgb[ok]
        cv2.remap(tile, a, b, cv2.INTER_LINEAR, dst=dst, borderMode=cv2.BORDER_TRANSPARENT)
        rgb[ok] = dst
    return rgb


def profiles(source):
    # Apply the same endpoint normals as the public walk renderer.
    ids, edges = [], []
    for shape in objects(source)['r']:
        uid, kind, width, lanes, flags, speed, name, line = shape[:8]
        if kind not in (5, 6, 7) or flags & 95 or not flags & 128 or speed > 65 or (flags >> 10 & 3) == 2:
            continue
        path = np.array(line, np.float64).reshape(-1, 2) * .05
        seg = np.diff(path, axis=0)
        dl = np.linalg.norm(seg, axis=1)
        if dl.sum() < .02:
            continue
        tangent = np.vstack((path[1:], path[-1:])) - np.vstack((path[:1], path[:-1]))
        normal = tangent[:, ::-1] * [1, -1] / np.maximum(.001, np.linalg.norm(tangent, axis=1)[:, None])
        for sign in (1, -1):
            p = path + normal * (sign * width * .005)
            ids.extend([sign*uid]*len(dl))
            edges.append(np.column_stack((p[:-1],p[1:],sign*normal[:-1],sign*normal[1:],path[:-1],path[1:],dl)))
    if not ids:
        return
    edges = np.vstack(edges)
    ids = np.asarray(ids, dtype='i8')
    lengths = edges[:,-1]
    reps = np.ceil(lengths / step).astype('i4')
    idx = np.repeat(np.arange(len(lengths)), reps)
    first = np.cumsum(reps) - reps
    t = ((np.arange(len(idx)) - first[idx] + .5) / reps[idx])[:,None]
    p = edges[idx,:12:4] * (1-t)+edges[idx,2:12:4] * t
    q = edges[idx,1:12:4] * (1-t)+edges[idx,3:12:4] * t
    keep = (p[:,2] >= 0) & (p[:,2] < SPAN) & (q[:,2] >= 0) & (q[:,2] < SPAN)
    p, q, idx = p[keep], q[keep], idx[keep]
    if not len(p):
        return
    x, z = p[:,0,None] + p[:,1,None]*d, q[:,0,None] + q[:,1,None]*d
    return ids[idx], lengths[idx]/reps[idx], x.astype('f4'), z.astype('f4')


def features(bgr):
    # A kerb, parked car or driveway can be bright. Seek a sustained
    # row of concrete with a darker inside and a green far shoulder.
    blue, green, red = bgr.astype(np.float32).transpose(2, 0, 1)
    y = .223*red + .672*green + .105*blue
    colour = bgr.max(2) - bgr.min(2)
    warm = (green-red*.65-blue*.35)
    neutral = (colour < 8+.116*y) & (warm < 6.1)
    grass = (green > red*1.021) & (green>blue*1.083) & (warm>5.5) & (y>42)
    road = np.median(y[:,:5], axis=1)
    strong = (neutral & (y>=99) & (y<230) & (y >= road[:,None]*1.068+9) &
              (road[:,None]>52)&(road[:,None]<174))
    hard = neutral & (y>82) & (y<231)
    inside = 6+options
    def around(v,j):
        return v[:,inside+j].astype(np.float32)
    middle = around(strong,0) + around(strong,-1)+around(strong,1)
    clear = around(hard,0) + around(hard,-1)+around(hard,1)
    left = around(grass,-4) + around(grass,-5)
    right = around(grass,4) + around(grass,5)
    peak = (around(y,0) + around(y,-1)+around(y,1))/3
    a,b = (around(y,-4)+around(y,-5))*.5, (around(y,4)+around(y,5))*.5
    crest = peak-(a+b)*.5
    support=((middle>=2) & (clear>=3) & ((left+right)>0) & (crest>8))
    route = (crest>11) & (clear>=2) & (peak>106) & (peak>road[:,None]*.87+13) & (peak<230)
    bright = route & ((left+right)>0) & (middle>=1)
    profile = np.concatenate((support, bright, strong, grass, hard), axis=1)
    return profile.astype('f4')


def fit(row):
    length = row[0]
    if length < 35:
        return
    field = row[1:] / length
    n = len(options)
    # Reject a second, distinct path outside the strip. In particular
    # do not turn a parking bay into a kerbside pedestrian route.
    evidence = (field[:n] + field[n:2*n]) * .5
    if evidence[:3].max() < .11 or evidence[5:].max() > .5 * evidence[:3].max():
        return
    bright, grass, hard = field[n*2:].reshape(3, len(d))
    rim, back = slice(7,12), slice(13,18)  # .3..1.5 m and 2.1..3.3 m
    if hard[rim].mean() < .58 or grass[rim].mean() > .15 or bright[rim].mean() < .30:
        return
    if grass[back].mean() < .30:
        return
    # Estimate the outer shoulder from the first turf-dominant return.
    # Use the same range as the fitted walk by commercial forecourts.
    end = np.flatnonzero(hard[11:16] < grass[11:16])
    if not len(end):
        return
    target = round(float(np.clip(.5 * (1.5 + .3 * end[0]), 1.02, 1.18)), 2)

    def local(values, centre):
        return np.interp([centre-.3, centre, centre+.3], d, values).mean()

    # The actual strip must also improve on the default public verge.
    gains = [local(v,target)-local(v,2.23) for v in (bright, hard, -grass)]
    if gains[0] < .14 or gains[1] < .20 or gains[2] < .20:
        return
    return dict(target=target, length=round(float(length),2),
                concrete=round(float(gains[1]),3), turf=round(float(gains[2]),3))


def main(root, output):
    records = {}
    keys = {}
    for source in sorted(tiles.glob('*.js')):
        pix = profiles(source)
        if pix is None:
            continue
        i,j = key = tuple(map(int,source.stem.split('_')))
        uid, w, x, z = pix
        data = features(sample(root,key,x+i*SPAN,z+j*SPAN))
        start = np.r_[0, np.nonzero(np.diff(uid))[0]+1]
        length = np.add.reduceat(w,start)
        means = np.add.reduceat(data*w[:,None],start,axis=0)
        for token, row in zip(uid[start], np.c_[length, means]):
            records.setdefault(int(token), np.zeros_like(row))[:] += row
            keys.setdefault(int(token), set()).add(source.stem)
    out = {}
    for token, row in records.items():
        fitment = fit(row)
        if fitment:
            fitment['keys'] = sorted(keys[token])
            out[token] = fitment
    output.write_text(json.dumps(out, separators=(',', ':'), sort_keys=True))
    print('Potential kerbside walks', len(out))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    main(args.root, args.output)
