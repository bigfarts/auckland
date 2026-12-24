"""Exercise road marking decisions without imagery, map downloads or caches."""

from pathlib import Path
from runpy import run_path
import numpy as np

survey = run_path(str(Path(__file__).resolve().parents[1] / "scripts/auckland/centre-gaps.py"))
merge, blank, intervals = (survey[key] for key in ("merge", "blank", "intervals"))


def clip(x, points, flags=128, lanes=2):
    return [x, 0, [1, 5, 750, lanes, flags, 50, "test", [v for u in points for v in ((u - x) * 20, 0)]]]


a = clip(0, [1100, 1200, 1250])
b = clip(1200, [1200, 1250, 1300])
assert merge([b, a])[:, 0].tolist() == [1100, 1200, 1250, 1300]
for wrong in [
    clip(1200, [1200, 1300]),  # disagreement at a shared vertex
    clip(1200, [1300, 1400]),  # no overlap
    clip(1200, [1250, 1250]),  # degenerate
    clip(1200, [1250, 1300], flags=129),  # one way
    clip(1200, [1250, 1300], lanes=3),
]:
    assert merge([a, wrong]) is None

# Coarse search must reject regular faint dashes, even off centre.
street = np.full((200, 29, 3), 90, np.uint8)
assert blank(street)
street[np.arange(200) % 20 < 6, 11] = 108
assert not blank(street)

# Fine search must leave interruptions in place, with a clean length
# requirement on both sides. The masks are in decimetres.
asphalt = np.full((800, 45), 90, np.uint8)
assert len(intervals(asphalt)) == 1
for level in [0, 31, 196]:
    hidden = asphalt.copy()
    hidden[350:450] = level
    left, right = intervals(hidden)
    assert left[1] < 530 and right[0] > 670
for column in (9, 22, 36):
    markings = asphalt.copy()
    markings[390:412, column] = 110
    left, right = intervals(markings)
    assert left[1] < 585 and right[0] > 618
    markings[np.arange(800) % 67 < 20, column] = 110
    assert not intervals(markings)
print("Centre gaps respect clips, faint paint, occlusion and missing coverage.")
