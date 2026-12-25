"""Check the Graham Street party walls and output a dense mesh audit sample.

python scripts/auckland/party-front.py CL2_BA32_2024_1000_3602.laz >graham.json
node test/party-front.mjs graham.json
The control is another pass over the same 2024 acquisition.
"""
from pathlib import Path
import json
import sys
import laspy
import numpy as np


def hits(path):
    data = []
    with laspy.open(Path(path), laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for chunk in cloud.chunk_iterator(180000):
            x = np.asarray(chunk.x) - 1756860
            z = 5920679.92 - np.asarray(chunk.y)
            take = (x > -4) & (x < 49) & (z > -27) & (z < 18)
            if take.any():
                data.append(np.column_stack((
                    x[take], z[take], np.asarray(chunk.z)[take],
                    np.asarray(chunk.classification)[take], np.asarray(chunk.intensity)[take],
                    np.asarray(chunk.return_number)[take],
                )))
    if not data:
        raise ValueError("No Graham Street returns")
    return np.vstack(data).T


def run(path):
    x, z, y, k, brightness, echo = hits(path)
    c, s = np.cos(-.021), np.sin(-.021)
    u, v = x*c + z*s, x*s - z*c
    q = u - .042*v
    top = (k == 6) & (echo == 1)
    # Refit alternating half-metre strips, then audit the intervening
    # strips with the actual renderer, including plant and edge cases.
    fit = np.floor(2*v) % 2 == 0
    for a, b, front, rear, lo, hi in [
        (3.8, 12.2, .6, 23, 31, 32), (12.8, 15.4, .4, 21, 26, 28),
        (16, 22.61, -.5, 16.55, 30, 32), (23.3, 25.77, 2.5, 8.46, 30, 32),
        (23.36, 26.13, 9.2, 21, 26, 28.8), (26.7, 31.14, .45, 21, 26, 28.9),
        (31.59, 36, .45, 21, 26, 28.9), (36.9, 41.1, .45, 19, 26, 28.9),
        (41.6, 46.07, .45, 18, 26, 28.9),
    ]:
        take = top & fit & (q > a) & (q < b) & (v > front) & (v < rear) & (y > lo) & (y < hi)
        mat = np.stack([np.ones(take.sum()), u[take], v[take]], axis=1)
        target = y[take]
        good = np.ones(len(mat), bool)
        for limit in [.37, .22, .15, .118]:
            coeff = np.linalg.lstsq(mat[good], target[good], rcond=None)[0]
            diff = np.abs(mat @ coeff - target)
            good = diff < limit
        print(a, len(mat), coeff.round(4), round(float(np.median(diff)), 3), file=sys.stderr)
        assert good.sum() > 48 and np.median(diff) < .11
    # Ground classified, bright paint. Project the oblique dividers
    # to their upper ends, then check for repeated centres 2.8 m apart.
    paint = (k == 2) & (v > -14.11) & (v < -9.82) & (brightness > 1480)
    projected = u[paint] - .542*(-v[paint]-9.82)
    centers = np.arange(5.16, 30.52, 2.79)
    counts = [int((abs(projected-a) < .182).sum()) for a in centers]
    print('parking', counts, file=sys.stderr)
    assert sum(value >= 4 for value in counts) >= 7
    # Retain all first building returns inside the measured margins,
    # including low returns from openings and high returns from vents.
    audit = top & ~fit & (v > .34) & (v < 24.49 - .05134*u)
    audit &= (u > 1.72 + .124*v) & (q < 46.45)
    rows = np.stack([860+x[audit], -1079.92+z[audit], y[audit]], axis=1)
    print('audit', len(rows), file=sys.stderr)
    json.dump(rows.round(3).tolist(), sys.stdout, separators=(',', ':'))


if __name__ == '__main__':
    run(sys.argv[1])
