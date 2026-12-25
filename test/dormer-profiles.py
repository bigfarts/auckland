"""Physical controls for the optional point-cloud survey."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
models = import_module("dormer-profiles")

# A steep, symmetric parent roof, rotated away from the survey grid.
t = 83 * np.pi / 720
rotate = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
ring = np.array([[0, 0], [18, 0], [18, 10], [0, 10]]) @ rotate
offset = -ring.min(0)
ring += offset
r = [0] * 13
r[3] = 33
t0 = round(offset @ rotate[1] * 10) + 50
r[12] = [83, 90, 40, -10, 220, t0]
record = (np.zeros(2), ring, ("tile", "page", 0, 0, r))
height = models.clouds.roof(ring, 0, r)[0]
rng = np.random.default_rng(347)
local = np.mgrid[0.2:17.8:0.137, 0.2:9.8:0.137].reshape(2, -1).T
local += rng.normal(0, 0.027, size=local.shape)
xy = np.round(local @ rotate + offset, 3)
parent = height(xy)
across = np.abs(local[:, 0] - 6.7)
up = local[:, 1] - 1.78
box = (up >= 0) & (up <= 2.54) & (across <= 1.19)
noise = rng.normal(0, 0.018, len(parent))


def candidate(y, disturb=False):
    observations = np.maximum(parent, y) + noise
    if disturb:
        observations[models.clouds.groups(xy) == 4] += 1.8
    cloud = np.rint(np.column_stack((xy, observations)) * 1000).astype(np.uint16)
    return models.trial(record, cloud, Counter())


gabled = np.where(box, 6.6 - 0.86 * across, 0)
fit = candidate(gabled)
assert fit and len(fit[4]) == 1
x, z, tick, half, peak, slope, grade, _ = fit[4][0]
assert np.linalg.norm(0.01 * np.array([x, z]) - np.array([6.7, 1.78]) @ rotate - offset) < 0.1
assert tick == 443 and abs(half - 119) < 8 and abs(peak - 660) <= 2
assert abs(slope - 86) <= 4 and grade == 90

# Only the reported metrics may change when the reserved points move.
perturbed = candidate(gabled, True)
assert fit[:5] == perturbed[:5]
assert fit[5][0][:2] == perturbed[5][0][:2]
assert fit[5][0][2] != perturbed[5][0][2]

assert candidate(parent) is None
assert candidate(np.where(box, parent + 0.23, 0)) is None  # flush mounted panel
assert candidate(np.where(box, 6.42, 0)) is None  # box
assert candidate(np.where(box, 5.4 + 0.43 * up, 0)) is None  # tilted array
assert candidate(np.where(box & (across < 0.35) & (up < 0.69), 6.28, 0)) is None  # stack
assert candidate(np.where(box, 6.35 - 0.93 * across + 0.23 * up, 0)) is None  # rising ridge
assert candidate(np.where(box & (local[:, 0] < 6.7), gabled, 0)) is None  # one face
print("Twin-pitch control, blind partition and negative cases passed.")
