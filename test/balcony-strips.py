"""Synthetic boundary checks for the measured outer slab strip."""
from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
strip = import_module('balcony-strips').strip_test

# First-floor landing at 3.1 m, 5 m wide, with 20 echoes on the roof
# and on open ground. The material and location play no role.
row = ['0_0', 1, 0, 150, 58, 72, 1, 2, [100, 100, 18.1, 1, 0, 5]]
roof = [[x, -65, 298] for x in range(-190, 210, 20)]
bare = [[x, 60 + x % 43, -308] for x in range(-190, 210, 20)]


def decision(pts):
    stats = Counter()
    score = strip(row, np.array(pts), stats)
    return next(iter(stats)), score


margins = [[t, d, -292] for d in (44, 115) for t in (-112, 0, 112)]
assert decision(roof + bare)[0] == 'margin'
roof += margins
state, score = decision(roof + bare)
assert state == 'matched' and score[0] == len(bare)
assert decision(bare)[0] == 'roof'
assert decision(roof + bare[:8])[0] == 'sparse'
assert decision(roof + [[x, d, h] for x, d, h in bare if abs(x) > 50])[0] == 'narrow'
assert decision(roof + [[x, d, -120] for x, d, h in bare])[0] == 'grade'
for d, h in [(45, -88), (72, -10), (104, 16), (117, 110), (128, 160)]:
    assert decision(roof + bare + [[94, d, h]])[0] == 'occupied'
print('Laser checks separate open air, rail, deck, roof, grade and partial views')
