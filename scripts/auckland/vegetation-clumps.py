"""Short planted runs along public parcel fronts, Auckland 2024-25.

python3 scripts/auckland/vegetation-clumps.py /path/to/city [--check]

Reuses the same colour and first-return sources as vegetation-shrubs.py.
Patches may be a clipped corner, a low flower bed or several overlapping
shrubs. The survey does not identify species. A wall on its own, a lawn
and a mature tree's perimeter are insufficient evidence of a garden.
"""
from pathlib import Path
import argparse
import base64
import math
import runpy
import struct
import time

import cv2
import numpy as np

from pack import DEST, read_data, decode
from sample import SPAN, tag

source = runpy.run_path(str(Path(__file__).with_name('vegetation-shrubs.py')))
PAD, SIZE = source['PAD'], source['SIZE']
TARGET = DEST.parent / "src/auckland/vegetation-clump-data.js"


def frontages(key):
    data = read_data(DEST / "parcels" / (tag(key) + ".js"))
    parcel = np.frombuffer(data, dtype=source['PARCEL'])
    lines = np.rint((parcel["points"].astype("f8") * .05 + PAD - .5) * 8).astype("i4")
    front = lines[parcel["kind"] == 1]
    if not len(front):
        return
    land = np.zeros((SIZE, SIZE), "u1")
    cv2.polylines(land, front, False, 1, 11, cv2.LINE_8, 3)
    other = land.copy()
    cv2.polylines(land, lines, False, 2, 1, cv2.LINE_8, 3)
    land[other==0] = 0
    return land


def open_land(key):
    # Work only in the outer strip along a public street. Use current
    # footprints and access links to discard completely hidden returns.
    _, _, _, trees, data = decode(DEST/'sheets'/(tag(key)+'.js'))
    open_strip = np.zeros((SIZE,SIZE),'u1')
    paths = []
    for _, kind, width, _, flags, _, name, points, *_ in data['r']:
        if flags & 6 or kind not in (3,4,5,6,7,8,9,11,12,13,14,21):
            continue
        p = np.rint((np.asarray(points).reshape(-1,2)*.05 + PAD - .5)*8).astype('i4')
        if kind <= 8:
            if flags & 128:
                cv2.polylines(open_strip,[p],False,1,round(width*.01+17),cv2.LINE_8,3)
            paths.append((p,round(width*.01+3.4)))
        else:
            paths.append((p,max(1,round(width*.01))))
    if not open_strip.any():
        return
    for p, width in paths:
        cv2.polylines(open_strip,[p],False,0,width,cv2.LINE_8,3)
    for _, points, *_ in data['b']:
        p = np.rint((np.asarray(points).reshape(-1,2)*.1 + PAD - .5)*8).astype('i4')
        cv2.fillPoly(open_strip,[p],0,cv2.LINE_8,3)
    # Preserve stems from the main tree solver. This is only a coarse
    # exclusion. Check current stem radii, fixtures and paving at build time.
    for t in trees.tolist():
        x, z = t[0]+256*t[1], t[2]+256*t[3]
        cv2.circle(open_strip,(x+PAD,z+PAD),1,0)
    return open_strip


def window(height, rgb, land, room):
    b, g, r = rgb.astype("i2").transpose(2, 0, 1)
    leaf = 2*g - r - b
    # A muted dark green is common on the shadow side of a hedge.
    # Reject blue shadows, bright lawns, roofs and isolated returns.
    core = ((g > 25) & (g < 134) & (g-r >= 4) & (g-b >= 6) &
            (leaf > 15) & (r > b*.69) & (height >= .47) & (height <= 3.55))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core.astype('u1'), 8)
    ids = np.unique(labels[(land == 1) & (room == 1) & core & (height > .61) & (leaf > 19)])
    ids = ids[(stats[ids, 4] >= 3) & (stats[ids, 4] <= 88)]
    # Classify on the native metre grid. One component may follow a
    # long garden screen, so fit the axis first and split at short runs.
    for q in ids:
        x, z, w, d, count = stats[q].tolist()
        if x < 2 or z < 2 or x+w > SIZE-2 or z+d > SIZE-2:
            continue
        iy, ix = np.where(labels[z:z+d, x:x+w] == q)
        ix += x
        iy += z
        dx, dz = ix - ix.mean(), iy - iy.mean()
        angle = .5*math.atan2(2*(dx*dz).sum(), (dx*dx-dz*dz).sum())
        axis = dx*math.cos(angle)+dz*math.sin(angle)
        n = max(1, math.ceil((np.ptp(axis)+.8)/7.4))
        owner = np.clip(np.floor((axis-axis.min()+.4)*n/(np.ptp(axis)+.8)),0,n-1)
        for k in range(n):
            t = owner == k
            if t.sum() < 3:
                continue
            yield ix[t], iy[t]


def extract(height, rgb, land, room, u, v):
    support = room[v, u]
    if len(u) < 5 or support.mean() < .55:
        return
    b, g, r = rgb[v, u].astype('i2').T
    leaf = 2*g-r-b
    y = height[v, u]
    mid = g.mean()
    cover = land[v, u]
    if (np.mean(cover > 0) < .521 or np.sum(cover == 1) < 2 or
        np.mean(cover == 1) < .24 or mid >= 126 or leaf.mean() < 21.45 or
        (g-r).mean() < 6.3 or (np.mean(g < 112) < .29 and leaf.mean() < 26)):
        return
    peak = y.max()
    if peak < .741 or y.mean() < .67 or g.std() < 7.3:
        return
    left, top = u.min()-1, v.min()-1
    right, bottom = u.max()+2, v.max()+2
    mask = np.zeros((bottom-top,right-left),'u1')
    mask[v-top,u-left] = 1
    collar = cv2.dilate(mask,None) > mask
    edge = height[top:bottom,left:right][collar]
    if (np.mean(edge < .53*peak) < (.22 if len(u)>6 else .39) or np.mean(edge > 3.59) > (.44 if len(u)>6 else .27) or
        np.mean(edge > .82*peak) > (.71 if len(u)>6 else .48)):
        return
    # Fit a principal axis and centre biased towards the high, green core.
    weight = np.minimum(y,1.56)*np.minimum(leaf,32)
    cx, cz = np.average(u,weights=weight), np.average(v,weights=weight)
    dx, dz = u-cx, v-cz
    angle = .5*math.atan2(2*(dx*dz).sum(),(dx*dx-dz*dz).sum())
    tx, tz = math.cos(angle), math.sin(angle)
    axis, cross = tx*dx+tz*dz, tx*dz-tz*dx
    length, width = np.ptp(axis)+.84, np.ptp(cross)+.82
    if (width < 1.36 or length > 8 or len(u) < .455*length*width or
        np.min(dx*dx+dz*dz) > .96):
        return
    x, z = cx-PAD+.5, cz-PAD+.5
    if not (0 <= x < SPAN and 0 <= z < SPAN):
        return
    # Narrow, even-height returns near a screen can also be a
    # balustrade with a lawn shadow. Require extra colour or relief.
    rise = .32*peak + .68*y.mean()
    jitter = y.std()
    colour = leaf.mean()
    if rise < 2.14 and width < 2.72 and jitter < .33 and colour < 27.2:
        return
    if jitter < .245 and colour < 25.7:
        return
    if width < 1.94 and (len(u) < 7 or jitter < .33 or colour < 24):
        return
    if len(u) < 8 and colour < 23.45:
        return
    even = jitter < .18*rise and length > width*1.64
    # source.py subtracts 16 cm before square-root packing the DSM.
    return x, z, angle, length, width, rise+.16, even, mid


def patches(root, key):
    land = frontages(key)
    if land is None:
        return
    room = open_land(key)
    if room is None:
        return
    height, rgb = source['surfaces'](root,key)
    for u, v in window(height,rgb,land,room):
        row = extract(height,rgb,land,room,u,v)
        if row is not None:
            yield row


def encode(rows):
    buf = bytearray()
    # Five bytes per patch. The offset uses 30 cm cells and the axis
    # uses 16 undirected bins. Reserve the top two bits for broad
    # appearance and evenness rather than trying to encode a species.
    for x,z,angle,length,width,height,even,mid in rows:
        ux, uz = int(x/.3), int(z/.3)
        direction = round(angle*16/math.pi)&15
        h = min(15,max(0,round((height-.78)/.18)))
        length = min(15,max(0,round((length-1.73)/.4)))
        width = min(3,max(0,round((width-1.4)/.57)))
        buf.extend(struct.pack('<IB',ux|(uz<<12)|(direction<<24)|(h<<28),
            length|(width<<4)|(int(even)<<6)|(int(mid<94)<<7)))
    return base64.b64encode(buf).decode()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root",type=Path)
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--output",type=Path,default=TARGET)
    parser.add_argument("--tiles",type=Path)
    opt=parser.parse_args()
    selected=set(opt.tiles.read_text().split()) if opt.tiles else None
    if selected and opt.output==TARGET:
        parser.error("Specify a temporary output for a partial survey")
    keys=[tuple(map(int,p.stem.split('_'))) for p in (DEST/'parcels').glob('*.js')
        if not selected or p.stem in selected]
    keys.sort(key=lambda k:(k[0]//4,k[1]//6,k[0],k[1]))
    start=time.monotonic()
    pages={}
    count=0
    for i,key in enumerate(keys,1):
        rows=list(patches(opt.root,key))
        if rows:
            pages[key]=encode(rows)
            count+=len(rows)
        if selected or i%100==0:
            print(i,'/',len(keys),tag(key),len(rows),count,'groups',round(time.monotonic()-start,1),'s',flush=True)
    if not pages:
        parser.error("No groups. Check the survey files")
    text = "// Generated by scripts/auckland/vegetation-clumps.py\nexport default {\n"
    for key in sorted(pages):
        text+=f'  "{tag(key)}":"{pages[key]}",\n'
    text+="}\n"
    print(len(pages),"sheets,",count,"groups,",len(text),"bytes")
    if opt.check:
        if opt.output.read_text()!=text:
            raise SystemExit('Garden measurements changed')
    else:
        opt.output.write_text(text)


if __name__=="__main__":
    main()
