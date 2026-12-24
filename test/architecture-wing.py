"""Check return corners, reporting holdout and smooth-pitch rejection."""

from importlib import import_module
from collections import Counter
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
wing = import_module('roof-wing')

# One real return at each end of a six by six metre wing.
ring = [0, 0, 0, 120, 120, 120, 120, 90, 180, 90, 180, 30, 120, 30, 120, 0]
profile = [0, 32, 18, -512, 512, 60]
record = [1, ring, 100, 42, 60, 1, 1, 2, profile, 4160, 1234, None, 4.2]
z, x = np.mgrid[:12, :18]
grid = (10 + np.where(x < 12, 6.0 - 0.32 * abs(z - 5.5), 2.76)).astype('f4')


class Wing(unittest.TestCase):
    def test_return(self):
        fit = wing.sample(record, grid, Counter())
        a, b, angle, high, low = fit[3]
        self.assertEqual((a, b), (6 * 256, 3 * 256))
        self.assertTrue(fit[4][6])
        self.assertEqual(low[0], 28)
        self.assertEqual(low[1], 0)
        points = np.array([[3, 2], [5, 5], [12.5, 4], [15, 6]])
        before, after, below = wing.elevations(record, points, fit[3])
        np.testing.assert_allclose(before[:2], after[:2])
        np.testing.assert_allclose(after[2:], 2.8)
        np.testing.assert_array_equal(below, [False, False, True, True])

    def test_no_jump(self):
        self.assertIsNone(wing.sample(record, 16 - 0.32 * abs(z - 5.5), Counter()))
        self.assertIsNone(wing.sample(record, np.full_like(grid, 15.0), Counter()))
        partial = grid.copy()
        partial[2, 2] = -9999
        self.assertIsNone(wing.sample(record, partial, Counter()))
        # A plain rectangle has no evidence of a return corner.
        rectangle = record.copy()
        rectangle[1] = [0, 0, 0, 120, 180, 120, 180, 0]
        self.assertIsNone(wing.sample(rectangle, grid, Counter()))

    def test_holdout(self):
        fit = wing.sample(record, grid, Counter())
        corrupted = grid.copy()
        corrupted[(x + 3 * z) % 5 == 4] += 8.0
        repeat = wing.sample(record, corrupted, Counter())
        self.assertEqual(fit[:4], repeat[:4])
        self.assertEqual(fit[4][2:], repeat[4][2:])
        self.assertGreater(repeat[4][0][2], fit[4][0][2] + 200.0)
        self.assertGreater(repeat[4][1][2], fit[4][1][2] + 40.0)


if __name__ == '__main__':
    unittest.main()
