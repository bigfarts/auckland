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
    ('Western Kohimarama platform', ['BA32_1000_3617'], [
        (8024.29, -760.89), (8025.64, -764.3), (8027.1, -766.23), (8025.2, -768.77),
        (8027.91, -771.22), (8030.17, -773.27), (8032.58, -775.16), (8033.91, -775.4),
        (8034.91, -775.99), (8038.7, -775.94), (8040.58, -774.68), (8040.57, -771),
        (8039.31, -767.7), (8039.96, -765.2), (8039.4, -762.09), (8038.41, -758.64),
        (8038.13, -755.9), (8037.88, -755.45), (8033.1, -758.35), (8031.07, -760.52),
        (8027.97, -760.5), (8026.48, -759.89), (8024.93, -759.84),
    ]),
    ('St Heliers western ledge', ['BA32_1000_3620'], [
        (9163.4, -506.24), (9165.92, -509.35), (9166.7, -510.49), (9170.82, -510.02),
        (9173.93, -511.89), (9175.47, -514.89), (9177.2, -516.67), (9177.42, -521.82),
        (9178.84, -524.57), (9181.73, -524.69), (9183.14, -521.71), (9181.68, -516.05),
        (9181.97, -512.13), (9179.02, -509.77), (9176.67, -505.16), (9174.57, -502.9),
        (9172.97, -500.64), (9170.48, -501.4), (9166.18, -504.53),
    ]),
    ('Cheltenham cove', ['BA32_1000_3212','BA32_1000_3312'], [
        (5584.01, -3357.74), (5585.78, -3363.94), (5588.27, -3366.93), (5587.54, -3372.52),
        (5590.39, -3373.11), (5593.46, -3370.18), (5598.84, -3371.44), (5601.24, -3367.13),
        (5605.57, -3367.05), (5607.71, -3364.19), (5607.05, -3358.83), (5609.04, -3353.56),
        (5604.89, -3352.71), (5601.23, -3354.03), (5597.8, -3350.17), (5593.45, -3349.78),
        (5591.04, -3354.1), (5587.8, -3354.28),
    ]),
    ('Cheltenham point', ['BA32_1000_3212','BA32_1000_3312'], [
        (5613.22, -3376.43), (5614.96, -3380.71), (5622.82, -3387.4), (5625.13, -3387.87),
        (5628.08, -3390.68), (5633.39, -3388.32), (5630.28, -3385.44), (5630.33, -3377.59),
        (5629.13, -3374.87), (5623.56, -3370.5), (5620.81, -3364.84), (5616.32, -3365.52),
        (5614.03, -3368.78), (5616.35, -3374.22),
    ]),
    ('Maungauika northern ledge', ['BA32_1000_3212','BA32_1000_3312'], [
        (5634.46, -3387.42), (5635.66, -3394.34), (5640.19, -3396.09), (5643.62, -3394.16),
        (5646.22, -3390.84), (5651.43, -3392.09), (5656.21, -3395.02), (5659.65, -3398.51),
        (5664.37, -3398.08), (5667.52, -3396.35), (5671.41, -3398.28), (5675.96, -3396.22),
        (5675.24, -3391.04), (5676.78, -3388.16), (5676.96, -3381.39), (5675.22, -3373.29),
        (5676.16, -3370.87), (5674.5, -3368.56), (5670.99, -3371.46), (5666.76, -3370.67),
        (5662.28, -3373.33), (5656.92, -3372.52), (5652.73, -3370.68), (5647.64, -3375.78),
        (5647.33, -3381.05), (5644.96, -3383.12), (5640.45, -3378.98), (5637.01, -3377.44),
        (5635.32, -3380.49),
    ]),
    ('Maungauika tidal shelves', ['BA32_1000_3212','BA32_1000_3312'], [
        (5696.19, -3363.91), (5699.13, -3364.18), (5701.07, -3360.94), (5704.36, -3359.25),
        (5704.54, -3354.25), (5708.36, -3350.88), (5710.04, -3346.26), (5713.78, -3344.19),
        (5714.77, -3341.96), (5713.35, -3340.09), (5710.17, -3342.28), (5709.51, -3337.33),
        (5704.49, -3335.68), (5703.23, -3341.4), (5701, -3345.22), (5701.5, -3348.21),
        (5697.51, -3349.9), (5697.16, -3354.16),
    ]),
    ('Maungauika east ridge', ['BA32_1000_3312'], [
        (5718.28, -3348.5), (5720.08, -3351.34), (5724.19, -3351.46), (5729.08, -3349.17),
        (5730.01, -3343.51), (5734.01, -3341.23), (5734.63, -3334.51), (5732.58, -3329.09),
        (5730.55, -3326.23), (5725.17, -3325.14), (5727.81, -3319.45), (5724.86, -3316.93),
        (5726.73, -3316.04), (5732.39, -3315.66), (5730.68, -3309.54), (5729.49, -3305.52),
        (5727.43, -3299.33), (5728.11, -3297.11), (5727.21, -3294.42), (5722.68, -3293.59),
        (5718.69, -3298.21), (5717.24, -3305.08), (5712.22, -3310.34), (5710.83, -3314.16),
        (5715.21, -3319.23), (5717.08, -3323.54), (5719.43, -3329.81), (5722.07, -3333.32),
        (5721.4, -3340.11), (5722.24, -3343.58),
    ]),
    ('Maungauika outer steps', ['BA32_1000_3312'], [
        (5738.98, -3281.5), (5741.16, -3293.91), (5741.27, -3299.22), (5744.83, -3305.23),
        (5749.58, -3303.53), (5753.46, -3298.31), (5751.36, -3293.32), (5750.34, -3286.21),
        (5753.55, -3279.19), (5756.93, -3276.68), (5757.64, -3270.12), (5754.17, -3267.86),
        (5745.21, -3272.32),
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
    support *= np.clip((seam-1.016)/1.062,0,1)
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
