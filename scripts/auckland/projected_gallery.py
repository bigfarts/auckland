"""Inspect the visible evidence without exposing the fifth of the image reserved for testing."""
from argparse import ArgumentParser
import json
from pathlib import Path
import cv2
import numpy as np
from width_survey import palette


def tile(q, photo):
    g, p = q['garage'], q['route']
    x, z = np.array([g['x'], g['z']])-np.array(q['key'].split('_'), int)*1200
    nx, nz = g['nx'], g['nz']
    dx, dz = p['bx']-p['ax'], p['bz']-p['az']
    length = dx*nx+dz*nz
    turn = dx*nz-dz*nx
    a, b = int(x/.6), int(z/.6)
    # The centre for the padded aerial is in the unpadded pixel frame.
    j, i = np.mgrid[b-49:b+50, a-49:a+50]
    chip = photo[j+1, i+1]
    hold = (i+3*j) % 5 == 4
    crop = chip.copy()
    v, u = j[hold], i[hold]
    # No cardinal neighbour is in the same held-out subset.
    crop[hold] = np.mean([photo[v+1, u], photo[v+1, u+2],
                          photo[v, u+1], photo[v+2, u+1]], axis=0)
    scale = max(.092, (length+1.82)/174)
    line, col = np.mgrid[:264, :236]
    d, t = (line-90.)*scale, (col-118.)*scale
    sx = ((x+t*nz+d*nx)/.6-.5-a+49).astype('f4')
    sy = ((z-t*nx+d*nz)/.6-.5-b+49).astype('f4')
    out = cv2.remap(crop, sx, sy, cv2.INTER_LINEAR)
    width = round(g['w']*.5/scale)
    cv2.line(out, (118-width, 90), (118+width, 90), (30,213,253), 1)
    for delta in [-p['half'],p['half']]:
        for h in np.arange(.48,length+.02,.71):
            u = round(118+(delta+turn*h/length)/scale)
            v = round(90+h/scale)
            cv2.circle(out,(u,v),1,(249,251,69),-1)
    cv2.rectangle(out,(0,0),(125,18),(0,0,0),-1)
    code = 'W' if not q['sign'] else 'F'
    cv2.putText(out,str(q['id'])+' '+code+str(q['levels']),(2,14),cv2.FONT_HERSHEY_SIMPLEX,.48,(255,255,255),1,cv2.LINE_AA)
    return out


def review(source, directory):
    rows = json.loads(source.read_text())
    rows.sort(key=lambda q: (q['key'], q['id']))
    directory.mkdir(exist_ok=True)
    key = None
    for page in range(0,len(rows),24):
        image = np.zeros((1056,1416,3),dtype='u1')
        for k,q in enumerate(rows[page:page+24]):
            if q['key'] != key:
                key = q['key']
                photo = palette.read_page(key,1)
            x, z = 236*(k%6), 264*(k//6)
            image[z:z+264, x:x+236] = tile(q,photo)
        cv2.imwrite(str(directory/f'{page//24}.jpg'),image)


if __name__ == '__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('source', type=Path)
    p.add_argument('directory', type=Path)
    review(**vars(p.parse_args()))
