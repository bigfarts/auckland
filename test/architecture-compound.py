"""Check the compound roof survey before and after registration. No web access."""
import json
from pathlib import Path
import sys


def report(name, rows):
    count = points = 0
    before = after = 0.0
    for n, a, b in rows:
        assert n > 0 and a >= 0 and b >= 0
        count += 1
        points += n
        before += a
        after += b
    assert count and before > after
    print(name, count, "homes", int(points), "samples, MAE cm", round(before * 100 / points, 2),
          round(after * 100 / points, 2))


def examine(fits, log, sites):
    proposed = {r[0]: r for _, rows in map(json.loads, fits.open()) for r in rows}
    accepted = {r["id"]: r for r in json.loads(sites.read_text())}
    laser = {}
    for line in log.read_text().splitlines():
        if line.startswith("proposed "):
            continue
        _, fid, n, before, after, difference = line.split()
        n = int(n)
        assert int(fid) not in laser
        laser[int(fid)] = n, n * float(before), n * float(after), float(difference)
    assert accepted.keys() <= proposed.keys() and laser.keys() <= proposed.keys()

    for fid, r in accepted.items():
        q = proposed[fid]
        assert [r["wall"], r["peak"], *r["pitch"]] == q[10]
        assert r["old"] == [q[3], q[4], q[8]]
        assert r["check"] == q[11][12:16]
        assert r["check"][3] < r["check"][2]
        assert bool(r["cloud"]) == (fid in laser)
        if fid in laser:
            n, a, b, difference = laser[fid]
            assert n >= 140 and a > b and difference < 0
        n, a, b, c, d = r["tested"]
        assert n >= 9 and a > b + n * 0.015 and c > d + n * 0.015

    report("Grid proposals", ((q[11][12], q[11][14], q[11][15]) for q in proposed.values()))
    report("Laser proposals", (p[:3] for p in laser.values()))
    report("Walking geometry", (r["tested"][:3] for r in accepted.values()))
    report("Skyline", ((v[0], v[3], v[4]) for v in (r["tested"] for r in accepted.values())))
    report("Selected laser", (p[:3] for k, p in laser.items() if k in accepted))


if __name__ == "__main__":
    examine(*(Path(name) for name in sys.argv[1:]))
