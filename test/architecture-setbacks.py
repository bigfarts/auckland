"""Synthetic checks on two levels, adverse evidence and skipped cells."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import numpy as np
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
fit = import_module("roof-setback")
row = [
    1,
    [50, 50, 50, 210, 230, 210, 230, 50],
    100,
    32,
    74,
    1,
    1,
    2,
    [0, 43, 44, 75, 105, 80],
    0,
    364,
]
z, x = np.mgrid[:27, :31] + 0.5
height = 3.1 + 0.12 * np.cos(x) * np.sin(z)
main = (x >= 8) & (x <= 20) & (z >= 8) & (z <= 17)
depth = np.maximum(abs(z - 12.5), np.maximum(12.5 - x, x - 15.5))
height = np.where(main, 7.31 - 0.44 * depth, height)
data = (height + 10).astype('f4')


def inspect(grid):
    t = fit.split.position(row, grid, 0, 0)
    if t is not None:
        return fit.examine(row, t, Counter())


proposed = inspect(data)
assert proposed
_, _, _, ring, (angle, upper, lower), (count, old, new) = proposed
assert abs(angle) <= 1 and count > 30 and new < old * 0.386
assert 50 <= upper[0] <= 61 and 71 <= upper[2] <= 75
assert 27 <= lower[0] <= 34
assert (
    sh.Polygon(np.array(ring).reshape(-1, 2) * 0.01).symmetric_difference(sh.box(3, 3, 15, 12)).area
    < 13
)

# Does a change on the fifth fold alter a fitted coordinate?
group = (x - 0.5 + (z - 0.5) * 3) % 5
noise = data.copy()
noise[group == 4] += 1.14
masked = inspect(noise)
assert masked and masked[:-1] == proposed[:-1] and masked[-1] != proposed[-1]
noise = data.copy()
noise[group == 3] += 1.14
assert not inspect(noise)

# Reject a mostly missing panel, one steep roof without a step and
# an isolated spike that could have been a tree or chimney.
noise = data.copy()
noise[12, 14] = -9999
assert not inspect(noise)
assert not inspect(17.22 - 0.48 * abs(z - 13))
noise = np.full(data.shape, 13.15)
noise[10:12, 11:14] = 17.3
assert not inspect(noise)

# Multiple lower ridges share a common eave. Select the upper envelope.
q = [27, 40, 39, 15, 40, 15, -26, 38, 10, 50, 75]
values = fit.beyond(np.array([[3, 1.5], [7.5, 4], [7.5, 1.5], [16.0, 15.0]]), q)
np.testing.assert_allclose(values, [3.9, 3.8, 3.8, 2.7])
print("Upper ring, pitch, lower wings, fold independence and rejection checks passed")
