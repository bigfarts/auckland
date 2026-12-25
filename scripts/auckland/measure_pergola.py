"""Read the Cornwall Park covered walk from BA32_4308, NZVD2016 metres.

Usage: python3 scripts/auckland/measure_pergola.py BA32_4308.laz
Requires laspy, lazrs and numpy. Inputs are read locally, in blocks.
"""
import sys

import laspy
import numpy as np


def samples(filename):
    c, s = np.cos(-.123), np.sin(-.123)
    with laspy.open(filename, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for p in cloud.chunk_iterator(250_000):
            x = np.asarray(p.x) - 1759514.6729
            z = 5915184.199 - np.asarray(p.y)
            k = np.asarray(p.classification)
            near = (abs(x) < 36) & (abs(z) < 19) & (k != 7) & (k != 18)
            if not near.any():
                continue
            u, v = x[near], z[near]
            yield np.stack([u*c+v*s, v*c-u*s, np.asarray(p.z)[near]], axis=1)


u, v, y = np.concatenate(list(samples(sys.argv[1]))).T
path = abs(v) < 1.77
grade = np.maximum(88.398, 88.568-.0203*u)
floor = path & (u > -24) & (u < 9) & (abs(grade-y) < .36)
vine = (abs(v) < 5.5) & (u > -11) & (u < 11) & (y > grade+1.25)
print('Path samples, median and 95th percentile absolute residual')
print(floor.sum(), np.percentile(abs(grade[floor]-y[floor]), [50, 95]).round(3))
print('Canopy E/W and N/S extents, 1st to 99th percentile')
for axis in [u, v]:
    print(np.percentile(axis[vine], [1, 99]).round(3))
print('Arch and foliage, lower and upper quantiles above the pavement')
for a in range(4):
    use = vine & (abs(v) >= a) & (abs(v) < a+1) & (u > 1)
    print(a, use.sum(), np.percentile((y-grade)[use], [4, 25, 90]).round(3))
print('Height of the upper foliage above sea level, 95th/99.9th percentiles')
print(np.percentile(y[vine], [95, 99.9]).round(3))
print('Court centre line, median elevation at each tread or landing')
for a, b in zip([11, 13.48, 14.51, 15.54, 16.57, 17.60, 20, 24, 28],
                [13.48, 14.51, 15.54, 16.57, 17.6, 18.5, 21, 25, 30]):
    use = path & (u >= a+.10) & (u <= b-.10)
    print(a, b, use.sum(), round(float(np.median(y[use])), 3))
