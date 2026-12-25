"""Independent ridges, guard sampling and disjoint validation sets."""

from argparse import ArgumentParser
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import numpy as np
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
fit = import_module("roof-connected")
control = import_module("roof-connected-check")
sampling = import_module("roof-cell-max")


def synthetic(solver):
    # Two hipped wings on an L plan. The prior is an unbroken gable that
    # pitches below the side wing and sails over half the major end wall.
    path = [500, 500, 700, 500, 700, 360, 600, 360, 600, 290, 500, 290]
    old = [0, 36, 27, -600, 600, 136]
    row = [7, path, 320, 30, 60, 1, 1, 2, old, 2300, 1234, None, 3.0]
    p = sh.Polygon(np.reshape(path, (-1, 2)) * 0.1)
    dem = np.full((1200, 1200), 32, "f4")
    dsm = dem.copy()
    j, i = np.mgrid[26:54, 47:74]
    use = sh.contains_xy(p, i + 0.5, j + 0.5)
    u, w = i + 0.5 - 50, j + 0.5 - 29
    left = 5.5 - 0.37 * np.maximum(abs(w - 14), np.maximum(6.8 - u, u - 13.2))
    right = 5.2 - 0.46 * np.maximum(abs(u - 5), np.maximum(5 - w, w - 16))
    dsm[j[use], i[use]] += np.maximum(2.77, np.maximum(left, right))[use]
    counts = Counter()
    q = fit.propose(solver, row, dsm, dem, counts)
    assert q and len(q[10]) == 13, (q, counts)
    assert q[10][3] * q[10][8] < 0
    assert q[11][3] / q[11][0] < 0.055
    a, b = np.mgrid[:150, :150]
    roof = sh.contains_xy(p, b * 0.6 - 0.3, a * 0.6 - 0.3)
    image = np.full((150, 150, 3), 30, "u1")
    image[roof] = 175
    checks = control.accept(q, image, dsm, dem, counts)
    assert checks, counts
    assert not control.accept(q, np.zeros_like(image), dsm, dem, counts)
    assert not control.accept(q, image, dem, dem, counts)
    assert not fit.propose(solver, row, dem, dem, counts)
    # Heights of any magnitude in the reserved group must not influence
    # a proposed pitch, detected wall, eligibility or control observation.
    test = dsm.copy()
    reserve = (i + 3 * j) % 5 == 4
    test[j[reserve], i[reserve]] += 27
    assert q == fit.propose(solver, row, test, dem, counts)
    other = control.accept(q, image, test, dem, counts)
    assert checks[:2] == other[:2] and checks[2] != other[2]
    # The maximum at a short radius on either pitched face is higher
    # than the value at the pixel centre. Recover the true crest.
    upper = dem.copy()
    top = np.maximum(
        np.minimum(5.5, left + 0.435 * 0.37),
        np.minimum(5.2, right + 0.435 * 0.46),
    )
    upper[j[use], i[use]] += np.maximum(2.77, top)[use]
    projected = fit.propose(solver, row, upper, dem, counts, 0.435)
    assert projected and len(projected[10]) == 13
    assert abs(projected[10][1] - 55) <= 1
    upper[j[reserve], i[reserve]] += 27
    assert projected == fit.propose(solver, row, upper, dem, counts, 0.435)
    assert sampling.supported(dict(enumerate([0.71] * 30)))
    assert not sampling.supported(dict(enumerate([0.5] * 30)))
    assert not sampling.supported(dict(enumerate([0.85] * 12)))
    assert sampling.location("0_0", np.array(path)) == ((0, -1), True)
    print("Synthetic hip intersection, maximum sampling and withheld-cell isolation passed")


def observations(name):
    with gzip.open(name, "rt") as f:
        return dict(map(json.loads, f))


def audit(work):
    with (work / "checked.jsonl").open() as f:
        rows = {q[0]: q for _, page in map(json.loads, f) for q in page}
    selection = json.loads((work / "selection.json").read_text())
    plans = {q["id"]: q for q in selection["accepted"]}
    rejected = {r[0] for r in selection["rejected"]}
    assert plans.keys() | rejected == rows.keys() and not plans.keys() & rejected
    guard = observations(work / "control.gz")
    final = observations(work / "final.gz")
    assert guard.keys() == final.keys() == rows.keys()
    for fid, q in rows.items():
        assert len(guard[fid]) >= 10 and len(final[fid]) >= 10
        for group, points in enumerate((guard[fid], final[fid]), 3):
            assert all((i + 3 * j) % 5 == group for i, j, _ in points)
        n, foliage, hits, count, rim, empty, pairs, drop = q[12]
        assert foliage <= n * 0.095 and hits >= count * 0.48
        assert rim >= 13 and empty <= rim * 0.061 and pairs >= 9 and drop >= max(6, 0.41 * pairs)
        assert q[11][13:] == [0] * 5
    for fid, plan in plans.items():
        n, before, after, old, now = plan["comparison"]
        assert n == len(guard[fid]) and max(after, now) <= 0.244 * n
        assert min(before - after, old - now) >= 0.041 * n
        if "bounds" in plan:
            assert max(after, now) <= 0.19 * n and len(plan["bounds"]) == 2
            for points, a, b, c, d in plan["bounds"]:
                assert points == n and min(a - b, c - d) > 0.01 * n
        assert plan["entry"]
    # Report every frozen site, even a site with a negative improvement.
    result = json.loads((work / "blind.json").read_text())
    assert len(result) == len(plans) and {q["id"] for q in result} == plans.keys()
    cloud = observations(work / "laser.gz")
    if any("bounds" in r for r in plans.values()):
        areas = json.loads((work / "areas.json").read_text())
        assert all(sampling.supported(rows) for _, rows in areas)
        assert plans.keys() <= {int(fid) for _, rows in areas for fid in rows}
        assert all(fid % 5 for fid in cloud)
    assert {r["id"] for r in result if r.get("direct")} == cloud.keys()
    for row in result:
        fid = row["id"]
        assert row["grid"][0] + len(row["gaps"]) == len(final[fid])
        if fid in cloud:
            assert row["direct"][0][0] + len(row["missing"]) == len(cloud[fid])
    for group in ("grid", 0, 1):
        samples = (
            [q["grid"] for q in result]
            if group == "grid"
            else [q["direct"][group] for q in result if q.get("direct")]
        )
        assert samples and np.isfinite(np.asarray(samples, dtype=float)).all()
        n, a, b, c, d = np.sum(samples, axis=0)
        assert b < a and d < c
        print(group, len(samples), int(n), np.round(100 * np.array([a, b, c, d]) / n, 2))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("work", nargs="?", type=Path)
    parser.add_argument("--opposed", action="store_true")
    args = parser.parse_args()
    with TemporaryDirectory() as tmp:
        synthetic(fit.compile_solver(tmp, opposed=args.opposed))
    if args.work:
        audit(args.work)
