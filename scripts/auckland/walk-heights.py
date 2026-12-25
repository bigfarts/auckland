"""Measure the native 1 metre DEM at short sections of over-steep pedestrian paths."""
import argparse
import base64
import json
import math
from pathlib import Path

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window
from sample import extents


ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'Auckland-data'
cv2.setNumThreads(1)


def pages():
    # A 4.8 x 7.2 km TIFF covers 24 aligned 1.2 km pages. Some TIFFs
    # contain only a few 512 m blocks from the source manifest.
    found = {}
    surveys = json.loads(Path(__file__).with_name('street-surveys.json').read_text())
    for sheet, parts in surveys.items():
        x, z, _, _ = extents(sheet)
        blocks = {n for files in parts.values() if files != 'full' for n in files}
        full = 'full' in parts.values()
        for i in range(4):
            for j in range(6):
                key = f'{x//1200+i}_{z//1200+j}'
                if not full and not any(
                    i*1200-512 < n%10*512 < (i+1)*1200 and
                    j*1200-512 < n//10*512 < (j+1)*1200 for n in blocks
                ):
                    continue
                if (DATA / 'earth' / (key+'.js')).exists():
                    found[key] = sheet
    return dict(sorted(found.items(), key=lambda p: (p[1], p[0])))


def heights(ground, x, z):
    # Native raster samples are at cell centres.
    col, line = x-.5, z-.5
    u, v = col.astype('i4'), line.astype('i4')
    a, b = col-u, line-v
    return ((ground[v,u]*(1-a)+ground[v,u+1]*a)*(1-b) +
            (ground[v+1,u]*(1-a)+ground[v+1,u+1]*a)*b)


def screen(origin, runs, ground, surface, photo):
    # Five cross-path samples at each station. Reject discontinuities
    # and overhead obstructions, even where the DTM looks plausible.
    ax, az, bx, bz, half, step, start, end, peak = np.array([r[2:11] for r in runs]).T
    size = (end-start).astype(int)
    length = np.sqrt((bx-ax)**2+(bz-az)**2)
    tx, tz = (bx-ax)/length, (bz-az)/length
    k = np.repeat(np.arange(len(runs)), size)
    first = size.cumsum()-size
    t = (np.arange(len(k))+.5-first[k]+start[k])*step[k]
    x = ax[k]+tx[k]*t-origin[0]
    z = az[k]+tz[k]*t-origin[1]
    span = np.minimum(half*.84,.713)[k,None]*np.array([-1,-.5,0,.5,1])[None,:]
    X, Z = x[:,None]+tz[k,None]*span, z[:,None]-tx[k,None]*span
    u, v = np.floor(X).astype('i4'), np.floor(Z).astype('i4')
    base, roof = ground[v,u], surface[v,u]
    valid = (base>-.5).all(1)
    clear = valid & (roof>-.5).all(1) & (roof-base<.35).all(1)
    h = heights(ground, X, Z)
    tilt = abs(h[:,4]-h[:,0])/(2*span[:,4])
    ascent = abs(heights(ground,x+tx[k],z+tz[k])-heights(ground,x-tx[k],z-tz[k]))*.5

    def fraction(a):
        return np.add.reduceat(a.astype('f4'),first)/size

    def every(a):
        return np.logical_and.reduceat(a,first)

    # A tag on a carriageway only implies a pavement. Demand stronger
    # photographic support there than on a directly mapped footway.
    bright = grey = even = np.zeros(len(runs))
    if photo is not None:
        rgb = photo[(Z/.6+1).astype('i4'),(X/.6+1).astype('i4')].astype('i2')
        b, g, r = rgb.transpose(2,0,1)
        light = (b+g*6+r*3)//10
        neutral = (g<=r+9) & (np.ptp(rgb,2)<=33)
        bright = fraction(((light>=120)&neutral).mean(1)>=.6)
        grey = fraction(((light>=91)&neutral).mean(1)>=.6)
        even = fraction(neutral.all(1)&(np.ptp(light,axis=1)<48))
    steep = (peak>.189) & (peak<.42)
    natural = every(valid & (tilt<.127) & (ascent<.168) & (np.ptp(h,axis=1)<.185))
    strong = (bright>.66)&(grey>.91)&(even>.42)
    for j in np.flatnonzero(steep & natural & (fraction(clear)>.87)):
        kind = runs[j][0]
        if kind == 'tagged' and not strong[j]:
            continue
        if kind == 'mapped' and (round(float(grey[j]),2)<.53 or round(float(even[j]),2)<.35):
            continue
        yield runs[j]


def posts(row, origin, ground, surface):
    _, _, ax, az, bx, bz, half, step, a, b, *_ = row
    length = math.hypot(bx-ax,bz-az)
    tx, tz = (bx-ax)/length, (bz-az)/length
    left, right = a*step-2.14, b*step+2.14
    x, z = ax-origin[0], az-origin[1]
    start, end = (x+left*tx,z+left*tz), (x+right*tx,z+right*tz)
    low = np.floor(np.minimum(start,end)-1.91).astype(int)
    high = np.ceil(np.maximum(start,end)+1.92).astype(int)
    X, Z = np.meshgrid(np.arange(low[0],high[0]),np.arange(low[1],high[1]))
    S, D = (X-x)*tx+(Z-z)*tz, (X-x)*tz-(Z-z)*tx
    ok = (S>left)&(S<right)&(abs(D)<half+.91)&(X>4)&(X<1196)&(Z>4)&(Z<1196)
    X, Z = X[ok], Z[ok]
    # Centre each integer mesh post on four native cells. Reject the
    # whole post if any of its neighbours is absent or appears elevated.
    col, line = X[:,None]+[-1,0,-1,0], Z[:,None]+[0,0,-1,-1]
    g, roof = ground[line,col], surface[line,col]
    valid = (g>-.5).all(axis=1)&(roof>-.5).all(axis=1)
    valid &= (np.ptp(g,axis=1)<.51)&((roof-g).max(axis=1)<.64)&((roof-g).min(axis=1)>-.63)
    targets = np.rint(g[valid].astype('f8').mean(1)*64).astype(int)
    return np.column_stack(((Z*1201+X)[valid], targets)).tolist()


def measure(cache, stations):
    coverage = pages()
    previous, grids = None, []
    try:
        for line in stations:
            page, runs = json.loads(line)
            if not runs:
                continue
            i, j = map(int, page.split('_'))
            origin = i*1200, j*1200
            sheet = coverage[page]
            if sheet != previous:
                for g in grids:
                    g.close()
                grids = [rasterio.open(cache/s/(sheet+'.tiff')) for s in ('dem','dsm')]
                previous = sheet
            x, z, _, _ = extents(sheet)
            window = Window(origin[0]-x,origin[1]-z,1200,1200)
            ground, surface = (g.read(1, window=window) for g in grids)
            if np.max(ground)<-.5:
                continue
            photo = None
            aerial = DATA / 'detail' / (page+'.js')
            if aerial.is_file():
                px = base64.b64decode(aerial.read_bytes().split(b'"')[3])
                photo = cv2.imdecode(np.frombuffer(px,'u1'),1)
            found = []
            for run in screen(origin, runs, ground, surface, photo):
                points = posts(run, origin, ground, surface)
                if len(points)>=5:
                    found.append([run,points])
            if found:
                print(json.dumps([page,found],separators=(',',':')))
    finally:
        for g in grids:
            g.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pages', action='store_true', help='List covered terrain pages')
    parser.add_argument('cache', nargs='?', type=Path)
    parser.add_argument('stations', nargs='?', type=Path)
    args = parser.parse_args()
    if args.pages:
        print(json.dumps(pages()))
    elif args.cache and args.stations:
        with args.stations.open() as source:
            measure(args.cache, source)
    else:
        parser.error('Specify --pages or <survey root> <stations.jsonl>')
