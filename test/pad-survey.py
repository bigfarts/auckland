"""Reject grassy or misaligned pads and isolate fit/check grids."""
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
from width_survey import fit, brightness

q = dict(face=[30, 30, .6, .8, 4.92, 0, 8],
         ring=[232, 276, 296, 228, 332, 276, 268, 324], drive=[36, 38, 2.48, 3, 10])
photo = np.empty((118, 118, 3), np.uint8)
photo[:] = [55, 132, 78]
ground = np.full((70, 70), 27., np.float32)
surface = ground.copy()
z, x = np.mgrid[:70, :70]+.5
building = (x-30)*.6+(z-30)*.8 < 0
surface[building] += 3
assert fit(q, photo, ground, surface) is None

j, i = np.mgrid[:116, :116]
dx, dz = (i+.5)*.6-30, (j+.5)*.6-30
t = dx*.8-dz*.6
near = dx*.6+dz*.8 > 0
photo[1:117, 1:117][near & (abs(t-.6) < 1.51)] = [159, 157, 155]
narrow = fit(q, photo, ground, surface)
assert abs(narrow['pad'][0]-.6) < .31
assert 2.48 < narrow['pad'][1] < 3.81
assert narrow['laser'][:3] == [1, 0, 1]
card = dict(q, selection=dict(edge=[2.5, -.9, 2.1], paving=[1.3, 6.6]))
level, n, check = brightness(card, photo, ground, surface)
assert level == 157 and n >= 16 and len(check)
# A dark vehicle above grade is not evidence for dark asphalt.
parked = surface.copy()
parked[(z > 30) & (z < 32)] += 1.3
shade = photo.copy()
shade[1:117, 1:117][(dz > 0) & (dz < 2)] = [71, 71, 71]
assert brightness(card, shade, ground, parked)[0] == 157

# The reserved fifth of the image and height grid does not
# participate in the station, shape or coverage estimate.
test = (i+3*j)%5 == 4
photo[1:117, 1:117][test] = [55, 132, 78]
surface[test[:70, :70]] = 28
masked = fit(q, photo, ground, surface)
level, n, check = brightness(card, photo, ground, surface)
assert level == 157 and n and not len(check)
assert masked['check'] != narrow['check']
for name in ('near', 'far', 'pad', 'laser'):
    assert masked[name] == narrow[name]

surface[:] = ground
surface[building] += 3
photo[1:117, 1:117][near & (abs(t) < 2.66)] = [151, 153, 152]
broad = fit(q, photo, ground, surface)
assert abs(broad['pad'][0]) <= .28 and broad['pad'][1] >= 4.5
surface[30:38] = -9999
assert not fit(q, photo, ground, surface)
try:
    brightness(card, photo, ground, surface)
except ValueError:
    pass
else:
    raise AssertionError('Invalid elevations cannot confirm a surface')
print('Cross-sections and disjoint validation samples verified.')
