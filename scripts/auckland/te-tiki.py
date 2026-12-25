"""Replay the roof fits at the Landing Drive and Te Tiki Road junction."""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import base64
import gzip
import json
import math
import struct

import numpy as np
import rasterio as rio
import shapely as sh

survey = import_module('slab-coverage').survey
origin = [735.45, 14662.6]
theta = math.atan2(60.3, 83.3)+.00958
c, s = math.cos(theta), math.sin(theta)
axes = np.array([[c, s], [-s, c]])
west = [[.85, -59.84, 106.39, 2.39], [-4.27, -69.84, 19.83, -59.84], [30.74, -82.47, 97.87, -59.84]]
east = [[136.74, -43.75, 192.42, -9.61], [134.52, -25.03, 136.74, -9.61], [145.09, -9.61, 192.36, .13]]


def surface(boxes):
    p = sh.unary_union([sh.box(*box) for box in boxes])
    assert p.is_valid and p.geom_type == 'Polygon'
    return sh.Polygon(np.array(p.exterior.coords)@axes+origin)


def original():
    data = (Path('Auckland-data')/'sheets'/'0_12.js').read_bytes()
    sheet = gzip.decompress(base64.b64decode(data.split(b'"')[3]))
    size = struct.unpack_from('<I', sheet, 16)[0]

    def path(p):
        return np.asarray(p).reshape(-1, 2)*.1+[0, 14400]

    return [sh.Polygon(path(r[1]), [path(p) for p in r[11]] if len(r) > 11 and r[11] else [])
            for r in json.loads(sheet[-size:])['b']]


def fit(label, pts, bounds, band):
    x, z, h = pts.T
    u, v = (pts[:, :2]-origin).dot(axes.T).T
    l, t, r, d = bounds
    low, high = band
    region = (u > l) & (u < r) & (v > t) & (v < d) & (h > low) & (h < high)
    # Hold out whole 2 m cells throughout the roof, including at edges
    # of the sample bands. The fit is independent of all points in them.
    hold = ((x//2 + 7*(z//2)) % 5 == 0)
    a = np.column_stack([np.ones(len(v)), v])
    keep = region & ~hold
    for _ in range(5):
        plane = np.linalg.lstsq(a[keep], h[keep], rcond=None)[0]
        keep = region & ~hold & (abs(a@plane-h) < .13)
    errors = abs(a@plane-h)[region & hold]
    print(label, 'hits', int(region.sum()), 'fit', plane.round(5),
          'withheld', len(errors), 'P50/P90', np.quantile(errors, [.5, .9]).round(4))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BB32_1000_0802 LAZ or single-return archive')
    parser.add_argument('dsm', type=Path, help='BB32_10000_0101 DSM')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    laser = survey(args.las)
    x, z, _ = laser.T
    clip = (x > 704000) & (x < 940000) & (z > 14583000) & (z < 14786000)
    laser = laser[clip]*.001
    with rio.open(args.dsm) as src:
        assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
        window = src.window(1756700, 5904800, 1756950, 5905020)
        y = src.read(1, window=window)
        row, col = np.indices(y.shape)
        x, z = src.window_transform(window)*(col+.5, row+.5)
        dsm = np.c_[x.ravel()-1756000, 5919600-z.ravel(), y.ravel()]

    fit('west N', laser, [3, -57, 105, -30], [22.2, 25])
    fit('west S', laser, [3, -27, 105, 2], [22.1, 25])
    fit('west canopy', laser, [38, -81, 97, -61], [18, 22])
    fit('west office DSM', dsm, [-3, -69, 17, -63], [18, 21])
    fit('east N', laser, [140, -43, 191, -27.5], [18, 21])
    fit('east S', laser, [140, -25.5, 191, -10], [18, 21])
    fit('east canopy', laser, [148, -9, 191, -.1], [16, 18])
    fit('east return', laser, [134, -25, 136.6, -9], [16, 18])

    samples = []
    plans = original()
    for group in [west, east]:
        ground, roof = surface(group[:2]), surface(group)
        gap = min(p.distance(roof) for p in plans)
        assert gap > .05
        print('ground', round(ground.area, 1), 'covered m2', round(roof.area, 1),
              'nearest archived plan', round(gap, 3))
        core = roof.buffer(-.65)
        a, b, _ = laser.T
        g = sh.contains_xy(core, a, b)
        # A single highest laser return per half-metre square, with no
        # band filtering. Include awnings, vents and all internal steps.
        beams = {}
        for x, z, h in laser[g]:
            cell = (int(x*2), int(z*2))
            if cell not in beams or beams[cell][2] < h:
                beams[cell] = [float(x), float(z), float(h)]
        # The fine cloud ends at z=14640. The 1 m DSM covers the full
        # northern portion as well. Keep its comparison separate.
        coarse = dsm[sh.contains_xy(core, *dsm.T[:2])]
        samples.append([list(beams.values()), coarse.tolist()])
        print('controls', len(beams), len(coarse))
    args.output.write_text(json.dumps(samples, separators=(',', ':')))


if __name__ == '__main__':
    main()
