"""Identify apparent pines that follow the measured height of overhead spans.

    python3 scripts/auckland/vegetation-conductors.py SURVEY WORK

Use the aligned DSM/DEM pairs in street-surveys.md and the original sheets.
WORK receives vegetation-conductor-data.js, a page list and measurements
for review. Confirm the results before copying the JS into src/auckland.
All inputs are local. Dependencies are NumPy, Rasterio and OpenCV.
"""

import argparse
import base64
import csv
import gzip
import json
import math
from pathlib import Path
import struct

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window

ROOT = Path(__file__).resolve().parents[2] / 'Auckland-data'
W = 40
Z, X = np.mgrid[-W:W+1, -W:W+1]
DISC = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
U = np.arange(-12, 13) * 3
cv2.setNumThreads(1)


def read(path):
    return gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))


def candidates(path):
    data = read(path)
    i, j, size, length = struct.unpack_from('<iiII', data, 4)
    sheet = json.loads(data[-length:])
    links = [p for kind, _, _, p in sheet['l'] if kind == 14]
    if not links:
        return
    rows = np.frombuffer(data, 'u1', size, 20 + 301*301*2 + 225000).reshape(-1, 9)
    pine = (rows[:, 8] & 7) == 3
    height = rows[:, 4]
    width = np.maximum(rows[:, 5], rows[:, 6])
    select = pine & (height >= 85) & (width < height * (.21 * 12 / 5))
    c, d, e, f, h = rows[select, :5].astype(int).T
    x, z = c + 256*d + .5, e + 256*f + .5
    if not len(x):
        return

    # OSM gives the centreline. Either bundle of wires may hang several
    # metres to the side. Find the closest long span for each candidate.
    protected = [(u*.1, v*.1) for k, u, v, *_ in sheet['p'] if k == 11]
    towers = {(u, v) for k, u, v, *_ in sheet['p'] if k == 16}
    closest = {}
    for path in links:
        points = np.asarray(path).reshape(-1, 2) * .1
        for (a, b), (u, v) in zip(points, points[1:]):
            length = math.hypot(u-a, v-b)
            if length < 50:
                continue
            tx, tz = (u-a)/length, (v-b)/length
            t = (x-a)*tx + (z-b)*tz
            off = (z-b)*tx - (x-a)*tz
            for k in np.flatnonzero((t >= -8) & (t < length+8) & (abs(off) < 10)):
                distance = math.hypot(off[k], min(t[k], 0, length-t[k]))
                if k not in closest or distance < closest[k][0]:
                    column = None
                    for c, d in ((a, b), (u, v)):
                        if (round(10*c), round(10*d)) not in towers:
                            continue
                        if math.hypot(x[k]-c, z[k]-d) < 2.6:
                            column = (x[k]-c, z[k]-d)
                    closest[k] = distance, tx, tz, column

    for k, (_, tx, tz, column) in closest.items():
        if any((x[k]-u)**2 + (z[k]-v)**2 < 11.4 for u, v in protected):
            continue
        yield int(x[k]), int(z[k]), int(h[k]), tx, tz, column


def section(surface, ground, height, tx, tz):
    # A missing pixel must never supply evidence of a gap. The opening
    # uses two passes with a 3 m radius, so allow six pixels on each side.
    valid = (surface > -999) & (ground > -999)
    if not valid[W-8:W+9, W-8:W+9].all():
        return
    safe = cv2.erode(valid.astype('u1'), np.ones((13, 13), 'u1')).astype(bool)
    base = cv2.morphologyEx(surface, cv2.MORPH_OPEN, DISC)
    raised = safe & (surface-ground >= 12) & (surface-base >= 7.2)
    central = (X*X + Z*Z <= 2) & raised
    if not central.any():
        return
    peak = surface[central].max()
    gap = peak-base[W, W]
    below = np.median((base-ground)[W-1:W+2, W-1:W+2])
    if peak-ground[W, W] < height*.77 or gap <= 8 or below >= .58*height:
        return

    # Keep strong lobes and foliage beneath possible wires. Shape alone
    # is never enough to remove a tall tree.
    local = X*X + Z*Z <= 16
    if ((surface > peak-6) & local).sum() >= 25 or ((surface-ground > height*.53) & local).sum() >= 33:
        return

    # Collect the top in each 3 m interval along a narrow strip parallel
    # to the mapped alignment. Fit the local sag in absolute elevation.
    mask = raised & (abs(surface-peak) < 12)
    along = X[mask]*tx + Z[mask]*tz
    cross = Z[mask]*tx - X[mask]*tz
    y = surface[mask]
    k = np.rint(along / 3).astype(int) + 12
    core = (k >= 0) & (k <= 24) & (abs(cross) <= 1.6)
    bins = np.full(25, -999., float)
    np.maximum.at(bins, k[core], y[core])
    seen = bins > -300
    if seen.sum() < 14:
        return
    take = seen
    for _ in range(3):
        model = np.polyfit(U[take], bins[take], 2)
        error = abs(bins - np.polyval(model, U))
        take = seen & (error <= max(1.15, np.median(error[take])*2.5))
        if take.sum() < 6:
            return
    curvature, slope, centre = model
    dh = abs(centre-peak)
    if dh >= 1.25 or not -.003 < curvature < .008 or abs(slope) >= .30:
        return
    hits = seen & (error < 1.8)
    before, after = hits[:12].sum(), hits[13:].sum()
    if min(before, after) < 5 or before + after < 14:
        return

    # The same height band must be clean on both shoulders. Tall dense
    # hedges and broad tree groups fill these shoulders.
    match = (abs(y-np.polyval(model, along)) < 1.8) & (abs(along) < 37.5)
    inner = cross[match & (abs(cross) <= 1.6)]
    if len(inner) < 25:
        return
    for sign in [-1, 1]:
        side = sign * cross
        if (match & (side > 2.25) & (side < 4.25)).sum() >= .27*len(inner):
            return
    offset = np.median(inner)
    width = np.mean(abs(inner-offset))
    if abs(offset) >= 1.15 or width >= .65:
        return

    # Seek a second parallel band at a similar elevation. Where only
    # one is visible require a longer, exceptionally smooth profile.
    pair = 0
    for sign in [-1, 1]:
        side = sign * cross
        strips = side[match & (side > 4.25) & (side < 18)]
        if len(strips):
            bins = np.bincount(np.rint(strips*.7).astype(int))
            pair = max(pair, (bins[1:]+bins[:-1]).max())
    err = np.median(error[seen])
    paired = pair >= 14 and err < .83
    smooth = err < .32 and before+after >= 17 and dh < .71
    if paired or smooth:
        return gap, before+after, width, dh, err, pair


def crossarm(surface, ground, height, tx, tz, column):
    # The support itself often has a second, taller return. Require a
    # mapped tower AT the span endpoint, a high central frame, two arms
    # across that frame and a continuation of the span beyond it.
    if column is None:
        return
    dx, dz = column
    near = np.s_[W-25:W+26, W-25:W+26]
    if min(surface[near].min(), ground[near].min()) < -999:
        return
    x, z = X[near]+dx, Z[near]+dz
    along = x*tx + z*tz
    cross = z*tx - x*tz
    y = surface[near] - ground[W, W]
    central = abs(along) < 3
    frame = central & (abs(cross) < 3)
    high = y > .60*height
    peak = y[frame].max()
    if abs(peak-height) >= .25*height or (frame & high).sum() < 8:
        return
    widths = []
    for sign in (-1, 1):
        side = sign*cross
        wing = high & central & (side > 2.1) & (side < 8.7)
        if wing.sum() < 2 or side[wing].max() < 3:
            return
        widths.append(side[wing].max())
    shoulder = central & (abs(cross) > 8.7) & (abs(cross) < 11)
    if np.mean(y[shoulder] < .5*height) < .65:
        return
    outside = high & (abs(along) > 8) & (abs(along) < 24) & (abs(cross) < 10)
    count = len(np.unique(np.rint(along[outside])))
    if count >= 11:
        return math.hypot(dx, dz), peak, *widths, count


def horizon(path):
    # Check the older resolved stems independently. A shifted base must
    # be uniquely identifiable in the 2 cm AKV2 grid at the same height.
    raw = read(path)
    count, = struct.unpack_from('<I', raw, 8)
    rows = np.frombuffer(raw, 'u1', count*14, 16).reshape(-1, 14)
    by_height = {}
    for c, d, e, f, _, _, h, _, _, _, _, kind, _, _ in rows[rows[:, 6] >= 68].astype(int):
        by_height.setdefault(h, []).append((int(c+256*d)-1200, int(e+256*f)-1200, kind))
    return by_height


def resolve(before, x, z, code):
    offsets = []
    for u, v, kind in before.get(round(code*.8), ()):
        dx, dz = u-50*x-25, v-50*z-25
        if dx*dx + dz*dz < 140**2:
            offsets.append((dx, dz, kind))
    if len(offsets) != 1 or offsets[0][2] not in (3, 4):
        return
    dx, dz, kind = offsets[0]
    bits = x | z << 11 | code << 22 | int(kind == 3) << 30
    if dx or dz:
        return struct.pack('<Ihh', bits | 1 << 31, dx, dz)
    return struct.pack('<I', bits)


def survey(root, writer, supports):
    for path in sorted((root/'dsm').glob('*.tiff')):
        with rasterio.open(path) as d, rasterio.open(root/'dem'/path.name) as e:
            if d.transform != e.transform or d.res != (1, 1) or d.crs.to_epsg() != 2193:
                raise ValueError(path)
            x0, z0 = int(d.bounds.left-1756000), int(5919600-d.bounds.top)
            for b in range(0, d.height, 1200):
                for a in range(0, d.width, 1200):
                    i, j = (a+x0)//1200, (b+z0)//1200
                    key = f'{i}_{j}'
                    source = ROOT/'sheets'/(key+'.js')
                    old = ROOT/'outlook'/(key+'.js')
                    if not (source.exists() and old.exists()):
                        continue
                    data = bytearray()
                    before = None
                    for x, z, h, tx, tz, column in sorted(candidates(source)):
                        if not (W <= x+a < d.width-W and W <= z+b < d.height-W):
                            continue
                        box = Window(x+a-W, z+b-W, W*2+1, W*2+1)
                        surface = d.read(1, window=box)
                        ground = e.read(1, window=box)
                        fit = section(surface, ground, h/5, tx, tz)
                        report = writer
                        if fit is None:
                            fit = crossarm(surface, ground, h/5, tx, tz, column)
                            report = supports
                            if fit is None:
                                continue
                        if before is None:
                            before = horizon(old)
                        row = resolve(before, x, z, h)
                        if row is not None:
                            data.extend(row)
                            report.writerow([1200*i+x, 1200*j+z, h, *(round(float(v), 3) for v in fit)])
                    if data:
                        yield key, base64.b64encode(data).decode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    parser.add_argument('work', type=Path)
    args = parser.parse_args()
    args.work.mkdir(parents=True, exist_ok=True)
    with rasterio.Env(GDAL_CACHEMAX=32*1024**2, GDAL_NUM_THREADS='1'):
        with (args.work/'sections.csv').open('w', newline='') as stream, \
                (args.work/'supports.csv').open('w', newline='') as towers:
            report = csv.writer(stream)
            report.writerow(['x', 'z', 'heightCode', 'gap', 'support', 'width', 'peakError', 'medianError', 'pair'])
            supports = csv.writer(towers)
            supports.writerow(['x', 'z', 'heightCode', 'offset', 'peak', 'left', 'right', 'continuation'])
            pages = dict(survey(args.survey, report, supports))
    (args.work/'conductors.pages').write_text(''.join(key+'\n' for key in sorted(pages)))
    with (args.work/'vegetation-conductor-data.js').open('w') as target:
        target.write('// Generated by scripts/auckland/vegetation-conductors.py\nexport default {\n')
        for key, data in sorted(pages.items()):
            target.write(f'  "{key}":"{data}",\n')
        target.write('}\n')


if __name__ == '__main__':
    main()
