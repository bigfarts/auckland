"""Identify transverse crossarm rows from Auckland 2024 LiDAR.

python pole_arms.py arms.json LAS_FOLDER/*.laz
Use laspy[lazrs], NumPy, SciPy and Shapely. Input follows LINZ NZTM grid
names, e.g. BA32_4248.laz or CL2_BA32_2024_1000_4248.laz. Survey sample:
BA31_3119 3250 3548 4238 4750 4931, BA32_2202 4248 4301 4303 4335 4435,
BB32_0627. Retrieve CL2_{sheet}_2024_1000_{index}.laz from
https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/ or, for Part 2,
https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland2/.
These are inferred visual spans, not utility records. Attribution and
licences for both surveys and OpenStreetMap are in public/credits.txt.
"""
import argparse
from functools import lru_cache
import json
import math
from pathlib import Path

import laspy
import numpy as np
import scipy.ndimage as ndi
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import shapely as shp
from pole_sheets import page


def origin(key):
    name, idx = key.split('_')
    i = int(name[2:])-32
    j = ('AY', 'AZ', 'BA', 'BB', 'BC').index(name[:2])-2
    return 24000*i+(int(idx[2:])-1)*480, 36000*j-26400+(int(idx[:2])-1)*720


def cloud(path, key):
    px, pz = origin(key)
    ground = np.zeros((720, 480))
    count = np.zeros_like(ground)
    blocks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as fp:
        for chunk in fp.chunk_iterator(500000):
            x = (np.asarray(chunk.x)-1756000-px).astype('f4')
            z = (5919600-np.asarray(chunk.y)-pz).astype('f4')
            y = np.asarray(chunk.z).astype('f4')
            k = np.asarray(chunk.classification)
            g = k == 2
            j = np.clip(z[g].astype('i4'), 0, 719)
            i = np.clip(x[g].astype('i4'), 0, 479)
            np.add.at(ground, (j, i), y[g])
            np.add.at(count, (j, i), 1)
            keep = (k == 1) | (k == 18)
            blocks.append(np.stack([x[keep], z[keep], y[keep], k[keep]], axis=1))
    good = count > 0
    if not good.any():
        raise ValueError(f'No ground in {key}')
    ground[good] /= count[good]
    near = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
    x, z, y, k = np.concatenate(blocks).T
    h = y-ndi.map_coordinates(ground[tuple(near)], [z-.5, x-.5], order=1, mode='nearest')
    keep = (h > 1.6) & (h < 16)
    return np.stack([x[keep], z[keep], y[keep], h[keep], k[keep]], axis=1).astype('f4')


@lru_cache(maxsize=8)
def roads(i, j):
    edges, attrs = [], []
    for r in page(i, j)['r']:
        if not 3 <= r[1] <= 8 or r[4] & 86 or r[5] > 75 or not r[6]:
            continue
        pts = np.reshape(r[7], (-1, 2))*.05 + [i*1200, j*1200]
        for a, b in zip(pts, pts[1:]):
            line = shp.LineString([a, b])
            if line.length >= .1:
                edges.append(line)
                attrs.append((r[2]*.005, r[6]))
    return shp.STRtree(edges), attrs


def frame(x, z):
    index, names = roads(int(x//1200), int(z//1200))
    point = shp.Point(x, z)
    near = []
    for i in index.query(point, predicate='dwithin', distance=14):
        r = index.geometries[i]
        half, name = names[i]
        offset = point.distance(r)-half
        if not -.96 < offset < 5.8:
            continue
        (ax, az), (bx, bz) = r.coords
        tx, tz = (bx-ax)/r.length, (bz-az)/r.length
        side = (x-ax)*tz-(z-az)*tx
        if abs(side) < 1.53:
            continue
        nx, nz = (tz, -tx) if side > 0 else (-tz, tx)
        cost = abs(offset-1.45) + (2 if r.project(point) in (0, r.length) else 0)
        near.append((cost, nx, nz, name))
    return min(near) if near else None


def clusters(points):
    # Only unclassified returns can establish a crossarm. Class 18
    # can support an existing lower shaft but never create one.
    high = points[(points[:, 4] == 1) & (points[:, 3] > 5.64) & (points[:, 3] < 13.4)]
    if len(high) < 7:
        return
    tree = cKDTree(high[:, :2])
    high = high[tree.query_ball_point(high[:, :2], 1.2, return_length=True) <= 74]
    tree = cKDTree(high[:, :2])
    matrix = tree.sparse_distance_matrix(tree, .913, output_type='coo_matrix')
    _, labels = connected_components(matrix, directed=False)
    order = np.argsort(labels)
    cut = np.r_[0, np.cumsum(np.bincount(labels))]
    low = points[((points[:, 4] == 1) | (points[:, 4] == 18)) & (points[:, 3] <= 5.64)]
    around = cKDTree(low[:, :2])
    for j in np.flatnonzero((np.diff(cut) >= 7) & (np.diff(cut) <= 95)):
        cluster = high[order[cut[j]:cut[j+1]]]
        if np.ptp(cluster[:, :2], axis=0).max() > 4.55 or cluster[:, 3].max() < 6.65:
            continue
        centre = np.median(cluster[:, :2], axis=0)
        base = low[around.query_ball_point(centre, 3.5)]
        if len(base) > 64:
            continue
        n = 0
        if len(base) >= 2:
            pts = cKDTree(base[:, :2])
            counts = pts.query_ball_point(base[:, :2], .53, return_length=True)
            shaft = base[pts.query_ball_point(base[counts.argmax(), :2], .56)]
            if len(shaft) >= 2 and np.ptp(shaft[:, 3]) > .34 and np.any(shaft[:, 4] == 1):
                n = len(shaft)
                centre = np.median(shaft[:, :2], axis=0)
        yield centre, n, cluster


def transverse(arms, stem):
    # Sufficiently long bars within a narrow band parallel to the road.
    # Two vertically separated rails are strong even when the shaft is
    # occluded. A single crossarm always needs a separate shaft below it.
    main = [r for r in arms if r[0] >= 5 and r[2] <= -.37 and r[3] >= .33
            and 1.17 <= r[3]-r[2] <= 2.61 and r[4] < .98 and abs(r[5]) < .66]
    rows = [(hi, lo) for hi in main for lo in main if 1.03 <= hi[1]-lo[1] <= 2.27
            and hi[1] >= 8.12 and abs(hi[5]-lo[5]) < .58]
    if rows:
        hi, _ = max(rows, key=lambda r: r[0][0]+r[1][0])
        # A distinct road-facing projection, approximately 2 m below
        # the upper pins, can coincide with the lower rail in plan.
        lamp = any(r[0] >= 5 and r[2] < -1.52 and r[3] < .41
                   and 1.66 < hi[1]-r[1] < 2.55 and r[4] < 1 for r in arms)
        return 'double-lamp' if lamp else 'double', hi[1]
    if not stem:
        return
    base = [r for r in arms if r[0] >= 6 and 1.07 <= r[3]-r[2] <= 2.31 and -.34 < r[3]
            and r[2] < -.45 and r[4] < .78 and abs(r[5]) < .45 and 6.85 < r[1] < 8.65]
    if not base:
        return
    r = max(base, key=lambda a: a[0])
    if any(l[2] < -1.57 and l[3] < -1 and l[3]-l[2] < .91 and l[4] < .9
           and .43 <= l[1]-r[1] <= 1.2 for l in arms):
        return 'lamp', r[1]
    if r[3] >= .29 or (stem >= 6 and r[3] >= 0 and r[2] < -1):
        return 'single', r[1]


def supports(points, key):
    px, pz = origin(key)
    for centre, stem, cluster in clusters(points):
        x, z = px+float(centre[0]), pz+float(centre[1])
        near = frame(x, z)
        if not near:
            continue
        _, nx, nz, name = near
        dx, dz, alt, h, _ = cluster.T
        across = (dx-centre[0])*nx+(dz-centre[1])*nz
        along = (dx-centre[0])*nz-(dz-centre[1])*nx
        arms = []
        for v in np.unique(np.round(alt*5)/5):
            band = np.abs(alt-v) < .166
            if band.sum() < 4:
                continue
            a, s = across[band], along[band]
            height = float(np.median(h[band]))
            if height < 6.43:
                continue
            arms.append((len(a), round(height, 2), round(float(a.min()), 2),
                         round(float(a.max()), 2), round(float(np.ptp(s)), 2),
                         round(float(np.median(s)), 2)))
        q = transverse(arms, stem)
        if q:
            yield name, round(x, 2), round(z, 2), round(nx, 3), round(nz, 3), *q, stem, key


def pairs(points):
    if not points:
        return
    tree = cKDTree([(a[1], a[2]) for a in points])
    for i, j in tree.query_pairs(51.8):
        a, b = points[i], points[j]
        if a[0] != b[0] or a[5].startswith('double') != b[5].startswith('double'):
            continue
        if abs(a[6]-b[6]) > .85 or a[3]*b[3]+a[4]*b[4] < .84:
            continue
        u, v = a[1]-b[1], a[2]-b[2]
        length = math.hypot(u, v)
        if length >= 21 and max(abs(p[3]*u+p[4]*v) for p in (a, b)) <= .33*length:
            yield min(a, b), max(a, b)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output', type=Path)
    cli.add_argument('input', type=Path, nargs='+')
    args = cli.parse_args()
    points = []
    for path in sorted(args.input):
        key = path.stem.removeprefix('CL2_').replace('_2024_1000_', '_')
        points.extend(supports(cloud(path, key), key))
    results = sorted(pairs(points))
    print('Arm candidates', len(points), 'paired', len(results))
    args.output.write_text(json.dumps(results))
