"""Synthetic controls for the Auckland two-epoch roof registration."""
from pathlib import Path
import sys
from importlib import import_module
from collections import Counter
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
roofs = import_module("recent-roofs")
dates = import_module("mapped-starts")
for tag, year in [("1877", 1877), ("1974-05", 1974), ("2000-02-29", 2000),
                  ("1980s", None), ("ca. 2001", None), ("2001-02-29", None),
                  ("2028", None), ("1910/1920", None), ("1981-03-04;1982", None)]:
    assert dates.year(tag) == year

ground = np.zeros((96, 96), dtype="float32") + 18
old = ground.copy()
now = ground.copy()
now[20:31, 37:46] += 3.8
ok = np.ones_like(old, dtype=bool)
flags = np.ones_like(old, dtype="uint8")
row = [-169251755010, 9765, 1, 180, 29, 45, 1, 0,
       [370,200,370,310,460,310,460,200], []]


def visit(record=row):
    return list(roofs.proposals([record], "-3_4", (old, ok, flags), now, ground, Counter()))


assert visit() == [["-3_4", *row[:3], -3558.5, 4825.5, 63, 0, 0, 0, 3.8, 3.8, 3.8, 1, 1]]
assert not visit(roofs.displaced(row, 140, 0))
assert not visit([*row[:7], 1, *row[8:]])
assert not visit([*row[:9], [[390,230,420,230,420,240,390,240]]])
ok[24, 42] = False
assert not visit()
ok[24, 42] = True
flags[24, 42] = 2  # no single older flight covers the site
assert not visit()
flags[24, 42] = 3
assert visit()
for shape, y in [((slice(None), slice(None)), .87),  # district-wide grade change
                 ((slice(None), slice(None)), -1.6),
                 ((slice(23, 25), slice(40, 43)), 3.55),  # smaller roof
                 ((24, 41), 2.1)]:  # isolated potential tree
    old[shape] = ground[shape] + y
    assert not visit()
    old[shape] = ground[shape]
now[21:27, 38:42] -= 3.8
assert not visit()  # an incomplete present roof
print("Verified earlier ground, multiple surveys, voids, grade, displaced and partial roofs")
