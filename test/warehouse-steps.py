"""Synthetic controls for stepped commercial roofs and withheld cells."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
steps = import_module('warehouse-steps')
j, i = np.mgrid[:90, :90]
withheld = (i + 3 * j) % 5 == 4
dem = np.full(i.shape, 5.0)
steps.photo = lambda key: np.full((160, 160, 3), 151)
accepted = 0
for angle in [0, 0.2, 0.62, 1.02, 1.55, 2.1]:
    c, s = np.cos(angle), np.sin(angle)
    rot = np.array([[c, -s], [s, c]])
    ring = (
        np.rint((45 + np.array([[-22, -14], [22, -14], [22, 14], [-22, 14]]) @ rot.T) * 10)
        .astype(int)
        .ravel()
        .tolist()
    )
    r = [2, ring, 50, 84, 84, 6, 1, 0, 0, 0, 0, 0, [[0, 0, 0]]]
    x, z = (np.c_[i.ravel() + 0.5 - 45, j.ravel() + 0.5 - 45] @ rot).T.reshape(2, *i.shape)

    def fit(values):
        return steps.evidence(r, dem + values, dem, '0_0', Counter())

    roof = np.where(x < 5, 8.4, 3.6)
    a = fit(roof)
    assert a and a[0][1:3] == [36, 84]
    changed = fit(np.where(withheld, -9999.0, roof))
    assert changed and changed[0] == a[0]
    assert np.array_equal(a[1], changed[1]) and np.array_equal(a[2], changed[2])
    assert np.all(withheld[a[2], a[1]])
    accepted += 1
    for wrong in [
        8.4,
        3.6,
        0.0,
        8.4 - 0.22 * abs(x),
        5.7 - 0.12 * x,
        np.where(x < 5, 8.4, 7.7),
        np.where(abs(z) < 1.4, 8.4, 3.6),
        np.where((x < 0) & (z > 0), -9999.0, roof),
        np.where((np.floor(z / 3) % 2) == 0, 8.4, 3.6),
    ]:
        assert not fit(wrong)
steps.photo = lambda key: np.broadcast_to([65, 112, 54], (160, 160, 3))
assert not fit(roof)
print('Confirmed', accepted, 'rotations and withheld perturbations')
