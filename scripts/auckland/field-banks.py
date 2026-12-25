"""Check measured pitch lighting against the source point cloud and aerial images."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
from scipy.ndimage import map_coordinates

frames = import_module("field-frames")


def qualities(native, r, source):
    x, z, X, Z, h, d, yaw, n, kind, grade = r
    foot = np.array([x, z])
    # Work on a north-up view sampled on native pixels around the head centre.
    image = frames.view(native, [X, Z], [1.0, 0.0], 8.25)
    a = image.mean(2)
    m = len(a) // 2
    u, v = (foot - [X, Z]) / 0.075
    tangent = np.array([np.cos(yaw), -np.sin(yaw)])

    def value(q):
        return map_coordinates(a, (m + q[..., 1], m + q[..., 0]), order=1)

    # Paired transects along projection of mast shadow. Nominal direction
    # in whole degrees. Search ±3 pixels across the shaft.
    bearing = np.deg2rad(source[0])
    t = np.arange(7, 44)
    axes = np.stack(
        [
            np.cos(bearing + np.linspace(-0.095, 0.095, 17)),
            np.sin(bearing + np.linspace(-0.095, 0.095, 17)),
        ],
        axis=-1,
    )
    tangent2 = np.stack([-axes[:, 1], axes[:, 0]], axis=-1)
    cross = tangent2[:, None, None, :]
    lines = (
        axes[:, None, None, :] * t[:, None] + cross * np.arange(-3, 3.1, 0.25)[:, None, None] + [u, v]
    )
    mid = value(lines)
    sides = np.minimum(value(lines - 5 * cross), value(lines + 5 * cross))
    delta = sides - mid
    score = np.median(delta, axis=-1)
    i, j = np.unravel_index(np.argmax(score), score.shape)
    shade = np.mean(delta[i, j] > 12)
    hs = source[1:]
    q = np.mgrid[-5:6, -5:6].T
    head = np.rint(np.array(hs) / 0.075).astype(int)
    hits = []
    for k in range((4 if n == 6 else n)):
        near = head + tangent * ((k - ((4 if n == 6 else n) - 1) / 2) * d / 0.075)
        hpatch = value(q + near)
        hits.append(np.percentile(hpatch, 96) - np.percentile(hpatch, 9))
    return score.max(), shade, min(hits)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path, help="Auckland 2024 classified tiles such as BA31_1149.laz")
    parser.add_argument("native", type=Path, help="Urban orthophoto block cache")
    parser.add_argument(
        "--download", type=int, default=0, help="Optional public imagery byte allowance"
    )
    args = parser.parse_args()
    records = json.loads(Path(__file__).with_suffix(".json").read_text())
    model = json.loads(
        check_output(
            ["node", "test/field-frames.mjs", "--model"], cwd=Path(__file__).resolve().parents[2]
        )
    )["trainingLights"]
    native = frames.photo.Native(args.native, download=args.download)
    key = None
    count = 0
    covered = []
    for r, (tile, way, *control) in zip(model, records, strict=True):
        x, z, X, Z, h, d, yaw, n, kind, grade = r
        if key != tile:
            data = frames.field(args.las / (tile + ".laz"))
            key = tile
        p = data[(np.hypot(data[:, 0] - X, data[:, 1] - Z) < 3) & (abs(data[:, 2] - h + 0.17) < 0.48)]
        count += len(p)
        assert len(p) >= 9
        assert abs(np.median(p[:, 2] - p[:, 3]) - grade) < 0.1
        assert abs(np.quantile(p[:, 2], 0.92) + 0.048 - h) < 0.016
        axis = np.array([np.cos(yaw), -np.sin(yaw)])
        major = np.linalg.svd(p[:, :2] - p[:, :2].mean(axis=0), full_matrices=False)[2][0]
        assert abs(axis @ major) > 0.997
        span = ((4 if n == 6 else n) - 1) * d + (0.721 if n != 1 else 1.07)
        assert 0.71 < np.ptp(p[:, :2] @ axis) / span < 1.48
        if tile == "BA31_1149" and n == 5:
            # Reject the old 19.8 m tree only if its entire upper
            # envelope contains the measured bank and no foliage.
            around = data[np.hypot(data[:, 0] - x, data[:, 1] - z) < 4.5]
            upper = around[(around[:, 2] > grade + 7) & (around[:, 4] != 18)]
            assert len(upper) >= 30 and np.all(upper[:, 4] == 1)
            assert abs(upper[:, 2] - h).max() < .65
            xy = upper[:, :2] - [X, Z]
            assert abs(xy @ axis).max() < 2.4
            assert abs(xy @ [-axis[1], axis[0]]).max() < .5
            covered.append(len(upper))
        shadow, coverage, contrast = qualities(native, r, control)
        print(
            tile,
            way,
            [x, z],
            len(p),
            "laser hits, shadow and housing",
            np.round([shadow, coverage, contrast], 2),
        )
        assert shadow > 16 and coverage > 0.54 and contrast > 24
    assert sorted(covered) == [33, 41]
    print(len(model), "masts", count, "laser hits")


if __name__ == "__main__":
    main()
