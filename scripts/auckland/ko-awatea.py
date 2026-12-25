"""Check the four roof planes and produce laser-to-mesh probes."""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import base64
import gzip
import json
import struct

import numpy as np
import shapely as sh

survey = import_module('slab-coverage').survey


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('controls', type=Path)
    args = parser.parse_args()
    xyz = survey(args.source)
    x, z, _ = xyz.T
    area = (x > 8067000) & (x < 8103000) & (z > 11900000) & (z < 11947000)
    x, z, y = xyz[area].T*.001
    origin = np.array([8073.6, 11912.95])
    direction = np.array([9.8, .6])
    c, s = direction / np.linalg.norm(direction)
    axes = np.array([[c, s], [-s, c]])
    u, v = axes @ (np.array([x, z])-origin[:, None])
    for label, box, band in [
        ('upper', (0, 0, 23, 11.7), (19.9, 22)),
        ('hall', (-1, 12.5, 10.5, 26.7), (14.5, 17.5)),
        ('link', (14, 15.5, 18.7, 26), (13.5, 14.5)),
        ('entrance', (11, -7.5, 17, -1.2), (11.55, 12.5))
    ]:
        l, t, r, d = box
        a, b = band
        use = (u > l) & (u < r) & (v > t) & (v < d) & (y > a) & (y < b)
        m = np.column_stack([np.ones(use.sum()), u[use], v[use]])
        h = y[use]
        keep = np.ones(len(h), dtype=bool)
        for _ in range(5):
            fit = np.linalg.lstsq(m[keep], h[keep], rcond=None)[0]
            error = np.abs(m @ fit-h)
            keep = error < .13
        print(label, 'returns', len(h), 'plane', fit.round(5),
              'all residual P50 / P95', np.quantile(error, [.5, .95]).round(4))
    peak = ((x-8096.5)**2+(z-11915.5)**2 < 1) & (y > 10)
    print('false crown cell', int(peak.sum()), np.quantile(y[peak], [0, .5, 1]))

    # Confirm no prior wall occupies the new ground outline. The roof
    # has a different outline above the public entry. Test both polygons.
    data = (Path('Auckland-data')/'sheets'/'6_9.js').read_bytes()
    sheet = gzip.decompress(base64.b64decode(data.split(b'"')[3]))
    size = struct.unpack_from('<I', sheet, 16)[0]

    def path(p):
        return np.asarray(p).reshape(-1, 2)*.1 + [7200, 10800]

    plans = [sh.Polygon(path(r[1]), [path(p) for p in r[11]] if len(r) > 11 and r[11] else [])
             for r in json.loads(sheet[-size:])['b']]
    ground = np.array([[-1.75, .88], [-1.75, 27.34], [19.97, 27.34], [19.97, 23.07],
                       [17.07, 14.86], [17.07, 12.09],
                       [24.16, 12.09], [24.16, -1.06], [17.6, -1.06], [17.6, -7.46],
                       [10.44, -7.46], [10.44, .88]])
    upper = ground.copy()
    upper[[0, -1], 1] = -1.06
    for local in [ground, upper]:
        envelope = sh.Polygon(local@axes+origin)
        assert envelope.is_valid
        dist = min(p.distance(envelope) for p in plans)
        print('m2', round(envelope.area, 1), 'nearest gap m', round(dist, 2))
        assert dist > .3
    # Every cell tests the highest single building return. The plane
    # fit bands above do not exclude any structures from this comparison.
    interior = sh.contains_xy(envelope.buffer(-.55), x, z)
    probes = {}
    for a, b, h in zip(x[interior], z[interior], y[interior]):
        key = (int(a*2), int(b*2))
        if key not in probes or probes[key][2] < h:
            probes[key] = [float(a), float(b), float(h)]
    print('rays', len(probes))
    args.controls.write_text(json.dumps(list(probes.values()), separators=(',', ':')))


if __name__ == '__main__':
    main()
