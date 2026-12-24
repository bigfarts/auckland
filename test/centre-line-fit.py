"""Check the subpixel centre-line estimator without any network or imagery."""
import sys
from pathlib import Path
from runpy import run_path

import numpy as np

scripts = Path(__file__).resolve().parents[1] / "scripts/auckland"
sys.path.insert(0, str(scripts))
survey = run_path(str(scripts / "centre-lines.py"))
traced = survey["traced"]
path = [1000, 1000, 3000, 1000]


def ridge(offset):
    distance = survey["across"][None, :] - np.broadcast_to(offset, (200, 1))
    return np.rint(104 + 27 * np.exp(-((distance / 0.39) ** 2))).astype("u1")


def stroke(values, points=path):
    [(dash, p)] = traced(points, [(5, 194)], [], values)
    assert not dash
    return p * 0.05


for delta in (-0.76, -0.34, 0.19, 0.54, 0.82):
    v = ridge(delta)
    # Tolerate short occlusions and ignore a bright transverse bar.
    v[45:52] = 16
    v[117:119] = 211
    points = stroke(v)
    assert np.max(abs(points[:, 1] - 50 + delta)) < 0.075
    back = stroke(v[:, ::-1], [3000, 1000, 1000, 1000])
    assert np.max(abs(back[:, 1] - 50 + delta)) < 0.075
    [(broken, p)] = traced(path, [], [80], v)
    assert broken and abs(np.linalg.norm(p[1] - p[0]) * 0.05 - 3) < 0.06
    assert np.max(abs(p[:, 1] * 0.05 - 50 + delta)) < 0.075

# Missed, unstable and alternating evidence keeps the map alignment.
for v in (np.full((200, 19), 108, "u1"), ridge(np.tile([[-0.9], [0.8]], (100, 1)))):
    assert np.allclose(stroke(v)[:, 1], 50)
# At the sheet boundary the projected ends still meet on the source axis.
[(broken, p)] = traced([0, 1000, 2000, 1000], [(0, 180)], [], ridge(0.51))
assert p[0, 1] == 1000 and p[-1, 1] == 990
print("Centre-line profile, orientation, occlusion and sheet-cut tests passed.")
