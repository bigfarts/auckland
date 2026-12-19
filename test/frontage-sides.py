"""Counterexamples for low boundary inference. Run with the survey environment."""

from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
from frontage_sides import bright, repeated, returns

# A measured street boundary resting on a low lawn. Grid columns sample
# the inner and outer shoulders of the line in metres. Station pitch .48 m.
steps = 40
length = steps * 0.48
top = np.zeros((steps, 7))
top[:, 3] = 1.27
photo = np.full((steps, 5, 3), 102, dtype=np.uint8)
photo[:, 2] = 204
tone = 36

for survey in [bright, lambda width, heights, colours: repeated(width, heights, colours, tone)]:
    assert len(survey(length, top, photo)) == 1
    # Flat van roofs and narrow lines that turn into parked vehicles.
    for n in (3, steps):
        raised = top.copy()
        raised[8 : 8 + n, 1:6] = 1.27
        assert not survey(length, raised, photo)
    # Small kerbs, low planters and vegetated boundaries under shade.
    assert not survey(length, top * 0.33, photo)
    shrubs = photo.copy()
    shrubs[:, 1:4] = (62, 130, 74)
    assert not survey(length, top, shrubs)
    # Preserve a walkway even with only two consecutive low stations.
    path = top.copy()
    path[19:21] = 0
    opening = survey(length, path, photo)
    assert len(opening) == 2 and opening[0][1] <= 92 and opening[1][0] >= 100

# A continuous high strip over a broad, evenly bright crossing may be
# a survey-era gate. Leave the whole drive free, even at its edges.
drive = photo.copy()
drive[17:23] = 176
for parts in (repeated(length, top, drive, tone), bright(length, top, drive)):
    assert len(parts) == 2 and parts[0][1] <= 81 and parts[1][0] >= 111

# Native returns in centimetres along the guide give two separate surfaces.
upright = np.array(
    [
        [x, x % 7 - 3, h, 1]
        for x in range(0, 2300, 13)
        if not 923 <= x <= 1261
        for h in (50 + x % 23, 142 + x % 7, 146 + x % 7)
    ]
)
parts = returns(upright, 23)
assert len(parts) == 2 and parts[0][1] <= 93 and parts[1][0] >= 126
assert not returns(upright[upright[:, 2] > 100], 23)
print("Confirmed separate faces, clear walking and driveway gaps, no van, hedge or low planter.")
