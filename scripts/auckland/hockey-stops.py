"""Check the eight National Hockey Centre end planes against the LINZ survey."""

import argparse
from importlib import import_module
import json
from pathlib import Path
import subprocess

import numpy as np
import shapely as sh

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")


def distance(x, z, p):
    ax, az, bx, bz = p
    dx, dz = bx - ax, bz - az
    return abs((x - ax) * dz - (z - az) * dx) / np.hypot(dx, dz)


def goal_shadows(native, pitches, goals, x, z, y, k):
    ratios = []
    for way, sign, bar, _ in goals:
        if way not in pitches:
            continue
        _, X, Z, c, s, length, *_ = pitches[way]
        U = (x - X) * c + (z - Z) * s
        V = (z - Z) * c - (x - X) * s
        ground = (k == 2) & (abs(V) < 3.7) & (abs(sign * U - length) < 2)
        height = bar - np.median(y[ground])
        d, v = np.mgrid[1.7:4:0.0375, -0.5:3.8:0.075]
        u = sign * (length + 0.08) + d
        rgb = photo.pixels(native, np.stack([X + c * u - s * v, Z + s * u + c * v], axis=-1))
        grey = rgb.mean(axis=-1)
        contrast = 0.5 * np.roll(grey, 8, axis=0) + 0.5 * np.roll(grey, -8, axis=0) - grey
        score = np.where((abs(v - 0.63 * d) < 1.75) & (d > 2.1) & (d < 3.44), contrast, 0).mean(axis=1)
        assert score.max() > 16
        ratios.append(d[score.argmax(), 0] / height)
    assert len(ratios) == 5
    print("crossbar shadow projection", np.round(ratios, 2))
    return np.median(ratios)


def shadows(native, pitch, x, z, y, kind, base, level, ratio):
    _, X, Z, c, s, *_ = pitch
    d, v = np.mgrid[0:11:0.075, -28:28:0.075]
    u = base + d
    rgb = photo.pixels(native, np.stack([X + c * u - s * v, Z + s * u + c * v], axis=-1))
    grey = rgb.mean(axis=-1)
    shade = (0.5 * np.roll(grey, 4, axis=1) + 0.5 * np.roll(grey, -4, axis=1) - grey).clip(0, 24)

    def along(direction):
        q = shade[:-8] * np.roll(shade[8:], -5 * direction, axis=1)
        return q[:, 16:-16].mean(axis=1)

    # Dark streaks in the observed direction versus the mirrored one.
    yes, no = along(1), along(-1)
    difference = yes - no
    assert yes[10:80].mean() > 1.65 * no[10:80].mean()
    strength = np.array([q.mean() for q in np.array_split(difference[:136], 17)])
    bands = np.flatnonzero(strength > 10)
    reach = 0.6 * (bands[-1] + 1) + 0.3
    # The far ends of the training pitches cast onto a rising verge.
    U = (x - X) * c + (z - Z) * s
    V = (z - Z) * c - (x - X) * s
    ground = (kind == 2) & (abs(V) < 20) & (abs(U - base - reach) < 0.55)
    rise = np.median(y[ground]) - level if ground.sum() > 10 else 0
    estimate = reach / ratio + rise
    print("shadow", round(reach, 2), round(rise, 2), round(estimate, 2))
    return estimate


def check(args):
    rows = json.loads(subprocess.check_output(["node", "test/hockey-stops.mjs", "--model"]))
    native = photo.source.Native(args.native, download=args.download)
    sites = [sh.Point(q["pitch"][1:3]).buffer(60) for q in rows]
    x, z, y, k = scan.cloud(args.laser / "BA31_2043.laz", sites)
    goals = json.loads(subprocess.check_output(["node", "test/hockey-goals.mjs", "--model"]))
    pitches = {row["pitch"][0]: row["pitch"] for row in rows}
    ratio = goal_shadows(native, pitches, goals["hockeyFrames"], x, z, y, k)
    pairs = []
    for row in rows:
        way, X, Z, c, s, length, *_ = row["pitch"]
        old, current = row["old"], row["current"]
        sign = np.sign((old[0] - X) * c + (old[1] - Z) * s)
        u = (x - X) * c + (z - Z) * s
        v = (z - Z) * c - (x - X) * s
        lev = np.median(y[(k == 2) & (abs(v) < 25) & (abs(u - sign * length) < 2)])
        # A second fence and service lane run behind some ends. Keep
        # the same 1.4 m collar about the ORIGINAL line on every pitch.
        keep = (distance(x, z, old) < 1.4) & (abs(v) < 29) & (y > lev + 0.44) & (y < lev + 4.22)
        a = distance(x[keep], z[keep], old)
        b = distance(x[keep], z[keep], current)
        info = np.array([np.median(a), np.median(b), np.mean(a), np.mean(b)])
        crest = shadows(native, row["pitch"], x, z, y, k, np.median(u[keep]), lev, ratio)
        assert abs(crest - row["height"]) < 0.49
        assert len(a) >= 25 and np.median(b) <= np.median(a)
        if current != old:
            assert np.median(b) < 0.15
        print(
            way,
            sign,
            len(a),
            np.percentile(u[keep], [5, 50, 95]).round(2),
            round(y[keep].max() - lev, 2),
            info.round(2),
        )
        pairs.append([a, b])
    all_ends = np.concatenate(pairs, axis=1)
    assert all_ends.shape == (2, 412)
    assert np.median(all_ends[1]) < 0.1
    print("all", np.percentile(all_ends, [50, 90], axis=1).round(2), native.used, "download bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
