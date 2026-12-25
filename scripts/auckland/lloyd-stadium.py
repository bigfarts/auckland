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

    box = sh.Polygon([pt(u, v) for u, v in [(-35, -15), (55, -15), (55, 15), (-35, 15)]])
    X, Z, y, _ = scan.cloud(path / "BA32_4528.laz", [box])
    return (X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s, y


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
    u, v, y = sample(path, axis)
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
        for label, sel in [("roof", roof), ("banks", banks), ("entrance", entrance), ("rear", rear)]:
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
