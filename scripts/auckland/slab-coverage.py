"""Locate unmodelled pieces of substantial roofs in local 2024 point clouds.

Pass the output of outline-rows.mjs and a directory of NZTM2000 LAZ
files or cached class 6 single returns. See nathan-residences.md.
This is a discovery screen. Results can include open canopies,
development sites, vegetation, mixed owners or a neighbouring house.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
import shapely as sh
from rasterio.features import rasterize
from scipy import ndimage


def survey(path):
    if path.suffix == '.npz':
        # Integer millimetres in the local scene axes, NZVD2016 elevation.
        return np.load(path)['xyz']
    import laspy
    pieces = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for q in reader.chunk_iterator(300000):
            m = (np.asarray(q.classification) == 6) & (np.asarray(q.number_of_returns) == 1)
            if not m.any():
                continue
            pts = np.c_[np.asarray(q.x)[m]-1756000, 5919600-np.asarray(q.y)[m], np.asarray(q.z)[m]]
            pieces.append(np.rint(pts*1000).astype(np.int32))
    return np.vstack(pieces) if pieces else np.empty((0, 3), dtype=np.int32)


def outlines(pages, x, z, shape):
    for (u, v), line in pages.items():
        # Include adjacent owners and their courtyards.
        if u+1450 < x or v+1450 < z or u > x+750 or v > z+975:
            continue

        def ring(p):
            return np.asarray(p).reshape(-1, 2)*.1 + [u-x, v-z]

        for row in json.loads(line)[1]:
            p = ring(row[8])
            a, b = p.min(axis=0)
            c, d = p.max(axis=0)
            if a <= shape[1]+30 and c >= -30 and b <= shape[0]+30 and d >= -30:
                yield row, sh.Polygon(p, list(map(ring, row[9] or [])))


def gaps(path, pages):
    points = survey(path)
    if not len(points):
        return
    x, z, h = points.T
    x, z = x//1000, z//1000
    x0, z0 = x.min(), z.min()
    x, z = x-x0, z-z0
    shape = z.max()+1, x.max()+1
    if shape[0] > 721 or shape[1] > 481:
        raise ValueError('Expected one Auckland 1:1,000 tile')
    plans = list(outlines(pages, x0, z0, shape))
    if not plans:
        return
    occupied = rasterize([g for _, g in plans], shape, dtype='uint8')
    count = np.bincount(z*shape[1]+x, minlength=np.prod(shape)).reshape(shape)
    roof = np.full(shape, -100000, np.int32)
    np.maximum.at(roof, (z, x), h)
    stencil = np.ones((3, 3), dtype=bool)
    exposed = (count >= 2) & ~ndimage.binary_dilation(occupied, structure=stencil)
    groups, _ = ndimage.label(ndimage.binary_closing(exposed, structure=stencil))
    for index, window in enumerate(ndimage.find_objects(groups), 1):
        rows, cols = window
        if rows.stop-rows.start < 5 or cols.stop-cols.start < 5:
            continue
        active = exposed[window] & (groups[window] == index)
        cells = active.sum()
        if cells < 60 or ndimage.distance_transform_edt(np.pad(active, 1)).max() < 2.5:
            continue
        dy, dx = np.where(active)
        box = sh.box(cols.start, rows.start, cols.stop, rows.stop)
        neighbours = [(box.distance(g), r[0], r[2], r[3]*.1, g.area)
                      for r, g in plans if g.area > 160 and r[2] not in (1, 2, 9)]
        if not neighbours:
            continue
        distance, owner, use, base, area = min(neighbours)
        levels = roof[window][active]*.001
        height = np.median(levels)-base
        if distance <= 24 and height >= 2.5:
            spread = np.percentile(levels, 90)-np.percentile(levels, 10)
            yield [owner, use, area, distance, cells, height, spread,
                   x0+cols.start+dx.mean(), z0+rows.start+dy.mean(), dx.max()+1, dy.max()+1]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('pages', type=Path)
    parser.add_argument('tiles', type=Path)
    args = parser.parse_args()
    pages = {}
    with args.pages.open() as f:
        for line in f:
            pages[tuple(int(t)*1200 for t in line.split('"')[1].split('_'))] = line
    for path in sorted(args.tiles.iterdir()):
        if path.suffix.lower() in ('.npz', '.laz'):
            for row in gaps(path, pages):
                print(path.stem, *(round(v, 1) for v in row))


if __name__ == '__main__':
    main()
