"""Small, synthetic controls for the optional offline vehicle survey.

Run python test/vehicle_crossings.py with the same dependencies as the
generator. There is no need for survey TIFFs or Auckland-data here.
"""
from pathlib import Path
import sys
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
from vehicle_crossings import lawn, station, trace, usable


class VehicleSurvey(unittest.TestCase):
    def setUp(self):
        self.u = np.arange(-12, 12, .24)
        self.d = np.arange(.71, 14, .54)
        self.frame = {'bounds': [-10, 10, 4, 11], 'linked': False}

    def profile(self, mask, height=0):
        paved = np.broadcast_to(mask, (len(self.d), len(self.u)))
        h = np.broadcast_to(height, paved.shape)
        light = np.where(paved, 182, 108)
        return self.u, self.d, h, ~paved, paved, light

    def test_single_drive(self):
        offset = np.abs(self.u + 3.6)
        values = self.profile(offset < 1.54)
        centre, _ = station(values, self.frame)
        self.assertAlmostEqual(centre, -3.6)
        self.assertTrue(usable(trace(values, centre, 10)))
        self.assertIsNone(station(values, {**self.frame, 'linked': True}))

    def test_unrelated_surfaces(self):
        pair = np.abs(np.abs(self.u) - 4) < 1.46
        walk = np.abs(self.d[:, None] - 2.5) < .8
        for mask in (pair, walk, True, np.abs(self.u) < .68):
            self.assertIsNone(station(self.profile(mask), self.frame))

    def test_lawn_and_partial_evidence(self):
        section = lambda values: trace(values, 0, 10)
        self.assertTrue(lawn(section(self.profile(False)), 4))
        # The two paved wheel tracks of a grass-centred driveway survive.
        self.assertFalse(lawn(section(self.profile(np.abs(self.u) > .46)), 4))
        self.assertFalse(lawn(section(self.profile(False, 1.7)), 4))
        private = self.d[:, None] > 4.2
        self.assertFalse(lawn(section(self.profile(private)), 4))
        # High returns and unobserved cells cannot prove a clear apron.
        for height in (1.7, 255):
            barrier = np.where(np.abs(self.d[:, None] - 4) < .49, height, 0)
            self.assertFalse(usable(section(self.profile(True, barrier))))


if __name__ == '__main__':
    unittest.main()
