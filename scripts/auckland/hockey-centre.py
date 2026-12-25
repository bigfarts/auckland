"""Recheck the National Hockey Centre against the 2024 survey."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh
from scipy.optimize import least_squares

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")
surface = import_module("ostend-club")


def score(d):
    return [
        len(d),
        int(np.isfinite(d).sum()),
        int(np.sum(d < 0.15)),
        round(float(np.median(d[np.isfinite(d)])), 3) if np.isfinite(d).any() else None,
    ]


def section(u, v, y, take):
    def fn(q):
        return y[take] - q[0] - q[1] * (v[take] + 34) - q[2] * u[take]

    fit = least_squares(fn, [40.51, -0.079, 0], loss="soft_l1", f_scale=0.023)
    print(int(take.sum()), fit.x.round(5), "median", round(float(np.median(abs(fit.fun))), 3))
    return fit.x


def verify_stairs(data, u, v, y):
    upper = (u > -28.43) & (u < -23.964) & (abs(v + 36.97) < 1.302) & (y > 34.09) & (y < 36.72)
    lower = (u > -35.6) & (u < -33.2)
    middle = lower & (v > -50.02) & (v < -48.16) & (y > 31.83) & (y < 33.16)
    west = lower & (v > -40.14) & (v < -38.10) & (y > 32.85) & (y < 34.31)
    # Compare every hit in the fixed band to its indexed tread. Include
    # the rail returns. The first provisional stair went across the bank
    # before the uncovered strip of low returns located its western side.
    previous = upper & (abs(v + 38.595) < 1.205)
    step = 33.36 + np.ceil((u[previous] + 28.43) / (28.43 - 22.45) * 19) * (36.72 - 33.36) / 19
    print("prior estimate", int(previous.sum()), score(abs(step - y[previous])))
    points = []
    for mask, h, x in zip((upper, middle, west), data["stairs"], (u + 28.43, v + 50.02, v + 40.14)):
        t = np.reshape(h["steps"], (-1, 2))
        pred = t[np.searchsorted(t[:, 0], x[mask]), 1]
        err = abs(pred - y[mask])
        print("stairs", score(err), "maximum", round(float(max(err)), 3))
        assert len(err) >= 30 and np.median(err) < 0.09 and np.mean(err < 0.15) > 0.7
        prev = 0
        for end, level in t:
            along = (prev + end) * 0.5
            for across in (-0.81, 0, 0.81):
                points.append(
                    (
                        h["x"] + h["tx"] * along + h["tz"] * across,
                        h["z"] + h["tz"] * along - h["tx"] * across,
                        level,
                    )
                )
            prev = end
    faces = np.reshape(data["walk"], (-1, 3, 3))
    use = (np.ptp(faces[:, :, 1], axis=1) < 0.003) & (faces[:, 0, 1] < 36.73) & (faces[:, 0, 1] > 32)
    closest = surface.rendered(faces[use], [0, 0, 0], *np.asarray(points).T)[1]
    assert np.max(closest) < 0.001
    for l, r, d, e, level in [
        (-35.6, -34.2, -50.8, -50.1, 31.91),
        (-35.1, -30.15, -47.6, -40.3, 32.93),
        (-35.2, -29.1, -37.71, -35.75, 34.09),
    ]:
        take = (u > l) & (u < r) & (v > d) & (v < e) & (y < 35.2)
        print("plaza", int(take.sum()), np.quantile(y[take], [0.1, 0.5, 0.9]).round(3))
        assert take.sum() >= 8 and abs(np.median(y[take]) - level) < 0.04


def check(args):
    data = json.loads(check_output(["node", "test/hockey-centre.mjs", "--surfaces"]))
    axis = data["axis"]
    X, Z, angle = axis
    c, s = np.cos(angle), np.sin(angle)

    def at(u, v):
        return np.stack([X + u * c - v * s, Z + u * s + v * c], axis=-1)

    x, z, y, k = scan.cloud(args.laser / "BA31_2043.laz", [sh.Point(at(12.7, -42.9)).buffer(52)])
    u = (x - X) * c + (z - Z) * s
    v = (z - Z) * c - (x - X) * s
    verify_stairs(data, u, v, y)
    for a, b, top in data["mastSites"]:
        inside = (abs(u - a) < 2) & (abs(v - b) < 0.98) & (y > 44.7)
        assert inside.sum() >= 25 and abs(y[inside].max() - top) < 0.11
        assert abs(u[inside].mean() - a) < 0.16 and abs(v[inside].mean() - b) < 0.16
        heights = y[inside]
        # The vertical gap resolves separate groups. Row counts use photos.
        tiers = np.split(np.sort(heights), np.where(np.diff(np.sort(heights)) > 2)[0] + 1)
        print(
            "mast",
            a,
            int(inside.sum()),
            round(float(max(heights)), 3),
            *[round(float(np.median(h)), 2) for h in tiers]
        )
        assert len(tiers) == (2 if b < -40 else 1)
        if b < -40:
            for level in (48.45, 49.52, 50.38, 55.53, 56.56, 57.57):
                assert (abs(heights - level) < 0.35).sum() >= 5
    take = (u > -34) & (u < 60) & (v > -59) & (v < -27) & (y > 27) & (y < 55)
    u, v, y = u[take], v[take], y[take]
    train = np.arange(len(y)) % 5 != 0
    subset = train & (u > -30) & (u < 56) & (v > -55) & (v < -30) & (y > 38) & (y < 44.7)
    planes = [
        (((u < 0) | (u > 36)) & (v < -34.5), -0.0785),
        ((u > 8) & (u < 31) & (v < -34.7), -0.1735),
        (v > -33.6, 0.101),
    ]
    for cells, slope in planes:
        level, gradient, lean = section(u, v, y, cells & subset)
        assert abs(gradient - slope) < 0.006 and abs(lean) < 0.001

    edge = sh.Polygon(data["edge"])
    assert edge.is_valid
    roof = sh.contains_xy(edge.buffer(-0.14), u, v) & (y > 39.6) & (y < 44.7)
    low = (abs(v + 54.1) < 0.71) & (u > -23.56) & (u < 52.76) & (abs(y - 34.45) < 0.25)
    floor = (abs(v + 54.1) < 1.5) & (abs(u - 15) < 41) & (y < 32.56)
    assert low.sum() > 760 and floor.sum() > 250
    assert abs(np.median(y[low]) - 34.45) < 0.025 and abs(np.median(y[floor]) - 31.82) < 0.04
    for label, cells in [("deck", low), ("apron", floor)]:
        print(label, int(cells.sum()), np.quantile(y[cells], [0.05, 0.5, 0.95]).round(3))
    for l, r in [(-26.54, -25.53), (54.62, 55.87)]:
        steps = (u > l) & (u < r) & (abs(v + 54.04) < 0.78) & (abs(y - 33.15) < 0.28)
        assert steps.sum() >= 10 and abs(np.median(y[steps]) - 33.15) < 0.04
        print("landing", l, int(steps.sum()), float(np.median(y[steps])))
    print("roof", edge.area, int(roof.sum()), "check", int((roof & ~train).sum()))
    assert roof.sum() > 15000 and (roof & ~train).sum() > 3000
    # Each score gives the number of returns, covered returns, those
    # within 15 cm and the median error among covered returns.
    print("mesh | surface | full | every fifth return")
    for key in ("walkBefore", "walk", "packedBefore", "packed"):
        faces = np.reshape(data[key], (-1, 3, 3))
        for label, cells in [("roof", roof), ("deck", low)]:
            if label == "roof":
                f = faces[np.max(faces[:, :, 1], axis=1) > 35]
            else:
                f = faces[
                    (np.max(faces[:, :, 1], axis=1) > 33.5) & (np.min(faces[:, :, 1], axis=1) < 36)
                ]
            d = surface.rendered(f, axis, u[cells], v[cells], y[cells])[0 if label == "roof" else 1]
            test = d[~train[cells]]
            print(key, label, score(d), score(test))
            if not key.endswith("Before"):
                assert np.isfinite(d).all()
                assert all(
                    np.median(group) < 0.035 and np.mean(group < 0.15) > 0.97 for group in (d, test)
                )
            else:
                assert np.mean(test < 0.15) < 0.1
    native = photo.source.Native(args.native, download=False)
    strip = import_module("field-turfs")
    U, V = np.mgrid[-66:-36:0.08, -43.1:-40.6:0.08]
    rgb = photo.pixels(native, at(U, V))
    q = np.median(rgb.reshape(-1, 3), axis=0)
    print("green strip", q, strip.ink(q))
    assert list(strip.ink(q)) == [23, 201, 237]
    for a, b, d, e in [
        (-23, -9, -49, -36),
        (9, 29, -51, -35),
        (34, 45, -51, -34),
        (-30, -23, -56.98, -55.37),
        (56, 59, -51, -47),
    ]:
        U, V = np.mgrid[a:b:0.075, d:e:0.075]
        rgb = photo.pixels(native, at(U, V))
        tone = np.median(rgb.reshape(-1, 3), axis=0)
        print("aerial", a, tone)
        if a in (-23, 9, 34):
            assert min(tone) >= 238 and np.ptp(tone) < 10
        else:
            # Both short paths are over pale surfaces. They have no
            # painted centreline to support a precise route alignment.
            assert min(tone) > 138 and np.ptp(tone) < 25


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    check(parser.parse_args())
