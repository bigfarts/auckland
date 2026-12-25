"""Replay the shared roof controls on local 2024 LAS/LAZ in NZTM2000.
Pass a directory of original LINZ tiles named e.g. BA31_2735.laz.
"""
from pathlib import Path
import json
import sys
import laspy
import numpy as np


def points(path, x0, z0, angle, limit):
    c, s = np.cos(angle), np.sin(angle)
    clips = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as data:
        for p in data.chunk_iterator(180000):
            x = np.asarray(p.x)-1756000-x0
            z = 5919600-np.asarray(p.y)-z0
            good = (np.abs(x) < limit) & (np.abs(z) < limit) & (p.classification == 6)
            if not np.any(good):
                continue
            u = x[good]*c + z[good]*s
            v = z[good]*c - x[good]*s
            clips.append(np.column_stack((u, v, np.asarray(p.z)[good],
                                          np.asarray(p.return_number)[good])))
    return np.concatenate(clips).T


def surfaces(q):
    stations = q['stations']
    for key in ('high', 'low'):
        axis, grade, fold, lip, face = q[key]
        left, x, right, z, drip, wall = q[key+'Wings']
        links = [left, *stations, right]
        for k, (a, b) in enumerate(zip(links, links[1:])):
            cap = k == 0 or k == len(links)-2
            l, r = x if k == 0 else a, z if k == len(links)-2 else b
            v = drip if cap else lip
            top = max(fold, q['high'][2])
            yield key, axis, grade, (a, b, *sorted([top, v])), \
                (l, r, *sorted([q['low'][2], wall if cap else face]))


def replay(q, base):
    i, j = map(int, q['sheet'].split('_'))
    x, z, a = q['frame']
    limit = 5+max(abs(f) for _, _, _, box, _ in surfaces(q) for f in box)
    u, v, y, n = points(base / (q['source']+'.laz'), x+i*1200, z+j*1200,
                        np.deg2rad(a), limit)
    covered = np.zeros(len(y), bool)
    area = enclosed = 0.
    err = []
    face = dict(high=[], low=[])
    for key, axis, grade, (l, r, p, d), (x, b, z, t) in surfaces(q):
        area += (r-l)*(d-p)
        enclosed += (b-x)*(t-z)
        inside = (n == 1) & (u >= l+.57) & (u < r-.57) & (v >= p+.57) & (v < d-.57)
        assert not np.any(inside & covered)
        residual = np.abs(y[inside]-axis-grade*v[inside])
        assert len(residual) > 85
        assert np.mean(residual < .19) > .94
        err.extend(residual)
        covered |= inside
        face[key].append(np.flatnonzero(inside))
    for key, rows in face.items():
        ids = np.concatenate(rows)
        # Omit one in every four points in the merged LAS order, then
        # refit the two planes. This is a consistency check on a single
        # survey. It does not provide an independent flight date.
        mask = np.arange(len(ids)) % 4 != 0
        f = np.column_stack((np.ones(len(ids)), u[ids], v[ids]))
        h = y[ids]
        target = [q[key][0], 0, q[key][1]]
        keep = mask.copy()
        for _ in range(4):
            m = np.linalg.lstsq(f[keep], h[keep], rcond=None)[0]
            keep = mask & (np.abs(h-f@m) < .145)
        assert np.all(np.abs(m-target) < [.06, .004, .012])
        errors = np.abs(f[~mask]@m-h[~mask])
        assert np.percentile(errors, 95) < .095
        print(key, len(ids), m.round(5), len(errors), np.percentile(errors, [50, 95]).round(4))
    # The two outer corners of the lower sheet extend past the
    # high roof. Include this narrow strip once, clear of the overlap.
    high_l, _, high_r, *_ = q['highWings']
    low_l, _, low_r, *_ = q['lowWings']
    assert low_l < high_l < high_r < low_r
    area += (high_l - low_l + low_r - high_r)*(q['high'][2]-q['low'][2])
    print(q['source'], 'cover', round(area, 2), 'walls', round(enclosed, 2), 'returns', len(err),
          'median and p95', np.percentile(err, [50, 95]).round(4))


if __name__ == '__main__':
    for item in json.loads(Path(__file__).with_suffix('.json').read_text()):
        replay(item, Path(sys.argv[1]))
