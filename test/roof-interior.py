"""Synthetic survey checks. Pass the compiled roof-interior shared library."""

from importlib import import_module
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
survey = import_module('roof-interior')
scan = survey.scanner(Path(sys.argv[1]))
size = 2002
image = np.zeros((size, size, 3), dtype=np.uint8)
ring = [120, 120, 240, 120, 240, 240, 120, 240]
row = [1, ring, 120, 30, 47, 0x737373, 1, 1, 2, 0, 0x6a6a6a]


def read(r=row):
    return survey.observe(scan, image, [r])


def fits(q, r=row):
    return list(survey.choose([r], size, q[:, :3]))


image[21:41, 21:41] = [95, 97, 140]
plain = read()
assert plain[0, [0, 3, 4], 0].sum() == 16*16
assert fits(plain)[0][2] == [140, 97, 95]
v, u = np.indices((20, 20))
held = (u + 3*v) % 7 >= 5
image[21:41, 21:41][held] = [0, 255, 0]
altered = read()
assert np.array_equal(plain[:, :3], altered[:, :3])
assert fits(plain) == fits(altered)
assert altered[0, 4, 9] == altered[0, 4, 0] > 0

for tint in [0, 20, 255, (42, 143, 51), 231]:
    image[21:41, 21:41] = tint
    assert not fits(read())
missing = row.copy()
missing[5], missing[9] = 0, 1
assert fits(read(missing), missing)[0][1] == 'fallback'
bright = row.copy()
bright[5], bright[10] = 0xf0f0f0, 0xcbcbcb
image[21:41, 21:41] = 240
assert fits(read(bright), bright)[0][3] == [212]*3
image[21:41, 21:41] = 255
assert not fits(read(bright), bright)
image[21:41, 21:41] = 91
image[26:36, 26:36] = 148
assert not fits(read())
print('Verified interior coordinates, withheld pixels, palette, glare and coverage checks')
