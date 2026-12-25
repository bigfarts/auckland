"""Synthetic failures for the offline shared driveway screen."""

from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
from drive_courts import fit, paired, roof

image = np.full((140, 140, 3), 186, "u1")
terrain = np.full((80, 80), 32.0)
heights = np.zeros_like(terrain)
zone = np.full((20, 20), 16)
segment = (41, np.array([20, 40]), np.diag([1, -1]), 43, zone)


def measured(photo=image, ground=terrain, raised=heights):
    return [side for side, _, _ in fit(segment, photo, ground, raised)]


assert measured() == [-41, 41]
# A single held cell on one paved shoulder can only veto the
# registration. Do not try a narrower or shorter strip around it.
bad = image.copy()
assert (72 + 2 * 62) % 5 == 1
bad[62, 72] = [45, 114, 32]
assert measured(photo=bad) == [-41]

post = heights.copy()
assert (40 + 3 * 37) % 5 == 1
post[37, 40] = 1.2
assert measured(raised=post) == [-41]
post[40, :] = 1.2
assert measured(raised=post) == []
assert measured(ground=terrain * -9999) == []
assert measured(ground=terrain + np.arange(80)[:, None] * 0.09) == []
zone[:, :] = 9
assert measured() == []

ring = [22, 35, 22, 25, 31, 25, 31, 35]
assert not roof(ring, heights)
assert not roof(ring, terrain + 9999)
assert roof(ring, heights + 4)

# Pair only neighbouring sides in the same direction, away from a
# staggered return or a separate length of the same mapped drive.
q = [20, 40, 320, 40, 310, 20, 0, 20]
assert paired(q, [60, -20, 220, -20, 210, -40, 70, -40])
assert not paired(q, [260, -20, 450, -20, 430, -40, 290, -40])
