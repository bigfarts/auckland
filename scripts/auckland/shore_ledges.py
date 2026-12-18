"""Refine selected intertidal rock platforms against the Auckland 2024 survey.

Run after relief.py with a directory of LINZ Auckland 2024 LAS tiles
(CL2_BA32_2024_1000_3619.laz etc.) and the corresponding 7.5 cm RGB
TIFFs (BA32_1000_3619.tiff). The 15 cm overview is sufficient. An area
must lie in a single 1,200 m terrain sheet. Split larger outlines first.

The coarse mesh supplies the reference height. Each added post stores a
centimetre residual and a six-bit local contrast proxy. Neither the
photograph nor its cast shadows are draped across the 3D surface.
"""
from collections import defaultdict
from pathlib import Path
import argparse
import base64
import gzip
import math
import struct

import laspy
import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
import shapely as shp

from common import E, N, SPAN, store, tag
from rail_profiles import heights

APP = Path(__file__).resolve().parents[2]
DATA = APP / 'Auckland-data' / 'ledges'
FACTOR = 3
# Limits from exposed rock in the orthophoto and matching class 2
# returns. Stay off the building, beach access and retaining walls.
SITES = [
    ('Kohimarama Yacht Club', ['BA32_1000_3619'], [
        (8782.31, -526.69), (8781.09, -528.92), (8780.43, -531.26), (8780.99, -533.21),
        (8781.73, -535.01), (8782.04, -536.5), (8780.46, -538.23), (8778.66, -538.69),
        (8777.24, -539.3), (8775.95, -541.35), (8774.13, -543.96), (8773.59, -547.12),
        (8773.92, -551.09), (8773.49, -553.37), (8772.17, -556.81), (8771.81, -559.3),
        (8771.43, -561.47), (8772.78, -562.42), (8775.74, -560.32), (8778.75, -556.78),
        (8781.72, -553.86), (8783.49, -552.75), (8787.44, -546.95), (8788.87, -543.61),
        (8790.9, -542.56), (8793.27, -540.88), (8793.22, -539.29), (8791.4, -537.35),
        (8791.97, -536.1), (8793.71, -536.02), (8796.83, -537.68), (8798.22, -537),
        (8799.5, -534.45), (8797.87, -533.08), (8795.61, -531.45), (8787.97, -525.95),
        (8787.36, -525.5), (8785.97, -526.34), (8784.08, -527.4),
    ]),
]


def sources(root, tile):
    sheet, scale, number = tile.split('_')
    lid = f'CL2_{sheet}_2024_{scale}_{number}'
    def find(path, suffix):
        for stem in [path, tile, 'bay'+number]:
            file = root / (stem+suffix)
            if file.exists():
                return file
        raise FileNotFoundError(root / (path+suffix))
    return find(lid, '.laz'), find(tile, '.tiff')


def measured_ground(file, bounds):
    a,b,c,d = bounds
    data = laspy.read(file)
    x = np.asarray(data.x)-E
    z = N-np.asarray(data.y)
    k = np.asarray(data.classification)
    keep = (k==2) & (x>a-2) & (x<c+2) & (z>b-2) & (z<d+2)
    return np.column_stack((x[keep], z[keep], np.asarray(data.z)[keep]))


def seam_contrast(file, x, z):
    # Suppress slow illumination gradients, retaining variations smaller
    # than a metre. Average over a posting to reject grain and sunglint.
    with rasterio.open(file) as ds:
        u = E+x-ds.bounds.left
        v = ds.bounds.top-N+z
        valid = (u>=0)&(v>=0)&(u<ds.bounds.right-ds.bounds.left)&(v<ds.bounds.top-ds.bounds.bottom)
        if not valid.any():
            return np.zeros(x.shape)
        px = ds.res[0]*2
        l = max(math.floor(u.min()/px)-16, 0)
        r = min(math.ceil(u.max()/px)+16, ds.width//2)
        t = max(math.floor(v.min()/px)-16, 0)
        b = min(math.ceil(v.max()/px)+16, ds.height//2)
        window = Window(l*2,t*2,(r-l)*2,(b-t)*2)
        rgb = ds.read([1,2,3],window=window,out_shape=(3,b-t,r-l)).astype(float)
    light = np.log(34 + .236*rgb[0]+.67*rgb[1]+.094*rgb[2])
    near = gaussian_filter(light,.112/px)
    contrast = near - gaussian_filter(near,.667/px)
    return np.where(valid,map_coordinates(contrast,[v/px-t-.5,u/px-l-.5],order=1),0)


def patch(root, name, tiles, ring):
    shape = shp.Polygon(ring)
    assert shape.is_valid
    a,b,c,d = shape.bounds
    left, top = math.floor(a)-1, math.floor(b)-1
    width, depth = math.ceil(c)-left+1, math.ceil(d)-top+1
    key = (left//SPAN, top//SPAN)
    assert ((left+width)//SPAN, (top+depth)//SPAN) == key
    x,z = np.meshgrid(left+np.arange(width*FACTOR+1)/FACTOR, top+np.arange(depth*FACTOR+1)/FACTOR)
    inside = shp.contains_xy(shape, x, z)
    base = heights(np.column_stack([x.ravel(),z.ravel()])).reshape(x.shape)
    assert np.all(np.isfinite(base))
    samples = []
    contrast = np.zeros(x.shape)
    for tile in tiles:
        cloud, image = sources(root,tile)
        samples.append(measured_ground(cloud,shape.bounds))
        contrast += seam_contrast(image,x,z)
    points = np.concatenate(samples)
    xy, y = points[:,:2], points[:,2]
    distance = cKDTree(xy).query(np.dstack([x,z]))[0]
    surface = LinearNDInterpolator(xy,y)(x,z)
    distance_to_edge = shp.distance(shp.points(x,z),shape.boundary)
    # Only trust a dense set of actual returns. Ease out at sparse
    # water margins, surveyed outlines and tile seams of the LOD mesh.
    support = np.clip((.764-distance)/.282,0,1)
    support *= np.clip(distance_to_edge/1.23,0,1)
    seam = np.minimum(abs((x+60)%120-60),abs((z+60)%120-60))
    support *= np.clip((seam-.4)/1.14,0,1)
    supported = inside & np.isfinite(surface) & (support>.013)
    if supported.sum()<inside.sum()*.76:
        raise ValueError(f'Insufficient returns in {name}')
    # The renderer lifts the upper ground mesh 132 mm over the asphalt
    # mesh. Correct for this when fitting to the true top of the shelf.
    dz = np.where(supported,surface-.132-base,0.)
    if np.max(abs(dz))>4.9:
        raise ValueError(f'Unreliable vertical separation in {name}')
    residual = np.rint(100*dz*support).astype('<i2')
    # The first seven codes mark feathered contour vertices. Interior
    # posts carry normalised contrast, so compression and decoding keep
    # exactly the same resolution at the survey boundary.
    tone = np.clip(np.rint(35 + 84 * contrast), 8, 63)
    blend = np.clip(np.rint(support*8),1,7)
    tone = np.where(support<.92,blend,tone).astype('<i2')
    encoded = (residual<<6)|np.where(supported,tone,0)
    solid = supported & (support>.985)
    if solid.sum()<32:
        raise ValueError(f'Not enough supported samples in {name}')
    print(f'{name}: {int(supported.sum()):,} supported posts, '
          f'P95 correction {np.percentile(abs(dz[solid]),95):.3f} m, '
          f'peak {np.max(abs(residual))*.01:.3f} m')
    return key, struct.pack('<iiHH',left,top,width,depth)+encoded.astype('<i2').tobytes()


def build(root):
    sheets = defaultdict(list)
    for site in SITES:
        key, body = patch(root,*site)
        sheets[tag(key)].append(body)
    for key, pages in sheets.items():
        payload = struct.pack('<4sHH',b'AKL3',FACTOR,len(pages))+b''.join(pages)
        data = base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0))
        store(b'globalThis.loadAuckland("'+key.encode()+b'","'+data+b'");\n',DATA/(key+'.js'))
        print(key,len(data),'bytes')
    lines = ['// Generated by scripts/auckland/shore_ledges.py.',
             'export const ledgeSheets=new Set(['+','.join(map(repr,sorted(sheets)))+'])']
    store(('\n'.join(lines)+'\n').encode(), APP/'src/auckland/shore-ledge-index.js')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    build(parser.parse_args().root)
