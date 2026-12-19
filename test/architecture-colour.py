"""CPU-only tests for the deep raw core checker. No image cache is needed."""

import sys
from pathlib import Path
from importlib import import_module
from unittest.mock import patch
import numpy as np
import shapely as sh
from shapely.affinity import rotate


def check(core_agrees):
    def accepted(p, image, expected, x=0.0, z=0.0):
        with patch.dict(core_agrees.__globals__, {"photo": lambda root, bounds: (image, x, z)}):
            return core_agrees(None, p, expected)

    im = np.full((20, 20, 3), 226, np.uint8)
    p = sh.box(0, 0, 12, 12)
    # Pixel centres 3.3 to 8.7 fall inside the 2.8 m inset. A
    # contrasting eave and any far-away border must have no influence.
    im[5:15, 5:15] = [98, 105, 112]
    assert accepted(p, im, (98, 105, 112))
    assert not accepted(p, im, (226, 226, 226))
    assert accepted(p, im, (108, 95, 112))
    assert not accepted(p, im, (109, 105, 112))
    assert not accepted(p, im, (98, 94, 112))
    assert not accepted(p, im, (98, 105, 123))

    # Both sides of a shaded roof count. Neither high brightness nor a
    # particular hue is a reason to discard an observed interior pixel.
    im[5:10, 5:15] = [16, 45, 14]
    im[10:15, 5:15] = [218, 204, 224]
    assert accepted(p, im, (117, 124.5, 119))
    assert not accepted(p, im, (218, 204, 224))
    assert accepted(p, im, (117, 134, 119))
    assert not accepted(p, im, (117, 135, 119))

    # Zero in one channel is a valid value. Only all-zero is no-data.
    im.fill(0)
    assert not accepted(p, im, (0, 0, 0))
    im[5:8, 5:15] = [0, 90, 125]
    im[8, 5] = [0, 90, 125]
    assert not accepted(p, im, (0, 90, 125))
    im[8, 6] = [0, 90, 125]
    assert accepted(p, im, (0, 90, 125))
    assert not accepted(sh.box(0, 0, 4, 12), im, (0, 90, 125))

    # Shift to negative survey coordinates. Verify raw pixel-centre
    # placement on a sloping footprint with a hole and two small wings.
    x, z = -14577.6, -21160.8
    shell = sh.box(x + 3, z + 7, x + 31, z + 27)
    poly = rotate(shell.difference(sh.box(x + 13, z + 15, x + 16, z + 18)), 21)
    core = poly.buffer(-2.8)
    image = np.full((60, 60, 3), 215, np.uint8)
    for row in range(60):
        for col in range(60):
            if core.contains(sh.Point(x + 0.6 * col + 0.3, z + 0.6 * row + 0.3)):
                image[row, col] = [74, 90, 113]
    assert accepted(poly, image, (74, 90, 113), x, z)
    assert not accepted(poly, image, (215, 215, 215), x, z)
    wings = sh.union(sh.box(x + 1, z + 1, x + 12, z + 12), sh.box(x + 19, z + 19, x + 30, z + 30))
    image.fill(0)
    image[38:40, 38:44] = [99, 99, 99]
    image[8:12, 8:13] = [99, 99, 99]
    assert accepted(wings, image, (99, 99, 99), x, z)
    print("Passed exact inset, RGB tolerance, nodata, shade, holes and multipart checks")


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
    check(import_module("architecture-appearance").core_agrees)
