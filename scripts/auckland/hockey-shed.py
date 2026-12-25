"""Verify the south service gable without downloading any source imagery."""

from importlib import import_module
from pathlib import Path
from subprocess import check_output
import argparse
import json

import numpy as np
import shapely as sh
from scipy.optimize import least_squares

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")
surface = import_module("ostend-club")


def score(d):
    got = d[np.isfinite(d)]
    return [int(len(got)), int(np.sum(d < 0.15)), round(float(np.median(got)), 3) if len(got) else None]


def check(args):
    data = json.loads(check_output(["node", "test/hockey-shed.mjs", "--surfaces"]))
    axis = data["axis"]
    X, Z, angle = axis
    c, s = np.cos(angle), np.sin(angle)

    def at(u, v):
        return np.stack([X + c * u - s * v, Z + s * u + c * v], axis=-1)

    x, z, y, k = scan.cloud(args.laser / "BA31_2043.laz", [sh.Point(at(71.8, -49.8)).buffer(14)])
    u, v = (x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s

    # The free-standing bank at the end of Cello 1 is oblique.
    # Check the long axis of the returns before placing the support.
    pole = (u > 67) & (u < 74.4) & (v > -58) & (v < -51.5) & (y > 45)
    a, b, h = u[pole], v[pole], y[pole]
    _, q = np.linalg.eigh(np.cov(a, b))
    yaw = np.arctan2(q[1, 1], q[0, 1]) % np.pi - np.pi
    print("corner mast", len(h), yaw.round(4), round(float(max(h)), 3))
    assert len(h) > 110 and abs(yaw + 0.78) < 0.035 and abs(max(h) - 57.68) < 0.10
    assert np.hypot(a.mean() - 70.61, b.mean() + 55.06) < 0.18
    offset = (a - 70.61) * np.cos(yaw) + (b + 55.06) * np.sin(yaw)
    for level, width in [(49.4, 4.8), (50.4, 3.8), (56.6, 5), (57.55, 5.9)]:
        row = abs(h - level) < 0.49
        assert row.sum() > 20 and abs(np.ptp(offset[row]) - width) < 0.38

    # Select a whole height band and retain boundary hits. Every fifth
    # point in this site window stays out of the five-parameter fit.
    bounds = (u > 64) & (u < 79) & (v > -53.25) & (v < -42.35) & (y > 31)
    u, v, y, k = u[bounds], v[bounds], y[bounds], k[bounds]
    high = (y > 34.8) & (y < 37.4)
    assert high.sum() > 740 and np.all(k[high] == 6)
    train = (np.arange(len(y)) % 5 != 0) & high
    check = ~train[high]

    def plane(t):
        ridge, turn, grade, w, slope = t
        return ridge + grade * (u - 72) - slope * abs(v - w - turn * (u - 72))

    fit = least_squares(
        lambda t: (plane(t) - y)[train], [36.6, 0, 0, -47.75, 0.26], loss="soft_l1", f_scale=0.019
    )
    print("fit", int(train.sum()), int(check.sum()), fit.x.round(5))
    assert np.max(abs(fit.x - [36.63, -0.004697, 0, -47.773, 0.2643])) < 0.005
    core = train & (abs(plane(fit.x) - y) < 0.13)
    for axisValues, expected in [(u, [66.37, 77.35]), (v, [-51.70, -43.86])]:
        assert np.max(abs(np.percentile(axisValues[core], [0.5, 99.5]) - expected)) < 0.11
    old = (u > 77.68) & (u < 78.59) & (v > -52.25) & (v < -46.7)
    print("former strip", int(old.sum()), np.percentile(y[old], [10, 50, 90]).round(3))
    assert old.sum() > 25 and max(y[old]) < 34
    print("mesh | all | every fifth | covered, within 15 cm, median error")
    for key in ["walkBefore", "walk", "packedBefore", "packed"]:
        d = surface.rendered(data[key], axis, u[high], v[high], y[high])[0]
        print(key, score(d), score(d[check]))
        if not key.endswith("Before"):
            for sample in [d, d[check]]:
                assert np.median(sample) < 0.06 and np.mean(sample < 0.15) > 0.925
        else:
            assert np.mean(d[check] < 0.15) < 0.1
    rgb = photo.source.Native(args.native, download=False)
    U, V = np.mgrid[65.4:78:0.075, -52.07:-43:0.075]
    block = photo.pixels(rgb, at(U, V)).astype(float)
    for lo, hi in [(-51, -48.21), (-47.4, -44.57)]:
        use = (V >= lo) & (V < hi)
        roof = np.median(block[use & (U > 69.8) & (U < 75.9)], axis=0)
        glass = np.median(block[use & (U > 67.48) & (U < 68.03)], axis=0)
        print("panel", lo, roof, glass)
        assert min(roof) > 240 and min(roof - glass) > 4
    apron = sh.Polygon(data["polygon"])
    assert apron.is_valid
    for l, r, d, e in [(61, 65, -54, -51), (66, 69, -56, -53)]:
        a, b = np.mgrid[l:r:0.075, d:e:0.075]
        tone = np.median(photo.pixels(rgb, at(a, b)).reshape(-1, 3), axis=0)
        print("forecourt", l, tone)
        assert np.min(tone) > 195 and sh.contains_xy(apron, a, b).all()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    check(parser.parse_args())
