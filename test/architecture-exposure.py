"""No source imagery needed for these orientation, light and alias tests."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys
import unittest
import numpy as np
import shapely as sh
from shapely.affinity import rotate

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
study = import_module("architecture-exposure")
overview = study.overview
key = "BA32_1000_0101"


def image(period, degree, rib=False, light=112, slope=0.36, short=False, bad_phase=False, turn=0):
    angle = np.radians(degree)
    c, s = np.cos(angle), np.sin(angle)
    x0, z0 = overview.centre(key, 0)
    v, u = np.indices((90, 90))
    field = 80 + slope * ((u - 43.9) * c + (v - 43.9) * s)
    X, Z = x0 + 38.4, z0 + 38.4
    u, v, planes = overview.probes((field, x0 - 6, z0 - 6), key, 0)
    extent = 4.8 if short else 8
    p = rotate(sh.box(X - extent, Z - 5, X + extent, Z + 5), angle, use_radians=True)
    inside = sh.contains_xy(p.buffer(-0.97), *planes[:, :2].T)
    u, v, planes = u[inside], v[inside], planes[inside]
    z, x = np.indices((512, 512))
    wave = -s * x + c * z if rib else (c * x + s * z) * np.hypot(1, slope)
    signal = 0 if period is None else np.cos(wave * (0.15 * 2 * np.pi / period))
    lighting = 0.8 + x / 1280
    g = np.uint8(np.clip((light + 10 * signal) * lighting, 0, 255))
    img = np.repeat(g[:, :, None], 3, axis=2)

    class Source:
        def image(self, name, k):
            assert name == key and k == 0
            return img

    a = study.analyse(img, u, v, planes)
    if bad_phase:
        a[:, 13] = np.random.default_rng(14).uniform(-np.pi, np.pi, len(a))
    r = [1, [], 760, 28, 52, light * 0x010101, 1, 1, 1]
    return study.accept(r, rotate(p, turn), a, Counter(), Source())


class Courses(unittest.TestCase):
    def test_manifests(self):
        data = study.inputs()
        for k, v in data["overview"].items():
            self.assertEqual(v, sorted(set(v)))
            self.assertTrue(all(0 <= i < 70 for i in v))
        self.assertEqual(sum(map(len, data["overview"].values())), 23907)
        self.assertEqual(sum(map(len, data["native"].values())), 1224)
        for batch in ("paired", "native", "reserve"):
            for k, ids in data[batch].items():
                for i in ids:
                    j = i // 26 * 7 + i % 13 // 2
                    self.assertEqual(batch == "paired", j in data["overview"].get(k, []))

    def test_corrugation(self):
        for d in range(0, 180, 5):
            for period in (4.65 / 61, 0.18, 0.19, 0.21, 0.224):
                self.assertIsNone(image(period, d + 1.25, rib=True), (period, d))
        self.assertIsNone(image(None, 47))

    def test_orientation(self):
        resolved = []
        for d in range(0, 180, 5):
            for period in (0.284, 0.359, 0.386):
                q = image(period, d + 1.25)
                if q:
                    self.assertLess(abs(q[2] - 1000 * period), 5, (period, d))
                    self.assertEqual(q[1], "tile")
                    resolved.append((period, d))
        self.assertTrue(8 < len(resolved) < 100)
        period, d = resolved[0]
        for light in (45, 86, 164, 223):
            q = image(period, d + 1.25, light=light)
            self.assertIsNotNone(q)
            self.assertLess(abs(q[2] - 1000 * period), 5)
        self.assertIsNone(image(period, d + 1.25, bad_phase=True))
        self.assertIsNone(image(period, d + 1.25, turn=29))
        short = [image(p, d + 1.25, short=True) for p, d in resolved]
        self.assertTrue(any(q and q[5][8] == 24 for q in short))


if __name__ == "__main__":
    unittest.main()
