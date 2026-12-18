"""Exercise the offline replacement fit without any site coordinates."""

from importlib import import_module
from pathlib import Path
import sys
import numpy as np
import shapely as sh
from shapely.affinity import rotate

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
plans = import_module('architecture-replacements')


def samples(p, kind, spacing, base):
    l, b, r, t = p.bounds
    points = np.mgrid[l:r:spacing, b:t:spacing].reshape(2, -1).T
    points = points[sh.contains_xy(p, *points.T)]
    x, z = points.T
    return np.column_stack((x, z, base + x * 0.005 + z * 0.008, np.full(len(x), kind)))


for angle in (0, 49, 119, 201):
    # A former block is superseded by a connected volume
    # which steps out on one side and back in on the other.
    old = sh.box(-17, -16, 17, 16)
    aim = rotate(sh.box(-6, -35, 6, 35), angle, origin=(0, 0))
    shape = sh.union_all([sh.box(-6, -35, 6, 35), sh.box(-8.3, -16, -5.6, 1.5)])
    shape = rotate(shape - sh.box(4.7, 7, 8, 17), angle, origin=(0, 0))
    ground = samples(old - shape, 2, 0.28, 18.1)
    building = samples(shape, 6, 0.24, 25.3)
    flight = np.concatenate([ground, building])
    fit = plans.refined(aim, flight)
    assert fit and fit.is_valid
    assert fit.intersection(shape).area / fit.union(shape).area > 0.965
    assert plans.removable(flight, old, fit)
    assert not plans.removable(np.concatenate([flight, samples(old, 6, 0.31, 22)]), old, fit)
    assert not plans.absent(flight, old)
    assert not plans.absent(ground, old)
    assert plans.absent(samples(old, 2, 0.28, 18.1), old)
    assert plans.heights(flight, fit, 181)[2:] == [2, 0]
    assert plans.refined(aim, ground) is None
    assert plans.refined(aim, flight[::9]) is None

print('Verified rotated survey contours, missing data and surviving wings')
