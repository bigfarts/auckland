"""Cross-check the Lloyd Elsmore gate and hedge against BA32_4528.laz."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh

scan = import_module("hockey-pitches")


def compare(folder, info):
    X, Z, c, d = info["axis"]

    def pt(u, v):
        return X + c * u - d * v, Z + d * u + c * v

    box = sh.Polygon([pt(u, v) for u, v in [(46, 42), (62, 42), (62, 107), (46, 107)]])
    x, z, y, k = scan.cloud(folder / "BA32_4528.laz", [box])
    u = (x - X) * c + (z - Z) * d
    v = (z - Z) * c - (x - X) * d
    origin = np.array([13200, 4800])
    id, ring = info["source"][:2]
    shed = sh.Polygon(np.asarray(ring).reshape(-1, 2) * 0.1 + origin)
    interior = sh.contains_xy(shed, x, z)
    central = sh.contains_xy(shed.buffer(-0.2), x, z)
    print("source", id, "in outline", interior.sum(), "ground", np.sum(interior & (k == 2)))
    assert interior.sum() == 228 and np.sum(interior & (k == 2)) == 182
    assert not np.any(k[interior] == 6)
    assert central.sum() >= 185 and y[central].max() < 12
    assert np.quantile(y[interior], 0.85) < 10.61

    # The replacement bend crosses the former outline. Keep all
    # surveyed junctions. Check the centre strip and both margins.
    path = sh.LineString(np.asarray(info["now"][:10]).reshape(-1, 2) * 0.05 + origin)
    print("width overlap", round(shed.intersection(path.buffer(0.78)).area, 2))
    lane = sh.contains_xy(path.buffer(0.78), x, z) & (u > 53.3) & (u < 57.05)
    print("path hits", lane.sum(), np.quantile(y[lane], [0, 0.5, 0.95, 1]).round(2))
    assert lane.sum() > 47 and np.quantile(y[lane], 0.95) < 10.36

    # Clipping a continuous return to one small LAS class can make
    # the north tip of this 48 m hedge look like a replacement shed.
    hedge = (u > 51.8) & (u < 55.7) & (v > 56.9) & (v < 105) & (y > 12.3) & (y < 14.3)
    print(
        "hedge",
        hedge.sum(),
        "vegetation",
        np.sum(hedge & (k == 5)),
        "building",
        np.sum(hedge & (k == 6)),
    )
    assert np.mean(k[hedge] == 5) > 0.90
    assert np.ptp(v[hedge & (k == 6)]) < 2.3
    for start in range(57, 105, 6):
        section = hedge & (v >= start) & (v < start + 6)
        lo, hi = np.quantile(u[section], [0.02, 0.98])
        h = np.median(y[section])
        print("section", start, section.sum(), np.round([lo, hi, h], 2))
        assert section.sum() > 110 and 52.3 < lo < 52.95 and 54.72 < hi < 55.53
        assert abs(h - (13.421 + 0.002 * (start + 3 - 57.09))) < 0.08


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("laser", type=Path)
    compare(
        cli.parse_args().laser, json.loads(check_output(["node", "test/lloyd-gate.mjs", "--source"]))
    )
