"""Verify photo registration, scale, sign and disjoint plan groups."""

from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
grid = import_module("flight-grid")
kernel = grid.library(Path(sys.argv[1]) / "flight.so")
image = np.full((2002, 2002, 3), 62, dtype="u1")
labels = np.zeros((1200, 1200), "i4")
heights = np.zeros(labels.shape, "f")
ids = [0]

# X east, Z south. Upper edges on multiples of three metres align
# exactly to the 60 cm image. There is one collar pixel on each side.
for x in range(120, 432, 24):
    for z in range(120, 432, 24):
        i = len(ids)
        ids.append(i)
        h = 5 if i % 3 else 10
        labels[z : z + 12, x : x + 15] = i
        heights[z : z + 12, x : x + 15] = h
        a = 1 + round((x + 0.24 * h) / 0.6)
        b = 1 + round((z - 0.12 * h) / 0.6)
        image[b : b + 20, a : a + 25] = 185
ids = np.array(ids, "i8")
raw = grid.scores(image, heights, labels, len(ids), kernel)
summary, targets, _ = grid.fit(raw, ids)
main = summary[summary[:, 0] == 84][0]
assert len(targets) > 18
assert np.linalg.norm(main[1:3] - [0.24, -0.12]) < 0.018
assert main[3] > 0.04 and main[4] < 0.024 and main[5] < 0.024
# Reverse every validation plan's photo profile. Its own estimate
# should change and the calibrated field must stay bit-identical.
flipped = raw.copy()
hold = np.isin(ids, targets[:, 0])
flipped[hold, 6:] = flipped[hold, 6:][:, ::-1]
same, reserve, _ = grid.fit(flipped, ids)
assert np.array_equal(summary, same)
assert np.linalg.norm(np.median(reserve[:, 6:8], 0) - [-0.24, 0.12]) < 0.018
print("Synthetic roof projection", main[1:3], "independent controls", len(reserve))
