"""Synthetic controls for the shutter survey. No external data."""

from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
from shutter_points import accepted, barrier, controls


# An isolated echo cannot complete an otherwise missing centre span.
u = np.array([-1.12, -0.9, -0.85, -0.78, 0, 0.78, 0.84, 1.09, 1.28])
gap, pair = barrier(u, np.full_like(u, 2.5), np.ones_like(u, dtype=bool), 2.65)[:2]
assert gap < 1.05 and pair > 1.3

# South-facing shutter. A consistent low hedge and a genuine roof.
q = {'key': '0_0', 'edge': [15.16, 14.91, 0, 1, 2.65], 'floor': 350}
ground = np.full((48, 48), 35.0)
image = np.empty((84, 84, 3))
image[:] = [90, 132, 86]
u, v = np.mgrid[-1.4:1.5:0.17, -3.3:5.1:0.21].reshape(2, -1)
plant = (v >= 2) & (v <= 3)
code = np.where(v < 0, 6, np.where(plant, 4, 2))
height = np.where(v < 0, 38.4, np.where(plant, 36.21, 35.03))
points = np.column_stack([u, v, height, code])
original = controls(q, points, ground, image)
assert accepted(original)
assert original['val'][4] and original['rgb'][10]

# Manipulate only withheld cells, keeping every echo in the same
# reserved half-metre square together.
x, z = q['edge'][:2]
hold = (np.floor((u + x) * 2) + np.floor((v + z) * 2) * 3) % 5 == 4
noise = points.copy()
noise[hold, 2:] = [35.01, 2]
j, i = np.indices(image.shape[:2]) - 1
paved = np.full_like(image, 150)
changed = np.where(((i + j * 3) % 5 == 4)[:, :, None], paved, image)
check = controls(q, noise, ground, changed)
assert accepted(check) and check['val'][3] == 0 and check['rgb'][10] == 0
assert check['roof'] == original['roof'] and check['band'] == original['band']
assert check['rgb'][:9] == original['rgb'][:9]

# Reject overhead crowns, ground cover, an unclassified object in the
# approach and vegetation flanking a usable gap.
for h, k in [(38.0, 5), (35.19, 3), (36.1, 1), (36.1, 6)]:
    other = points.copy()
    other[plant, 2:] = [h, k]
    assert not accepted(controls(q, other, ground, image))
other = points.copy()
other[plant & (abs(u) < 0.9), 2:] = [35.02, 2]
assert not accepted(controls(q, other, ground, image))
assert not accepted(controls(q, points, ground, paved))
other = points.copy()
other[v < 0, 2:] = [35.01, 2]
assert not accepted(controls(q, other, ground, image))
print("Shutter controls passed")
