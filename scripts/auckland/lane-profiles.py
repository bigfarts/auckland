"""Replay clipped lanes and mapped walking margins in the local wall frame."""
import argparse
import base64
import gzip
import struct
from importlib import import_module
import json
from pathlib import Path
import subprocess

import numpy as np
from shapely import LineString, Polygon, points, distance

base = import_module('berm-profiles')


def profile(key, rows):
    i, j = (int(q) for q in key.split('_'))
    # Read the source outlines directly and consume the same splices
    # that are applied in both of the archive decoders.
    data = (base.root / 'Auckland-data/sheets' / (key + '.js')).read_text()
    plain = gzip.decompress(base64.b64decode(data.split('"')[3]))
    obj = json.loads(plain[-struct.unpack_from('<I', plain, 16)[0]:])
    origin = np.array([i,j]) * 1200

    def path(coords, scale):
        return np.reshape(coords, (-1,2)) * scale + origin

    roads, rings, _, _, fit = rows
    way, walk = [next(q for q in obj['r'] if q[0] == w[0]) for w in roads[:2]]
    before, after = [], []
    for a, b, count, code, edits in rings:
        raw = obj['c'][a][b]
        h = 0
        for v in raw:
            h = ((h ^ v) * 16777619) & 0xffffffff
        assert h == code and count == len(raw)
        before.append(LineString(path(raw,.02)))
        for start, remove, new in edits:
            raw[2*start:2*(start+remove)] = new
        ring = path(raw,.02)
        assert Polygon(ring).is_valid and np.allclose(ring[0],ring[-1])
        after.append(LineString(ring))
    return path(way[7],.05), path(walk[7],.05), before, after, fit


def street():
    js = ("import {laneProfiles} from './src/auckland/streetscape-lane-survey.js'\n"
          "console.log(JSON.stringify(laneProfiles))")
    source = subprocess.check_output(['node','--input-type=module','-e',js],cwd=base.root)
    rows = json.loads(source)
    left, right = (profile(key, rows[key]) for key in ('-8_-2','-7_-2'))
    assert left[-1]['width'] == right[-1]['width']
    assert np.allclose(left[0][2:], right[0][:-1])
    way = np.vstack((left[0][:-1],right[0][-2:]))
    # Check the seam on the true station, omitting the clipped borders.
    seam = LineString([[-8400,-1606],[-8400,-1585]])
    contact = [side[3][0].intersection(seam) for side in (left,right)]
    assert contact[0].hausdorff_distance(contact[1]) < .021
    print('seam m', round(contact[0].hausdorff_distance(contact[1]),5))
    return way, (left,right)


def sections(way, cloud, pair):
    home = json.loads((base.here / 'covered-rows.json').read_text())
    x,z,c,s = next(a for a in home if a['id'] == 3743973)['base']
    frame, origin = np.array([[c,s],[s,-c]]), np.array([x,z])
    u,w = ((way-origin) @ frame).T
    ground = cloud[cloud[:,3] == 2]
    xy, samples = ground[:,:2], ground[:,[2,4]]
    tree = base.cKDTree(xy)
    along = np.arange(-91.,20.,.5)
    middle = origin + np.c_[along,np.interp(along,u,w)] @ frame
    tangent = np.column_stack([np.gradient(axis) for axis in middle.T])
    tangent /= np.linalg.norm(tangent,axis=1)[:,None]
    normal = np.c_[tangent[:,1], -tangent[:,0]]
    slots = np.array([base.section(q,t,n,xy,samples,tree)
                      for q,t,n in zip(middle,tangent,normal)])
    near, far = slots[:,0,0], -slots[:,1,0]
    # Omit junctions and low-contrast crossings. In the tree shadow
    # behind a kerb, the next clear return can be on a retaining bank.
    clean = (slots[:,:,1].min(axis=1)>.058) & (near>1.65) & (far>1.72) & (far<3.95)
    ranges = (((along>=-85)&(along<=-76)) | ((along>=-61)&(along<=-44))
              | ((along>=-31)&(along<=14)))
    through = clean & ranges & (near<3.49)
    bay = (along>=-74)&(along<=-65)&(near>3.95)&(far<3.59)&(slots[:,:,1].min(1)>.036)
    for keep,label in [(through,'through'),(bay,'pocket')]:
        widths = near[keep]+far[keep]
        print(label, len(widths), 'median m',round(np.median(widths),4))
    assert abs(np.median((near+far)[through])-pair[0][-1]['width']*.01)<.114
    assert 7.79 < np.median((near+far)[bay]) < 8.24
    clips = middle[:,None,:]+normal[:,None,:]*slots[:,:,0,None]
    for side,label in [(2,'prior'),(3,'fitted')]:
        errors = []
        for page,select in zip(pair,(clips[:,:,0]<-8400,clips[:,:,0]>=-8400)):
            locations = clips[select & (through|bay)[:,None]]
            errors.extend(distance(points(locations),page[side][0]))
        print(label,len(errors),'median / p90 m',np.round(np.quantile(errors,[.5,.9]),4))
    assert np.median(errors)<.141 and np.quantile(errors,.9)<.31
    # Reflective centre stroke and the transverse give-way bar.
    uu,ww = ((xy-origin) @ frame).T
    high = ground[:,4]>2650
    bars = pair[1][-1]['bars'][0]
    for k,subset in [('white',(uu>-6)&(uu<19.2)&(abs(ww+9.72)<.36)),
                     ('bars',(uu>19.2)&(uu<21.5)&(ww>-9.8)&(ww<-5))]:
        line = LineString(np.reshape(bars[k][0],(-1,2)))
        errors = distance(points(xy[high&subset]),line)
        print(k,len(errors),'median m',round(np.median(errors),4))
        assert len(errors)>=26 and np.median(errors)<.119


def trees(pair,cloud):
    for _,walk,_,lines,q in pair:
        for x,z,y,h,r,kind,*attributes in q['stems']:
            d = np.hypot(cloud[:,0]-x,cloud[:,1]-z)
            if kind == 4:
                form, dx, dz = attributes
                assert form == 'plume'
                crown = (d<2.90)&(cloud[:,3]==5)&(cloud[:,2]>24.70)
                foot = (d<1.)&(cloud[:,3]==2)
                assert np.linalg.norm(np.median(cloud[crown,:2],axis=0)-[x+dx,z+dz])<.06
            else:
                crown = (d<2.33)&(cloud[:,3]==5)
                foot = (d<.85)&(cloud[:,3]==2)
                assert np.linalg.norm(np.median(cloud[crown,:2],axis=0)-[x,z])<.51
            assert crown.sum()>300 and foot.sum()>=3
            assert abs(np.median(cloud[foot,2])-y)<.044
            assert abs(np.percentile(cloud[crown,2],99)-y-h)<.049
            assert abs(np.percentile(d[crown],95)-r)<.026
            assert LineString(walk).distance(points(x,z))>1.27
            print('tree',round(x,2),int(crown.sum()),int(foot.sum()),'height m',h)


def fittings(pair, cloud):
    # The two dark-green pendant lamps are missing from the source
    # inventory. The 2024 scan resolves the upper shafts and their arms.
    for _,u,v,h,_,fixture in pair[1][-1]['lamps']:
        x,z = u*.1-8400,v*.1-2400
        dx,dz = cloud[:,0]-x,cloud[:,1]-z
        near = (np.hypot(dx,dz)<.65)&(cloud[:,3]==2)
        base_y = np.median(cloud[near,2])
        height = cloud[:,2]-base_y
        n = np.array([fixture['nx'],fixture['nz']])
        along = -(dx*n[0]+dz*n[1])
        across = dx*n[1]-dz*n[0]
        arm = ((abs(across)<.34)&(abs(along-fixture['reach'])<.37)&
               (abs(height-h*.1-.52)<.43)&(cloud[:,3]<=6))
        shaft = (np.hypot(dx,dz)<.31)&(abs(height-h*.1)<1.1)&(cloud[:,3]<=6)
        print('lamp at',round(x,1),'shaft / arm returns',shaft.sum(),arm.sum())
        assert shaft.sum()>=4 and arm.sum()>=1
    home = json.loads((base.here / 'covered-rows.json').read_text())
    x,z,c,s = next(a for a in home if a['id']==3743973)['base']
    u,w = ((cloud[:,:2]-[x,z]) @ np.array([[c,s],[s,-c]])).T
    # Short slices of the two hedge crests. Use ground on the outer
    # margin of each one, omitting returns above the low clipped foliage.
    for a,b,l,r,side in [(.6,8.8,-3.48,-2.7,-4.05),
                         (-6.1,11.2,-14.17,-13.02,-12.53)]:
        heights = []
        for at in np.arange(a,b,.8):
            hit = abs(u-at)<.55
            foot = hit & (abs(w-side)<.39) & (cloud[:,3]==2)
            plants = hit & (w>l) & (w<r) & (cloud[:,3]>=3) & (cloud[:,3]<=4)
            if foot.sum()<3 or plants.sum()<6:
                continue
            local = cloud[plants,2]-np.median(cloud[foot,2])
            cut = local[(local>.6)&(local<2.06)]
            if cut.size>=5:
                heights.append(np.quantile(cut,.75))
        print('hedge',len(heights),'crest m',round(np.median(heights),3))
        assert len(heights)>=6 and 1.25<np.median(heights)<1.92
    fence = ((u>-7.9)&(u<4.94)&(cloud[:,3]>=3)&(cloud[:,3]<=6)&
             (abs(w+14.74+.0196*u)<.31)&
             (abs(cloud[:,2]-19.896+.047*u)<.15))
    delta = abs(w[fence]+14.74+.0196*u[fence])
    print('screen',len(delta),'median plane residual m',round(np.median(delta),3))
    assert len(delta)>38 and np.median(delta)<.17


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('tile',type=Path)
    ap.add_argument('--photos',type=Path)
    args = ap.parse_args()
    way, pair = street()
    cloud = base.scan(args.tile,way)
    sections(way,cloud,pair)
    trees(pair,cloud)
    fittings(pair,cloud)
    if args.photos:
        # KartaView contributor 40982 and Grab, sequence 3590517,
        # 22 August 2020, CC BY-SA 4.0. Visible foot of each trunk.
        base.camera(pair[1][-1],args.photos,{
            1: {281:[461,2036]},
            2: {281:[2777,2051],282:[3780,2351]},
            3: {281:[1269,1789],282:[1318,1802],283:[1267,1817],285:[962,1896]},
            4: {281:[1323,1767],282:[1386,1783],283:[1362,1787],285:[1195,1820]},
        })


if __name__ == '__main__':
    main()
