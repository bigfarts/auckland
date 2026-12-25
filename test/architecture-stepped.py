"""Validate a regenerated storey registration and its reserved samples."""

from collections import Counter
import json
from pathlib import Path
from statistics import median
import sys


def report(label, rows):
    points = 0
    totals = [0.0] * 4
    for row in rows:
        n = row[0]
        assert n > 0
        points += n
        for j, value in enumerate(row[1:]):
            assert value >= 0
            totals[j] += value
    print(label, len(rows), "plans", points, "samples", *[round(100 * a / points, 2) for a in totals])


def check(raw, limit, improvement):
    n, a, b, c, d = raw
    assert 0 <= b < a - improvement * n and 0 <= d < c - improvement * n
    assert max(b, d) < limit * n


def examine(path, result, counts=None):
    offers = {row[0]: row for key, row in map(json.loads, path.open())}
    data = json.loads(result.read_text())
    accepted = {r["id"]: r for r in data["accepted"]}
    rejected = dict(data["declined"])
    laser = dict(data["laser"])
    assert len(accepted) == len(data["accepted"]) and len(rejected) == len(data["declined"])
    assert (
        not (accepted.keys() & rejected.keys()) and (accepted.keys() | rejected.keys()) == offers.keys()
    )
    assert laser.keys() <= offers.keys()
    for fid, r in accepted.items():
        proposal = offers[fid]
        assert fid > 0 and r["scores"] == proposal[5]
        assert r["edge"][2] >= 1.52 and r["edge"][1] >= 2
        assert r["profile"]["raised"] >= 4.46 and r["profile"]["low"] >= 3.5
        assert r["profile"]["peak"] <= 10.37
        assert r["prior"] == proposal[3][4]
        n, a, b = r["scores"][2]
        assert b < a - 0.067 and b <= 0.337
        # Two-date plans keep unstable interior samples in the final
        # mesh evaluation and record the full count separately.
        assert r["result"][0] == (counts[fid] if counts is not None else n)
        assert r["result"][0] >= n
        check(r["result"], 0.358, 0.075)
        assert r.get("cloud") == laser.get(fid)
        for control in r.get("cloud", []):
            check(control, 0.36, 0.031)
    cells = [q[5][2] for q in offers.values()]
    n = sum(r[0] for r in cells)
    print(
        "Initial grid",
        len(cells),
        n,
        *[round(100 * sum(r[0] * r[j] for r in cells) / n, 2) for j in [1, 2]]
    )
    print("Larger error on first estimate", sum(r[2] > r[1] for r in cells))
    print("Prior levels", Counter(r["prior"] for r in accepted.values()))
    print("Median step in metres", median(r["edge"][2] for r in accepted.values()))
    report("All direct returns", [r[0] for r in laser.values()])
    report("Selected grid", [r["result"] for r in accepted.values()])
    selected = [control for fid, control in laser.items() if fid in accepted]
    report("Selected direct", [r[0] for r in selected])
    report("Selected half-metre cells", [r[1] for r in selected])


if __name__ == "__main__":
    examine(*(Path(a) for a in sys.argv[1:]))
