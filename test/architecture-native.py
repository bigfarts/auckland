"""Test the native-image detector without downloading any survey data."""

from importlib import import_module
from pathlib import Path
from runpy import run_path
import sys

import numpy as np
import shapely as sh
from shapely.affinity import rotate

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
native = import_module("architecture-native")
windows = run_path(str(Path(__file__).with_name("architecture-appearance.py")))["windows"]


def cut(period, slope, angle, tile):
    a = windows(period, slope, angle, tile, min_inband=0.35)
    x, z = a[:, :2].mean(axis=0)
    p = rotate(sh.box(x - 11, z - 10, x + 11, z + 10), angle, use_radians=True)
    inside = sh.contains_xy(p.buffer(-0.97), a[:, 0], a[:, 1])
    a = a[inside]
    base = round((np.median(a[:, 2]) - 4) * 10)
    row = [1, [], base, 32, 48, 0x999999, 1, 1, 0 if slope < 0.1 else 1]
    return row, p, a


def main():
    blocks = list(native.blocks())
    assert len(blocks) == len(set(blocks))
    assert not set(blocks).intersection(map(tuple, native.survey.NATIVE_BLOCKS))
    axis, spacing, ambiguous = [], [], 0
    for step in range(0, 180, 15):
        angle = np.deg2rad(step + 1.25)
        for period, slope, tile in [(0.191, 0.06, False), (0.205, 0.32, False), (0.347, 0.41, True)]:
            r, p, a = cut(period, slope, angle, tile)
            choice = native.select(r, p, a)
            if not choice:
                # Some real course orientations cannot be separated
                # from a folded tight corrugation at this resolution.
                hits = native.survey.qualifying(a)
                assert tile and "tile" in hits
                assert native.alias_fraction(hits["tile"], "tile") > 0.32
                ambiguous += 1
                continue
            material, mm, across, _, _ = choice
            assert material == ("tile" if tile else "iron")
            assert native.blind(p, a)[:2] == [material, material]
            spacing.append(abs(mm * 0.001 - period))
            if slope < 0.1:
                # Here a is the gradient angle. Its perpendicular
                # follows the transverse FFT axis, modulo pi.
                error = np.arcsin(abs(np.cos(across * 0.0001 - angle)))
                axis.append(float(np.rad2deg(error)))
            else:
                assert across is None
            # The same samples above a stale footprint or with an
            # incompatible outline direction must not be transferred.
            assert native.select(r, rotate(p, 22), a) is None
            r[2] += 100
            assert native.select(r, p, a) is None
    assert max(spacing) < 0.011 and max(axis) < 1.5
    assert len(spacing) >= 30
    for period in (None, 0.51, 0.113, 0.142):
        assert native.select(*cut(period, 0.28, 0, False)) is None
    for step in range(0, 91, 5):
        assert native.select(*cut(4.65 / 61, 0.28, np.deg2rad(step), False)) is None, step
    r, p, a = cut(0.192, 0.265, 0.71, False)
    _, _, b = cut(0.343, 0.32, 0.71, True)
    assert native.select(r, p, np.vstack([a, b])) is None
    # Multiple detections from overlapping windows are one observation.
    assert native.select(r, p, np.repeat(a[:1], 20, axis=0)) is None
    print(len(blocks), "additional blocks,", len(spacing), "orientation and pitch cases,",
          "maximum mm error", round(1000 * max(spacing), 1), "axis error", round(max(axis), 3), "deg",
          "ambiguous true tile angles withheld", ambiguous)


if __name__ == "__main__":
    main()
