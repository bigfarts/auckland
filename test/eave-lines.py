"""Synthetic roof transitions and direct laser controls, no survey downloads."""

from importlib import import_module
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
lines = import_module("eave-lines")
controls = import_module("eave-controls")


def probe(measure):
    ring = [2600, 2600, 2600, 2700, 2720, 2700, 2720, 2600]
    row = [101, ring, 100, 30, 42, 1, 1, 2, [0, 24, 12, 0, 120, 50], 1700, 123456]
    assert lines.eligible(row)
    assert not lines.eligible(row[:5] + [4] + row[6:])
    assert not lines.eligible(row[:8] + [[]] + row[9:])

    def sample(left=260, right=272, top=260, bottom=270):
        grid = np.full((1200, 1200), 10, dtype="f4")
        slope = 1.2 - 0.24 * np.abs(np.arange(top, bottom) - 264.5)
        grid[top:bottom, left:right] = 13 + slope[:, None]
        return grid

    field = sample()
    result = lines.contacts(row, field, measure)
    assert result[:3] == [101, 123456, 15]
    assert all(stations >= 5 and abs(position) <= 12 for stations, position, *_ in result[3])

    # A roof that already projects beyond the wall must stay there.
    assert not lines.contacts(row, sample(259, 273, 259, 271), measure)
    one = sample(260, 273, 259, 271)
    assert lines.contacts(row, one, measure)[2] == 1
    rotated = [row[0], ring[2:] + ring[:2], *row[2:]]
    assert lines.contacts(rotated, one, measure)[2] == 8
    one[:, 258:260] = -9999
    assert not lines.contacts(row, one, measure)
    assert not lines.contacts(row, np.full_like(field, 10), measure)
    assert not lines.contacts(row, np.full_like(field, 13), measure)
    assert not lines.contacts(row, np.full_like(field, -9999), measure)


def vertical():
    # A return strip well below a sampled drip line. A horizontal patch
    # or split vegetation echoes cannot establish a vertical wall.
    x = np.arange(0.68, 9.4, 0.3)
    distances = np.array([-0.69, -0.46, -0.23, 0.02, 0.16])
    u = np.r_[np.repeat(x, len(distances)), x]
    d = np.r_[np.tile(distances, len(x)), np.full_like(x, -0.42)]
    y = np.r_[np.full(len(x) * len(distances), 3), 0.54 + 0.43 * (np.arange(len(x)) % 5)]
    top, single = np.full_like(u, 3), np.ones_like(u)
    edge, wall = controls.evaluate(10, u, d, y, top, single)
    assert edge[0] == 0.16 and edge[0] < edge[1] <= edge[0] + 0.135
    assert wall[0] == -0.42
    assert not controls.evaluate(10, u, d, y, top, single * 2)[1]
    y[y < 2.5] = 1.3
    assert not controls.evaluate(10, u, d, y, top, single)[1]


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        probe(lines.build(Path(folder) / "eaves.so"))
    vertical()
    print("Roof transition, missing coverage and laser controls passed")
