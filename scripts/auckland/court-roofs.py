"""Find overhead planes in old courtyard voids using the 2024 DSM and aerials."""
from argparse import ArgumentParser
from pathlib import Path
import base64
import io
import json

import numpy as np
from PIL import Image
import rasterio
from rasterio.windows import Window
import shapely as sh
from shapely.ops import split


def swatch(key, origin, shape):
    file = Path('Auckland-data/detail', key + '.js')
    if not file.exists():
        return
    # One-pixel collar. Ignore edge spill from neighbouring roof faces.
    with Image.open(io.BytesIO(base64.b64decode(file.read_bytes().split(b'"')[3]))) as image:
        if image.size != (2002, 2002):
            return
        box = (shape.bounds - np.tile(origin, 2)) / .6
        i, j, u, v = np.floor(box).astype(int)
        if min(i, j) < 0 or max(u, v) >= 2000:
            return
        pixels = np.array(image.crop((i + 1, j + 1, u + 2, v + 2)))
    x, z = np.meshgrid(np.arange(i, u + 1), np.arange(j, v + 1))
    keep = sh.contains_xy(shape.buffer(-.51), origin[0] + .6 * (x + .5), origin[1] + .6 * (z + .5))
    rgb = pixels[keep, :3].astype(float)
    if len(rgb) < 48:
        return
    r, g, b = rgb.T
    median = np.median(rgb, axis=0)
    consistent = np.abs(rgb - median).mean(axis=1) <= 18
    # Reject greenery, real skylight grids, equipment or blown-out whites.
    if (consistent.mean() < .74 or np.any((g > r*1.08) & (g > b*1.055))
            or (rgb.mean(axis=1) > 250).mean() > .20 or min(median) < 64):
        return
    weight = 1.19 - .219 * np.clip(median.sum() / 480, .7, 1.)
    value = median * weight - 13
    tone = np.clip(value, 35, 203)
    if (rgb.mean(axis=1) > 250).mean() <= .04 and consistent.mean() > .85:
        tone += np.maximum(0, value - 203) * .5
    return int(np.floor(.5 + tone) @ [65536, 256, 1])


def fit(shape, x, z, y):
    box = np.array(shape.minimum_rotated_rectangle.exterior.coords[:4])
    sides = np.roll(box, -1, axis=0) - box
    lengths = np.linalg.norm(sides, axis=1)
    axis = sides[lengths.argmax()] / lengths.max()
    centre = box.mean(axis=0)
    basis = np.array([axis, [-axis[1], axis[0]]])
    u, v = (np.stack([x, z], axis=1) - centre).dot(basis.T).T
    train = (np.floor(x)*2 + np.floor(z)) % 3 != 0
    if (train.sum() < 12 or (~train).sum() < 5 or lengths.min() < 4
            or np.ptp(u[train]) < .55 * lengths.max() or np.ptp(v[train]) < .55 * lengths.min()):
        return
    best = None
    for count, penalty in [(1, 0), (3, .013), (4, .028)]:
        cols = np.array([np.ones(len(x)), u, v, abs(v)])[:count].T
        a, b = cols[train], y[train]
        if np.linalg.matrix_rank(a) != count:
            continue
        coeff = np.linalg.lstsq(a, b, rcond=None)[0]
        for _ in range(4):
            weight = np.minimum(1, .08 / np.maximum(abs(b - a @ coeff), 1e-4))
            coeff = np.linalg.lstsq(a * weight[:, None], b * weight, rcond=None)[0]
        if count > 1 and np.linalg.norm(coeff[1:3]) > .23:
            continue
        if count == 4 and not -.55 < coeff[3] < -.065:
            continue
        error = abs(y - cols @ coeff)
        score = np.minimum(error[train], .6).mean() + penalty
        if best is None or score < best[0]:
            best = score, coeff, error
    _, coef, error = best
    if (len(coef) == 1 or error[train].mean() > .12 or error[~train].mean() > .13
            or error.max() > .35):
        return
    # Split on the measured fold before triangulating so no face bridges it.
    parts = [shape]
    if len(coef) == 4:
        cut = sh.LineString([centre - axis*lengths.max(), centre + axis*lengths.max()])
        parts = split(shape, cut).geoms
        if len(parts) != 2:
            return
    roof = sh.orient_polygons(sh.union_all(list(parts)), exterior_cw=True)
    if roof.geom_type != 'Polygon' or roof.area < .9999*shape.area:
        return
    points = list(roof.exterior.coords[:-1])
    if min(np.linalg.norm(np.diff(roof.exterior.coords, axis=0), axis=1)) < .20:
        return
    indices = []
    for part in parts:
        triangles = sh.constrained_delaunay_triangles(part)
        for tri in sh.orient_polygons(triangles, exterior_cw=True).geoms:
            indices.extend(points.index(q) for q in tri.exterior.coords[:-1])
    assert len(indices) == (len(points) - 2)*3
    u, v = (np.array(points) - centre).dot(basis.T).T
    y0 = np.array([np.ones(len(u)), u, v, abs(v)])[:len(coef)].T @ coef
    marked = np.column_stack((x[~train], z[~train], y[~train]))
    return np.array(points), y0, indices, np.arctan2(*axis[::-1]), marked, int(train.sum())


def scan(atlas, survey):
    reject = {q[1][0] for file in ['bad.json', 'empty.json'] for q in json.loads((atlas / file).read_text())}
    buckets = {}
    for key, rows in map(json.loads, (atlas / 'pages.jsonl').open()):
        group = [r for r in rows if r[9] and r[0] > 0 and not (r[6] or r[7]) and r[0] not in reject]
        if group:
            buckets[tuple(int(v) * 1200 for v in key.split('_'))] = key, group
    for file in sorted((survey / 'dsm').glob('*.tiff')):
        with rasterio.open(file) as dsm, rasterio.open(survey / 'dem' / file.name) as dem:
            assert dsm.transform == dem.transform and dsm.res == (1, 1)
            assert dsm.crs == dem.crs and dsm.crs.to_epsg() == 2193
            a, b = round(dsm.bounds.left - 1756000), round(5919600 - dsm.bounds.top)
            for i in range(a, a + dsm.width, 1200):
                for j in range(b, b + dsm.height, 1200):
                    if (i, j) not in buckets:
                        continue
                    key, rows = buckets.pop((i, j))
                    origin = np.array([i, j])
                    for row in rows:
                        for hole, ring in enumerate(row[9]):
                            shape = sh.Polygon(np.reshape(ring, (-1, 2))*.1 + origin)
                            if (not shape.is_valid or not 20 <= shape.area <= 1250
                                    or shape.area < .58 * shape.minimum_rotated_rectangle.area):
                                continue
                            u, v, m, n = np.floor(shape.bounds).astype(int)
                            if u < i or v < j or m >= i + 1200 or n >= j + 1200:
                                continue
                            x, z = np.meshgrid(np.arange(u, m+1)+.5, np.arange(v, n+1)+.5)
                            mask = sh.contains_xy(shape.buffer(-.48), x, z)
                            if mask.sum() < 18:
                                continue
                            window = Window(u-a, v-b, m-u+1, n-v+1)
                            h, g = (page.read(1, window=window)[mask] for page in (dsm, dem))
                            if min(g) < -50 or min(h - np.maximum(g, row[3]*.1)) < 2.32:
                                continue
                            plane = fit(shape, x[mask], z[mask], h)
                            if not plane:
                                continue
                            coat = swatch(key, origin, shape)
                            if coat is None:
                                continue
                            points, y, tri, angle, checks, count = plane
                            xyz = np.column_stack((points - origin, y)) * [1000, 1000, 100]
                            yield dict(id=row[0], key=key, stamp=row[1], kind=row[2], heights=row[3:6],
                                       hole=hole, ring=ring, area=round(shape.area, 2), train=count,
                                       check=np.round(checks, 3).tolist(), angle=round(angle, 5), colour=coat,
                                       corners=np.rint(xyz).astype(int).ravel().tolist(), tri=tri)


if __name__ == '__main__':
    args = ArgumentParser(description=__doc__)
    args.add_argument('atlas', type=Path)
    args.add_argument('survey', type=Path)
    args.add_argument('output', type=Path)
    options = args.parse_args()
    with rasterio.Env(GDAL_CACHEMAX=32000000):
        rows = list(scan(options.atlas, options.survey))
    options.output.write_text(json.dumps(rows, separators=(',', ':')))
    print(len(rows), 'eligible planes')
