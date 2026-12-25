"""The two notches are measured from training returns only."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
plan = import_module("roof-storey")


def heights(u, v):
    main = (u < 14) & (v > 2)
    high = main & ~((u < 4) & (v < 6)) & ~((u > 10) & (v > 11))
    return np.where(high, 5.87, 2.79)


def samples(scale):
    u, v = np.indices((16 * scale, 15 * scale))
    u = (u.ravel() + 0.5) / scale
    v = (v.ravel() + 0.5) / scale
    return np.column_stack([50 + u, 50 - v, heights(u, v)])


row = [7, [500, 500, 660, 500, 660, 350, 500, 350], 0, 28, 59, 1, 1, 0, None, 0, 1, None, 2.8]
x, z, h = samples(1).T
cells = np.column_stack([np.floor(x) + 1200 * np.floor(z), np.rint(h * 1000)]).astype(int)
cloud = samples(3)
stats = Counter()
fit = plan.trial(row, cells.ravel(), stats, laser=cloud)
assert fit and stats["corner"] == 2, stats
angle, boxes, joints, planes = fit[4]
assert angle == 0 and joints
xy = np.column_stack([x - 50, 50 - z])
predicted = plan.heights(xy, plan.assign(xy, boxes), planes)
assert np.max(abs(predicted - h)) < 0.001

# Every training and validation height in the coarse grid can be
# changed without moving a return-based fit. The dense check cells
# are never used for positioning a step or estimating a pitch.
fold = (np.floor(x) + 3 * np.floor(z)) % 5
cells[fold != 4, 1] = 0
held = (np.floor(cloud[:, 0]) + 3 * np.floor(cloud[:, 1])) % 5 == 4
cloud[held, 2] = 11
assert fit == plan.trial(row, cells.ravel(), Counter(), laser=cloud)
cells[fold == 4, 1] += 800
shift = plan.trial(row, cells.ravel(), Counter(), laser=cloud)
assert shift[:5] == fit[:5] and shift[5][:2] == fit[5][:2] and shift[5][2][2] == 0.8
assert plan.trial(row, cells.ravel(), Counter(), laser=cloud[::30]) is None
print("Two recesses resolved, both final groups independent of the fitted shape")
