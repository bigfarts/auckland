"""python3 test/shoulder-lines.py"""

from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
from shoulder_fit import continuous, measure
from shoulder_kerbs import estimate


def profile():
    p = np.empty((1600, 115, 3), dtype="u1")
    p[:] = [102, 106, 112]
    return p


# A clipped way and an aligned median split do not, on their own,
# create crossing roads. Reject wrong-way forks or any transverse arm.
stem = ("Road", 0, -100, 0)
through = ("Road", 0, 100, 6)
outward = ("Road", 1, 100, 23)
inward = ("Road", -1, 100, -20)
assert continuous([stem, through])
assert continuous([stem, inward, outward])
assert not continuous([stem, ("Other", 0, 100, 6)])
assert not continuous([stem, ("Road", 0, 0, 100)])
assert not continuous([stem, inward, ("Road", -1, 100, 20)])
assert not continuous([stem, inward, outward, through])
assert not continuous([stem, outward])

p = profile()
assert not list(measure(p))
# Symmetric white rails and a separate concrete channel. The detector
# must not count the bright transition to the grass as a fifth rail.
for sign in (-1, 1):
    for d in (21, 32):
        p[:, 57 + d * sign] = [191, 194, 196]
    p[:, 57 + 45 * sign] = [165, 169, 161]
    p[:, 57 + 46 * sign :: sign] = [132, 146, 120]
lines = list(measure(p))
assert len(lines) == 4 and all(q.kind == "white" for q in lines)
assert sorted(round(np.median(q.offsets) * 100) for q in lines) == [
    -480,
    -315,
    315,
    480,
]
row = [17, 4, 978, 2, 896, 50, "Two-way", [1000, 2000, 10600, 2000]]
clips = [[0, 0, row]]
assert estimate(p, lines, row, clips)[0] == 1350
assert estimate(p, lines[:3], row, clips) is None
assert estimate(p, lines, row, clips * 2) is None
assert estimate(p, lines, [17, 4, 978, 2, 128, 50, "No walks", row[-1]], clips) is None

# Do not draw across a side street, or bridge yellow gaps with a
# continuous stroke. A lone warm patch is not a row of paint.
p = profile()
p[40:230, 77] = [177, 181, 181]
p[320:470, 77] = [177, 181, 181]
p[80:84, 30] = [189, 163, 107]
found = list(measure(p))
assert len(found) == 2 and all(q.kind == "white" for q in found)
assert all(q.end <= 230 or q.start >= 320 for q in found)
for a in range(500, 580, 10):
    p[a : a + 4, 30] = [189, 163, 107]
yellow = [q for q in measure(p) if q.kind == "amber"]
assert len(yellow) == 8
assert all(
    q.start >= 500 and len(q.offsets) == 4 and np.all(q.offsets < 0) for q in yellow
)
print("Shoulder detection and conservative width gates match.")
