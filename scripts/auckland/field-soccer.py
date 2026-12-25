"""Verify freestanding low goal pairs against 2024 LiDAR and the following urban ortho."""

import argparse
from importlib import import_module
from itertools import combinations
import json
from pathlib import Path
from subprocess import check_output

import numpy as np

frames = import_module("field-frames")


def pairs(clouds):
    rails = []
    for key, cloud in clouds.items():
        for p in frames.clusters(cloud):
            fit = frames.line(p)
            if fit is None:
                continue
            c, u, y, h, n, width = fit
            if 2.19 <= h <= 2.62:
                rails.append((key, c, u, y, h, n, width))
    for a, b in combinations(rails, 2):
        axis = b[1] - a[1]
        length = np.linalg.norm(axis)
        if not 30 < length <= 115 or abs(a[4] - b[4]) > 0.28 or abs(a[6] - b[6]) > 1.95:
            continue
        if abs(a[2] @ b[2]) < 0.98 or max(abs(axis @ a[2]), abs(axis @ b[2])) > 0.19 * length:
            continue
        t = np.array([axis[1], -axis[0]]) / length
        yield a, b, t if t[0] > 0 else -t


def evidence(native, row, t):
    _, centre, _, _, _, _, width = row
    y = frames.view(native, centre, t, 6.75).mean(axis=-1)
    m = len(y) // 2
    wing = round(width * 0.397 / 0.075)
    band = y[m - 14 : m + 14, m - wing : m + wing]
    if np.mean(band > 0) < 0.95:
        return None
    white = (band > max(191, np.percentile(band, 29) + 30)).mean(axis=1).max()
    # Test for a dark bar parallel to the bright one. A painted line
    # may be just as white without casting a matching shadow.
    strip = y[m + 8 : m + 54, m - 18 : m + 18]
    if np.mean(strip > 0) < 0.95:
        return None
    profile = strip.mean(axis=1)
    drop = np.max(np.minimum(profile[6:], profile[:-6]) - profile[3:-3])
    return white, drop


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    script = Path(__file__)
    names = ["BA31_2735", "BA31_3649", "BB32_0531", "BB32_0615"]
    if args.all:
        names = json.loads(script.with_name("field-frames.json").read_text())["survey"]
    clouds = {k: frames.field(args.las / (k + ".laz")) for k in names}
    plans = json.loads(
        check_output(["node", "test/field-frames.mjs", "--model"], cwd=script.resolve().parents[2])
    )["fieldSoccer"]
    native = frames.photo.Native(args.native, download=args.download)
    count, found, sampled, returns = 0, 0, 0, 0
    for a, b, t in pairs(clouds):
        count += 1
        # The Domain has direct evidence of summer replacement by
        # cricket facilities. Exclude it even where earlier frames fit.
        if a[0] == "BA32_3805":
            continue
        controls = [evidence(native, q, t) for q in [a, b]]
        if any(c is None for c in controls):
            continue
        sampled += 1
        print(a[0], a[1].round(2), np.round(controls, 2).tolist())
        if any(bright < 0.86 or drop < 13 for bright, drop in controls):
            continue

        def matches(plan):
            return all(min(np.linalg.norm(q[1] - r[:2]) for r in plan[1:3]) < 0.02 for q in [a, b])

        (plan,) = [r for r in plans if matches(r)]
        plans.remove(plan)
        found += 1
        for key, c, u, h, rise, n, width in [a, b]:
            assert abs(width - plan[3]) < 0.34
            target = min(plan[1:3], key=lambda q: np.linalg.norm(c - q[:2]))
            p = clouds[key]
            delta = p[:, :2] - c
            group = (
                (abs(delta @ t) < 4.1)
                & (abs(delta @ [-t[1], t[0]]) < 0.35)
                & (abs(p[:, 3] - 2.42) < 0.29)
            )
            assert group.sum() >= 16 and abs(np.median(p[group, 2]) - target[2]) < 0.03
            returns += int(group.sum())
    print(
        count, "trials", sampled, "checked against imagery", found, "accepted pairs", returns, "returns"
    )
    assert not plans and found == 5
    if args.all:
        assert count == 17 and sampled == 13


if __name__ == "__main__":
    main()
