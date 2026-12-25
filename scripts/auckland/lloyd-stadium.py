"""Check the Lloyd Elsmore pavilion against the original 2024 LINZ returns."""

from importlib import import_module
from pathlib import Path
from subprocess import check_output
import argparse
import json

import numpy as np
from scipy.optimize import least_squares
import shapely as sh

scan = import_module("hockey-pitches")
surface = import_module("ostend-club")


def sample(path, axis):
    x, z, angle = axis
    c, s = np.cos(angle), np.sin(angle)

    def pt(u, v):
        return x + c * u - s * v, z + s * u + c * v

    box = sh.Polygon([pt(u, v) for u, v in [(-39, -15), (55, -15), (55, 15), (-39, 15)]])
    X, Z, y, k = scan.cloud(path / "BA32_4528.laz", [box])
    return (X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s, y, k


def recovered(u, v, y):
    take = (abs(u) < 17.7) & (abs(v) < 7.87) & (y > 15.8) & (y < 24)
    x, w = u[take], v[take]

    def residual(q):
        centre, high, cross, end, main, slope, a, b, apron = q
        spine = high - main * abs(w - centre)
        wings = cross - slope * np.minimum(abs(x - a), abs(x - b))
        skirt = end + apron * (8.2 - abs(w - centre))
        return np.maximum.reduce([spine, wings, skirt]) - y[take]

    # Refit the planes with independent intercepts and both cross ridges free.
    q = least_squares(
        residual, [0.12, 21.8, 21.85, 16, 0.95, 0.9, -7.4, 7.5, 0.08], loss="soft_l1", f_scale=0.06
    ).x
    print("planes", q.round(4), "median residual", round(float(np.median(abs(residual(q)))), 3))
    expected = [0, 22, 22, 16.108, 1, 0.979, -7.8, 7.8, 0.163]
    assert np.max(abs(q - expected)) < 0.025


def check(path, data):
    axis = data["axis"]
    u, v, y, k = sample(path, axis)
    pad = (u > -37.16) & (u < -29.08) & (v > -2.96) & (v < 3.18)
    assert pad.sum() >= 425
    ypad = np.median(y[pad])
    print("rear pad elevation", round(ypad, 3))
    assert abs(ypad - 12.325) < 0.03
    for a, b in [(-34.49, -2.26), (-33.83, 0.42), (-30.29, -2.37)]:
        hits = pad & (np.hypot(u - a, v - b) < 0.59) & (y > 12.78)
        print("round cap", a, b, hits.sum())
        if a < -31:
            assert hits.sum() >= 2
            assert abs(np.max(y[hits]) - 13.31) < 0.09
        else:
            # Its matching cap and shadow are visible in the ortho only.
            assert not hits.any()

    # Between the two walking levels, one sample from each side
    # records the intermediate height. Exclude the upper rail at 14.16 m.
    treads = (u > 16.14) & (u < 18.28) & (abs(v) > 1.91) & (abs(v) < 3)
    treads &= (y > 12.8) & (y < 13.8)
    mid = treads & (abs(v) > 2.53) & (abs(v) < 2.81)
    assert np.any(mid & (v < 0)) and np.any(mid & (v > 0))
    assert np.max(abs(y[mid] - 13.4)) < 0.04
    for sign in [-1, 1]:
        high = treads & (v * sign < 2.53) & (v * sign > 0)
        low = treads & (v * sign > 2.81)
        assert abs(np.median(y[high]) - 13.555) < 0.055
        assert abs(np.median(y[low]) - 13.245) < 0.055

    # Fit the two visible diagonal returns separately on each side.
    # The thin top edges also pick up some lower returns and branches.
    for sign in [-1, 1]:
        block = (
            (u > 25)
            & (u < 29.4)
            & (v * sign > 1.67)
            & (v * sign < 5.34)
            & (y > 12.84)
            & (y < 13.97)
            & (abs(u - abs(v) - 23.4) < 0.38)
        )
        along = np.median(u[block] - abs(v[block]))
        slope, intercept = np.polyfit(u[block] - 25.13, y[block], 1)
        print("parapet", sign, block.sum(), np.round([along, slope, intercept], 3))
        assert block.sum() >= 15 and abs(along - 23.37) < 0.085
        assert -0.26 < slope < -0.14 and abs(intercept - 13.78) < 0.055

    # Ground under the trees rises by over two metres. Compare apex
    # elevations instead of adding a nominal height to each stem.
    trees = json.loads(check_output(["node", "test/lloyd-grove.mjs", "--controls"]))
    assert len(trees) == 7
    for a, b, peak in trees:
        block = (np.hypot(u - a, v - b) < 1.4) & (y > 13.65) & (k == 5)
        assert block.sum() >= 30
        p97 = np.quantile(y[block], 0.97)
        print("crown", np.round([a, b], 2), block.sum(), np.round([peak, p97], 3))
        assert abs(peak - p97) < 0.30
    recovered(u, v, y)
    roof = (abs(u) < 18.42) & (abs(v) < 7.89) & (y > 15.8) & (y < 22.5)
    banks = (abs(u) < 18.2) & (abs(u) > 1.6) & (abs(v) > 8.12) & (abs(v) < 12) & (y > 9.9) & (y < 13.25)
    entrance = (u > 19) & (u < 51.5) & (abs(v) < 1.03) & (y > 10) & (y < 14.2)
    rear = (u < -19) & (u > -28.7) & (abs(v) < 0.61) & (y > 10) & (y < 14.2)
    for sign in [-1, 1]:
        levels = []
        for i in range(6):
            block = banks & (abs(sign * v - (8.32 + i * 0.7)) < 0.15)
            assert block.sum() > 55
            levels.append(np.median(y[block]))
        print("tiers", sign, np.round(levels, 3))
        assert np.max(abs(np.array(levels) - np.arange(12.845, 10.8, -0.4))) < 0.078
    # The former small attachment sits on the apex of the primary pitch.
    crest = roof & (abs(u + 13.738) < 0.57) & (abs(v - 0.11) < 0.57)
    assert crest.sum() >= 8 and np.max(y[crest]) < 22.13
    print("mesh | sample | returns | vertical hits | within 15 cm | median error")
    for mode in ["walkBefore", "walk", "packedBefore", "packed"]:
        tris = np.asarray(data[mode]).reshape(-1, 3, 3)
        for label, sel in [
            ("roof", roof),
            ("banks", banks),
            ("entrance", entrance),
            ("rear", rear),
            ("landing", pad),
        ]:
            faces = (
                tris[np.max(tris[:, :, 1], axis=1) > 15.7]
                if label == "roof"
                else tris[np.min(tris[:, :, 1], axis=1) < 14.5]
            )
            d = surface.rendered(faces, axis, u[sel], v[sel], y[sel])[0]
            finite = np.isfinite(d)
            median = round(float(np.median(d[finite])), 3) if finite.any() else None
            print(mode, label, len(d), int(finite.sum()), int(np.sum(d < 0.15)), median)
            if mode.endswith("Before"):
                continue
            if label == "landing":
                assert np.mean(finite) > 0.985 and np.mean(d < 0.15) > 0.93
                assert median < 0.044
                continue
            assert np.all(finite)
            assert median < 0.085
            assert np.mean(d < 0.15) > 0.70
            if label == "roof":
                assert median < 0.04 and np.mean(d < 0.15) > 0.91


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("laser", type=Path)
    check(
        cli.parse_args().laser,
        json.loads(check_output(["node", "test/lloyd-stadium.mjs", "--surfaces"])),
    )
