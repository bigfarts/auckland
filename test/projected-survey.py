"""Synthetic blank bay, measured driveway and disjoint check pixels."""
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
from projected_ends import analyse, verify

q = dict(sign=0, face=[30, 30, 0, 1, 6, 10, 3], ring=[270, 300, 330, 300, 330, 215, 270, 215],
         t0=0, end=[30, 40])
grass = np.full((118, 118, 3), [47, 137, 52], np.uint8)
ground = np.full((70, 70), 27., np.float32)
surface = ground.copy()
y, x = np.mgrid[:70, :70]
surface[y < 30] += 3.6
j, i = np.mgrid[:116, :116]


def apron(centre, half):
    photo = grass.copy()
    photo[1:-1, 1:-1][((j+.5)*.6 > 30) & (abs((i+.5)*.6-30-centre) < half)] = [170, 172, 169]
    return photo


broad = apron(0., 2.48)
bay = analyse(q, broad, ground, surface)
assert bay and bay['width'] == 4.92 and abs(bay['t']) <= .3
slim = analyse(q, apron(.6, 1.54), ground, surface)
assert slim and slim['width'] == 2.65 and abs(slim['t']-.6) <= .31
assert not analyse(q, grass, ground, surface)
assert not analyse(q, broad, ground, ground)
assert not analyse(q, broad, ground, surface+3)
assert not analyse(dict(q, end=[34, 40]), broad, ground, surface)
assert not analyse(dict(q, ring=[270, 300, 330, 300, 330, 265, 270, 265]),
                   broad, ground, surface)
rise = np.maximum(y-30, 0)*.38
assert not analyse(q, broad, ground+rise, surface+rise)

# Change every reserved image cell to grass, reverse the roof relief
# and raise the approach. Only the validation response should change.
changed = broad.copy()
changed[1:-1, 1:-1][(i+3*j) % 5 == 4] = grass[0, 0]
other = surface.copy()
test = (x+3*y) % 5 == 4
other[test] = 57-surface[test]
assert bay == analyse(q, changed, ground, other)
scene = dict(garage=dict(x=30, z=30, nx=0, nz=1, w=4.92),
             route=dict(ax=30, az=30, bx=30, bz=40, half=2.48))
original = verify(scene, np.array([0, 0]), broad, ground, surface)
contrast = verify(scene, np.array([0, 0]), changed, ground, other)
for field in (0, 8, 10):
    assert original[field] == original[field+1] > 0
    assert contrast[field] == 0
print('Single, double, slope, footprint and withheld response checks passed')
