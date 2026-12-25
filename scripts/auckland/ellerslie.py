"""Extract roof, approach and SH1 samples from LINZ BA32_4512."""

import argparse
import json
from pathlib import Path

import laspy
import numpy as np
import shapely as sh

XY = np.array([5558., 5417.1])
c, s = np.array([72.7, 53.3]) / np.hypot(72.7, 53.3)
axes = np.array([[c, -s], [s, c]])
path = [8339, 6727, 8107, 6557, 8053, 6632, 7906, 6524,
        7960, 6450, 7580, 6171, 7816, 5850, 8543, 6383]


def load(path):
    cloud = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as f:
        for p in f.chunk_iterator(150000):
            x = np.asarray(p.x) - 1756000
            z = 5919600 - np.asarray(p.y)
            keep = (x > 5501) & (x < 5690) & (z > 5364) & (z < 5530)
            if keep.any():
                cloud.append(np.column_stack([np.asarray(v)[keep] for v in (
                    x, z, p.z, p.classification, p.return_number, p.point_source_id)]))
    return np.concatenate(cloud)


def check(tile, output):
    points = load(tile)
    x, z, y, kind, echo, flight = points.T
    u, d = ((points[:, :2] - XY) @ axes).T
    poly = sh.Polygon(4800 + .1 * np.array(path).reshape(-1, 2))
    for margin in (0., 2.):
        inside = sh.contains_xy(poly.buffer(-margin), x, z)
        print('LINZ polygon', round(poly.area, 3), 'inset', margin,
              'classes', np.unique(kind[inside], return_counts=True))
        assert (kind[inside] == 6).mean() > .976
    # Do not discard tall stacks, parapets or low strikes. The inset
    # excludes outline quantisation and scanner returns on adjacent walls.
    roof = sh.contains_xy(poly.buffer(-.64), x, z) & (kind == 6) & (echo == 1)
    apron = (u > 1) & (u < 64.7) & (d > .6) & (d < 7.2) & (kind == 2)
    # Road polygons follow lane markings in the 2024 ortho. Their
    # centres refer to the measured lines before smoothing the merge.
    rows = [(0, 13.17, 26.03), (16, 14.35, 26.04), (32, 15.13, 25.69),
            (48, 15.16, 25.11), (68, 14.37, 23.68), (80, 13.57, 22.70),
            (90, 12.91, 21.78), (100, 11.88, 20.75), (110, 10.8, 19.64)]
    a, b, t = np.array(rows).T
    near = (u > 3) & (u < 107) & (kind == 2)
    ramp = near & (np.abs(d - np.interp(u, a, b)) < 1.28)
    through = near & (np.abs(d - np.interp(u, a, t)) < 4.55)
    results = {}
    for name, use in [('roof', roof), ('pad', apron), ('ramp', ramp), ('main', through)]:
        print(name, use.sum(), 'flight lines', np.unique(flight[use], return_counts=True))
        results[name] = points[use, :3].round(3).tolist()
    assert len(results['roof']) > 60000
    assert len(results['pad']) > 1000
    assert len(results['ramp']) > 2200 and len(results['main']) > 7000
    output.write_text(json.dumps(results, separators=(',', ':')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tile', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    check(args.tile, args.output)
