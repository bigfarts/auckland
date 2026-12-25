"""The empty part of a plan is never a donor for its occupied part."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts/auckland'))
from building_identity import BuildingIndex, plan_kind


class IdentityTest(unittest.TestCase):
    def test_compact_house(self):
        for kind in (1, 2):
            self.assertEqual(plan_kind(kind, 2, 29.19), kind)
            self.assertEqual(plan_kind(kind, 3, 31.63), kind)
            self.assertEqual(plan_kind(kind, 1, 31.63), 9)
            self.assertEqual(plan_kind(kind, 2, 7.8), 9)
            self.assertEqual(plan_kind(kind, 0, 32), kind)
        self.assertEqual(plan_kind(9, 2, 31.63), 9)
        self.assertEqual(plan_kind(11, 0, 10), 11)

    def setUp(self):
        self.canopy = [(0, 0), (20, 0), (20, 20), (16, 20), (16, 4), (0, 4), (0, 0)]
        self.office = [(1, 5), (15, 5), (15, 20), (1, 20), (1, 5)]
        self.roof = (self.canopy, 11, 0, 1, '', None, 2)
        self.tower = (self.office, 5, 62.8, 18, 'Tower', 'flat', 1)
        self.index = BuildingIndex([self.tower, self.roof])

    def test_exact_way(self):
        self.assertIs(self.index.lookup(-2, [self.canopy]), self.roof)
        self.assertIs(self.index.lookup(-2, [self.canopy[::-1]]), self.roof)
        self.assertIsNone(self.index.lookup(-1, [self.canopy]))
        self.assertIsNone(self.index.lookup(-3, [self.canopy]))

    def test_independent_sources(self):
        for fid in (1, -176003319171):
            self.assertIs(self.index.lookup(fid, [self.canopy]), self.roof)
            self.assertIs(self.index.lookup(fid, [[(x + .1, y) for x, y in self.office]]), self.tower)
            self.assertIsNone(BuildingIndex([self.tower]).lookup(fid, [self.canopy]))

    def test_courtyard(self):
        outer = [(0, 0), (16, 0), (16, 21), (0, 21), (0, 0)]
        self.assertIsNone(BuildingIndex([self.tower]).lookup(1, [outer, self.office]))

    def test_ambiguous_or_invalid(self):
        shifted = ([(x + .1, y) for x, y in self.office], 2, 0, 3, '', None, 3)
        for donors in ([self.tower, shifted], [shifted, self.tower]):
            self.assertIsNone(BuildingIndex(donors).lookup(1, [self.office]))
        self.assertIsNone(self.index.lookup(1, [[(0, 0), (10, 10), (0, 10), (5, 0)]]))


if __name__ == '__main__':
    unittest.main()
