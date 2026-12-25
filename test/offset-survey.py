"""Repeat the atlas tests on the same translated plans and check weaker edges."""

import argparse
import json
from pathlib import Path

import numpy as np


def probes(path, ids, pages):
    rows = {}
    with path.open("rb") as file:
        for line in file:
            if line.split(b'"', 2)[1].decode() not in pages:
                continue
            for r in json.loads(line)[1]:
                if r[0] in ids:
                    assert r[0] not in rows
                    rows[r[0]] = r
    assert set(rows) == ids
    data = np.array([rows[k][2:9] for k in sorted(ids)])
    sums = data.sum(0)
    assert np.all(data[:, [1, 5]] > 0)
    print(path, "raised cells", sums[2], "/", sums[1], "supported edges", sums[6], "/", sums[5])
    return np.c_[data[:, 2] / data[:, 1], data[:, 6] / data[:, 5]]


def verify(work, before, after):
    ids = set(json.loads((work / "final.json").read_text()))
    stats = json.loads((work / "stats.json").read_text())
    pages = {stats[str(k)]["key"] for k in ids}
    assert len(ids) == 115 and len(pages) == 98
    initial = probes(before, ids, pages)
    changes = probes(after, ids, pages) - initial
    assert np.min(changes[:, 0]) >= 0
    weaker = {i for i, value in zip(sorted(ids), changes[:, 1]) if value < 0}
    check = json.loads((work / "checks.json").read_text())
    assert len(check) == 8 and weaker == {r[1] for r in check}
    for key, fid, _, _, info in check:
        dense = np.array(info["fit"])
        delta = stats[str(fid)]["offset"]
        assert not stats[str(fid)]["corr"]
        assert np.linalg.norm(dense - delta) < np.linalg.norm(dense)
        assert np.linalg.norm(dense - delta) <= 3 and info["worst_net"] > 0
    print(
        "Improved, equal, weaker edge fractions",
        (changes[:, 1] > 0).sum(),
        (changes[:, 1] == 0).sum(),
        len(weaker),
    )
    print("Direct shifts from point returns", sum(stats[str(k)]["corr"] for k in ids))
    lengths = [np.linalg.norm(stats[str(k)]["offset"]) * 0.1 for k in ids]
    print(
        "Min, median and max displacement in metres", np.percentile(lengths, [0, 50, 100]).round(3)
    )


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    for field in ("work", "before", "after"):
        args.add_argument(field, type=Path)
    verify(**vars(args.parse_args()))
