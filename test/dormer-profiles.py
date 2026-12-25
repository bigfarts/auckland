"""Physical controls for the optional point-cloud survey."""

from collections import Counter
from importlib import import_module
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
models = import_module("dormer-profiles")
repeats = import_module("dormer-repeats")
priority = import_module("dormer-priority")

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
# A scan gap separates the two predicted slopes. A projected search can
# recover the crest while the normal guard still tests both its flanks.
keep = across > 0.29
cloud = np.rint(np.column_stack((xy, np.maximum(parent, gabled) + noise)) * 1000).astype(np.uint16)
counts = Counter()
recovered = models.trial(record, cloud[keep], counts)
assert recovered and counts["by section"] == 1
assert abs(recovered[4][0][4] - 660) <= 3

# A measured neighbour is useful only with both actual falls and a
# matching independent aerial pattern. Check both requirements separately.
second = np.abs(local[:, 0] - 12.7)
repeat = np.where((up >= 0) & (up <= 2.54) & (second <= 1.19), 6.6 - 0.86 * second, 0)
two = np.maximum.reduce([parent, gabled, repeat]) + noise
pair = np.rint(np.column_stack((xy, two)) * 1000).astype(np.uint16)
with patch.object(repeats, "match", return_value=None):
    assert not list(repeats.peers(record, pair, fit[4], None))
with patch.object(repeats, "match", return_value=True):
    assert not list(repeats.peers(record, cloud, fit[4], None))
    rows = list(repeats.peers(record, pair, fit[4], None))
    assert len(rows) == 1
    offset2 = np.array(rows[0][0][:2]) * 0.01 - np.array([12.7, 1.78]) @ rotate - offset
    assert np.linalg.norm(offset2) < 0.15
    keep = models.clouds.groups(xy) != 4
    assert next(repeats.peers(record, pair[keep], fit[4], None))[0] == rows[0][0]
    pair[~keep, 2] += 1200
    assert next(repeats.peers(record, pair, fit[4], None))[0] == rows[0][0]

# Repeating texture everywhere and a plain uniform field must both
# provide insufficient evidence even when the two centres look alike.
field = rng.uniform(45, 205, (112, 228, 3))
field[:, 114:] = field[:, :114]
a, b = np.array([34.0, 54.0]), np.array([148.0, 54.0])
args = (a, b, np.array([1.0, 0]), np.array([0.0, 1]), 1.15, 2.42)
at, away = repeats.pixels(field, *args)
assert at > 0.99 and away < 0.5
assert repeats.pixels(np.full_like(field, 105), *args) is None
stripes = np.tile(field[:, :6, :], (1, 38, 1))
at, away = repeats.pixels(stripes, *args)
assert at - away < 0.01
# The coarse grid only ranks tiles. Two similar rises are stronger than
# one. Missing coverage or a solitary spike is insufficient.
flat = np.array([[0, 0], [18, 0], [18, 10], [0, 10]], dtype=float)
roof = r.copy()
roof[12] = [0, 90, 40, -1, 181, 50]
grid_record = (np.zeros(2), flat, ("tile", "page", 0, 0, roof))
zz, xx = np.mgrid[0.5:10, 0.5:18]
base = models.clouds.roof(flat, 0, roof)[0](np.column_stack([xx.ravel(), zz.ravel()])).reshape(xx.shape)


def score(raster):
    src = SimpleNamespace(
        width=18,
        height=10,
        bounds=SimpleNamespace(left=1756000, top=5919600),
        read=lambda *args, **kwargs: np.ma.array(raster),
    )
    return priority.quality(grid_record, src)


def raised(grid, x):
    cover = np.where((zz >= 1.5) & (abs(xx - x) < 1.2) & (zz < 4.5), 6.6 - 0.86 * abs(xx - x), 0)
    return np.maximum(grid, cover)


spike = base.copy()
spike[1, 5] += 1.65
single = raised(base, 5.5)
assert score(base) == score(spike) == 0
assert score(np.ma.masked_all_like(base)) is None
assert score(raised(single, 12.5)) > score(single) > 0
print("Twin-pitch controls, tile ranking, repeated sections and negative cases passed.")
