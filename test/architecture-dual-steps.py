"""Audit the reserved groups, both full surface grids, raw returns and rendered meshes."""

from collections import Counter
from importlib import import_module
import json
import gzip
import sys
from pathlib import Path
import numpy as np

result = import_module("architecture-stepped")
model = import_module("roof-storey")


def verify(samples, fits, controls, dense, report):
    registered = {q[0]: (key, q) for key, q in map(json.loads, fits.open())}
    data = json.loads(report.read_text())
    built = {q["id"]: q for q in data["accepted"]}
    held = dict(map(json.loads, gzip.open(controls, "rt")))
    lengths = {key: len(a) for key, a in held.items()}
    points = {key: len(v) for key, v in map(json.loads, gzip.open(dense, "rt"))}
    assert held.keys() == registered.keys()
    for row in built.values():
        if row["id"] in points:
            assert row["cloud"][0][0] == points[row["id"]]
    result.examine(fits, report, lengths)

    total = Counter()
    seen = set()
    records = {}
    for key, r, raw in map(json.loads, gzip.open(samples, "rt")):
        i = r[0]
        if i not in registered:
            continue
        assert i not in seen
        seen.add(i)
        k, offer = registered[i]
        assert k == key and (offer[1:4] == [r[10], r[1], r[2:9]])
        cell, d, h, stable = np.reshape(raw, (-1, 4)).T
        d, h = d * 0.001, h * 0.001
        x, z = cell % 1200, cell // 1200
        g = (x + 3 * z) % 5
        mask = g == 4
        assert np.allclose(
            held[i], np.column_stack((x, z, d + 0.1 * r[2]))[mask], rtol=0, atol=0.00001
        )
        xy = np.column_stack((x, z)) + 0.5
        angle, rect, joints, face = offer[4]
        local = (xy - 0.1 * np.asarray(r[1][:2])) @ model.basis(angle)
        # Reconstruct the lowest plane in every footprint section directly
        # from the stored coefficients, without using the fit routine.
        n = np.zeros(len(x), int)
        target = np.zeros(len(x))
        u, v = local.T
        for index, left, right, back, front in rect:
            take = (u >= left) & (u <= right) & (v >= back) & (v <= front)
            p = np.asarray(face[index])
            target[take] = (p[:, 0] + local[take] @ p[:, 1:].T).min(1)
            n[take] += 1
        assert n.min() >= 1
        prior = model.control.elevation(r, xy, r[8], r[3]) if r[7] else np.full(len(x), r[12])
        use = stable.astype(bool)
        assert use.mean() >= 0.67
        for label, y in [("2024", d), ("earlier", h)]:
            after, before = abs(y - target), abs(y - prior)
            assert after.mean() <= (0.42 if label == "2024" else 0.46)
            assert after.mean() + (0.11 if label == "2024" else 0.075) <= before.mean()
            test = use & mask
            assert test.sum() == offer[5][2][0] >= 10
            assert after[test].mean() <= 0.325
            assert after[test].mean() + 0.101 <= before[test].mean()
            if label == "2024":
                a, b = offer[5][2][1:]
                assert np.allclose([before[test].mean(), after[test].mean()], [a, b], atol=0.000006)
            if i in built:
                for title, all_points in [("full", np.ones_like(test)), ("centre", mask)]:
                    name = title + " " + label
                    row = records.setdefault(name, [0, 0.0, 0.0])
                    row[0] += int(all_points.sum())
                    row[1] += float(before[all_points].sum())
                    row[2] += float(after[all_points].sum())
        if i in built:
            total["two"] += int(len(face) == 2)
            total["three"] += int(len(face) == 3)
            total["joints"] += len(joints)
            total["garages"] += int(bool(built[i]["profile"]["entry"][3]))
            total["doors"] += int(bool(built[i]["profile"]["entry"][2]))
    assert seen == registered.keys()
    print(len({r["key"] for r in built.values()}), "sheets", total)
    for name, (n, a, b) in records.items():
        print(name, n, round(100 * a / n, 2), round(100 * b / n, 2))


if __name__ == "__main__":
    verify(*map(Path, sys.argv[1:]))
