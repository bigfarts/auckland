"""Colour selectivity on synthetic horizontal plates."""

from importlib import import_module
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
tones = import_module('warehouse-tones')
box = [60, 60, 420, 60, 420, 420, 60, 420]
high = [200, 150, 365, 150, 365, 360, 200, 360]
row = [1, box, 155, 50, 50, 0x939595, 6, 1, 0, '', [[85, high]], []]
j, i = np.mgrid[0:90, 0:90]
upper = (i >= 34) & (i <= 61) & (j >= 26) & (j <= 60)
base = np.full((90, 90, 3), 198, np.uint8)
image = base.copy()
image[upper] = [94, 101, 104]
first = tones.inspect(image, row)
assert first and first[1][0] > first[2][0] + 56
altered = image.copy()
altered[((i - 1) + 3 * (j - 1)) % 5 == 4] = 0
assert tones.inspect(altered, row)[:3] == first[:3]
for rgb in ([0, 0, 0], [255, 255, 255], [198, 198, 198], [47, 95, 62]):
    copy = base.copy()
    copy[upper] = rgb
    assert tones.inspect(copy, row) is None
shadow = image.copy()
shadow[~upper] = 56
assert tones.inspect(shadow, row) is None
print('Stable pair, withheld mutation, clipping, greenery and shadow controls passed')
