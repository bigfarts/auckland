"""Measure service alleys only between two continuous commercial walls.

    python3 scripts/auckland/passage_survey.py CITY src/auckland/streetscape-passages.js

Public footway widths and sidewalls come from the loaded street sheets.
Check each against the cached LINZ ortho and terrain before emitting any
ground polygons. Only local metric coordinates are used by the worker.
"""
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import argparse
import json
import subprocess

import numpy as np
from forecourt_survey import SPAN, catalog, image

sample_top = import_module('terrain-spans').sample_top


def aerial(root, x, z):
    rgb = np.zeros((*x.shape, 3), np.uint8)
    index = catalog(root)
    for i in range(int(x.min() // SPAN), int(x.max() // SPAN) + 1):
        for j in range(int(z.min() // SPAN), int(z.max() // SPAN) + 1):
            for layer, name, left, top, w, h in index.get((i, j), ()):
                if layer != 'urban':
                    continue
                use = (x >= left) & (z >= top) & (x < left + w) & (z < top + h)
                if not use.any():
                    continue
                tile = image(root / 'ortho60' / (name + '.webp'))
                if tile is None:
                    continue
                u = ((x[use] - left) * tile.shape[1] / w).astype(np.int32)
                v = ((z[use] - top) * tile.shape[0] / h).astype(np.int32)
                rgb[use] = tile[v, u, ::-1]
    return rgb


def profiles(root, slot):
    p, q, r, s = np.array(slot['ref'])
    length = slot['back'] - slot['start']
    t = np.linspace(.19, .81, 9)[None, :, None]
    a = np.arange(.15, length + 2.2, .3)[:, None, None] / length
    pts = (p * (1-t) + q * t) * (1-a) + (s * (1-t) + r * t) * a
    x, z = pts[..., 0], pts[..., 1]
    low, high = sample_top(root, x, z)
    rgb = aerial(root, x, z)
    h = high - low
    red, green, blue = rgb.transpose(2, 0, 1).astype(np.float32)
    light = .223 * red + .672 * green + .105 * blue
    turf = (green > 1.033 * red) & (green > 1.067 * blue)
    neutral = (rgb.max(2)-rgb.min(2) <= .132 * light + 14) & (light > 44) & (light < 224)
    # Cool neutral shadow is common between long parallel walls.
    shadow = (red < green) & (green < blue) & (blue < red + 38) & (red > .48 * blue) & (light > 29) & (light < 116)
    hard = (neutral | shadow) & ~turf
    clear = (low > -45) & (h < .51)
    return a[:, 0, 0]*length, clear, hard, turf, shadow, rgb, h, light


ASPHALT, CONCRETE = 1, 3


def material(root, slot):
    """Check for a continuous ground surface, not just a grey rectangle.

    Use nine samples across the central 62% at each section. Discard
    roofs, obstacles, hedge rows, turf and missing DEM samples. The
    first metre may include an overhanging awning on the public path.
    Require the photographic surface there too.
    Include the first two metres beyond the rear corner only when
    estimating tone, so lanes entirely in deep shadow get some daylight.
    """
    d, clear, hard, turf, shadow, _, _, light = profiles(root, slot)
    if hard[d < 1].mean() < .72:
        return None
    inside = (d >= 1) & (d < slot['back'] - slot['start'] - .18)
    floor = (hard & clear)[inside]
    if floor.mean() < .85 or floor.sum(1).min() < 3 or turf[inside].mean() > .05:
        return None
    exposed = light[hard & clear & ~shadow]
    if len(exposed) < 12:
        return None
    return CONCRETE if np.percentile(exposed, 75) > 150 else ASPHALT


# Surveyed rear connections in metres (across, into the block), aligned
# to each lane. A road on the far side of a block is not evidence of a
# continuous apron. Stop at a visible sill, old pour, curb, or parking
# aisle. Match both building IDs and both ends of the original lane axis.
# Most rings belong to the first building (0). Split the long row of car
# spaces in East Tāmaki between both owners to stay within the tile halo.
RETURNS = {
    # Garage entrance at the end of the shared approach.
    (3961466, 3961465): ((-409.05, -584.55, -410.55, -593.29), [
        (0, ASPHALT, [(-2.33, 8.75), (2.3, 8.75), (7.67, 8.59),
                      (7.9, 14.42), (4.45, 14.42), (-2.47, 14.27)]),
    ]),
    # MacKelvie Street. Paved parking bays behind the two steps in
    # the wall. Stop at the high western and southern roof returns in
    # the DSM, which extend beyond the supplied lower floor outlines.
    (3977372, 3977223): ((-258.25, 65.35, -240.74, 77.65), [
        (0, ASPHALT, [(-2.58, 21.30), (7.53, 21.26), (7.53, 20.07),
                      (11.34, 20.07), (11.34, 21.29), (16.63, 21.35),
                      (16.65, 22.07), (21.9, 22.04), (21.92, 31.82),
                      (22.99, 31.82), (23.02, 35.23), (14.88, 35.21),
                      (14.83, 40.02), (4.72, 40.02), (4.71, 24.74), (-2.57, 24.61)]),
    ]),
    # Enterprise Street. Follow the two loading recesses, stopping at
    # the rear grass and small shed rather than enclosing the full lot.
    (3909481, 3871878): ((-1879.15, -4875.5, -1872.86, -4868.91), [
        (0, CONCRETE, [(-2.08, 9), (2.04, 9), (4.86, 9.18), (4.44, 15.42),
                       (3.37, 15.38), (3.01, 20.7), (4.78, 20.86),
                       (4.48, 25.82), (7.6, 26.02), (7, 29.68), (4.9, 31.46),
                       (-2.54, 30.06), (-3.47, 16.21), (-1.74, 14.67)]),
    ]),
    # Godley Road. Lane past parked vehicles and the south end of
    # the projecting shed. The turn around the planted island opens
    # onto another group of loading bays. Leave the island, shrubs,
    # and diagonal grade change to the eastern car park intact.
    (4678826, 3769718): ((-6441, 8102, -6437.36, 8116.59), [
        (0, CONCRETE, [(-1.77, 14.95), (1.77, 14.95), (1.77, 15.49),
                       (8.89, 15.42), (9.05, 29.97), (5.03, 30.07),
                       (3.51, 31.61), (3.4, 33.83), (4.86, 35.86),
                       (8.29, 36.92), (12.57, 36.91), (15.33, 35.91),
                       (16.88, 34.46), (18.78, 30.12), (22.08, 24.91),
                       (24.28, 19.55), (26.06, 17.61), (28.01, 17.83),
                       (26.48, 22.51), (28.15, 24.24), (33.1, 25.18),
                       (37.1, 23.66), (39.01, 20.08), (43.62, 21.52),
                       (44.19, 25.24), (39.27, 28.84), (33.39, 31.29),
                       (27.94, 33.34), (24.23, 35.25), (21.19, 36.28),
                       (18.71, 36.69), (17.08, 38.55), (12.31, 39.32),
                       (8.05, 39.59), (6.27, 41.89), (3.44, 41.12),
                       (.14, 39.35), (-1.62, 36.28), (-1.83, 26.91)]),
    ]),
    # East Tāmaki Road. Marked bays to the surveyed aisle 602240311.
    (4067539, 4067538): ((13165.75, 10858.35, 13188.32, 10863.84), [
        (0, ASPHALT, [(-.12, 23.21), (25.58, 23.19), (25.58, 30.32), (-.12, 31.96)]),
        (1, ASPHALT, [(-25.48, 23.14), (.12, 23.14), (.12, 31.92), (-25.48, 33.57)]),
    ]),
    # Parnell Road. The lighter return runs obliquely from u=1.621 to
    # 1.729. Underlap that later pour by one 768 px atlas texel.
    (4014999, 4015211): ((2911.35, 291.95, 2898.31, 299.35), [
        (0, ASPHALT, [(-11.31, 14.72), (-2.28, 14.89), (2.33, 14.89),
                      (2.39, 17.19), (1.81, 17.19), (1.92, 24.03),
                      (-1.19, 24.1), (-1.04, 29.81), (-4.34, 31.64),
                      (-8.21, 29.4), (-11.66, 25.93)]),
    ]),
    # Main Highway. Join the original apron along the recessed shop.
    (3983734, 3983736): ((5229.3, 4691.75, 5223.58, 4704.38), [
        (0, CONCRETE, [(-2.30, 13.77), (4.67, 13.76), (4.67, 23.62), (-2.31, 23.62)]),
    ]),
}


def trace(slot, mode):
    x, z, nx, nz = (slot[key] for key in ['cx', 'cz', 'nx', 'nz'])
    line = [(u - x, v - z) for u, v in slot['ref']]
    ring = [(u*nz-v*nx, u*nx+v*nz) for u, v in line]
    yield 0, mode, ring
    end = RETURNS.get((slot['id'], slot['other']))
    if end:
        axis, turns = end
        actual = np.array([x, z, x+nx*slot['back'], z+nz*slot['back']])
        if np.max(np.abs(np.array(axis) - actual)) < .025:
            yield from turns


def compile_sites(root, slots, output):
    groups = {}
    count = 0
    for slot in slots:
        mode = material(root, slot)
        if mode is None:
            continue
        count += 1
        frame = [round(slot[k], 8) for k in ['cx', 'cz', 'nx', 'nz']]
        rings = defaultdict(list)
        for owner, mat, p in trace(slot, mode):
            cm = np.rint(np.ravel(p)*100).astype(int).tolist()
            rings[owner].append([mat, *cm])
        for owner, faces in rings.items():
            m, centre = ('other', 'adjacent') if owner else ('id', 'owner')
            record = groups.setdefault(slot[m], [*slot[centre], []])
            record[2].append([*frame, *faces])
    if not count:
        raise ValueError('No supported pavement. Check the urban ortho and DEM/DSM caches.')
    with output.open('w') as f:
        f.write('// Generated by scripts/auckland/passage_survey.py. Local axes, contours in cm.\n')
        f.write('export const passages=new Map([\n')
        for key in sorted(groups):
            f.write('  ' + json.dumps([key, groups[key]], separators=(',', ':')) + ',\n')
        f.write('])\n')
    print(f'{count} service passages, {len(groups)} owner records')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--sites', type=Path, help='Cached output of passage_sites.mjs')
    args = parser.parse_args()
    data = args.sites.read_text() if args.sites else subprocess.check_output(
        ['node', str(Path(__file__).with_name('passage_sites.mjs'))], text=True)
    compile_sites(args.root, map(json.loads, data.splitlines()), args.output)
