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
