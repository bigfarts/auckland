"""Two simulated scans aimed through the same solid first-floor projection."""
from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
rays = import_module('balcony-rays')
strip = import_module('balcony-strips').strip_test


def flight(strip, slope, count=20):
    # Split pulses well to the side establish the scanner direction.
    for i in range(count):
        t = 100 * strip + i*.0005
        yield [8., -8+4*slope, 4., 5, 1, 2, strip, t, -1000, 0]
        yield [8., -8., 0., 5, 2, 2, strip, t, -1000, 0]
    # The measured ground lies well outside the footprint. Its first
    # echoes can reach it only through the proposed balcony.
    for i, u in enumerate(np.linspace(-2.1, 2.1, 11)):
        d = .75 if i % 2 else .46
        yield [u, d-2.916*slope, -3., 2, 1, 1, strip, 100*strip+.012+.0004*i, -1000, 0]


def result(points):
    return rays.score(points, 5, 3, 25)


def sample(a=-.34, b=-.48, count=20):
    return np.array([*flight(1, a, count), *flight(2, b, count)])


points = sample()
ground = points[:, 3] == 2
assert points[ground, 1].min() > 1.37
why, score = result(points)
assert why == 'through' and score[:5] == [22, 4200, -300, 25, -300]
assert score[6] == 10 and score[8] == 40 and score[9] <= 1
assert result(sample(b=-.35))[0] == 'parallel'
assert result(sample(count=7))[0] == 'uncertain'
assert result(points[~ground])[0] == 'few'
assert result(points[np.abs(points[:, 0]) > .64])[0] == 'coverage'
assert result(points[(points[:, 1] < 1.6) | ((points[:, 1] > 1.8) & (points[:, 1] < 2.0))])[0] == 'coverage'
for d, h in [(.35, -1.17), (.84, -.084), (1.17, .94), (1.37, 1.68)]:
    obstruction = [0., d, h, 1, 2, 2, 1, 100, -1000, 0]
    assert result(np.vstack([points, obstruction]))[0] == 'occupied'
    obstruction[3] = 7
    assert result(np.vstack([points, obstruction]))[0] == 'through'

# Wrong time, angle, scanner, class, flight, or later ground echo.
for col, value in [(3, 1), (4, 2), (6, 8), (7, 300.), (8, -700), (9, 1)]:
    damaged = points.copy()
    damaged[ground, col] = value
    assert result(damaged)[0] == 'few'
one_return = points[points[:, 4] == 1]
assert result(one_return)[0] == 'few'
assert rays.score(points, 5, 4.1, 25)[0] == 'grade'

# Roof ownership and a veto on uncertain returns must both carry to the
# auxiliary fit even when a candidate has ground evidence below it.
row = ['0_0', 1, 0, 150, 58, 72, 1, 2, [100, 100, 18, 1, 0, 5]]
pending = []
roof = [[x, -65, 298] for x in range(-190, 210, 20)]
assert strip(row, np.array(roof[:8]), Counter(), pending) is None
assert strip(row, np.array(roof + [[50, 68, 3]]), Counter(), pending) is None
assert not pending
assert strip(row, np.array(roof), Counter(), pending) is None
assert pending == [(row, 20)]
world = points.copy()
world[:, 0] = 100+points[:, 1]
world[:, 1] = 100-points[:, 0]
world[:, 2] += 18
assert rays.measure(row, world, 20)[0] == 'through'
print('Oblique pulses distinguish a clear slab, an occupied span and insufficient direction evidence')
