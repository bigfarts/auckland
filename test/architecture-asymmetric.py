"""Surveyed eave offsets, sparse samples and separation of the final fold."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
fit = import_module("roof-storey-asymmetric")
plan = import_module("roof-storey")


def roof(u, w):
    top = np.minimum(5.02 + 0.372 * u, 6.21 + 0.372 * (9 - u))
    return np.where(u < 9.0, top, 2.64 + 0.185 * (16.0 - u))


u, w = np.indices((16, 14))
u, w = u.ravel() + 0.5, w.ravel() + 0.5
x, z = (50 + u).astype(int), (50 - w).astype(int)
inside = u < 9.0
xy = np.column_stack([u, w])
values = roof(u, w)
# The elevated ridge lies 1.6 m beyond the centre of the upper floor.
planes = fit.adaptive(xy[inside], values[inside], [0.0, 9.0, 0.0, 14.0], True)
assert len(planes) == 2
direct = plan.heights(xy[inside], np.zeros(inside.sum()), [planes])
assert np.max(abs(direct - values[inside])) < 0.018
# No free second face supported by one unrepresentative sample.
sparse = np.array([[0.0, 0.0], [1.0, 2.0], [2.0, 1.0], [3.0, 4.0], [4.0, 5.0]])
single = fit.displaced_eaves(
    sparse, np.array([3.2, 3.25, 3.3, 3.35, 3.0]), [0.0, 4.0, 0.0, 5.0], False
)
assert not single or len(single[1]) == 1
row = [7, [500, 500, 660, 500, 660, 360, 500, 360], 0, 31, 73, 1, 1, 0, None, 0, 1, None, 3.1]
cells = np.column_stack([x + z * 1200, np.rint(values * 1000)]).astype(int)


def trial():
    return plan.trial(row, cells.ravel(), Counter(), profile=fit.adaptive, local_gain=True)


initial = trial()
assert initial
cap = initial[4]
assert len(cap[3]) == 2 and len(cap[2]) == 1
assert max(t[2] for t in initial[5]) < 0.045
reserved = (x + 3 * z) % 5 == 4
cells[reserved, 1] += 2400
after = trial()
assert after and after[:5] == initial[:5] and after[5][:2] == initial[5][:2]
assert after[5][2][2] > 2.3
# A continuous single-storey slope should not create a new floor.
cells[:, 1] = np.rint((2.63 + 0.294 * u) * 1000)
assert trial() is None
print("Offset ridge, supported lower wing, sparse and withheld control checks")


def replay(grid, offers, results):
    # Check the selected shapes against both the original cells and a
    # deliberately corrupted reporting group. The check scores change,
    # but the model selection and calibrated faces must be identical.
    import gzip
    import json

    decisions = json.loads(results.read_text())
    keep = {q["id"] for q in decisions["accepted"]}
    proposals = {q[0]: q for _, q in map(json.loads, offers.open()) if q[0] in keep}
    stats = Counter()
    with gzip.open(grid, "rt") as stream:
        for _, row, raw in map(json.loads, stream):
            expected = proposals.pop(row[0], None)
            if not expected:
                continue
            choice, profile = fit.propose(row, raw, Counter())
            assert json.loads(json.dumps(profile)) == expected
            stats[choice] += 1
            altered = np.asarray(raw).reshape(-1, 2)
            index = altered[:, 0]
            altered[(index % 1200 + 3 * (index // 1200)) % 5 == 4, 1] += 2500
            next_choice, check = fit.propose(row, altered.ravel(), Counter())
            assert next_choice == choice
            assert check[:5] == profile[:5] and check[5][:2] == profile[5][:2]
            assert check[5][2][2] > 2.0
    assert len(keep) == sum(stats.values()) and not proposals
    print("Replayed houses and retained every fit with a corrupted reporting group", len(keep))
    print(stats)


if len(sys.argv) > 1:
    replay(*(Path(v) for v in sys.argv[1:]))
