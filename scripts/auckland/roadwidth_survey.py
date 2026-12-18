"""Native NZTM cross-sections for the optional street-width survey.

The input is in the city coordinate frame (x east, z south, metres).
Every road retains its original OSM identifier and orientation. Neither
sheet clipping nor the density of vertices should affect a measurement.
"""
import base64
import gzip
import json
import math
from collections import Counter, defaultdict
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

from common import E, N, SPAN, tag
from metre import blank, decode_page
from roadbed import widths
from sample import catalog
from split import sheet
from vectors import roadCodes, route

# .25 m is the sampling resolution of the *profiles*. The input grids
# are 1 m (ground and obstructions) and .60 m (imagery), not .25 m.
STEP = .25
RADIUS = 11
DIST = np.arange(-RADIUS, RADIUS + STEP/2, STEP, dtype='f4')
SPACING = 1.5
EXCLUDE = 1 | 2 | 4 | 8 | 16 | 64 | 3072 | 65536


@dataclass
class Way:
    fid: int
    name: str
    kind: int
    lanes: int
    width: int
    flags: int
    xy: np.ndarray
    s: np.ndarray

    @property
    def length(self):
        return self.s[-1]


def candidate(fid, xy, tags, codes):
    """Only two-way urban streets without an explicit surveyed width."""
    if fid not in codes or tags.get('highway') not in (
            'residential', 'tertiary', 'living_street', 'unclassified'):
        return
    width, flags = codes[fid]
    if flags & EXCLUDE or tags.get('area') == 'yes' or tags.get('service'):
        return
    kind, _, lanes, _, speed, name = route(tags, xy, bool(flags & 128))
    if lanes != 2 or not (flags & 128) or speed > 60:
        return
    xy = np.asarray(xy, dtype='f8')
    keep = np.hypot(*np.diff(xy, axis=0).T) > .01
    if not keep.any():
        return
    xy = xy[np.r_[True, keep]]
    s = np.r_[0., np.hypot(*np.diff(xy, axis=0).T).cumsum()]
    return Way(fid, name, kind, lanes, width, flags, xy, s)


def ways(root, keys=None, ids=None, codes=None):
    """Select whole ways, including across sheet boundaries."""
    if codes is None:
        codes = widths(root)
    if keys is not None:
        selected = {fid for key in keys for _, fid, p, tags in sheet(root, key, 'way')
                    if tags.get('highway') in ('residential','tertiary','living_street','unclassified')}
        ids = ids & selected if ids is not None else selected
    roads = {}
    with gzip.open(root / 'ways.gz', 'rb') as stream:
        for row in stream:
            if b'"highway"' not in row:
                continue
            fid = int(row[1:row.index(b',')])
            if ids is not None and fid not in ids:
                continue
            _, line, tags = json.loads(row)
            way = candidate(fid, [(x - E, N - z) for x, z in line], tags, codes)
            if way is not None:
                roads[fid] = way
    return roads


def frame(way, s):
    """Return x, z, left normal x, left normal z along the way."""
    def point(st):
        return np.column_stack([np.interp(st, way.s, v) for v in way.xy.T])
    xy = point(s)
    delta = point(s + 2.5) - point(s - 2.5)
    side = delta[:, ::-1] * [1, -1] / np.maximum(.001, np.hypot(*delta.T)[:, None])
    return np.column_stack([xy, side]).astype('f4')


def stations(way):
    count = max(0, round((way.length - 14) / SPACING))
    s = (np.arange(count) + .5) * SPACING + (way.length - count * SPACING) / 2
    return frame(way, s)


def _anchors(paths, origin):
    # Keep the exact line direction as well as nearby points. A nearest
    # point distance alone would mistake a perpendicular crossing for a
    # parallel footway or kerb.
    if not paths:
        return
    starts, ends = (np.vstack([p[a:b] for p in paths]) for a,b in [(None,-1),(1,None)])
    delta = ends - starts
    length = np.hypot(*delta.T)
    valid = length > .05
    if not valid.any():
        return
    length = length[valid]
    tangent = delta[valid] / length[:,None]
    count = np.ceil(length / 2).astype('i4')
    offset = np.arange(count.sum()) - np.repeat(count.cumsum() - count, count)
    step = np.repeat(length / count, count)
    t = np.repeat(tangent, count, axis=0)
    points = np.repeat(starts[valid], count, axis=0) + t * (step * (offset + .5))[:,None]
    points += origin
    return cKDTree(points), t, step


def _parallel(frame, anchors, reach):
    """Intersect both road normals with nearby parallel mapped segments."""
    if not anchors:
        return np.zeros((len(frame), 2), 'f4')
    tree, tangent, step = anchors
    xy = frame[:,None,:2]
    normal = frame[:,None,2:] * np.array([[[-1], [1]]], 'f4')
    query = xy + reach * normal
    d, index = tree.query(query, k=6, distance_upper_bound=5.6)
    k = np.minimum(index, len(step) - 1)
    q = tree.data[k] - xy[:,:,None,:]
    n = normal[:,:,None,:]
    v = tangent[k]
    cos = v[...,0] * n[...,1] - v[...,1] * n[...,0]
    along = (q[...,1] * n[...,0] - q[...,0] * n[...,1]) / np.where(abs(cos) > .1, cos, 1)
    radius = ((q + v * along[...,None]) * n).sum(axis=3)
    valid = (np.isfinite(d) & (abs(cos) > .916) &
             (abs(along) < step[k] * .5 + .48) & (radius > 1.45) & (radius < 11))
    best = np.min(np.where(valid, radius, np.inf), axis=2)
    return np.where(np.isfinite(best), best, 0).astype('f4')


@lru_cache(maxsize=8)
def context(root, key):
    origin = np.array(key) * SPAN
    kerbs, paths, degree = [], [], Counter()
    for _, fid, line, t in sheet(root, key, 'way'):
        if len(line) < 2 or t.get('area') == 'yes' or t.get('bridge', 'no') != 'no':
            continue
        if t.get('tunnel', 'no') != 'no':
            continue
        if t.get('barrier') == 'kerb':
            kerbs.append(np.asarray(line))
        elif t.get('highway') == 'footway' and t.get('footway') == 'sidewalk':
            paths.append(np.asarray(line))
        elif roadCodes.get(t.get('highway', '').removesuffix('_link'), 99) <= 8:
            for a, b in zip(line, line[1:]):
                degree[tuple(a)] += 1
                degree[tuple(b)] += 1
    junctions = [xy for xy, count in degree.items() if count >= 3]
    return (_anchors(kerbs, origin), _anchors(paths, origin),
            cKDTree(np.asarray(junctions) + origin) if junctions else None)


@lru_cache(maxsize=12)
def _ground(root, key):
    dem = None
    for part in ('1', '2'):
        path = root / 'bare' / part / (tag(key) + '.z')
        if not path.exists():
            continue
        page = decode_page(path)
        if dem is None:
            dem = page
        else:
            np.copyto(dem, page, where=page != blank)
    return dem


@lru_cache(maxsize=3)
def _obstacles(path):
    if not path.exists():
        return
    with np.load(path) as page:
        return page['surface']


@lru_cache(maxsize=14)
def _ortho(path):
    if not path.exists():
        return
    if path.suffix == '.js':
        encoded = base64.b64decode(path.read_bytes().split(b'"')[3])
        data = cv2.imdecode(np.frombuffer(encoded, np.uint8), cv2.IMREAD_UNCHANGED)
        return data[1:-1, 1:-1] if data is not None and data.shape[:2] == (2002,2002) else None
    return cv2.imread(str(path), cv2.IMREAD_UNCHANGED)


@dataclass
class Profiles:
    ground: np.ndarray
    obstacle: np.ndarray
    colour: np.ndarray
    kerb: np.ndarray
    path: np.ndarray
    clear: np.ndarray


def survey(root, points, detail=None):
    """Sample a bounded batch, assigning every pixel to its source tile."""
    n = len(points)
    x, z, nx, nz = points.T
    px = x[:,None] + nx[:,None] * DIST
    pz = z[:,None] + nz[:,None] * DIST
    centres = np.floor(points[:,:2] / SPAN).astype('i4')
    keys = defaultdict(list)
    for i, (u, v) in enumerate(centres):
        keys[int(u), int(v)].append(i)
    kerb = np.zeros((n,2), 'f4')
    path = np.zeros_like(kerb)
    clear = np.ones(n, bool)
    images, obstacles, ground = set(), set(), set()
    index = catalog(root)
    for (i, j), rows in keys.items():
        a, b, junctions = context(root, (i,j))
        local = points[rows]
        kerb[rows] = _parallel(local, a, 5.)
        path[rows] = _parallel(local, b, 6.5)
        if junctions:
            clear[rows] = junctions.query(local[:,:2], distance_upper_bound=10)[0] >= 10
        for u in range(i-1, i+2):
            for v in range(j-1, j+2):
                ground.add((u,v))
                for src, code, left, top, w, h in index.get((u,v), ()):
                    if src == 'urban':
                        images.add((left,top,w,h,root / 'ortho60' / (code + '.webp')))
                    if src.startswith('part'):
                        name = code + '-' + src[-1] + '.npz'
                        obstacles.add((left,top,w,h,root / 'heights' / name))

    def region(left, top, w, h, unit):
        rows, = np.nonzero((x >= left - RADIUS) & (x < left + w + RADIUS) &
                           (z >= top - RADIUS) & (z < top + h + RADIUS))
        if len(rows):
            u = (px[rows] - left) / unit - .5
            v = (pz[rows] - top) / unit - .5
            take = (u >= -.5) & (u < w/unit - .5) & (v >= -.5) & (v < h/unit - .5)
            if take.any():
                return rows, u, v, take

    def read(img, part):
        rows, u, v, take = part
        return cv2.remap(img, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    dem = np.full(px.shape, blank, 'i2')
    occ = np.zeros(px.shape, 'u1')
    bgr = np.zeros((*px.shape,3), 'u1')
    for i,j in sorted(ground):
        r = region(i*SPAN, j*SPAN, SPAN, SPAN, 1.)
        if r is None:
            continue
        page = _ground(root, (i,j))
        if page is not None:
            rows, _, _, take = r
            dem[rows] = np.where(take, read(page, r), dem[rows])

    for left,top,w,h,file in sorted(obstacles):
        r = region(left,top,w,h,1.)
        if r is None:
            continue
        page = _obstacles(file)
        if page is not None:
            rows, _, _, take = r
            occ[rows] = np.maximum(occ[rows], np.where(take, read(page, r), 0))

    def photo(left, top, w, h, file, fallback=False):
        r = region(left,top,w,h,.6)
        if r is None:
            return
        rows, _, _, take = r
        if fallback:
            take &= ~bgr[rows].any(axis=2)
            if not take.any():
                return
        page = _ortho(file)
        if page is None:
            return
        if page.shape[:2] != (round(h/.6),round(w/.6)):
            raise ValueError(f'Expected a 60 cm image at {file}')
        data = read(page, r)
        if data.shape[2] == 4:
            take &= data[:,:,3] > 175
        bgr[rows] = np.where(take[:,:,None], data[:,:,:3], bgr[rows])

    for image in sorted(images):
        photo(*image)
    if detail is not None:
        for i,j in sorted(ground):
            photo(i*SPAN, j*SPAN, SPAN, SPAN, detail / (tag((i,j)) + '.js'), True)
    return Profiles(dem, occ, bgr, kerb, path, clear)

