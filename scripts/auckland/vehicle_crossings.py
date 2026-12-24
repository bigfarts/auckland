"""Measure private approaches against 2024–25 urban orthos and 2024 LiDAR.

Aerial Surveys' Auckland 2024–25 urban photos, supplied by LINZ, are
resampled to 60 cm in Auckland-data/detail. Ground clearance uses Woolpert's
2024 Auckland Parts 1 and 2 DSM/DEM from LINZ, paired NZTM2000 1 m GeoTIFFs.
Archive coordinates follow NZ Primary Parcels and OpenStreetMap roads.
See public/credits.txt for full attribution, CC BY 4.0 and ODbL licences.

Run from the viewer root with numpy, rasterio and opencv-python. Reuse
an existing street-surveys.py cache if available.

    python scripts/auckland/street-surveys.py CACHE
    node scripts/auckland/crossing-traces.mjs > frames.jsonl
    python scripts/auckland/vehicle_crossings.py CACHE frames.jsonl > readings.jsonl
    node scripts/auckland/vehicle-crossings.mjs readings.jsonl
    python test/vehicle_crossings.py
    node test/vehicle-crossings.mjs

The readings are inferences. A paved band can support a location, length
and broad tone. It cannot establish ownership, garage use or material.
Allow the model to retain its existing approach in ambiguous cases.
"""
import argparse
import base64
from collections import Counter
import json
from pathlib import Path
import sys

import cv2
import numpy as np
import rasterio

cv2.setNumThreads(1)


def sheet(source, key):
    i, j = map(int, key.split('_'))
    col, x = divmod(i * 1200, 24000)
    row, z = divmod(j * 1200 + 26400, 36000)
    name = ('AY', 'AZ', 'BA', 'BB', 'BC')[row + 2] + str(32 + col)
    name += f'_10000_{z // 7200 + 1:02}{x // 4800 + 1:02}.tiff'
    a, b = source / 'dsm' / name, source / 'dem' / name
    if not a.exists() or not b.exists():
        return

    def block(path):
        with rasterio.open(path) as ds:
            pos = x % 4800, z % 7200
            if ds.res != (1., 1.) or ds.xy(*pos[::-1], offset='ul') != (1756000 + i * 1200, 5919600 - j * 1200):
                raise ValueError('Misaligned elevation ' + str(path))
            return ds.read(1, window=rasterio.windows.Window(*pos, 1200, 1200))

    surface, ground = block(a), block(b)
    delta = surface - ground
    bad = (surface < -100) | (ground < -100) | (delta < -.35) | ~np.isfinite(delta)
    delta[bad] = 255
    path = Path('Auckland-data/detail') / (key + '.js')
    image = cv2.imdecode(np.frombuffer(base64.b64decode(path.read_bytes().split(b'"')[3]), 'u1'), 1)
    return image, delta


def profile(page, row):
    """u increases along the street, d from the modelled kerb towards the house."""
    image, surface = page
    x, z, tx, tz, nx, nz = row['frame']
    l, r, rim, depth = row['bounds']
    route = row['drive']
    if l is None:
        if not route:
            return
        l, r = route[0] - 4, route[0] + 4
    left, right = max(-21, l - 2), min(21, r + 2)
    u = np.arange(left, right, .24)
    d = np.arange(.71, min(30, depth + 5.1), .54)
    px = x + tx * u + nx * d[:, None]
    pz = z + tz * u + nz * d[:, None]
    if min(px.min(), pz.min()) < .6 or max(px.max(), pz.max()) > 1199.4:
        return
    # One-pixel texture collar, with half-pixel centres. LiDAR has no collar.
    rgb = cv2.remap(image, (px / .6 + .5).astype('f4'), (pz / .6 + .5).astype('f4'), cv2.INTER_LINEAR)
    h = surface[pz.astype(int), px.astype(int)]
    b, g, r = rgb.transpose(2, 0, 1).astype('i2')
    light = .29 * r + .602 * g + .108 * b
    spread = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    # Concrete often has a slight green cast in these WebP tiles.
    # Keep a band of uncertain colours between lawn and hard surface.
    green = ((g - b >= 17) & (g - r >= 5)) | ((g - b >= 26) & (g - r >= -3))
    mineral = (g - b < 15) & (2*g - r - b < 19) & (light > 56) & (light < 239) & (spread < 27)
    return u, d, h, green, mineral, light


def bands(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def station(values, row):
    """Look for repeated cross-sections of the same ramp through the berm.
    A metre-wide concrete kerb or a pale sidewalk on its own is not evidence.
    Each section needs contrast against both shoulders at the same depth.
    """
    u, d, h, green, mineral, light = values
    l, r, rim, depth = row['bounds']
    n = np.searchsorted(d, min(5.86, depth - 1.47, rim + .35))
    if l is None or n < 3 or r - l > 30 or depth - rim < 1.74 or row['linked']:
        return
    hard = mineral[:n] & (h[:n] < .39)
    # The second mask picks up the pale fan of a new crossover through
    # an older, darker walk. Keep only the clearest reading at each depth.
    candidates = {}
    for mask in (hard, hard & (light[:n] >= 164)):
        m = np.diff(mask, prepend=False, append=False, axis=1)
        rows, bounds = np.nonzero(m)
        a, b = bounds.reshape(-1, 2).T
        ok = (b - a >= 9) & (b - a <= 22) & (a >= 6) & (b + 6 <= len(u))
        for j, lo, hi in zip(rows[::2][ok], a[ok], b[ok]):
            centre = (u[lo] + u[hi - 1]) * .5
            if centre < l + 1.26 or centre > r - 1.26 or abs(centre) > 15:
                continue
            mid = light[j, lo + 1:hi - 1].mean()
            left, right = slice(lo - 6, lo - 1), slice(hi + 1, hi + 6)
            a1, b1 = mid - light[j, left].mean(), mid - light[j, right].mean()
            lawn = green[j, left].sum() >= 3 and green[j, right].sum() >= 3
            if not lawn and (min(a1, b1) < 19 or a1 + b1 < 52):
                continue
            quality = min(a1, b1) + .16 * mid + (19 if lawn else 0)
            key = j, round(centre)
            if key not in candidates or quality > candidates[key][0]:
                candidates[key] = quality, centre, j
    if not candidates:
        return
    hypotheses = []
    for _, start, _ in candidates.values():
        hits = {}
        for weight, centre, j in candidates.values():
            if abs(centre - start) > .66:
                continue
            if j not in hits or hits[j][0] < weight:
                hits[j] = weight, centre
        if len(hits) < 2:
            continue
        mean = sum(v for _, v in hits.values()) / len(hits)
        score = sum(max(18, w) for w, _ in hits.values())
        hypotheses.append((score, mean, sum(d[j] for j in hits) / len(hits)))
    if not hypotheses:
        return
    score, centre, at = max(hypotheses)
    if not any(abs(centre - p) > 1.42 and w > .32 * score for w, p, _ in hypotheses):
        return centre, at


def trace(values, centre, top):
    """Check the usable width continuously from the verge inward."""
    u, d, h, green, mineral, light = values
    delta = np.asarray(centre).reshape(-1, 1) - u[0]
    n = np.searchsorted(d, top)
    ix = np.rint(delta / .24).astype(int) + np.arange(-4, 5)
    if ix.max() >= len(u) or ix.min() < 0 or n < 6:
        return
    rows = np.arange(n)[:, None]
    take = rows, ix[:n]
    height, grass, hard, luma = (x[take] for x in (h, green, mineral, light))
    clear = hard & (height < .42)
    return clear, grass, height, luma


def lawn(section, rim):
    clear, grass, h, luma = section
    # Require a ground-level grass expanse across both wheel tracks.
    # Shadow, paving with a planted middle, cars and trees are ambiguous.
    low = grass & (h < .21) & (luma > 58) & (luma < 166)
    bare = (low.mean(1) > .75) & low[:, :2].any(1) & low[:, -2:].any(1)
    if not any(b - a >= 4 and a * .54 + .71 < rim + .5 for a, b in bands(bare)):
        return False
    # A driveway can turn immediately inside the gate. Keep it when
    # the private end is visibly paved, even if its tangent crosses lawn.
    n = round((rim + 3.2) / .54)
    pale = (luma[:n] > 166).mean(1) > .63
    hard = clear[:n].mean(1) > .74
    return pale.sum() < 3 and not any(b - a >= 4 for a, b in bands(hard))


def usable(section):
    clean, grass, h, _ = section
    return (clean.mean() > .862 and clean[:, 1:-1].mean() > .91
            and clean.mean(1).min() >= .42 and grass.mean() < .036
            and h[:, 1:-1].max() < 1.02 and h.max() < 1.56)


def tone(section):
    clean, _, _, light = section
    # Use the private section only. A pale public path and apron should
    # never determine the finish all the way to the garage shutter.
    a = clean[len(clean) // 2:]
    samples = light[len(clean) // 2:][a]
    if len(samples) < 28 or a.mean() < .88:
        return 0
    lo, mid, hi = np.percentile(samples, (14, 50, 86))
    if hi - lo < 42:
        if mid > 158:
            return 1
        if mid >= 111:
            return 2
        if hi < 108 and lo > 55:
            return 3
    return 0


def measure(page, row):
    p = row['drive']
    _, _, rim, depth = row['bounds']
    kind = row['type']
    v = profile(page, row)
    if v is None:
        return
    d = v[1]
    old, negative = None, False
    if p:
        a, y, b, z = p
        old = trace(v, a + (b - a) * (y - d) / (y - z), min(y - .79, depth + 4.7))
        negative = kind == 'side' and old and lawn(old, rim)
    band = station(v, row)
    if band:
        t, at = band
        if kind == 'bay' and y > at + 1.5:
            t = a + (t - a) * (y - z) / (y - at)
        t = round(t * 8) / 8
        if kind == 'bay':
            if abs(t) < 16 and .48 < abs(b - t) < 2.63 and y > rim + 2.06 and abs(t - a) < min(2.78, (y - z) * .33):
                new = trace(v, a + (t - a) * (y - d) / (y - z), y - 1.06)
                if new and old and usable(new) and new[0].mean() > old[0].mean() + .058:
                    return 'align', t, 0, tone(new)
        elif not p or kind == 'side' and (negative or abs(t - a) > .48):
            last = depth + 4.98 if kind == 'side' or abs(t) > 3 else 0
            if last and (new := trace(v, t, last)) and usable(new):
                return 'lane', t, round(last - rim, 2), tone(new)
            if not p or negative:
                last = min(depth - .72, rim + 6.28)
                if last > rim + 4.96 and (new := trace(v, t, last)) and usable(new):
                    return 'pad', t, round(last - rim, 2), tone(new)
    if negative and (not band or abs(band[0] - a) > 1.62):
        return 'grass', 0, 0, 0
    if old and usable(old) and (colour := tone(old)):
        return 'tone', 0, 0, colour


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lidar', type=Path)
    parser.add_argument('frames', type=argparse.FileType('r'))
    args = parser.parse_args()
    counts = Counter()
    for line in args.frames:
        key, rows = json.loads(line)
        page = sheet(args.lidar, key)
        if not page:
            counts['unavailable'] += 1
            continue
        counts['sheets'] += 1
        results = []
        for row in rows:
            result = measure(page, row)
            if result:
                counts[result[0]] += 1
                results.append([row['id'], *result])
        if results:
            print(json.dumps([key, results], separators=(',', ':')), flush=True)
        if counts['sheets'] % 100 == 0:
            print(counts, file=sys.stderr)
    print(counts, file=sys.stderr)


if __name__ == '__main__':
    main()
