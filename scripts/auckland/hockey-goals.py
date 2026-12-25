"""Verify hockey goal frames against 2024 point clouds and 2024–25 aerials."""

import argparse
from importlib import import_module
import json
from pathlib import Path
import subprocess

import numpy as np
import shapely as sh

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")


def sides(native, pitch, sign):
    _, x, z, c, s, length, *_ = pitch
    d, v = np.mgrid[0.15:1.35:0.075, -3.6:3.61:0.075]
    u = sign * (length + d)
    rgb = photo.pixels(native, np.stack([x + c * u - s * v, z + s * u + c * v], axis=-1))
    line = (rgb.min(-1) * 0.5 + rgb.mean(-1) * 0.5).mean(axis=0)

    # Test both side edges. Flank controls are displaced by a metre
    # in either direction and use exactly the same sampling.
    def contrast(offset):
        span = []
        for side in [-1, 1]:
            local = (v[0] - offset) * side
            span.append(np.ptp(line[(local > 1.48) & (local < 2.23)]))
        return min(span)

    return np.array([contrast(offset) for offset in [0, -1, 1]])


def check(args):
    data = json.loads(subprocess.check_output(["node", "test/hockey-goals.mjs", "--model"]))
    native = photo.source.Native(args.native, download=args.download)
    groups = {}
    for p in data["pitches"]:
        key = photo.source.tile(*p[1:3])[0].replace("_1000_", "_")
        groups.setdefault(key, []).append(p)
    goals = {(way, sign): (bar, depth) for way, sign, bar, depth in data["hockeyFrames"]}
    sides_ok = []
    count = []
    for tile, pitches in groups.items():
        x, z, y, k = scan.cloud(
            args.laser / (tile + ".laz"), [sh.Point(p[1:3]).buffer(60) for p in pitches]
        )
        for p in pitches:
            way, X, Z, c, s, length, *_ = p
            u = (x - X) * c + (z - Z) * s
            v = (z - Z) * c - (x - X) * s
            for sign in [-1, 1]:
                measurement = goals.get((way, sign))
                if not measurement:
                    continue
                bar, depth = measurement
                assert 1.08 <= depth <= 1.39
                d = u * sign - length
                floor = np.median(y[(k == 2) & (abs(v) < 3.7) & (abs(d) < 2)])
                crest = (y - floor > 2.07) & (y - floor < 2.33) & (abs(d) < 0.45) & (abs(v) < 2.08)
                assert crest.sum() >= 12 and np.ptp(v[crest]) > 3.15
                assert np.ptp(y[crest]) < 0.24 and abs(np.median(y[crest]) - bar) < 0.006
                assert abs(np.median(d[crest]) - 0.08) < 0.16
                score = sides(native, p, sign)
                print(way, sign, crest.sum(), round(float(floor), 3), bar, score.round(1))
                assert score[0] > 22 and max(score[1:]) < 18
                sides_ok.append(score)
                count.append(crest.sum())
    assert len(count) == len(goals)
    print(
        sum(count),
        "crest returns",
        np.mean(sides_ok, axis=0).round(1),
        "contrast mean",
        native.used,
        "download bytes",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
