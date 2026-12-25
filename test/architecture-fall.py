"""Synthetic columns check slope recovery, parapet evidence and hidden cells."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
falls = import_module("roof-falls")

row = [
    810001,
    [100, 100, 100, 260, 300, 260, 300, 100],
    130,
    53,
    53,
    6,
    1,
    0,
    0,
    [],
    0,
    [[0, 0, 0]],
    1,
    0,
    400,
    360,
]
z, x = np.mgrid[:40, :40]
plan = (x >= 10) & (x < 30) & (z >= 10) & (z < 26)
ground = np.full(x.shape, 13.0)
cells = (x + 3 * z) % 5


def fit(grid, building=row):
    return falls.record(building, grid, ground, Counter())


def roof(rise):
    return ground + np.where(plan, 5.3 + rise, 0)


delta = x + 0.5 - 20
grid = roof(0.045 * delta - 0.11)
one = fit(grid)
assert one and one[2][0] in (0, 628319)
assert one[2][1:] == [-1000, 474, 564, 1000]
assert fit(np.where(cells == 4, -1000, grid)) == one
assert fit(np.where(cells == 3, -1000, grid)) is None
assert fit(ground) is None
assert fit(np.where((x == 17) & (z == 17), 13.0, grid)) is None
assert fit(grid, row[:9] + [[0, 150, 140, 22, 30, 5]] + row[10:]) is None
assert fit(grid, row[:5] + [1] + row[6:]) is None

pair = roof(0.41 - 0.068 * np.abs(delta))
both = fit(pair)
assert both and len(both[2]) == 8
assert both[2][2:-1] == [503, 571, 0, 571, 503]
assert abs(both[2][1] + 1000) <= 1 and abs(both[2][-1] - 1000) <= 1
assert fit(np.where(cells == 4, 99.0, pair)) == both
assert fit(roof(0.41)) is None

shop = row[:5] + [4] + row[6:]
surface = roof(0.026 * delta - 0.14)
rim = plan & (x == 10)
inset = np.where(rim, 18.43, surface)
assert fit(surface, shop) is None
assert fit(inset) is None
measured = fit(inset, shop)
assert measured and measured[2][1:] == [-1000, 490, 542, 1000]
assert fit(np.where(cells == 4, 0.0, inset), shop) == measured
assert fit(np.where(rim, 18.43, grid), shop) is None
