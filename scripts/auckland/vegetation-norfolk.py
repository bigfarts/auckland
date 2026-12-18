"""Shortlist whorled conifers for visual review.

    python3 scripts/auckland/vegetation-norfolk.py CITY_DIR > shortlist.csv

CITY_DIR contains the usual heights/*.npz and ortho60/*.webp imagery.
The dependencies are shared with vegetation-palms.py. Optionally pass
--notable FILE, an Auckland Council Notable Trees ArcGIS query response
(fields NAME and point geometry, WKID 2193). This adds named landmarks
even when the apex alone would not give a reliable match.

The score measures resemblance to a regular, open-grown spire.
Compare the shortlist against the original 7.5 cm LINZ aerials,
retaining radiating branch fans, upright leaders, layered
shadows and clear landmark matches. Exclude poles, palms, bare snags,
rounded evergreens and crowns too occluded for identification. Record
the reviewed x, z, height byte and optional width override in
src/auckland/vegetation-norfolk.js.
Source details are in public/credits.txt.
"""

import argparse
import base64
import csv
import gzip
import json
from pathlib import Path
import runpy
import struct
import sys

import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[2]
survey = runpy.run_path(str(root / 'scripts/auckland/vegetation-palms.py'))


def crowns(city):
    photos = survey['maps'](city, 'ortho60', 'webp')
    areas = {((x + dx) // 1200, (z + dz) // 1200) for x, z in photos
             for dx in (0, 479) for dz in (0, 719)}
    groups = []
    for file in sorted((root / 'Auckland-data/sheets').glob('*.js')):
        i, j = map(int, file.stem.split('_'))
        if (i, j) not in areas:
            continue
        page = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
        n, length = struct.unpack('<II', page[12:20])
        if not n:
            continue
        a = np.frombuffer(page, dtype='u1', count=n, offset=20 + 301 * 301 * 2 + 225000).reshape(-1, 9)
        h, r = a[:, 4], np.maximum(a[:, 5], a[:, 6])
        valid = (h >= 70) & (r >= 24) & (r <= h * .966) & (a[:, 8] < 128) & ((a[:, 8] & 7) < 4)
        if not valid.any():
            continue
        rows = a[valid].astype('i4')
        x = rows[:, 0] + 256 * rows[:, 1]
        z = rows[:, 2] + 256 * rows[:, 3]
        # A more specific OSM point has priority over an inferred form.
        known = {(u // 10, v // 10) for k, u, v, _, note in json.loads(page[-length:])['p']
                 if k == 11 and note and note.lower() not in
                 ('conifer', 'needle_leaved', 'needleleaved', 'coniferous')}
        use = [(u, v) not in known for u, v in zip(x, z)]
        groups.append(np.column_stack([x + 1200*i, z + 1200*j, rows[:, 4:7]])[use])
    data = np.vstack(groups)
    cells = survey['keys'](data[:, 0], data[:, 1], 480, 720)
    return data[np.fromiter((tuple(k) in photos for k in cells), bool)]


def landmarks(data, file):
    marked = np.zeros(len(data), bool)
    if not file:
        return marked
    names = {'norfolk island pine', 'norfolk pine', 'norfolk pines', 'norfolk island pines'}
    points = [q['geometry'] for q in json.loads(file.read_text())['features']
              if q.get('geometry') and q['attributes']['NAME'].strip().lower() in names]
    if points:
        tree = cKDTree(data[:, :2] + .5)
        distance, indices = tree.query([(p['x'] - 1756000, 5919600 - p['y']) for p in points])
        marked[indices[distance < 5.5]] = True
    return marked


def apexes(city, data):
    """Locate a subcell leader, then reject merged or off-axis upper crowns."""
    output = []
    grid = survey['rasters'](city, 'heights', 'npz', data[:, 0]+.5, data[:, 1]+.5, 4800, 7200, 4800, 9)
    z, x = np.mgrid[-9:10, -9:10].astype('f4')
    top = data[:, 2].astype('f4') * .2
    for i in range(0, len(data), 3072):
        f = grid[i:i+3072].astype('f4') ** 2 / 128 / (top[i:i+3072, None, None] * 1.016)
        u = v = np.zeros((len(f), 1, 1), 'f4')
        for _ in range(3):
            w = np.exp(-.12*((x-u)**2+(z-v)**2)) * np.clip((f-.731)*3.717, 0, 1)
            w *= x*x + z*z < 12
            norm = np.maximum(.01, w.sum((1, 2), keepdims=True))
            u = (w*x).sum((1, 2), keepdims=True) / norm
            v = (w*z).sum((1, 2), keepdims=True) / norm
        dx, dz = x-u, z-v
        d = np.hypot(dx, dz)
        w = np.maximum(0, f-.715) * (d < 8.3)
        w /= np.maximum(.01, w.sum((1, 2), keepdims=True))
        off = np.hypot((w*dx).sum((1, 2)), (w*dz).sum((1, 2)))
        bend = np.hypot(2*(w*dx*dz).sum((1, 2)), (w*(dx*dx-dz*dz)).sum((1, 2)))
        bend /= .01 + (w*d*d).sum((1, 2))
        outer = (d > 6.5) & (d <= 9.1)
        edge = (f*outer).sum((1, 2)) / outer.sum((1, 2))
        near = (f*outer).max((1, 2))
        core = (f*(d < 1.433)).sum((1, 2)) / (d < 1.433).sum((1, 2))
        tip, cap, neck, shoulder = [((f >= ht) & (d < 8.3)).sum((1, 2)) for ht in (.952, .898, .822, .737)]
        length = np.hypot(u, v).ravel()
        sharp = ((length < 1.266) & (off < .453) & (bend < .264) & (near < .873) &
                 (cap <= 14) & (shoulder <= 38) & (core > .899))
        mature = ((off < .761) & (bend < .276) & (cap < 39) & (neck < 69) &
                  (shoulder < 91) & (near < .861) & (edge < .45) & (tip < 20) &
                  (length < .614) & (core > .932))
        output.append(np.column_stack([u.ravel(), v.ravel(), sharp, mature]))
    return np.vstack(output).T

def resemblance(city, data, u, v):
    """Follow 24 outward rays at six heights. Separate stem drift from
    noncircular outlines, ignoring returns beyond the first gap."""
    x, z = data[:, 0] + u + .5, data[:, 1] + v + .5
    grid = survey['rasters'](city, 'heights', 'npz', x, z, 4800, 7200, 4800, 10)
    rgb = survey['rasters'](city, 'ortho60', 'webp', x, z, 480, 720, 800, 17)
    h = data[:, 2] / 5
    aspect = data[:, 3:5].mean(1) / (12 * h)
    norm = grid.astype('f4')**2 / 128 / (1.016 * h[:, None, None])
    theta = np.arange(24) * np.pi / 12
    ex, ez = np.cos(theta), np.sin(theta)
    lengths = np.linspace(0, 8.6, 44)
    ix = (u - np.round(u))[:, None, None] + 10 + ex[:, None] * lengths
    iz = (v - np.round(v))[:, None, None] + 10 + ez[:, None] * lengths
    k = np.broadcast_to(np.arange(len(data))[:, None, None], ix.shape)
    profile = map_coordinates(norm, (k, iz, ix), order=1)
    rings = []
    for s in (.93, .843, .743, .617, .517, .41):
        d = np.argmax(profile < s, -1)
        d = np.where(d == 0, np.where(profile[:, :, :6].max(-1) < s, 0, len(lengths)), d)
        radius = d * .2
        size = radius.mean(1)
        spread = radius.std(1) / (.1 + size)
        dx = 2 * np.mean(ex * radius, axis=1)
        dz = 2 * np.mean(ez * radius, axis=1)
        centred = radius - dx[:, None] * ex - dz[:, None] * ez
        shift = np.hypot(dx, dz) / (.2 + size)
        irregular = centred.std(1) / (.02 + size)
        rings.append((size, spread, shift, irregular, np.maximum(0, centred)))
    sizes, spreads, shifts, roughness, radii = zip(*rings)
    high = sizes[1] / np.maximum(.01, sizes[4])
    slope = (sizes[4] - sizes[1]) / h
    flat = (np.diff(radii, axis=0) < .31).mean((0, 2))
    inside = lengths + .1 <= radii[4].mean(1)[:, None] * .985
    mean = profile.mean(1)
    error = profile - mean[:, None, :]
    scatter = np.sqrt((error**2 * inside[:, None, :]).sum((1, 2)) / np.maximum(1, 24*inside.sum(1)))
    kink = (np.maximum(0, np.diff(mean, n=2, axis=1)) * inside[:, 2:]).sum(1)
    b, g, r = rgb[:, 11:24, 11:24].astype('f4').mean((1, 2)).T
    green = 2*g - r - b
    def positive(a):
        return np.maximum(0, a)

    score = (scatter*8.7 + np.mean(spreads[1:5], 0)*2.74 +
             np.mean(roughness[1:5], 0)*1.6 + kink*2.833 + flat*1.32 +
             (positive(high-.518) + positive(.413-high))*1.155 +
             positive(abs(slope-.092)-.024)*6.92 + positive(.187-aspect)*3.28 +
             positive(aspect-.288)*4.847 + positive(20.51-h)*.273/12 + positive(13.21-green)*.008)
    valid = ((scatter < .051) & (sizes[1] > 1.03) & (sizes[4] > 2.941) &
             (shifts[4] < .247) & (high < .59) & (slope > .0574) & (h >= 17.48) & (flat < .174))
    # Decide only when shape contradicts our usual height threshold.
    # Old or sheltered trees can still carry a sharp leader. The wider
    # second flush of a mature tree can also develop below 28 metres.
    shoulder = sizes[2] / np.maximum(.01, sizes[4])
    narrow = (h >= 28) & (high <= .498) & (shoulder < .697) & (scatter < .079)
    wide = (h < 28) & (h >= 23.45) & (high > .612) & (shoulder > .755) & (scatter < .206)
    return score, valid, np.where(narrow, 5, np.where(wide, 13, 0))


def shortlist(city, notable):
    trees = crowns(city)
    named = landmarks(trees, notable)
    h = trees[:, 2] / 5
    r = trees[:, 3:5].mean(1) / 12
    shape = ((h > 16.8) & (h <= 40) & (r > 3.12) & (r < 7.41) &
             (r/h > .138) & (r/h < .31))
    data, h, r, named = (a[shape | named] for a in (trees, h, r, named))
    u, v, sharp, mature = apexes(city, data)
    use = (sharp > 0) | ((mature > 0) & (h > 23) & (r/h < .299)) | named
    data, u, v, named = (a[use] for a in (data, u, v, named))
    score, valid, width = resemblance(city, data, u, v)
    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(['x', 'z', 'heightByte', 'photo', 'apexEast', 'apexNorth', 'score', 'nearNamedTree', 'widthOverride'])
    for i in np.argsort(score):
        if not named[i] and (not valid[i] or score[i] >= .596):
            continue
        x, z, height = data[i, :3]
        east, south = x+.5+u[i], z+.5+v[i]
        writer.writerow([x, z, height, survey['tileName'](east, south),
                         round(1756000+east, 2), round(5919600-south, 2),
                         round(score[i], 4), int(named[i]), width[i] or ''])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('city', type=Path)
    parser.add_argument('--notable', type=Path)
    options = parser.parse_args()
    shortlist(options.city, options.notable)
