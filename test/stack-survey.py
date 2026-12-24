"""Small synthetic controls for the two observation grids."""

from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
from stack_surface import score, classify

centre = 15.5
row = np.array([[7, 0, centre, centre, 1, 0, 10, 3, 1, 0]], float)
j, i = np.mgrid[0:32, 0:32]
roof = 10 + .12*(i-15) - .19*(j-15)
colour = np.full((60, 60, 3), 138, np.uint8)


def passes(r=row, surface=roof, image=colour):
    return tuple(bool(mask[0]) for mask in classify(r, score(r, image, surface)))


assert passes() == (True, True, True)
for z in [11.23, -9999, np.nan]:
    surface = roof.copy()
    surface[15, 15] = z
    assert not passes(surface=surface)[2]
for channel in range(3):
    image = colour.copy()
    # Colour atlas has a one-pixel collar.
    image[26, 26, channel] += 23
    assert not passes(image=image)[2]

shifted = row.copy()
shifted[0, 2] += .42
assert not passes(shifted)[0]
shifted[0, 2] -= .42
shifted[0, 7] = 2.06
assert not passes(shifted)[0]

# The adjacent cell on the left is reserved for the second check.
surface = roof.copy()
surface[15, 14] += .38
assert passes(surface=surface) == (True, True, False)
print('Stack survey controls passed')
