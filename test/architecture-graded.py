"""Check hillside registration and the separation of fitted and held cells."""

from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
fit = import_module("roof-storey-grade")


def sample():
    # A narrow raised gable rises above two lower roofs. Neither
    # eave on the downhill extension clears the central house datum
    # by a full storey. A check against local terrain follows in JS.
    u, w = np.indices((24, 12))
    u, w = u.ravel() + 0.5, w.ravel() + 0.5
    x, z = (30 + u).astype(int), (40 - w).astype(int)
    row = [7, [300, 400, 540, 400, 540, 280, 300, 280], 0, 26, 84, 1, 1, 0, None, 0, 1, None, 2.6]
    high = 6.54 + 0.295 * np.minimum(w, 12 - w)
    Y = np.where(u < 8, 2.86 + 0.16 * u, np.where(u < 16, high, 1.8 + 0.082 * (24 - u)))
    cells = np.column_stack([x + 1200 * z, np.rint(Y * 1000)]).astype(int)
    grid = import_module("roof-storey-grade-grid")
    terrain = np.zeros((64, 64))
    surface = np.zeros_like(terrain)
    surface[z, x] = Y
    assert grid.points(row, surface, terrain, Counter()) is None
    terrain[z, x] = 1.02 - 0.123 * u
    assert grid.points(row, surface, terrain, Counter())
    a = fit.trial(row, cells.ravel(), Counter())
    assert a and len(a[4][3]) == 3 and len(a[4][2]) == 2
    assert a[6][1] >= 5 and a[6][2] > 2
    assert max(v[2] for v in a[5]) < 0.055
    cells[(x + z * 3) % 5 == 4, 1] += 2700
    b = fit.trial(row, cells.ravel(), Counter())
    assert b and a[:5] == b[:5] and a[5][:2] == b[5][:2] and b[5][2][2] > 2.62
    # A steep continuous roof on a steep site is not evidence of a
    # storey change, nor is a single anomalous return on a ridgeline.
    cells[:, 1] = np.rint(1000 * (2.81 + 0.372 * u))
    cells[25, 1] += 2500
    assert fit.trial(row, cells.ravel(), Counter()) is None
    print("Grade changes, raised gable, discontinuity and isolated-return checks")


def replay(cells, offers, report, *tiles):
    accepted = {v["id"] for v in json.loads(report.read_text())["accepted"]}
    expected = {q[0]: q for key, q in map(json.loads, offers.open()) if q[0] in accepted}
    count = Counter()
    records = []

    def verify(row, raw, laser=None):
        expected_result = expected.pop(row[0])

        def solve(raw, xyz):
            result = (
                fit.refine(row, raw, xyz, Counter())
                if xyz is not None
                else fit.trial(row, raw, Counter())
            )
            assert result
            return json.loads(json.dumps(result))

        result = solve(raw, laser)
        assert result == expected_result
        count[len(result[4][3])] += 1
        altered = np.array(raw).reshape(-1, 2)
        key = altered[:, 0]
        altered[(key % 1200 + key // 1200 * 3) % 5 == 4, 1] += 3200
        if laser is not None:
            x, z, _ = laser.T
            laser = laser.copy()
            laser[(np.floor(x) + np.floor(z) * 3) % 5 == 4, 2] += 4.15
        revised = solve(altered.ravel(), laser)
        assert (
            revised[:5] == result[:5]
            and revised[5][:2] == result[5][:2]
            and revised[6:] == result[6:]
        )
        assert revised[5][2][2] > 2.75
        return True

    with gzip.open(cells, "rt") as src:
        for key, row, raw in map(json.loads, src):
            if row[0] not in expected:
                continue
            if expected[row[0]][-1] != "first":
                verify(row, raw)
                continue
            origin = np.array(key.split("_"), int) * 1200
            ring = np.reshape(row[1], (-1, 2)) * 0.1 + origin
            records.append((ring.min(0), ring.max(0), origin, row, raw))
    direct = import_module("roof-compound-check")
    for tile in tiles:
        list(direct.scan(tile, records, lambda r, h, q, _: verify(r, h, q), first=True))
    assert not expected, list(expected)[:10]
    print("Replayed and rechecked", sum(count.values()), "sites by section count", dict(count))


if __name__ == "__main__":
    sample()
    if len(sys.argv) > 1:
        replay(*map(Path, sys.argv[1:]))
