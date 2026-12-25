"""Replay the Lloyd Elsmore hockey bank and small practice green."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output
import numpy as np
import shapely as sh

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")
goals = import_module("hockey-goals")
mesh = import_module("ostend-club")
palette = import_module("field-turfs")


def xy(p, u, v):
    _, x, z, c, s = p[:5]
    return np.stack([x + c * u - s * v, z + s * u + c * v], axis=-1)


def uv(p, x, z):
    _, X, Z, c, s = p[:5]
    return (x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s


def check(args):
    data = json.loads(check_output(["node", "test/team-areas.mjs", "--surface"]))
    east, west = data["eastPitch"], data["westPitch"]
    native = photo.source.Native(args.native, download=args.download)
    sites = [sh.Point(xy(east, 0, -37)).buffer(24), sh.Point(xy(west, 0, 45)).buffer(27)]
    x, z, y, k = scan.cloud(args.laser / "BA32_4528.laz", sites)
    X, Y, Z = np.array(data["xyz"]).T
    u, v = uv(east, x, z)
    U, V = uv(east, X, Z)
    # Pick the coping from the upper vertices of the actual wall.
    lip = (abs(U) < 14) & (abs(V + 38) < 0.5) & (Y > 13.2)
    crest = Y[lip].max()
    centre = np.mean([V[lip].min(), V[lip].max()])
    top = (abs(u) < 13.48) & (abs(v + 38) < 0.8) & (y > 13.2) & (y < 13.8)
    print(
        "coping",
        int(top.sum()),
        np.percentile(y[top], [10, 50, 90]).round(3),
        np.percentile(abs(v[top] - centre), [50, 90]).round(3),
        np.round([crest, centre], 3),
    )
    assert top.sum() >= 70 and abs(np.median(y[top]) - crest) < 0.03
    assert np.percentile(abs(v[top] - centre), 90) < 0.21
    # Ground behind and in front. The slope under the modelled stairs
    # is smoother than the measured discontinuity at this wall.
    grades = []
    for a, b in [(36.4, 37.7), (38.4, 39.1)]:
        ground = (abs(u) < 12) & (-v > a) & (-v < b) & (y > 10) & (y < 12.4)
        grades.append(np.median(y[ground]))
        print(a, b, int(ground.sum()), np.percentile(y[ground], [10, 50, 90]).round(3))
    assert 1.43 < grades[1] - grades[0] < 1.62
    for step in data["steps"]:
        side, start = uv(east, step["x"], step["z"])
        step_end = step["steps"][-2]
        t = start - v
        candidates = (
            (abs(u - side) < 0.74) & (t > 0.01) & (t < step_end - 0.01) & (y > 10.2) & (y < 12.3)
        )
        e, _ = mesh.rendered(data["xyz"], [0, 0, 0], x[candidates], z[candidates], y[candidates])
        assert len(e) >= 32 and np.median(e) < 0.19 and np.percentile(e, 90) < 0.36
        # Row luminance every 7.5 cm. The first and last bands can
        # merge with the apron or grass so compare the spacing only.
        a, b = np.mgrid[-0.59:0.6:0.075, 0:3.54:0.075]
        colour = photo.pixels(native, xy(east, a + side, -35.5 - b))
        level = colour.mean((0, 2))
        t = b[0]
        spacing = np.arange(0.26, 0.89, 0.002)
        signal = level - np.polyval(np.polyfit(t, level, 1), t)
        spectrum = abs(np.exp(-2j * np.pi * t / spacing[:, None]) @ signal)
        period = spacing[spectrum.argmax()]
        assert 0.5 < period < 0.66
        print(
            "flight",
            round(float(side), 2),
            len(e),
            np.percentile(e, [50, 90]).round(3),
            round(float(period), 3),
        )

    # The small practice surface has two separate goal frames and
    # no painted back lines. Locate the bright edges independently.
    u, v = uv(west, x, z)
    U, V = uv(west, X, Z)
    for sign in [-1, 1]:
        end = (U * sign > 14) & (U * sign < 18) & (abs(V - 45.5) < 5) & (Y > 12.72)
        line = min(sign * U[end]) + 0.0395
        offset = (min(V[end]) + max(V[end])) / 2
        height = max(Y[end]) - 0.0395
        depth = sign * u - line
        ground = (abs(v - offset) < 3.5) & (abs(depth) < 2) & (y > 10) & (y < 11.01)
        floor = np.median(y[ground])
        cross = (abs(v - offset) < 2.08) & (abs(depth) < 0.45) & (y > floor + 2.07) & (y < floor + 2.33)
        test = [0, *xy(west, 0, offset), *west[3:5], line - 0.08]
        score = goals.sides(native, test, sign)
        assert cross.sum() >= 12 and np.ptp(v[cross]) > 3.15
        assert abs(np.median(y[cross]) - height) < 0.025
        assert score[0] > 22 and max(score[1:]) < 18
        print(
            "posts",
            sign,
            int(cross.sum()),
            np.round([line, offset, height, np.ptp(v[cross]), np.median(y[cross])], 3),
            score.round(1),
        )
    green = np.array(data["footprints"][3]).reshape(-1, 2)
    a, b = np.mgrid[-16:17:0.15, 35:57:0.15]
    inside = sh.contains_xy(sh.Polygon(green).buffer(-0.75), a, b)
    rgb = photo.pixels(native, xy(west, a[inside], b[inside]))
    median = np.median(rgb, axis=0)
    assert np.max(abs(palette.colour([29, 204, 236]) - median)) < 6

    def sample(p, l, r, a, b):
        u, v = np.mgrid[l:r:0.075, a:b:0.075]
        return np.median(photo.pixels(native, xy(p, u, v)), axis=(0, 1))

    # Distinguish hard surfaces by broad tone. Do not paint shadows
    # from the poles and wall into the masks.
    strips = np.stack(
        [
            sample(east, 12.5, 15.1, -34.8, -31.36),
            sample(east, -9, 8, -36.2, -34.93),
            sample(west, -16, -11, 30.48, 32.87),
        ]
    )
    assert max(np.ptp(strips, axis=1)) < 10 and strips[1].mean() > strips[0].mean() + 32
    print("aprons", strips)
    print("practice", len(rgb), median, palette.ink(median), native.used)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
