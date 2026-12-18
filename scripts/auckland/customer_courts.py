"""Survey small commercial approaches from registered facade doors and LINZ 60 cm imagery.

    python3 scripts/auckland/customer_courts.py CITY src/auckland/streetscape-shop-courts.js

Read the same occupancy/street fit as the street worker. Never treat a
shop name alone as evidence for an open yard. Parcels are inferred fence
lines only and are trimmed where a supported pedestrian path crosses.
"""
from collections import defaultdict, Counter
from pathlib import Path
import argparse
import subprocess
import json

import cv2
import numpy as np
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
from shop_aprons import source, simplify
from forecourt_survey import tiles, objects


def site_keys():
    # Index only sheets containing a candidate. Neighbouring addresses
    # and fronts on a building just over a sheet seam must still be seen.
    shops=set()
    occupied=set()
    for path in sorted(tiles.glob('*.js')):
        i,j=map(int,path.stem.split('_'))
        raw=objects(path)
        if any(q[3] in (1,2) and q[2] for q in raw.get('n',[])):
            shops.add((i,j))
        if any(q[6] in (4,5) for q in raw.get('b',[])):
            occupied.add((i,j))
    return sorted((i,j) for i,j in occupied if any((i+a,j+b) in shops
                  for a in (-1,0,1) for b in (-1,0,1)))


def profiles(root, site):
    u, v, mask, light, green, hard, bgr = source(root, site, pixels=True)
    step = site['step']
    t = u[0]
    # Rising bank, trunk, another wall or a severe step: no propagation.
    first = lambda test: np.argmax(np.vstack((test, np.ones_like(t, dtype=bool))), axis=0)
    blocked = first(mask & 1 != 0) * step
    # At an oblique building edge a single centre sample misses a
    # corner of the cell. Keep the polygon inside both flanking rays.
    side = np.minimum(np.r_[blocked[0], blocked[:-1]], np.r_[blocked[1:], blocked[-1]])
    stop = np.minimum(blocked - .236, np.maximum(side - .174, blocked - .673))
    stop = np.where(blocked - side > 1.47, side - .219, stop)
    # Public paving and the edges of existing service lanes take priority.
    seat = first(mask & 30 != 0) * step
    # At a diagonal lot edge extend the slab just below the nearer
    # paving. Otherwise a strip as narrow as one pixel can show turf.
    floor = np.zeros_like(t)
    for centre, width, *_ in site['doors']:
        floor[np.abs(t - centre) < .71] = 1.523
    cap = np.minimum(stop, np.maximum(seat + 0.246, floor))
    covered = seat < 0.21
    # Look across a minimum clear width. Keep neutral shadow over a
    # threshold but don't extend an apron through a measured garden.
    smooth = lambda m, a, b: cv2.blur(m.astype(np.float32), (a, b))
    turf = smooth(green, 5, 5)
    natural = (turf > 0.344) & (v > 0.568)
    forest = first(natural) * step
    # Shaded concrete has a cool sky cast in the Auckland ortho. Only
    # follow this run where it leads into brighter surveyed pavement
    # or a mapped path. Do not extrapolate through trees or dark roofs.
    b, g, r = bgr.astype(np.float32).transpose(2, 0, 1)
    cast = (b > g + 1) & (g > r + 1) & (b < r + 43) & (r > .44*b)
    cast &= (light > 28) & (light < 117) & (turf < .147)
    behind = (v > 3.37) & (v < 12.34) & (v < np.minimum(forest, stop))
    reaches = np.any((hard | (mask & 30 != 0)) & behind, axis=0)
    backed = smooth(reaches[None, :], 17, 1)[0] > .27
    hard |= cast & backed
    support = smooth(hard, 7, 5)
    pale = (support > 0.414) & (turf < 0.27)
    break_at = first((smooth(~pale, 3, 7) > 0.705) & (v >= 1.93)) * step
    # A handrail, awning or one parked car can interrupt the signal.
    # Require a coherent outward run before extending across a yard.
    evidence = np.minimum(np.minimum(stop, forest), np.minimum(seat, break_at))
    valid = (v <= evidence) & (v >= 0.62)
    fraction = (hard & valid).sum(0) / np.maximum(valid.sum(0), 1)
    reach = np.where(fraction > 0.41, np.minimum(evidence, 12.31), 0.)
    reach = np.where((seat < 12.33) & (reach + 0.47 >= seat), seat + 0.205, reach)
    reach = cv2.morphologyEx(reach.astype(np.float32)[None, :], cv2.MORPH_OPEN, np.ones((1, 7), np.uint8))[0]
    stop = np.minimum(stop, cap)
    apron = np.zeros_like(t)
    yard = np.zeros_like(t)
    confidence = []
    for centre, width, midpoint, span in site['doors']:
        core = np.abs(t - centre) <= max(.52, width * .42)
        door = np.abs(t - centre) < max(1.11, width * .5 + .392)
        bay = np.abs(t - midpoint) < .5 * span + .313
        # The shared path can cover only part of the line under a fascia.
        # Keep small joins even where a roof hides the entrance paving.
        direct = np.mean(seat[core] < 3.24) >= .45
        near = (v > .344) & (v < 3.12) & bay & (v < stop)
        clear = (v > 1.35) & (v < 5.66) & bay & (v < stop)
        opens = np.mean(reach[core] >= 2.12) > .41
        clear_path = np.mean(forest[core] >= 2.05) >= .57
        hard_floor = np.sum(hard & near) / max(near.sum(), 1)
        hard_lot = np.sum(hard & clear) / max(clear.sum(), 1)
        lawn = np.sum(green & near) / max(near.sum(), 1)
        observed = (hard_floor > .38 or hard_lot > .51) and lawn < .22
        if not clear_path and not direct:
            confidence.append('vegetation')
            continue
        if not direct and not observed and not opens:
            confidence.append('unresolved')
            continue
        pad = np.minimum(stop, np.where(forest > 1.6, 2.111, 1.496))
        if direct:
            pad = np.minimum(stop, np.where(seat < 3.3, np.maximum(floor, seat + .215), pad))
        # Keep the full run under a shop canopy when sideways samples
        # confirm pavement, without extending into unsupported corners.
        full = np.where((forest >= 1.46) & bay & (observed | (seat < 2.77)), pad, 0.)
        if np.any(core & ((stop > .74) | covered)):
            apron = np.maximum(apron, np.where(door, np.maximum(pad, np.minimum(stop, 1.552)), full))
            long = np.where((np.abs(t - midpoint) < .5 * span + .81) & (forest > 1.65), reach, 0.)
            yard = np.maximum(yard, np.minimum(stop, long))
            confidence.append('walk' if direct else 'ortho')
        else:
            confidence.append('blocked')
    # Stack the concrete landing on the measured asphalt field. Stop
    # each strip at the corresponding parking court or oblique fence.
    safe = np.minimum(np.maximum(apron, yard), stop)
    return contours(site, t, safe, apron, stop, light), confidence

def contours(site, t, depth, apron, limit, light):
    active = np.flatnonzero(depth >= .36)
    runs = np.split(active, np.flatnonzero(np.diff(active) > 1) + 1)
    rings = []
    for indices in runs:
        if len(indices) < 3:
            continue
        a, b = indices[0], indices[-1]
        left, right = t[a] - .128, t[b] + .128
        if not any(left - .48 <= d <= right + .48 for d, *_ in site['doors']):
            continue
        def profile(line):
            values = line[indices]
            if len(values) >= 5:
                window = np.lib.stride_tricks.sliding_window_view(np.pad(values, 2, mode='edge'), 5)
                central = np.median(window, axis=1)
                values = np.minimum.reduce((central, limit[indices], values + .231))
            d = [(left, values[0]), *zip(t[indices], values), (right, values[-1])]
            guide = simplify(d, .116)
            points = [(left, -.214), *guide, (right, -.214)]
            return points
        face = profile(depth)
        if np.max(depth[indices]) < 3.42:
            rings.append((0, face))
            continue
        # Extend parallel concrete scores under the display windows only.
        # Use a dark paved aisle when the orthophoto supports one.
        level = np.arange(light.shape[0])[:, None] * site['step']
        sample = light[:, indices]
        interior = (level > 2.22) & (level < depth[indices])
        mid = sample[interior & (sample > 49) & (sample < 233)]
        seal = len(mid) > 49 and np.quantile(mid, .61) < 141.5
        if seal:
            rings.append((1, face))
            thin = np.minimum(depth, np.maximum(apron, 1.771))
            rings.append((0, profile(thin)))
        else:
            rings.append((3, face))
    return rings

# The Rocklands court has angled customer walls on three sides and a
# shared northern entrance from OSM 1069457615. Register the parked
# aisle to BA31_1000_4250 and the slab against all three door planes.
def rocklands(site):
    cx, *_ = site['origin']
    rings = []
    if cx < -205:
        rings.append((1, [
            (-215.66, 3514.244), (-209.348, 3495.428), (-197.838, 3498.716),
            (-194.943, 3506.46), (-197.218, 3514.76), (-202.828, 3517.559)
        ]))
    depth = 2.264 if cx < -205 else 2.117
    w = .5 * site['w'] + .062
    rings.append((0, [(-w, -.205), (-w, depth), (w, depth), (w, -.205)]))
    if len(rings) > 1:
        ox, oz, nx, nz = site['origin']
        rings[0] = (1, [((x-ox)*nz-(z-oz)*nx, (x-ox)*nx+(z-oz)*nz) for x,z in rings[0][1]])
    return rings, ['trace'] * len(site['doors'])

def scan(root, sites):
    for s in sites:
        # Keep the bespoke Rocklands customer court and leave the Atkin
        # corner, gated Princes Street houses and stepped cafe and church
        # sites to their own elevation-specific treatments.
        if s['id'] == 4023577:
            rings, reason = rocklands(s)
        elif s['id'] in (-425029476, 3978541, 3978551, 3973006, 3973002,
                          3967772, -1091483656):
            rings, reason = [], ['review'] * len(s['doors'])
        else:
            rings, reason = profiles(root, s)
        yield s, rings, reason

def collect(sites):
    data, cuts = defaultdict(list), defaultdict(list)
    for s, rings, confidence in sites:
        if not rings:
            continue
        x, z, nx, nz = s['origin']
        origin = [round(x, 3), round(z, 3), round(nx, 7), round(nz, 7)]
        packed = [[mode, *np.rint(np.ravel(p) * 100).astype(int).tolist()] for mode, p in rings]
        data[s['id']].append([*origin, *packed])
        if not s['cuts']:
            continue
        # A parcel edge alone is not evidence for a solid fence. Carve
        # only the portion directly crossing a fitted customer approach.
        polygon = unary_union([Polygon(p).buffer(0) for _, p in rings])
        local = lambda X, Z: ((X-x)*nz - (Z-z)*nx, (X-x)*nx + (Z-z)*nz)
        for ax, az, bx, bz, kind, width in s['cuts']:
            if kind not in (2, 3):
                continue
            line = LineString([local(ax, az), local(bx, bz)])
            if line.intersection(polygon).length < .36:
                continue
            opening = line.intersection(polygon.buffer(.276))
            for piece in getattr(opening, 'geoms', [opening]):
                if piece.geom_type != 'LineString' or piece.is_empty or piece.length < .12:
                    continue
                key = round((ax + bx)*20) * 8388608 + round((az + bz)*20)
                a, b = (line.project(p) - line.length*.5 for p in piece.boundary.geoms)
                cuts[key].append([kind, round(line.length*100), round(min(a,b)*100), round(max(a,b)*100)])
    return data, cuts


def emit(data, cuts, output):
    with output.open('w') as f:
        print('// Generated by scripts/auckland/customer_courts.py from LINZ orthophotos and the street survey.', file=f)
        print('// Wall origin and normal, then one or more centimetre contours per frontage.', file=f)
        print('export const courts=new Map([', file=f)
        for item in sorted(data.items()):
            print('  ' + json.dumps(item,separators=(',',':')) + ',', file=f)
        print('])', file=f)
        print('// Parcel centre key, category, length and bounds of the crossing in cm.', file=f)
        print('export const shopCrossings=new Map([', file=f)
        for item in sorted(cuts.items()):
            print('  ' + json.dumps(item,separators=(',',':')) + ',', file=f)
        print('])', file=f)


def build(root, output):
    script = Path(__file__).with_name('court_sites.mjs')
    source = subprocess.check_output(['node', str(script)], input=json.dumps(site_keys()), text=True)
    rows = list(scan(root, (json.loads(row) for row in source.splitlines())))
    stats = Counter(reason for site, rings, reasons in rows for reason in reasons)
    data, cuts = collect(rows)
    emit(data, cuts, output)
    print(len(data), 'buildings,', sum(map(len, data.values())), 'shop walls,', len(cuts), 'crossing parcels')
    print(stats)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    options = cli.parse_args()
    build(options.root, options.output)
