"""Find false building storeys from overhead returns in the 1 m LINZ DSM.

    python scripts/auckland/architecture-overhead.py CACHE WORK
    node scripts/auckland/architecture-overhead.mjs WORK

CACHE is the local Auckland survey cache, with heights, orthos and ways.gz.
The second stage verifies that both the walking and skyline editions match.
After checking WORK/report.json, copy WORK/architecture-overhead-data.js
to src/auckland. The original sheets, AKV2 pages and skyline stay unchanged.
"""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import base64
import gzip
import json

import cv2
import numpy as np
import shapely as sh

survey = import_module('architecture-roofs')
cv2.setNumThreads(1)


def ring(path):
    return np.asarray(path, dtype=float).reshape(-1, 2) * .1


def wires(cache):
    lines = []
    with gzip.open(cache / 'ways.gz') as f:
        for line in f:
            if b'"power":"line"' not in line:
                continue
            fid, path, tags = json.loads(line)
            if tags.get('power') == 'line' and len(path) >= 2:
                points = [(x - 1756000, 5919600 - z) for x, z in path]
                lines.append((fid, sh.LineString(points)))
    return lines, sh.STRtree([line for _, line in lines])


def mapped_span(index, p, key):
    # OSM records a centreline, whereas conductors hang on either side.
    # A wire must agree in both direction and distance with a mapped span.
    lines, tree = index
    xy = ring(p) + np.array(key) * 1200
    poly = sh.Polygon(xy)
    corners = cv2.boxPoints(cv2.minAreaRect((xy - xy[0]).astype('f4')))
    edges = np.diff(corners, axis=0)
    lengths = np.linalg.norm(edges, axis=1)
    axis = edges[lengths.argmax()] / lengths.max()
    for i in sorted(tree.query(poly.buffer(11))):
        fid, line = lines[i]
        if line.distance(poly.centroid) > 10:
            continue
        at = line.project(poly.centroid)
        a = line.interpolate(max(0, at - 8))
        b = line.interpolate(at + 8)
        if a.distance(b) >= 10 and abs(axis @ [a.x-b.x, a.y-b.y]) > .998 * a.distance(b):
            return fid


def boom(X, Z, height, footprint, tier):
    # Project the top envelope onto the measured axis of this return.
    # A horizontal jib continues through open air beyond *both* edges.
    # A luffing jib shows a long, continuous, inclined height profile.
    pts = np.column_stack((X, Z))
    direction = np.linalg.eigh(np.cov(pts[tier].T))[1][:, 1]
    if direction[0] < 0:
        direction *= -1
    delta = pts - pts[tier].mean(axis=0)
    u = delta @ direction
    strip = abs(delta @ [-direction[1], direction[0]]) <= 3
    group = np.floor(u / 2).astype(int)
    group -= group.min()
    n = group.max()+1
    top = np.full(n, -np.inf)
    np.maximum.at(top, group[strip], height[strip])
    inside = np.bincount(group[strip & tier], minlength=n) > 0
    outside = np.bincount(group[strip & ~footprint], minlength=n) >= 2
    if inside.sum() < 3:
        return
    a, b = np.where(inside)[0][[0, -1]]
    level = abs(top - np.median(top[inside])) < 2.5
    extension = level & outside
    if (level[inside].mean() > .84 and level.sum() >= 18 and
            min(extension[:a].sum(), extension[b+1:].sum()) >= 3):
        return ['horizontal', int(level.sum()) * 2, int(extension.sum()) * 2]

    best = None
    for length in (8, 10, 12, 14, 18):
        step = 2 * np.arange(length) - (length-1)
        for k in range(n-length+1):
            h = top[k:k+length]
            if inside[k:k+length].sum() < 3 or not np.isfinite(h).all():
                continue
            slope = (h @ step) / (step @ step)
            rise = abs(slope) * (length-1) * 2
            if not (.38 < abs(slope) < 4.2 and rise >= 10):
                continue
            err = np.sqrt(np.mean((h - h.mean() - step * slope)**2))
            if err < min(3.5, rise * .145):
                fit = (rise + .6 * length - err * 3, length, rise, err)
                if best is None or fit > best:
                    best = fit
    if best:
        _, length, rise, err = best
        return ['inclined', (length-1)*2, round(rise, 2), round(err, 2)]


def linear(r, key, index, x, z, y, F, green):
    # Isolate objects considerably taller than a plausible supporting
    # slab. A narrow plan alone is not evidence against an occupied wing.
    disk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    gap = y - cv2.morphologyEx(y, cv2.MORPH_OPEN, disk)
    raised = (gap > 7) & (y >= 10)
    if raised.sum() < 10:
        return {}
    closed = cv2.morphologyEx(raised.astype('u1'), cv2.MORPH_CLOSE, np.ones((3, 3), 'u1'))
    _, labels = cv2.connectedComponents(closed)
    result = {}
    for j, (h, path) in enumerate(r[10]):
        points = ring(path).astype('f4')
        if 2 * cv2.contourArea(points) > 3.8 * cv2.arcLength(points, True):
            continue
        G = sh.contains_xy(sh.Polygon(ring(path)), x, z)
        if G.sum() < 8 or green[G].mean() > .18:
            continue
        S = G & (y >= h * .1 - 2)
        if S.sum() < 8 or np.median(gap[S]) < 17:
            continue
        hit = G & raised
        if hit.sum() < 8:
            continue
        q = np.bincount(labels[hit]).argmax()
        Q = (labels == q) & raised
        if Q[G].mean() < .60 or Q[S].mean() < .78:
            continue
        wire = mapped_span(index, path, key)
        reason = ['wire', wire] if wire else None
        if not wire and Q[G].mean() >= .70 and Q.sum() >= 48:
            reason = boom(x[Q], z[Q], y[Q], F[Q], G[Q])
        if reason:
            result[j] = [*reason, int(S.sum()), round(float(np.median(gap[S])), 2)]
    return result

def canopy(r, x, z, y, F, green):
    # A leafy colour by itself can be a painted roof or a planted terrace.
    # Require a rough, connected high crown continuing beyond the outline and
    # some unoccluded lower roof before removing an upper tier.
    gap = y - r[3]*.1
    roof = F & ~green & (gap >= -.8) & (gap <= 3.3)
    if roof.sum() < 24:
        return {}
    patch = np.ones((3, 3), 'u1')
    rough = cv2.dilate(y, patch) - cv2.erode(y, patch) > 1.65
    result = {}
    for j, (h, p) in enumerate(r[10]):
        if h - r[3] < 55 or h < 91:
            continue
        G = sh.contains_xy(sh.Polygon(ring(p)), x, z)
        above = y >= h * .1 - 2.1
        S = G & above
        if S.sum() < 14 or S.sum() < .5 * G.sum():
            continue
        if green[S].mean() < .80 or rough[S].mean() < .68:
            continue
        _, labels = cv2.connectedComponents(above.astype('u1'))
        Q = labels == np.bincount(labels[S]).argmax()
        halo = cv2.dilate(G.astype('u1'), np.ones((13, 13), 'u1')) > 0
        T = halo & Q & ~F
        if Q[S].mean() < .85 or T.sum() < 20 or green[T].mean() < .8:
            continue
        far = cv2.dilate(F.astype('u1'), np.ones((5, 5), 'u1')) == 0
        if (far & T & green).sum() < 10:
            continue
        result[j] = ['canopy', int(S.sum()), int(T.sum()), round(green[S].mean(), 3),
                     round(green[T].mean(), 3), round(rough[S].mean(), 3)]
    return result


def assess(r, key, index, x, z, y, rgb, detail):
    footprint = sh.Polygon(ring(r[1]), [ring(p) for p in r[11]])
    if not footprint.is_valid:
        return {}
    F = sh.contains_xy(footprint, x, z)
    red, g, b = np.moveaxis(rgb.astype(float)+1, -1, 0)
    green = (g > red*1.035) & (g > b*1.09) & (g-b > 7)
    y = y.astype('f4')
    drops = linear(r, key, index, x, z, y, F, green)
    if detail:
        drops.update(canopy(r, x, z, y, F, green))
    if not drops:
        return {}
    # Do not remove a supporting slab beneath an independently retained
    # penthouse or step. Its bottom edge must stay at the original level.
    levels = r[10]
    for j in sorted(drops, key=lambda t: -levels[t][0]):
        h, p = levels[j]
        a = sh.Polygon(ring(p)).buffer(0)
        for i, (u, q) in enumerate(levels):
            if u > h and i not in drops:
                b = sh.Polygon(ring(q)).buffer(0)
                if a.intersection(b).area > .1 * min(a.area, b.area):
                    del drops[j]
                    break
    return drops


def samples(r, heights, rgb, detail):
    pad = survey.PAD
    pts = ring(r[1])
    a, b = np.maximum(-pad, np.floor(pts.min(0)).astype(int)-44)
    c, d = np.minimum(1200+pad, np.ceil(pts.max(0)).astype(int)+44)
    z, x = np.mgrid[b:d, a:c] + .5
    y = heights[b+pad:d+pad, a+pad:c+pad] - r[2]*.1
    inside = a >= 0 and b >= 0 and c <= 1200 and d <= 1200
    if inside and detail is not None:
        colour = detail[1+(z/.6).astype(int), 1+(x/.6).astype(int)]
    else:
        colour = rgb[((z+pad)/2).astype(int), ((x+pad)/2).astype(int)]
    return x, z, np.rint(y*100)*.01, colour, inside and detail is not None


def inspect(cache, work, cells=None):
    index = wires(cache)
    results = {}
    totals = Counter()
    pages = survey.DATA / 'sheets'
    for file in sorted(pages.glob('*.js')):
        if cells and file.stem not in cells:
            continue
        rows = survey.decode(file)
        totals['rows'] += len(rows)
        rows = [r for r in rows if len(r) > 10 and r[10]]
        if not rows:
            continue
        totals['sheets'] += 1
        totals['stepped'] += len(rows)
        key = tuple(map(int, file.stem.split('_')))
        dem, surface, rgb = survey.gather(cache, key)
        heights = surface + cv2.resize(dem, surface.shape[::-1])
        page = survey.DATA / 'detail' / file.name
        detail = None
        if page.exists():
            raw = base64.b64decode(page.read_bytes().split(b'"')[3])
            image = cv2.imdecode(np.frombuffer(raw, 'uint8'), 1)
            if image is not None and image.shape == (2002, 2002, 3):
                detail = image[:, :, ::-1]
        for r in rows:
            totals['tiers'] += len(r[10])
            drops = assess(r, key, index, *samples(r, heights, rgb, detail))
            if drops:
                results.setdefault(file.stem, []).append([r, drops])
                totals.update(reason[0] for reason in drops.values())
        if totals['sheets'] % 100 == 0:
            print(dict(totals), flush=True)
    print(dict(totals))
    work.mkdir(parents=True, exist_ok=True)
    (work/'overhead.json').write_text(json.dumps(results, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    cli = ArgumentParser()
    cli.add_argument('cache', type=Path)
    cli.add_argument('work', type=Path)
    cli.add_argument('--cells', type=lambda s: set(s.split(',')),
                     help='Partial diagnostic only. Do not publish a partial table.')
    args = cli.parse_args()
    inspect(args.cache, args.work, args.cells)
