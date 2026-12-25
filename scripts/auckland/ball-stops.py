"""Verify the ball stops, bright lower goals and floodlights in the Ashley pitch frame."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np

fields = import_module("ashley-fields")
banks = import_module("field-banks")
soccer = import_module("field-soccer")


def goal_checks(model, native, data):
    x, z, c, s = model["frame"]
    u, v, h = data[:, :3].T
    axis = np.array([c, s])
    rejected = [0, 50, 26.47]
    assert rejected not in model["goals"]
    for goal in model["goals"] + [rejected]:
        a, b, bar = goal
        p = (abs(u - a) < 4.35) & (abs(v - b) < 1.22)
        p &= (h - .01 * u > 26.31) & (h - .01 * u < 26.64)
        assert p.sum() > 30 and 7 < np.ptp(u[p]) < 8.2
        assert abs(np.median(h[p]) - bar) < .045
        origin = [x + c * a - s * b, z + s * a + c * b]
        bright, shade = soccer.evidence(native, (None, origin, None, None, None, None, 7.42), axis)
        print("frame", a, b, int(p.sum()), round(float(bright), 2), round(float(shade), 2))
        assert (bright > .86 and shade > 13) == (goal != rejected)


def pole_checks(model, native, data):
    x, z, c, s = model["frame"]
    u, v, h = data[:, :3].T
    for record, control in zip(model["lights"], [[112, -4.23, .38], [112, -4.22, 1.03]], strict=True):
        _, _, a, b, height, d, angle, count, *_ = record
        du = x + c * u - s * v - a
        dv = z + s * u + c * v - b
        head = (np.hypot(du, dv) < 3) & (abs(h - height + .17) < .48)
        assert head.sum() >= 80
        assert abs(np.quantile(h[head], .92) + .048 - height) < .016
        assert count == 5
        span = du[head] * np.cos(angle) - dv[head] * np.sin(angle)
        across = du[head] * np.sin(angle) + dv[head] * np.cos(angle)
        assert abs(across).max() < .75
        assert abs(np.ptp(span) - (4 * d + .721)) < .32
        shadow, coverage, contrast = banks.qualities(native, record, control)
        print("lamp", head.sum(), np.round([shadow, coverage, contrast], 2))
        assert shadow > 16 and coverage > .54 and contrast > 24


def shadows(native, frame, points, scale, start=.45):
    # Sample a sloping line through the aerial cast of each support.
    # Compare both sides of the predicted ray to reject a path edge.
    t = np.arange(start, scale, .075)
    offset = np.linspace(-.45, .45, 19)
    direction = np.array([-.33, .63])
    normal = np.array([-.63, -.33]) / np.linalg.norm(direction)
    probes = np.asarray(points)[:, None, None, :] + t[:, None, None] * direction + offset[:, None] * normal
    values = fields.rgb(native, frame, probes[..., 0], probes[..., 1]).mean(axis=3)
    centre = values[:, :, 5:-5]
    flanks = np.minimum(values[:, :, 10:], values[:, :, :-10])
    return np.max(np.median(flanks - centre, axis=1), axis=1)


def stop_checks(model, native, data):
    u, _, h = data[:, :3].T
    rise = h - .01 * u - 24.03
    elevated = data[(rise > 1.55) & (rise < 7)]
    top = elevated[:, 2] - .01 * elevated[:, 0] - 24.03
    for height, row in model["stops"]:
        points = np.asarray(row)
        dark = shadows(native, model["frame"], points, height)
        control = shadows(native, model["frame"], points + [1., 1.], height)
        assert np.min(dark) > 8 and np.max(control) < 4
        upper = shadows(native, model["frame"], points, 5.5, 3.6)
        print(len(points), "posts, minimum shadow and largest displaced control",
              round(float(dark.min()), 1), round(float(control.max()), 1))
        runs = []
        for a, b in zip(points, points[1:]):
            length = np.linalg.norm(a - b)
            tangent = (b - a) / length
            axis = elevated[:, :2] - a
            along = axis @ tangent
            cross = axis @ (tangent[::-1] * [-1, 1])
            hits = (abs(cross) < .38) & (along >= 0) & (along <= length)
            runs.append((hits.sum(), top[hits].max(initial=0)))
        count, high = np.array(runs).T
        # A short strip of sparse returns does not reach the cable.
        # Require high shadow evidence on both adjacent supports there.
        stable = (upper[:-1] > 12) & (upper[1:] > 12)
        assert count.min() >= 5
        assert np.all((high > 4.8) | ((count >= 10) & stable))
        assert abs(np.median(high) - height) < .25
        print(len(runs), "spans,", int(count.sum()), "elevated samples, median crest",
              round(float(np.median(high)), 2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    args = parser.parse_args()
    model = json.loads(check_output([
        "node", "test/ball-stops.mjs", "--model"
    ], cwd=Path(__file__).resolve().parents[2]))
    native = fields.source.photo.Native(args.native, download=args.download)
    data = fields.cloud(args.las / "BA31_1149.laz", model["frame"])
    goal_checks(model, native, data)
    pole_checks(model, native, data)
    stop_checks(model, native, data)


if __name__ == "__main__":
    main()
