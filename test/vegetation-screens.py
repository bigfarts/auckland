"""Exercise low laser measurements without the flight archive.

Run python test/vegetation-screens.py from the app root.
"""
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
from vegetation_screens import fit


def detect(points):
    return list(fit(points, 21.6))


# Three returns per decimetre. Withholding 20 percent must still leave a
# continuous broad shelf, even with one stronger overhanging branch.
rng = np.random.default_rng(867)
s = np.arange(0, 2160, 3)
v = rng.integers(-86, 34, len(s))
h = rng.integers(135, 170, len(s))
points = np.column_stack((s, v, h, s*0+4, s*0+2, s*0+1800))
branch = points[(s > 950) & (s < 1050)] + [0, -36, 126, 1, 0, 0]
rows = detect(np.vstack([points, branch, branch]))
assert len(rows) == 1
a, b, shift, width, level, rank = rows[0]
assert a < .15 and b > 21.45 and -.4 < shift < -.1 and .75 < width < 1.2
assert 1.4 < level < 1.65 and rank == 1

# A real break separates the two sides of a driveway.
rows = detect(points[(s < 900) | (s > 1240)])
assert len(rows) == 2 and rows[0][1] <= 9 and 12.4 <= rows[1][0]

# Narrow screens, planar tops, short clusters, dark returns and roofs
# do not become hedges. A broad but unsupported subset is not enough.
for column, value in ((1, v // 5), (2, 155), (5, 610), (3, 6)):
    control = points.copy()
    control[:, column] = value
    assert not detect(control)
assert not detect(points[:140])
hold = (17*s + 23*v + 29*h) % 5 == 0
assert not detect(points[~hold])
print("Clipped-hedge fit, passage and six negative controls passed")
