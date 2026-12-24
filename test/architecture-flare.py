"""A real break in pitch needs more support than high perimeter points."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
flare = import_module("roof-flare")


def model(angle=0, hip=False):
    # 20 x 12 m roof on the same decimetre plan lattice as the archive.
    turn = angle * np.pi / 720
    c, s = np.cos(turn), np.sin(turn)
    ring = np.array([[0, 0], [0, 120], [200, 120], [200, 0]]) @ np.array([[c, s], [-s, c]])
    ring = np.rint(ring).astype(int) + [420, 330]
    x, z = ring[0] - ring.min(axis=0)
    start = round(x * c + z * s)
    ridge = round(60 + z * c - x * s)
    inset = 54 if hip else -1
    pitch = [angle, 48, 23, start + inset, start + 200 - inset, ridge]
    row = [1, ring.ravel().tolist(), 352, 29, 52, 1, 1, 1 if hip else 2, pitch, 2068, 17, None, 2.9]
    i, j, _ = flare.sample(row, np.zeros((90, 90)))
    d, face, _, v = flare.radial(row, i + 0.5, j + 0.5)
    level = 38.1
    old = level + np.maximum(-0.2068, 2.3 - 0.48 * d)
    new = np.maximum(old, level + 1.5 - 0.21 * d)
    return row, i, j, d, face, v, old, new


class TestPitch(unittest.TestCase):
    def test_registration(self):
        for angle in [0, 51, 193, 304]:
            for hip in [False, True]:
                row, i, j, d, _, _, old, new = model(angle, hip)
                self.assertTrue(flare.eligible(row))
                noise = 0.015 * np.sin(i * j)
                known = flare.proposal(row, (i, j, new + noise), Counter())
                self.assertIsNotNone(known)
                self.assertEqual(known[10], [29, 52, *row[8], 21, 15, *row[8][3:]])
                # Changing only reporting cells must never change any
                # proposed geometry, training errors or gate outcome.
                group = (i + 3 * j) % 5
                changed = flare.proposal(row, (i, j, new + noise + 8 * (group == 4)), Counter())
                self.assertEqual(changed[:11], known[:11])
                self.assertEqual(changed[11][:12], known[11][:12])
                self.assertNotEqual(changed[11][12:16], known[11][12:16])

    def test_abstain(self):
        row, i, j, d, face, v, old, new = model(36)
        failures = [
            old,
            old + 0.06 * np.sin(i * 13 + j),
            38.1 + np.maximum(-0.2068, 2.25 - 0.362 * abs(v - 0.07)),
            np.where((i + 3 * j) % 5 == 3, old, new),
            np.where(face == 0, new, old),
            np.where((i < 49) & (d > 3.5), old + 1.18, old),
            np.where(d < 3.55, old, 38.7),
        ]
        for heights in failures:
            self.assertIsNone(flare.proposal(row, (i, j, heights), Counter()))

    def test_coverage(self):
        row, i, j, *_ = model()
        grid = np.zeros((90, 90))
        grid[j[0], i[0]] = -9999
        self.assertIsNone(flare.sample(row, grid))
        row[8].extend([11, 12, 0, 10, 10])
        self.assertFalse(flare.eligible(row))


if __name__ == "__main__":
    unittest.main()
