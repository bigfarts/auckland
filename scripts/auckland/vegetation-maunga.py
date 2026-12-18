"""Derive small pasture masks from public LINZ overviews and survey fields.

Run after source.py and pack.py. The script retains a pair of quantised
plant parameters per 30 cm plot on each reserve, not the original photo.
No additional tiles are needed in the viewer away from these maunga.
"""
import argparse
import base64
from collections import defaultdict
import gzip
import json
from pathlib import Path
import struct

import cv2
import numpy as np
from shapely.geometry import Polygon, box

from pack import DEST, decode
from source import RGB, raster, save

# Named reserve boundaries are in the same OSM extract as the footpaths.
# A few summits lack a matching polygon there. For these only, the local
# envelope follows open slopes visible on the LINZ survey. The shoreline
# at North Head retains its coastal rock and intertidal rendering.
SITES = (
    (1252, 2400, 'Maungawhau / Mount Eden'),
    (2870, 4883, [(2496, 4842), (2529, 4627), (2651, 4489), (2817, 4450),
                  (3059, 4491), (3341, 4569), (3458, 4812), (3311, 5174),
                  (3048, 5336), (2586, 5346), (2459, 5252)]),
    (2739, 10363, 'Māngere Domain'),
    (3301, 2462, 'Mount Hobson Domain'),
    (4432, -3268, [(4317, -3389), (4408, -3414), (4511, -3392), (4579, -3324),
                   (4583, -3190), (4499, -3127), (4344, -3117), (4300, -3175)]),
    (8539, 4199, 'Mount Wellington Domain'),
    (-1240, 6191, 'Winstone Park'),
    (13623, 3829, 'Ōhuiarangi/Pigeon Mountain'),
    (7846, 8524, 'Mount Richmond Domain'),
    (-2722, 3804, 'Ōwairaka / Te Ahi-kā-a-Rakataura'),
    (9368, 16846, 'Matukutūruru / Wiri Mountain'),
    (5627, -3108, 'North Head'),
    (2592, 3003, 'Mount Saint John Domain'),
    (4706, -3469, 'Mount Cambria Reserve'),
    (5288, 2185, 'Little Rangitoto Reserve'),
    (8222, 17543, [(8141, 17614), (8182, 17497), (8319, 17470),
                   (8323, 17620), (8249, 17684), (8183, 17673)]),
)
STEP = .3
SIDE = round(1200 / STEP)
LOCATION = Path(__file__).resolve().parents[2] / 'src' / 'auckland'


def survey(cache):
    for path in sorted((cache / 'urban').glob('*.json')):
        w, s, e, n = json.loads(path.read_text())
        if e-w != 480 or n-s != 720:
            continue
        yield path, box(w-1756000, 5919600-n, e-1756000, 5919600-s)


def footprint(x, z, target):
    if isinstance(target, list):
        return Polygon(target)
    i, j = x // 1200, z // 1200
    *_, sheet = decode(DEST / 'sheets' / f'{i}_{j}.js')
    for k, title, flat, *_ in sheet['a']:
        if k == 3 and title == target:
            points = np.asarray(flat, np.float64).reshape(-1, 2) / 10
            return Polygon(points+[i*1200, j*1200])
    raise ValueError('Missing reserve: '+target)


def rect(shape, step):
    lo, top, hi, base = shape.bounds
    return (int(np.floor(lo/step)), int(np.floor(top/step)),
            int(np.ceil(hi/step)), int(np.ceil(base/step)))


def clipped(dx, dy, w, h, pw, ph):
    left, top = max(dx, 0), max(dy, 0)
    right, bot = min(dx+w, pw), min(dy+h, ph)
    if left >= right or top >= bot:
        return None
    return ((slice(top, bot), slice(left, right)),
            (slice(top-dy, bot-dy), slice(left-dx, right-dx)))


def orthos(shape, tiles, step):
    left, top, right, bottom = rect(shape, step)
    rgb = np.zeros((3, bottom-top, right-left), np.uint8)
    size = 0
    for path, area in tiles:
        if not shape.intersects(area):
            continue
        x, z, *_ = rect(area, step)
        if step > 1:
            tile = cv2.imread(str(path.with_suffix('.webp')), cv2.IMREAD_COLOR)
            values = tile[:, :, ::-1].transpose(2, 0, 1)
        else:
            url = RGB.format('0.075')+'/'+path.stem+'.tiff'
            values, n, bounds, _ = raster(url, 4, 1710000)
            assert (bounds[0]-1756000, 5919600-bounds[3]) == (round(x*step), round(z*step))
            size += n
        spans = clipped(x-left, z-top, values.shape[2], values.shape[1],
                        right-left, bottom-top)
        if spans:
            dst, src = spans
            rgb[:, dst[0], dst[1]] = values[:3, src[0], src[1]]
    return rgb, size


def field(shape, step):
    # Gradients are measured over 8 m and interpolated at the pixel
    # centres. Preserve the seams of the finite-difference elevation grid.
    left, top, right, bottom = rect(shape, step)
    x0, z0 = left*step, top*step
    i0, j0 = int(x0//1200), int(z0//1200)
    i1, j1 = int((right*step)//1200), int((bottom*step)//1200)
    size = ((j1-j0+1)*300+1, (i1-i0+1)*300+1)
    dem = np.zeros(size, np.float32)
    canopy = np.zeros(size, np.uint8)
    for j in range(j0, j1+1):
        for i in range(i0, i1+1):
            y, cover, *_ = decode(DEST / 'sheets' / f'{i}_{j}.js', False)
            dx, dz = (i-i0)*300, (j-j0)*300
            dem[dz:dz+301, dx:dx+301] = y / 32
            canopy[dz:dz+300, dx:dx+300] = cover
    h, w = bottom-top, right-left
    m = np.array([[step*.25, 0, (x0-i0*1200+.5*step)*.25],
                  [0, step*.25, (z0-j0*1200+.5*step)*.25]])

    def fit(image):
        return cv2.warpAffine(image, m, (w, h), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR)

    # Fit only on open ground. The canopy heights are cell- rather
    # than vertex-centred, so shift half a cell before transferring.
    areas = np.zeros((h, w), np.uint8)
    outline = np.rint(np.asarray(shape.exterior.coords)/step - [left+.5, top+.5])
    cv2.fillPoly(areas, [outline.astype(np.int32)], 1)
    areas[fit(dem) < 16] = 0
    dz, dx = np.gradient(dem, 4.)
    sx, sz = fit(dx), fit(dz)
    m[:, 2] -= .5
    covers = fit(canopy)
    return areas, covers, sx, sz


def colour(rgb):
    r, g, b = rgb.astype(np.float32)
    light = np.log(np.maximum(.45*r+.55*g, 8.))
    gold = (r-g)/(g+b+16)
    shade = (g-b)/(g+16)
    return light, gold, shade


def analyse(path):
    tiles = list(survey(path))
    for x, z, title in SITES:
        shape = footprint(x, z, title)
        areas, covers, sx, sz = field(shape, 1.2)
        rgb, _ = orthos(shape, tiles, 1.2)
        light, gold, shade = colour(rgb)
        idx = (areas == 1) & (covers <= 2)
        values = [light[idx], gold[idx], shade[idx]]
        median = np.round(np.quantile(values, [.08, .5, .92], axis=1), 3)
        print(x, z, round(shape.area), idx.sum(), median.T.flatten().tolist())

def pigments(shape, rgb):
    area, cover, sx, sz = field(shape, STEP)
    light, gold, shade = colour(rgb)
    # Estimate directional illumination in log light. Exclude trees, paths,
    # cast shadows, and pale roofs from the plane fit. Fit per reserve as
    # neighbouring flight lines may be at quite different times of day.
    training = ((area > 0) & (cover <= 2) & (shade > .108)
                & (light > 4.26) & (light < 5.34))
    at = np.flatnonzero(training)[::19]
    xs, zs = sx.flat[at], sz.flat[at]
    a = np.stack((xs, zs, xs*xs+zs*zs, np.ones_like(xs)), axis=1)
    b = light.flat[at]
    valid = np.ones(b.size, bool)
    for _ in range(3):
        model = np.linalg.lstsq(a[valid], b[valid], rcond=None)[0]
        valid = np.abs(b-a@model) < .174

    directional = np.clip(sx*model[0]+sz*model[1]+(sx*sx+sz*sz)*model[2], -.33, .33)
    corrected = light - .817*directional
    del sx, sz, directional
    # Keep the irregular margins of grazing, pale ridges, tufts and wear
    # without baking broad shadows permanently into the grass.
    delta = np.clip(corrected-model[3], -.328, .329)
    local = delta-cv2.blur(delta, (19, 19))
    valid = np.clip((light-4.09)*2.91, 0, 1)
    reflectance = np.clip(.451 + valid*(delta*1.152+local*.873), 0, 1)
    # R-G records straw yield under very different exposures. Bare patches
    # are also low in G-B. Collapse leaf shadow to an ordinary darker lawn.
    straw = np.clip((gold+.096)*6.814 + np.maximum(0., .151-shade)*1.98, 0, 1)
    straw = np.minimum(straw, .427+.573*valid)
    straw = cv2.GaussianBlur(straw, (3, 3), .492)
    scale = np.rint(reflectance*14+1).astype(np.uint8)
    tone = np.rint(straw*15).astype(np.uint8)
    mask = (scale << 4) | tone
    mask[(area == 0) | (cover > 7) | ~np.any(rgb, axis=0)] = 0
    print('fit', np.round(model, 3), 'area', round(np.count_nonzero(mask)*STEP*STEP),
          'luma', np.quantile(scale[area > 0], [.1, .5, .9]),
          'wear', np.quantile(tone[area > 0], [.1, .5, .9]), flush=True)
    return mask


def encode(path):
    tiles = list(survey(path))
    sheets = defaultdict(bytearray)
    for x, z, target in SITES:
        shape = footprint(x, z, target)
        values, size = orthos(shape, tiles, STEP)
        print(x, z, 'source', size, end=' ', flush=True)
        mask = pigments(shape, values)
        del values
        left, top, right, bottom = rect(shape, STEP)
        for j in range(top//SIDE, (bottom-1)//SIDE+1):
            for i in range(left//SIDE, (right-1)//SIDE+1):
                src, dst = clipped(i*SIDE-left, j*SIDE-top, SIDE, SIDE,
                                   right-left, bottom-top)
                x0, y0, w, h = cv2.boundingRect(mask[src])
                if not w or not h:
                    continue
                start = (dst[1].start+x0, dst[0].start+y0)
                data = sheets[f'{i}_{j}']
                data.extend(struct.pack('<HHHH', *start, w, h))
                data.extend(mask[src][y0:y0+h, x0:x0+w].tobytes())
    return sheets


def write(sheets):
    folder = DEST / 'pasture'
    folder.mkdir(exist_ok=True)
    total = 0
    for key, raw in sorted(sheets.items()):
        data = base64.b64encode(gzip.compress(bytes(raw), 7, mtime=0))
        page = b'globalThis.loadAuckland("'+key.encode()+b'","'+data+b'");\n'
        save(folder / f'{key}.js', page)
        total += len(page)
    lines = [
        '// Generated with scripts/auckland/vegetation-maunga.py.',
        '// LINZ Auckland 2024 aerial imagery and terrain, CC BY 4.0.',
        '// Reserve outlines © OpenStreetMap contributors, ODbL 1.0.',
        '// https://www.openstreetmap.org/copyright',
        'export const pastureSheets=new Set(['
    ]
    names = sorted(sheets)
    for at in range(0, len(names), 9):
        lines.append('  '+','.join(repr(key) for key in names[at:at+9])+',')
    lines.append('])')
    save(LOCATION / 'vegetation-maunga-sites.js', ('\n'.join(lines)+'\n').encode())
    print('sheets', len(sheets), 'bytes', total)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='root of the source.py cache')
    parser.add_argument('--stats', action='store_true',
                        help='inspect the local overviews only')
    args = parser.parse_args()
    if args.stats:
        analyse(args.cache)
    else:
        write(encode(args.cache))

