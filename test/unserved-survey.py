"""Synthetic plans, known heights, and disjoint fit/check cells."""
from pathlib import Path
import sys

import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
from unserved_survey import measure

q = dict(shutter=[20, 20, 0, 1, 4.92, 0], ring=[160, 100, 240, 100, 240, 200, 160, 200],
         obstacle=[])
photo = np.empty((85, 85, 3), np.uint8)
photo[:] = [66, 125, 85]
ground = np.full((60, 60), 25., np.float32)
surface = ground.copy()
surface[10:20, 16:24] += 5
garden = measure(q, photo, ground, surface)
assert garden['roof'][1:] == [1, 5] and garden['relief'][1:] == [1, 0, 0]
assert garden['yard'][1:4] == [1, 1, 0] and garden['tone'][1] > .4
assert garden['check'][4] == garden['check'][5] > 0

# Alter the reserved fifth only. The surveyed shape, candidate
# features and colour decisions must remain identical.
j, i = np.mgrid[:60, :60]
test = (i+3*j) % 5 == 4
surface[test] = 27
photo[1:61, 1:61][test] = [141, 141, 141]
mixed = measure(q, photo, ground, surface)
for k in ('roof', 'relief', 'yard', 'tone', 'blocks'):
    assert garden[k] == mixed[k]
assert mixed['check'][2] == 0 and mixed['check'][4] == 0
assert mixed['check'][6] == mixed['check'][7] > 0

# A superficially green, grey driveway must fail the excess green test.
photo[:] = [119, 132, 126]
tinted = measure(q, photo, ground, surface)
assert tinted['yard'][1] == 1 and tinted['tone'][0] < .18

# The slab is only blocked if there is no centre anywhere across it.
surface[21:30, 13:27] = 29
q['obstacle'] = [[123, 777, [130, 210, 270, 210, 270, 300, 130, 300]]]
wall = measure(q, photo, ground, surface)['blocks'][0]
assert wall[:2] == [123, 777] and 1 < wall[2] < 1.16
assert wall[4] == 1 and wall[8] == 4 and wall[9] == wall[10] > 0
q['obstacle'] = [[123, 777, [130, 210, 200, 210, 200, 300, 130, 300]]]
assert not measure(q, photo, ground, surface)['blocks']
surface[20:26] = -9999
assert measure(q, photo, ground, surface) is None
print('Approach and neighbouring obstruction samples verified.')
