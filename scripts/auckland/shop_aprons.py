"""Fit walk-up areas at retail entrances missing an explicit survey polygon.

Obtain door axes, clearance and adjacent mapped walks from the street worker.
Measure continuous, neutral hardstand in the Auckland 60 cm orthophotography
where the public walk is set back from a storefront. No imagery is shipped.

Run python3 scripts/auckland/shop_aprons.py /path/to/city \
    src/auckland/streetscape-shop-data.js
"""

import argparse
import base64
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np

from forecourt_survey import SPAN, catalog, image


def source(root, site, pixels=False):
    cx, cz, nx, nz = site['origin']
    cols, rows = site['cols'], site['rows']
    u, v = np.meshgrid(site['left'] + np.arange(cols) * site['step'], np.arange(rows) * site['step'])
    mask = np.frombuffer(base64.b64decode(site['mask']), dtype='u1').reshape(rows, cols)
    x, z = cx + nz * u + nx * v, cz - nx * u + nz * v
    bgr = np.zeros((rows, cols, 3), np.uint8)
    for i in range(int(x.min() // SPAN), int(x.max() // SPAN) + 1):
        for j in range(int(z.min() // SPAN), int(z.max() // SPAN) + 1):
            for layer, name, left, top, w, h in catalog(root)[i, j]:
                if layer not in ('urban', 'rural'):
                    continue
                use = (x >= left) & (z >= top) & (x < left + w) & (z < top + h)
                if not use.any():
                    continue
                tile = image(root / 'ortho60' / (name + '.webp'))
                if tile is None:
                    continue
                a = ((x[use] - left) * tile.shape[1] / w).astype(np.int32)
                c = ((z[use] - top) * tile.shape[0] / h).astype(np.int32)
                bgr[use] = tile[c, a]
    b, g, r = bgr.astype(np.float32).transpose(2, 0, 1)
    light = 0.223 * r + 0.672 * g + 0.105 * b
    green = (g > 1.033 * r) & (g > 1.087 * b)
    neutral = (bgr.max(axis=2) - bgr.min(axis=2)) < 0.134 * light + 12
    hard = neutral & ~green & (light >= 43) & (light < 227)
    if pixels:
        return u, v, mask, light, green, hard, bgr
    return u, v, mask, light, green, hard


def simplify(points, tolerance):
    line = cv2.approxPolyDP(np.array(points, np.float32), tolerance, False)
    return [tuple(p) for p in line[:, 0, :].tolist()]


def shape(root, site):
    """An apron extends only as far as contiguous, clear paving does.

    Work in the outward direction of the active frontage and stop at a
    building, stem, bank, footpath centre or carriageway edge. A compact
    landing is still needed under the door when the awning casts a shadow
    or the imagery is absent.
    """
    u, v, mask, light, green, hard = source(root, site)
    step = site['step']
    t = u[0]
    foot = np.zeros_like(t, dtype=bool)
    for door, width in site['doors']:
        foot |= np.abs(t - door) < max(1.03, 0.5 * width + 0.53)

    # Estimate local support across a vehicle width. Allow short
    # interruptions from shadows, paint and worn wheel tracks.
    blur = lambda m: cv2.blur(m.astype(np.float32), (7, 5))
    deck = (blur(hard) > 0.456) & (blur(green) < 0.246)
    core = (t >= site['l'] - 0.27) & (t <= site['r'] + 0.27)
    near = (v < 3.34) & core
    stall = np.mean(hard[near]) > 0.395 and np.mean(green[near]) < 0.28
    entrance = (core & stall) | foot
    start = np.where(entrance, 1.554, 0.0)
    stop = mask % 2 == 1
    barrier = np.argmax(np.vstack((stop, np.ones_like(t, dtype=bool))), axis=0)
    depth = step * barrier
    walk = (barrier < site['rows']) & (mask[np.minimum(barrier, len(v) - 1), np.arange(len(t))] >= 2)
    soft = ~deck & (v > 1.2)
    off = cv2.blur(soft.astype(np.float32), (3, 7)) > 0.781
    limit = step * np.argmax(np.vstack((off, np.ones_like(t, dtype=bool))), axis=0)
    # Allow a brief canopy shadow at the sill. The first substantial
    # break in the hard surface marks the start of a garden or lawn.
    limit = np.minimum(limit, np.where(walk, depth + 0.175, 10.83))
    under = (v <= limit) & (mask != 1) & (v > 1.26)
    broad = (hard & under).sum(axis=0) >= 0.44 * np.maximum(6, under.sum(axis=0))
    extend = (t >= site['l'] - 1.16) & (t <= site['r'] + 1.16)
    end = np.where(extend & broad, limit, 0)
    end = np.maximum(start, end)
    cap = np.where(walk, np.maximum(start, depth + 0.175), depth - 0.248)
    end = np.minimum(end, cap)
    end[~extend & ~foot] = 0
    # Trim isolated fragments outside the door and simplify a contour
    # to the accuracy of the source grid instead of stamping pixels.
    # A one-pixel neutral sliver beneath foliage is not a paving bay.
    # Require a continuous, usable width before projecting outward.
    filt = cv2.morphologyEx(end[None, :].astype(np.float32), cv2.MORPH_OPEN, np.ones((1, 9), np.uint8))[0]
    end = np.where(end >= 2.6, np.minimum(end, np.maximum(1.554, filt)), end)
    active = np.flatnonzero(end >= 0.91)
    runs = np.split(active, np.flatnonzero(np.diff(active) > 1) + 1)
    result = []
    for inds in runs:
        if len(inds) < 3 or not np.any(foot[inds]):
            continue
        a, c = inds[0], inds[-1]
        q = end[inds]
        if len(q) > 4:
            smooth = np.median(
                np.lib.stride_tricks.sliding_window_view(np.pad(q, 2, mode='edge'), 5), axis=1
            )
            q = np.minimum(smooth, cap[inds])
            q = np.maximum(q, np.minimum(start[inds], end[inds]))
        lo, hi = t[a] - 0.127, t[c] + 0.127
        line = [(lo, q[0]), *zip(t[inds], q), (hi, q[-1])]
        front = simplify(line, 0.42)
        points = [(lo, -0.197), *front, (hi, -0.197)]
        interior = (u >= lo) & (u <= hi) & (v >= 1.96) & (v < np.interp(t, t[inds], q))
        sample = light[interior & hard]
        dark = len(sample) >= 58 and np.quantile(sample, 0.62) < 137.5
        # Preserve a concrete pedestrian strip across an asphalt lot.
        sealed = dark and np.median(q) >= 6.21
        result.append((int(sealed), points))
        if sealed:
            band = simplify([(x, min(2.128, d)) for x, d in line], 0.146)
            result.append((0, [(lo, -0.197), *band, (hi, -0.197)]))
    return result


# The two end paths here turn around a wide lawn. The dark band of
# aggregate along the wall follows the drainage installation, not the
# orthophoto's extended roof shadow. See aconz.co.nz/cornwall-park-cafe.
# Measurements in metres from the SW shop wall, NZTM local coordinates.
def traced(site):
    if site['id'] == 3985002:
        return [
            (
                2,
                [
                    (-16.94, -0.46),
                    (-16.06, 2.38),
                    (-11.01, 13.7),
                    (-9.16, 13.7),
                    (-11.13, 8.08),
                    (-11.33, 7.11),
                    (-11.24, 6.33),
                    (-10.99, 5.73),
                    (-10.29, 5.07),
                    (-9.44, 4.72),
                    (-8.18, 4.56),
                    (-3.52, 4.38),
                    (1.08, 4.34),
                    (6.42, 4.42),
                    (8.24, 4.61),
                    (9.26, 4.96),
                    (10.18, 5.56),
                    (10.85, 6.41),
                    (11.17, 7.49),
                    (11.3, 9.72),
                    (11.18, 12.45),
                    (10.82, 15.52),
                    (14.71, 15.52),
                    (17.24, 6.05),
                    (18.4, -0.46),
                ],
            ),
            # Northern terrace and access around both ends to the park
            # paths. The mapped paths bound the pavement on either side.
            (
                2,
                [
                    (-16.94, -0.39),
                    (-17.96, -3.51),
                    (-18.25, -7.65),
                    (-18.52, -11.32),
                    (-18.93, -12.88),
                    (-19.74, -13.75),
                    (-20.55, -14.18),
                    (-22.74, -14.39),
                    (-23.61, -16.65),
                    (-18.06, -16.42),
                    (-15.41, -16.99),
                    (-13.05, -18.34),
                    (-11.73, -18.87),
                    (-10.55, -19.19),
                    (-9.24, -19.32),
                    (8.57, -19.32),
                    (9.99, -19.22),
                    (11.56, -18.81),
                    (13.93, -17.99),
                    (16.54, -17.83),
                    (22.53, -17.96),
                    (21.82, -15.22),
                    (20.61, -14.99),
                    (19.42, -14.33),
                    (18.87, -13.31),
                    (18.65, -11.36),
                    (18.44, -0.36),
                    (11.89, -0.35),
                    (11.94, -12.39),
                    (-11.96, -12.39),
                    (-11.96, -0.42),
                ],
            ),
        ]
    if site['id'] == 2673869:
        # Swanson: shared concrete apron of the shop and adjoining unit.
        # The central poured crossing narrows toward the public footpath.
        return [
            (1, [(-10.13, 9.84), (-10.16, 20.97), (7.65, 20.58), (7.91, 9.59)]),
            (
                3,
                [
                    (-10.13, -0.23),
                    (-10.13, 10.26),
                    (-6.4, 11.44),
                    (-3.81, 11.81),
                    (-3.53, 19.25),
                    (-4.11, 20.87),
                    (2.56, 20.61),
                    (1.84, 19.32),
                    (1.98, 11.84),
                    (4.97, 11.67),
                    (7.83, 10.55),
                    (7.81, -0.23),
                ],
            ),
            (0, [(-9.36, -0.21), (-9.36, 2.25), (7.74, 2.25), (7.74, -0.21)]),
        ]


def compile_data(root, sites, output):
    data = {}
    for site in sites:
        faces = traced(site) or shape(root, site)
        if not faces:
            continue
        cx, cz, nx, nz = site['origin']
        origin = [round(cx, 3), round(cz, 3), round(nx, 7), round(nz, 7)]
        rings = [[mode, *np.rint(np.ravel(points) * 100).astype(int).tolist()] for mode, points in faces]
        data.setdefault(site['id'], []).append([*origin, *rings])
    with output.open('w') as f:
        print(
            '// Generated by scripts/auckland/shop_aprons.py. LINZ orthophotos and OSM walk alignments.',
            file=f,
        )
        print(
            '// Door plane x,z,nx,nz. Each ring has a finish then local u,v pairs in centimetres.', file=f
        )
        print('export default new Map([', file=f)
        for item in sorted(data.items()):
            print('  ' + json.dumps(item, separators=(',', ':')) + ',', file=f)
        print('])', file=f)
    print(len(data), 'buildings,', sum(len(s) for s in data.values()), 'frontages')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    script = Path(__file__).with_name('shop_sites.mjs')
    rows = subprocess.check_output(['node', str(script)], text=True).splitlines()
    compile_data(args.root, map(json.loads, rows), args.output)
