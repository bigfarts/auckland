"""Test obstruction, ground cover and held-out survey cells."""

from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
from planted_drives import measure, supports

q = {'edge': [14.42, 14.07, 0, 1, 2.65], 'floor': 315, 'drive': [14.42, 25.1, 1.545, 3.8, 10]}
origin = np.array([0, 0])
ground = np.full((40, 40), 31.5)
surface = ground.copy()
surface[8:14] = 35.2
surface[16:18] = 32.64
photo = np.empty((70, 70, 3))
photo[:] = [77, 138, 69]


def survey(height, image=photo):
    return measure(q, origin, ground, height, image)


original = survey(surface)
assert supports(q, original)
assert not supports(dict(q, hint=2), original)

# Held squares can change the report, never the accepted section.
j, i = np.indices(surface.shape)
height = np.where((i + 3 * j) % 5 == 4, 41, surface)
j, i = np.indices(photo.shape[:2]) - 1
image = np.where(((i + 3 * j) % 5 == 4)[:, :, None], 145, photo)
check = survey(height, image)
assert supports(q, check)
assert check['held'] != original['held']
for name in ['span', 'roof', 'rgb']:
    assert check[name] == original[name]

# A low isolated return, grass, overhead crown, hard driveway or a
# missing house can never establish the required occupied section.
for level in [31.58, 35.8]:
    height = surface.copy()
    height[16:18] = level
    assert not supports(q, survey(height))
height = surface.copy()
height[16:18, :14] = height[16:18, 15:] = 31.5
assert not supports(q, survey(height))
height = surface.copy()
height[:14] = 31.5
assert not supports(q, survey(height))
assert not supports(q, survey(surface, np.full_like(photo, 145)))
print('Planted strips verified')
