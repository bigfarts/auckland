"""Exercise measured repeats against synthetic 15 cm survey overviews."""

from importlib import import_module
from pathlib import Path
import sys
import unittest

import numpy as np
import shapely as sh
from shapely.affinity import rotate

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
overview = import_module("architecture-overview")
courses = overview.courses
key = "BA32_1000_0101"
row = [1, [], 760, 28, 52, 0x818181, 1, 1, 1]


def image(period, tilt, angle, tile):
    c, s = np.cos(angle), np.sin(angle)
    x0, z0 = overview.centre(key, 0)
    v, u = np.indices((90, 90))
    h = 80 + tilt * ((u - 43.9) * c + (v - 43.9) * s)
    u, v, points = overview.probes((h, x0 - 6, z0 - 6), key, 0)
    x, z = x0 + 38.4, z0 + 38.4
    p = rotate(sh.box(x - 8, z - 5, x + 8, z + 5), angle, use_radians=True)
    inside = sh.contains_xy(p, *points[:, :2].T)
    v, u, points = v[inside], u[inside], points[inside]
    z, x = np.indices((512, 512))
    wave = (c * x + s * z) * np.hypot(1, tilt) if tile else -s * x + c * z
    g = np.full_like(x, 129, dtype="u1")
    if period:
        g = (129 + 42 * np.cos(wave * (0.15 * 2 * np.pi / period))).astype("u1")
    rgb = np.repeat(g[:, :, None], 3, axis=2)
    data = overview.course(rgb, u, v, points)
    return overview.select("0_0", row, p, data)


class Overview(unittest.TestCase):
    def test_density(self):
        import json

        density = import_module("architecture-density")
        likelihood = density.feasible()
        self.assertEqual(likelihood.shape, (181, 86))
        self.assertTrue(np.all((likelihood >= 0) & (likelihood <= 1)))
        self.assertFalse(likelihood[:, :19].any())
        self.assertTrue(likelihood[:, 35].any())

        old = json.loads(overview.MANIFEST.read_bytes())
        new = json.loads(overview.MANIFEST.with_name("architecture-density.json").read_bytes())
        for key, values in new.items():
            self.assertEqual(values, sorted(set(values)))
            self.assertFalse(set(values).intersection(old.get(key, [])))
            self.assertTrue(all(0 <= i < 70 for i in values))

    def test_replicas(self):
        for degree in range(0, 180, 5):
            angle = np.radians(degree + 1.25)
            for period in (4.65 / 61, 0.188, 0.205):
                self.assertIsNone(image(period, 0.36, angle, False), (degree, period))
        self.assertIsNone(image(0.28, 0.21, 0, True))
        self.assertIsNone(image(None, 0.35, 0, False))

    def test_courses(self):
        valid = 0
        for degree in range(0, 180, 5):
            angle = np.radians(degree + 1.25)
            q = image(0.365, 0.36, angle, True)
            if q:
                valid += 1
                self.assertEqual(q[1], "tile")
                self.assertLessEqual(abs(q[2] - 365), 13)
        # Ambiguous samples are intentionally excluded, even for noiseless
        # synthetic imagery. Require several unambiguous rotations.
        self.assertGreaterEqual(valid, 4)
        self.assertLess(valid, 36)

    def test_plane(self):
        z, x = np.indices((90, 90))
        h = (35 + 0.33 * x - 0.12 * z).astype("f")
        a, b = overview.centre(key, 0)
        _, _, p = overview.probes((h, a - 6, b - 6), key, 0)
        self.assertTrue(np.allclose(p[:, 3:5], [0.33, -0.12], atol=0.00001))
        self.assertIsNone(overview.probes((np.zeros_like(h), a - 6, b - 6), key, 0))

    def test_manifest(self):
        keys = list(courses.blocks())
        self.assertTrue(keys)
        self.assertEqual(len(keys), len(set(keys)))
        self.assertFalse(set(keys).intersection(overview.native.blocks()))


if __name__ == "__main__":
    unittest.main()
