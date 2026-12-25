"""Replay classified canopy, kerb profile and matched camera checks.

Use the local controls and inputs documented in berm-profiles.md.
No photos or LAS returns are distributed with the application.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path
import struct
import subprocess

import laspy
import numpy as np
from scipy.spatial import cKDTree
from shapely import LineString, Polygon, distance, points


here = Path(__file__).resolve().parent
root = here.parents[1]


def survey(key):
    module = './src/auckland/streetscape-berm-survey.js'
    js = ("import {bermProfiles} from '" + module + "'\n"
          "console.log(JSON.stringify(bermProfiles))")
    result = subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=root)
    roads, rings, _, _, berm = json.loads(result)[key]
    data = (root / 'Auckland-data/sheets' / (key + '.js')).read_text()
    plain = gzip.decompress(base64.b64decode(data.split('"')[3]))
    obj = json.loads(plain[-struct.unpack_from('<I', plain, 16)[0]:])
    offset = np.array([int(i) for i in key.split('_')]) * 1200
    way, walk = [next(r for r in obj['r'] if r[0] == row[0]) for row in roads[:2]]
    assert all(change[1] == 0 for change in berm['inserts'])
    def path(p, scale):
        return np.reshape(p, (-1, 2)) * scale + offset
    before, after = [], []
    for a, b, count, code, edits in rings:
        vertices = obj['c'][a][b]
        h = 0
        for q in vertices:
            h = ((h ^ q) * 16777619) & 0xffffffff
        assert count == len(vertices) and h == code
        before.append(LineString(path(vertices, .02)))
        for start, n, new in edits:
            vertices[2*start:2*(start+n)] = new
        ring = path(vertices, .02)
        assert Polygon(ring).is_valid and np.allclose(ring[0], ring[-1])
        after.append(LineString(ring))
    assert not after[0].intersects(after[1])
    prior_walk = LineString(path(walk[7], .05))
    for start, n, new in roads[1][2]:
        walk[7][2*start:2*(start+n)] = new
    return path(way[7], .05)[::-1], before, after, prior_walk, LineString(path(walk[7], .05)), berm


def scan(tile, way):
    lo, hi = way.min(0) - 11, way.max(0) + 11
    rows = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as f:
        for block in f.chunk_iterator(300000):
            x = np.asarray(block.x) - 1756000
            z = 5919600 - np.asarray(block.y)
            use = (x > lo[0]) & (z > lo[1]) & (x < hi[0]) & (z < hi[1])
            if use.any():
                rows.append(np.column_stack([a[use] for a in (
                    x, z, np.asarray(block.z), np.asarray(block.classification), block.intensity)]))
    return np.vstack(rows).astype('f4').astype('f8')


def section(x, t, n, xy, samples, tree):
    """Positive or negative ground step and reflectance change going out."""
    k = np.array(tree.query_ball_point(x, 8.4), dtype=int)
    span = xy[k] - x
    local = np.abs(span @ t) < .74
    cross = span[local] @ n
    positions = np.arange(-8., 8.01, .05)
    weights = np.exp(-.5*((cross[None, :] - positions[:, None])/.151)**2)
    mass = weights.sum(axis=1)
    height, tone = (weights @ samples[k[local]] / np.maximum(.001, mass[:, None])).T

    def difference(values, step):
        return np.roll(values, -step) - np.roll(values, step)

    # Subtract part of the broad slope. This retains a sharp step on
    # a sloping verge without following the crest of a road camber.
    score = (.86*difference(height, 5) - .147*difference(height, 11)
             + .000039*difference(tone, 6))
    supported = np.minimum.reduce([mass, np.roll(mass, 4), np.roll(mass, -4)]) > 3.05
    result = []
    for side in (1, -1):
        valid = supported & (positions*side >= 1.26) & (positions*side <= 5.68)
        signed = side*score - .0038*np.abs(np.abs(positions) - 2.6)
        best = np.argmax(np.where(valid, signed, -np.inf))
        result.append((positions[best], signed[best] if valid[best] else -1))
    return result


def profiles(way, cloud, before, after, berm):
    ground = cloud[cloud[:, 3] == 2]
    xy, measurements = ground[:, :2], ground[:, [2, 4]]
    tree = cKDTree(xy)
    stations = np.r_[0, np.linalg.norm(np.diff(way, axis=0), axis=1).cumsum()]

    def spot(where):
        return np.column_stack([np.interp(where, stations, axis) for axis in way.T])

    chain = np.arange(3., stations[-1]-3., .56)
    middle = spot(chain)
    along = spot(chain+2) - spot(chain-2)
    along /= np.linalg.norm(along, axis=1)[:, None]
    # The local survey z axis points south.
    normal = np.column_stack((along[:, 1], -along[:, 0]))
    samples = np.array([section(x, t, n, xy, measurements, tree)
                        for x, t, n in zip(middle, along, normal)])
    a, b = samples[:, 0, 0], -samples[:, 1, 0]
    # The near bank has no bays. Exclude the flared junctions and the
    # throat of the pedestrian crossing. Drop ambiguous bay transitions.
    keep = ((chain > 5.8) & (chain < 88) & (samples[:, :, 1].min(1) > .075)
            & (a < 3.2) & (a > 1.7) & (b > 1.8))
    through, bays = keep & (b < 3.3), keep & (b > 4.25)
    widths = a + b
    for label, select in [('through', through), ('bays', bays)]:
        print(label, select.sum(), 'median m', round(np.median(widths[select]), 3))
    assert through.sum() >= 46 and bays.sum() >= 53
    assert abs(np.median(widths[through])-berm['width']*.01) < .026
    assert 7.53 < np.median(widths[bays]) < 7.76
    for edges, label in [(before, 'prior'), (after, 'fitted')]:
        errors = []
        for i, line in enumerate(edges):
            locations = middle + normal*samples[:, i, 0, None]
            errors.extend(distance(points(locations[through | bays]), line))
        print(label, len(errors), 'median / p90 m', np.round(np.quantile(errors, [.5, .9]), 4))
    assert np.median(errors) < .085 and np.quantile(errors, .9) < .226


def stems(berm, cloud, kerbs, walk):
    for x, z, y, h, r, kind in berm['stems']:
        d = np.hypot(cloud[:, 0]-x, cloud[:, 1]-z)
        crown = (d < 1.97) & (cloud[:, 3] == 5)
        base = (d < .73) & (cloud[:, 3] == 2)
        assert base.sum() >= 8 and crown.sum() >= 78
        assert abs(np.median(cloud[base, 2])-y) < .025
        assert abs(np.percentile(cloud[crown, 2], 99)-y-h) < .025
        assert abs(np.percentile(d[crown], 95)-r) < .026
        assert np.linalg.norm(np.median(cloud[crown, :2], axis=0)-[x,z]) < .215
        position = points(x, z)
        gap = min(line.distance(position) for line in kerbs)
        print('class 5', crown.sum(), 'peak, radius, kerb m', round(y+h,3), r, round(gap, 3))
        assert gap > .54 and walk.distance(position) > 1.24


def frame_origin():
    home = json.loads((here / 'covered-rows.json').read_text())
    x, z, c, s = next(q for q in home if q['id'] == 3744017)['base']
    return np.array([x, z]), np.array([[c, s], [s, -c]])


def path_strip(cloud, first, walk):
    origin, rotation = frame_origin()
    earth = cloud[cloud[:, 3] == 2]
    u, w = ((earth[:, :2] - origin) @ rotation).T
    # The path has a dark core and a grass strip on both sides.
    # Omit intersections with the private walks and occluded returns.
    controls = []
    for station in np.arange(2., 25., .72):
        use = (abs(u-station) < .61) & (w < -2.9) & (w > -6.8)
        d, tone = w[use], earth[use, 4]
        v = np.arange(-5.49, -4.12, .03)
        mass = np.exp(-.5*((d[None, :] - v[:, None])/.14)**2)
        core = (mass @ tone) / np.maximum(mass.sum(axis=1), .001)
        candidates = []
        for k, centre in enumerate(v):
            inner, outer = tone[abs(d-centre-.96) < .23], tone[abs(d-centre+.96) < .23]
            if min(len(inner), len(outer)) < 3 or mass[k].sum() < 3:
                continue
            contrast = min(np.median(inner), np.median(outer)) - core[k]
            if contrast > 990:
                candidates.append((centre, contrast))
        if candidates:
            mid = np.median([q[0] for q in candidates])
            controls.append(origin+[station, mid]@rotation)
    assert len(controls) >= 12
    old, new = [distance(points(controls), line) for line in (first, walk)]
    print('path', len(new), 'median prior / fitted m', np.round([np.median(old),np.median(new)], 3))
    assert np.median(new) < .156 and np.median(new) < .49*np.median(old)


def camera(berm, photos, clicks=None):
    import cv2
    from importlib import import_module
    cv2.setNumThreads(1)
    source = json.loads((here / 'street-cladding.json').read_text())['sequences']['3590517']
    sample = import_module('street-cladding')
    assert source['date'] == '2020-08-22'
    # Pixel centres on the lower trunks in the public processed frames.
    # Same-day corroboration only. The scan supplies the metric controls.
    clicks = clicks or {
        2: {130: [1058,1933], 131: [644,2127]},
        3: {134: [1973,1783], 135: [1879,1831], 136: [1666,1881], 137: [1298,1980]},
        4: {136: [2013,1806], 137: [1794,1831], 138: [1567,1871], 139: [1333,1912]},
    }
    errors = []
    for k, frames in clicks.items():
        for f, pixel in frames.items():
            q = source['frames'][str(f)]
            number, x, z, h, yaw, pitch, roll, focal, radial, cy = q
            width = sample.photograph(photos / f'{number}.jpg').shape[1]
            assert width == 4000
            c, s = np.cos(yaw), np.sin(yaw)
            a, b = np.cos(pitch), np.sin(pitch)
            r, t = np.cos(roll), np.sin(roll)
            right, down, ahead = np.array([[c, s, 0], [s*b, -c*b, -a], [s*a, -c*a, b]])
            u, v, depth = np.stack([right*r-down*t, right*t+down*r, ahead]) @ (
                np.asarray(berm['stems'][k][:3]) - [x,z,h])
            assert depth > 3
            uv = np.array([u,v])/depth
            expected = width * ([.5,cy] + focal*uv*(1+radial*(uv @ uv)))
            errors.append(np.linalg.norm(expected-pixel)*depth/(width*focal))
    print('trunks',len(errors),'median / maximum transverse m',
          np.round([np.median(errors), max(errors)],3))
    assert np.median(errors) < .22 and max(errors) < .47


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('tile', type=Path)
    ap.add_argument('--photos', type=Path)
    args = ap.parse_args()
    way, before, after, first, walk, berm = survey('-8_-2')
    cloud = scan(args.tile, way)
    profiles(way, cloud, before, after, berm)
    stems(berm, cloud, after, walk)
    path_strip(cloud, first, walk)
    if args.photos:
        camera(berm, args.photos)


if __name__ == '__main__':
    main()
