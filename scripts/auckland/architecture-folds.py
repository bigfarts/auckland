"""Measure repeated roof sections and verify the fit to each commercial shell.

    python -B scripts/auckland/architecture-folds.py SURVEY /tmp/folds.json
    node scripts/auckland/architecture-folds.mjs /tmp/folds.json --write

Heights are NZVD2016. A strong surface frequency alone can mean lines of
parked vehicles, air conditioning or trees. Require repetition over multiple
bays, a tonal response in the later photograph or very strong relief, and
agreement with the whole perimeter height range. The second pass fits a
common pitch and phase in metres while retaining the existing measured
eaves and peak. No image or height raster is needed by the renderer.
"""
from argparse import ArgumentParser
from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import runpy

import cv2
import numpy as np
from scipy.fft import rfft2, fftfreq, rfftfreq, next_fast_len
from scipy.optimize import least_squares
import shapely as geo

source = runpy.run_path(str(Path(__file__).with_name('architecture-plant.py')))
plan = source['plan']
data = source['DATA']


def selected(row):
    if row[6] not in (4, 6) or row[8] not in (1, 2) or not row[5]:
        return False
    if not 27 <= row[3] < 216 or row[4] > 277 or any(row[10:12]):
        return False
    points = plan(row[1])
    return (len(points) >= 3 and 248 <= np.ptp(points, axis=0).prod() <= 70000
            and cv2.contourArea(points) >= 168)


def power(patch, mask):
    height, width = mask.shape
    # Detrend with a mask-normalised blur, avoiding a false peak at the
    # frequency of the outline itself. Cap residuals from rooftop plant.
    m = mask.astype('f')
    def smooth(x):
        return cv2.GaussianBlur(x, (0, 0), 2.6, borderType=cv2.BORDER_CONSTANT)
    local = smooth(patch*m) / np.maximum(smooth(m), 1e-6)
    values = np.clip((patch-local)*m, -1.4, 1.4)
    count = m.sum()
    rms = ((values**2).sum()/count)**.5
    if rms < .16:
        return
    h = next_fast_len(max(64, 2*height))
    w = next_fast_len(max(64, 2*width))
    amplitude = abs(rfft2(values - values.sum()/count*m, (h, w))) * 2/count
    nz = np.float32(fftfreq(h))[:, None]
    nx = np.float32(rfftfreq(w))[None, :]
    radius = nz*nz + nx*nx
    ok = (radius >= 1/16.9**2) & (radius <= 1/3.59**2)
    i, j = np.unravel_index(np.argmax(amplitude*ok), amplitude.shape)
    peak = float(amplitude[i, j])
    if peak < .239 or peak/rms < .797:
        return

    # Quadratic interpolation of the complex spectrum magnitude.
    def offset(p, b, q):
        return np.clip(.5*(p-q)/min(-1e-6, p+q-2*b), -.5, .5)
    x = (j + (offset(*amplitude[i, j-1:j+2]) if j else 0))/w
    z = (i - h*(i > h/2) + offset(amplitude[i-1, j], amplitude[i, j],
                                  amplitude[(i+1) % h, j]))/h
    return x, z, peak, peak/rms


def daylight(aerial, ring, bounds, fx, fz, peak):
    scale = (len(aerial)-2)/1200
    a, b, c, d = bounds
    a, b = max(int(a*scale), 0), max(int(b*scale), 0)
    c, d = min(int(c*scale+1), len(aerial)-2), min(int(d*scale+1), len(aerial)-2)
    if a >= c or b >= d:
        return 0., 0., 0.
    mask = np.zeros((d-b, c-a), 'uint8')
    cv2.fillPoly(mask, [np.int32(np.round(ring*scale - [a+.5, b+.5]))], 1)
    z, x = np.nonzero(cv2.erode(mask, np.ones((5, 5), 'uint8')))
    if len(x) < 42:
        return 0., 0., 0.
    tone = aerial[z+b+1, x+a+1].astype(float)
    phase = ((x+a+.5)*fx + (z+b+.5)*fz)/scale - peak
    response = np.mean(np.exp(2j*np.pi*phase) * (tone.mean()-tone))*2
    return np.angle(response)/(2*np.pi), abs(response), tone.std()


def survey(row, surface, trees, aerial):
    ring = plan(row[1])
    a, b = np.floor(ring.min(0)).astype(int) - 3
    c, d = np.ceil(ring.max(0)).astype(int) + 3
    if min(a, b) < -78 or max(c, d) > 1278 or min(c-a, d-b) < 11:
        return
    mask = np.zeros((d-b, c-a), 'uint8')
    cv2.fillPoly(mask, [np.int32(np.round(ring - [a+.5, b+.5]))], 1)
    patch = surface[b+80:d+80, a+80:c+80]
    valid = cv2.erode(mask, np.ones((3, 3), 'uint8')) > trees[b+80:d+80, a+80:c+80]
    if valid.sum() < max(96, .53*mask.sum()):
        return
    inside = valid & (np.abs(patch - np.median(patch[valid])) < 2.6)
    if inside.sum() < valid.sum()*.82:
        return
    wave = power(patch, inside)
    if not wave:
        return
    fx, fz, peak, coherence = wave
    period = 1/math.hypot(fx, fz)
    u = ring[:, 0]*fx + ring[:, 1]*fz
    v = (ring[:, 0]*fz - ring[:, 1]*fx)*period
    if np.ptp(u) < 3.6 or np.ptp(v) < 7.75:
        return

    # Fold observations into a single cross-section. Fit the phase of
    # the maximum and allow one side to become a steep clerestory.
    z, x = np.nonzero(inside)
    x, z = x+a+.5, z+b+.5
    y = patch[inside]
    cells = np.mod(x*fx+z*fz, 1.)
    n = 24
    indices = (cells*n).astype(int)
    seen = np.bincount(indices, minlength=n) > 0
    if seen.sum() < 5:
        return
    stats = np.array([np.median(y[indices == i]) for i in np.nonzero(seen)[0]])
    grid = (np.nonzero(seen)[0]+.5)/n
    tilt = np.array([.055, .12, .18, .24, .305, .37, .45, .5,
                     .55, .63, .695, .76, .82, .88, .945])
    steps = np.arange(n)/n
    w = (grid[None, :] - steps[:, None]) % 1
    forms = np.maximum(1-w/tilt[:, None, None], 1-(1-w)/(1-tilt[:, None, None]))
    forms -= np.mean(forms, axis=2, keepdims=True)
    rel = stats-stats.mean()
    rise = np.sum(rel*forms, axis=2)/np.maximum(np.sum(forms**2, axis=2), 1e-5)
    residual = np.mean((forms*rise[..., None]-rel)**2, axis=2)
    k, j = np.unravel_index(np.argmin(residual+(rise <= 0)*100), residual.shape)
    amplitude = rise[k, j]
    if amplitude > .37*period or math.sqrt(residual[k, j]) > .389*peak:
        return
    lo = stats.mean() - amplitude*.5
    hi = lo + amplitude
    wall, top = (row[2]+row[3])*.1, (row[2]+row[4])*.1
    if not (-.70 < lo-wall < .45 and -.70 < hi-top < .51) or top-wall < .48:
        return
    skew, crest = tilt[k], steps[j]
    if skew > .5:
        fx, fz, skew, crest = -fx, -fz, 1-skew, (-crest) % 1
    phase = (x*fx + z*fz - crest) % 1
    guess = lo + amplitude*triangle(phase, skew)
    if np.median(np.abs(y-guess)) > peak*.77:
        return
    offset, dark, contrast = daylight(aerial, ring, (a, b, c, d), fx, fz, crest)
    if dark < max(3.8, contrast*.25) and coherence < 1.06:
        return
    return x, z, y, fx, fz, skew, crest, offset, dark, contrast


def triangle(phase, skew):
    return np.maximum(1-phase/skew, 1-(1-phase)/(1-skew))


def arch(phase):
    u = (phase + .5) % 1
    return np.sqrt(4*u*(1-u))


def refine(row, survey, nursery):
    x, z, y, fx, fz, skew, crest, offset, dark, contrast = survey
    ring = plan(row[1]).astype(float)
    origin = (ring.min(0)+ring.max(0))*.5
    x, z = x-origin[0], z-origin[1]
    wall = (row[2]+row[3])*.1
    rise = (row[4]-row[3])*.1
    length = math.hypot(fx, fz)
    width = 1/length
    if rise > .412*width:
        return
    phase = (origin@[fx, fz] - crest) % 1
    stride = max(1, len(y)//2200)
    px, pz, py = x[::stride], z[::stride], y[::stride]
    def study(q, curved=False):
        a, b, shift, ratio = q
        phase = (px*a + pz*b + shift) % 1
        return wall + rise*(arch(phase) if curved else triangle(phase, ratio)) - py
    lo = (fx-.042*length, fz-.042*length, phase-.193, .054)
    hi = (fx+.042*length, fz+.042*length, phase+.193, .74)
    start = (fx, fz, phase, skew)
    def fit(initial, curved):
        return least_squares(study, initial, args=(curved,), method='trf', loss='soft_l1',
                             f_scale=.16, bounds=(lo, hi), max_nfev=20)
    result = fit(start, False)
    mode = 0
    if nursery:
        mode = 1
        if width > 6.1 and rise > 1.28:
            curve = fit((fx, fz, phase, .5), True)
            if curve.cost < .64*result.cost:
                result, mode = curve, 2
    a, b, shift, ratio = result.x
    if ratio > .5:
        a, b, shift, ratio = -a, -b, -shift, 1-ratio
    pitch = 1/math.hypot(a, b)
    if ratio > .426 or nursery:
        ratio = .5
    if mode == 0 and ratio < .31 and rise/(pitch*ratio) > .61:
        if dark > max(5.1, contrast*.25):
            mode = 3
    # Carry physical dimensions around the footprint centre. Rounding the
    # measured angle cannot accumulate an error across neighbouring lots.
    angle = round(math.atan2(b, a)*1e5)
    mm = round(1000*pitch)
    start = round((shift % 1)*mm)
    short = round(1000*ratio)
    angle_r = angle/1e5
    phase = ((x*math.cos(angle_r)+z*math.sin(angle_r))*1000/mm + start/mm) % 1
    expected = wall + rise*(arch(phase) if mode == 2 else triangle(phase, short*.001))
    residual = abs(y-expected)
    error = float(np.median(residual))
    broad = np.percentile(residual, 85)
    if error > min(.431, .259*rise) or broad > .36+.247*rise:
        return
    return [angle, mm, start, short, mode], len(y), error, float(broad)

def glasshouses(cache):
    # Keep recognised production nurseries separate from retail premises.
    # The optional roof measurements do not change any access assignments.
    polygons = []
    for line in gzip.open(cache/'ways.gz'):
        if b'greenhouse' not in line and b'plant_nursery' not in line:
            continue
        _, path, tags = json.loads(line)
        if len(path) < 4 or path[0] != path[-1]:
            continue
        if (tags.get('building') != 'greenhouse'
                and tags.get('landuse') not in ('greenhouse_horticulture', 'plant_nursery')):
            continue
        poly = geo.Polygon([(x-1756000, 5919600-y) for x, y in path])
        if poly.is_valid:
            polygons.append(poly)
    return geo.STRtree(polygons)


def horticulture(tags, row, key, result):
    if row[6] != 6 or row[7] != 1 or row[3] > 62 or any(row[9:]):
        return False
    outline = plan(row[1]).astype(float) + np.array(key)*1200
    p = geo.Polygon(outline)
    if not p.is_valid:
        return False
    for other in tags.query(p):
        if p.intersection(tags.geometries[other]).area > p.area*.7:
            return True
    # Small, repeated four-metre spans over a long uninterrupted run
    # are characteristic of the other glasshouses on the same fields.
    _, _, _, x, z, skew, _, _, _, _ = result
    width = 1/math.hypot(x, z)
    bays = np.ptp(outline@[x, z])
    length = np.ptp(outline@[-z, x])*width
    return (3.63 < width < 4.23 and bays > 5.7 and length > 18
            and skew > .32 and .64 <= (row[4]-row[3])*.1 <= 1.39)


def measure(cache, pages):
    tags = glasshouses(cache)
    profiles = defaultdict(list)
    samples = []
    full = sorted(pages, key=lambda q: (q[0]//4, q[1]//6, *q))
    for number, key in enumerate(full):
        if number % 300 == 0:
            print(f'{number}/{len(pages)} pages, {len(samples)} roofs', flush=True)
        name = source['tag'](key)
        if not any((data/folder/(name+'.js')).is_file() for folder in ('detail', 'ortho')):
            continue
        rows = [r for r in source['buildings'](key) if selected(r)]
        if not rows:
            continue
        survey_page = source['field'](cache, key)
        for row in rows:
            result = survey(row, *survey_page)
            if result is None:
                continue
            measured = refine(row, result, horticulture(tags, row, key, result))
            if not measured:
                continue
            parameters, count, median, high = measured
            # Intermediate samples only. The envelope pass compares both the old
            # and proposed geometry to these same returns, including sites
            # already modelled with one or more measured valley planes.
            x, z, y = result[:3]
            values = np.column_stack([x-.5, z-.5, np.round(y.astype(float)*1000)])
            profiles[name].append([row[0], parameters, values.astype(int).ravel().tolist()])
            samples.append([count, median, high])
    if samples:
        count, median, high = np.transpose(samples)
        print(len(samples), 'fits across', len(profiles), 'pages,', int(count.sum()),
              'returns, median error %.3f m, median P85 %.3f m' %
              (np.median(median), np.median(high)))
    return profiles


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--pages')
    args = parser.parse_args()
    pages = (args.pages.split(',') if args.pages
             else [f.stem for f in (data/'sheets').glob('*.js')])
    cells = [tuple(map(int, k.split('_'))) for k in pages]
    cv2.setNumThreads(1)
    args.out.write_text(json.dumps(measure(args.cache, cells), separators=(',', ':'), sort_keys=True)+'\n')
