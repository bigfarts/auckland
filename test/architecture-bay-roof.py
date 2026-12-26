"""Check recovered unequal slopes, a vertical break and the reserved lattice."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
section = import_module("roof-halls")

# A 6% pitch, an opposing 11% pitch and a lower adjoining 4% wing.
# The first break is continuous. The second has a 1.3 m rise.
row = [
    740001,
    [100, 100, 100, 400, 540, 400, 540, 100],
    120,
    66,
    66,
    6,
    1,
    0,
    734,
    [],
    0,
    [[0.0, 0.0, 0.0]],
    1,
    0,
    640,
    500,
]
z, x = np.mgrid[:60, :70]
roof = np.where(
    x + 0.5 < 24,
    6.6 + 0.06 * (x + 0.5 - 24),
    np.where(x + 0.5 < 37, 6.6 - 0.11 * (x + 0.5 - 24), 3.87 + 0.04 * (x + 0.5 - 37)),
)
terrain = np.full(roof.shape, 12.0)
plan = (x >= 10) & (x < 54) & (z >= 10) & (z < 40)
grid = terrain + np.where(plan, roof, 0)
expected = section.record(row, grid, terrain, Counter())
assert expected and expected[6] == 1
angular, low, *lines = expected[2]
assert angular in (0, 314159) and abs(low + 2200) <= 1
assert len(lines) == 9
if angular == 0:
    assert abs(lines[1] - 660) < 2 and abs(lines[2] + 800) < 12 and abs(lines[5] - 500) < 12
else:
    assert abs(lines[4] - 660) < 2 and abs(lines[2] + 500) < 12 and abs(lines[5] - 800) < 12


def replace(group):
    return np.where((x + 3 * z) % 5 == group, 3.23, grid)


assert section.record(row, replace(4), terrain, Counter()) == expected
assert section.record(row, replace(3), terrain, Counter()) is None
assert section.record(row, terrain, terrain, Counter()) is None
hole = np.where((x < 16) & (x > 12) & (z > 25) & (z < 30), terrain, grid)
assert section.record(row, hole, terrain, Counter()) is None
# A registered light straddling the step must not be divided.
crossing = row.copy()
crossing[9] = [0, 370, 250, 25, 18, 0]
assert section.record(crossing, grid, terrain, Counter()) is None

# The original ridge model can rotate, truncate its two ends and
# exchange axes for a secondary wing. Work from the plan minima.
poly = np.array(row[1]).reshape(-1, 2) * 0.1
samples = np.array([[10, 25], [19, 25], [27, 30], [52, 25], [30, 10], [28, 18]])
axis = [0, 20, 28, 90, 360, 150]
turn = [-30, 36, 0, 300, 170]
np.testing.assert_allclose(section.existing_pitches(samples, poly, axis), [1, 2.8, 1.8, 1.6, 0, 1.4])
np.testing.assert_allclose(
    section.existing_pitches(samples, poly, axis + turn), [1, 2.8, 3.6, 1.6, 2.7, 3.3]
)
old = row.copy()
old[3:5] = 45, 73
old[7] = 2
old.append(axis)
fit = section.record(old, grid, terrain, Counter())
assert fit and fit[2] == expected[2]
assert fit == section.record(old, replace(4), terrain, Counter())
assert section.record(old, replace(3), terrain, Counter()) is None
prior = section.existing_pitches(np.column_stack([x.ravel() + 0.5, z.ravel() + 0.5]), poly, axis)
intact = terrain + np.where(plan, 4.5 + prior.reshape(plan.shape), 0)
assert section.record(old, intact, terrain, Counter()) is None


# A straight colour edge along the field line should register above
# both controls. Uniform paint and narrow bays remain uninformative.
optical = import_module("roof-halls-photo")
photo = np.full((90, 100, 3), 37, dtype=np.uint8)
bands = [0, -1200, 360, 480, 0, 620, 700, 1200]
center = np.array([24, 25])
[(idx, n, values)] = optical.compare(poly, center, bands, photo)
assert idx == 1 and n > 20 and not values.any()
photo[:, 41:] = 129
[(_, _, values)] = optical.compare(poly, center, bands, photo)
np.testing.assert_allclose(values, [0, 92, 0])
assert not list(optical.compare(poly, center, [*bands[:-1], 350], photo))
