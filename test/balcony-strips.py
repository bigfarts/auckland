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
# Nine evenly spaced low pulses are stronger support on a short bay than
# a dense cluster in the middle. A single possible post, step, break, slope
# or missing outer shoulder must defeat this supplementary check.
short = [[x, 63, -308] for x in range(-208, 209, 52)]
back = [[x, -65, 298] for x in range(-190, 210, 20)]
outside = [[x, 119, -302] for x in (-123, 0, 122)]
probe = back + outside + short + [[17, 48, -298]]
state, score = decision(probe)
assert state == 'level' and score[:3] == [10, 416, -308] and score[5:] == [10, 52]
assert decision(back + short)[1] is None
assert decision(back + outside + short)[1] is None
assert decision(probe + [[40, 34, -80]])[0] == 'level'
for d, h in [(35, -117), (43, 1), (60, 33), (113, 168), (135, 60)]:
    assert decision(probe + [[40, d, h]])[1] is None
gap = [p for p in probe if p[0] != -104] + [[119, 88, -308]]
assert decision(gap)[1] is None
assert decision([p if p[0] != -104 else [-104, 65, -251] for p in probe])[1] is None
assert decision([p if p[1] != 63 else [p[0], 102, p[2]] for p in probe])[1] is None
print('Laser checks separate open air, rail, deck, roof, grade and partial views')
