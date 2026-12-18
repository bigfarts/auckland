"""Run with python -B test/institution-buildings.py after installing Shapely."""
from pathlib import Path
import runpy
import sys
import unittest

import shapely as sh

scripts = Path(__file__).resolve().parents[1] / 'scripts/auckland'
sys.path.insert(0, str(scripts))
source = runpy.run_path(str(scripts / 'institution-buildings.py'))
classify = source['classify']
feature = source['feature']


def record(kind=3, title=''):
    return [100, [], 100, 80, 88, 0, kind, 3, 1, title]


def direct(wid, shape, role='school'):
    return wid, 'direct', role, '', shape, 1.


class Survey(unittest.TestCase):
    def test_basin_inside_campus(self):
        self.assertEqual(feature({'leisure': 'swimming_pool'}), ('exclude', None))
        shell = sh.box(0, 0, 20, 10)
        school = (1, 'campus', 'school', 'School', shell, .1)
        pool = (2, 'exclude', None, '', sh.box(0, 0, 19, 10), .9)
        self.assertEqual(classify(record(title='School'), shell, [school], [])[0], 'school')
        self.assertIsNone(classify(record(title='School'), shell, [school, pool], []))
        tiny = (3, 'exclude', None, '', sh.box(0, 0, 1, 10), .1)
        self.assertEqual(classify(record(title='School'), shell, [school, tiny], [])[0], 'school')

    def test_concave_court(self):
        # The old centre point falls in the courtyard. The area union of
        # the three tagged school wings still resolves the entire exterior.
        wings = [sh.box(0, 0, 10, 60), sh.box(10, 0, 50, 10), sh.box(50, 0, 60, 60)]
        shape = sh.union_all(wings)
        self.assertFalse(shape.contains(sh.Point(30, 30)))
        hits = [direct(i, wing) for i, wing in enumerate(wings, 1)]
        self.assertEqual(classify(record(), shape, hits, []), ('school', [1, 2, 3], 'wings', 1))

    def test_overlap_is_counted_once(self):
        half = sh.box(0, 0, 10, 20)
        self.assertIsNone(classify(record(), sh.box(0, 0, 20, 20),
                                   [direct(1, half), direct(2, half)], []))

    def test_tenant_is_not_a_building(self):
        self.assertEqual(feature({'amenity': 'library'}), (None, None))
        self.assertEqual(feature({'amenity': 'library', 'building': 'apartments'}), ('exclude', None))
        self.assertEqual(feature({'amenity': 'library', 'building': 'yes', 'access': 'private'}),
                         ('direct', 'library'))
        self.assertEqual(feature({'building': 'school', 'amenity': 'events_venue',
                                  'name': 'Theatre and Old Library'}), ('direct', 'theatre'))
        shell = sh.box(0, 0, 50, 20)
        self.assertIsNone(classify(record(), shell, [direct(1, shell)], ['lodging']))
        self.assertIsNone(classify(record(), shell, [direct(1, shell, 'theatre')], ['retail', 'retail']))
        self.assertEqual(classify(record(), shell, [direct(1, shell)], ['retail'])[0], 'school')

    def test_ground_and_residential_controls(self):
        shape = sh.box(0, 0, 40, 30)
        campus = (9, 'campus', 'school', 'Independent College', shape, .2)
        self.assertEqual(classify(record(), shape, [campus], [])[0], 'school')
        self.assertIsNone(classify(record(title='Boarding House'), shape, [campus], []))
        conflict = (11, 'exclude', None, '', sh.box(0, 0, 12, 30), .92)
        self.assertIsNone(classify(record(), shape, [campus, conflict], []))
        edge = (4, 'campus', 'school', 'Independent College', sh.box(0, 0, 35, 30), .15)
        self.assertIsNone(classify(record(), shape, [edge], []))
        small = sh.box(0, 0, 9, 14)
        self.assertIsNone(classify(record(1), small, [(10, 'campus', 'school', '', small, .03)], []))


if __name__ == '__main__':
    unittest.main()
