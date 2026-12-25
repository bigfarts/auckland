"""Replay the service tank fits from the original laser and native ortho."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from scipy.ndimage import label

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")
mesh = import_module("ostend-club")

# Initial stations in the Miller 3 frame and approximate pixel centres
# in the corresponding 52 x 18 m ortho window. Orthophoto lean differs
# around the site, so do not use these coloured circles as plan centres.
sites = [
    [-47.3, -35.8, 136, 135],
    [-43.6, -35.8, 185, 135],
    [-40.12, -35.8, 233, 135],
    [-34.4, -35.7, 310, 131],
    [-30.73, -35.7, 358, 131],
    [-27.1, -35.7, 408, 132],
    [-31.92, -40.53, 338, 65],
    [-35.46, -40.55, 292, 64],
    [-46, -41.1, 147, 59],
    [-40.35, -41.15, 222, 59],
]


def dome(u, v, y, a, b, train):
    # Use returns near the crown, leaving the vertical skirt and
    # neighbouring vessels out of the fit. No building-class gate.
    def residual(q):
        return y[pt] - q[2] + q[3] * np.hypot(u[pt] - q[0], v[pt] - q[1]) ** 2

    for _ in range(7):
        pt = train & (np.hypot(u - a, v - b) < 1.64) & (y > 32.15) & (y < 33.7)
        assert pt.sum() > 32
        a, b, peak, curvature = least_squares(
            residual, [a, b, np.median(y[pt]) + 0.16, 0.134], loss="soft_l1", f_scale=0.032
        ).x
    assert 0.13 < curvature < 0.18
    return a, b, peak, curvature, pt


def lid(rgb, u, v):
    red, green, blue = rgb.transpose(2, 0, 1)
    score = (green + blue) * 0.5 + 0.6 * (green - red)
    angle = np.arange(96) * np.pi / 48
    c, s = np.cos(angle), np.sin(angle)
    for _ in range(4):
        radius = np.arange(14, 34)

        def sample(d):
            i = np.rint(u + c * d).astype(int)
            j = np.rint(v + s * d).astype(int)
            return score[j, i]

        # Robustly fit the outer drop, ignoring specular highlights.
        edge = sample(radius[:, None] - 1.8) - sample(radius[:, None] + 1.8)
        r = radius[edge.argmax(axis=0)]
        keep = edge.max(axis=0) > 28
        x, z = u + c * r, v + s * r

        def residual(q):
            return np.hypot(x[keep] - q[0], z[keep] - q[1]) - q[2]

        u, v, rim = least_squares(residual, [u, v, 23.1], loss="soft_l1", f_scale=1.2).x
    j, i = np.indices(green.shape)
    tone = np.median(rgb[np.hypot(i - u, j - v) < 19], axis=0)
    return np.array([u * 0.075 - 58, v * 0.075 - 47]), rim * 0.075, np.rint(tone).astype(int)


def check(args):
    data = json.loads(check_output(["node", "test/hockey-tanks.mjs", "--model"]))
    _, X, Z, c, s, *_ = data["pitch"]

    def at(u, v):
        return np.stack([X + c * u - s * v, Z + s * u + c * v], axis=-1)

    x, z, y, k = scan.cloud(args.laser / "BA31_2043.laz", [sh.Point(at(-36, -38)).buffer(27)])
    u, v = (x - X) * c + (z - Z) * s, (z - Z) * c - (x - X) * s
    native = photo.source.Native(args.native, download=args.download)
    b, a = np.mgrid[-9:9:0.075, -26:26:0.075]
    rgb = photo.pixels(native, at(a - 32, b - 38))
    shifts, radii, control, old, new, paired = [], [], [], [], [], []
    for row, (a, b, i, j) in zip(data["rows"], sites, strict=True):
        U, V, H, Q, inside = dome(u, v, y, a, b, np.ones_like(y, bool))
        r = row["r"]
        observed = np.r_[at(U, V), H - Q * r * r, H]
        installed = np.array([row[name] for name in ["x", "z", "lip", "peak"]])
        assert np.max(abs(observed - installed)) < 0.0051
        centre, rim, tone = lid(rgb, i, j)
        assert np.array_equal(tone, [(row["tint"] >> shift) & 255 for shift in [16, 8, 0]])
        assert abs(rim - r) < 0.2
        # Distinct bright spots on the coloured annulus. Compare in
        # bearing to allow for lean and foreshortening around the lid.
        dz, dx = np.indices(rgb.shape[:2]) * 0.075
        dx -= centre[0] + 58
        dz -= centre[1] + 47
        d = np.hypot(dx, dz)
        regions, count = label((rgb[:, :, 0] > 192) & (d > 0.675) & (d < 1.50), np.ones((3, 3)))
        angles = []
        for k0 in range(1, count + 1):
            part = regions == k0
            if part.sum() > 1:
                angles.append(np.arctan2(dz[part].mean(), dx[part].mean()))
        targets = np.array(row["cover"][2:]) - np.arctan2(s, c)
        assert len(targets) == len(angles)
        diff = np.cos(np.array(angles)[:, None] - targets)
        assert np.min(np.max(diff, axis=0)) > np.cos(np.deg2rad(16))
        shifts.append(centre - [U, V])
        radii.append(rim)
        # Hold out interleaved returns from each cap and refit each
        # fold from the same approximate seeds, before rounding to cm.
        candidates = (np.hypot(u - a, v - b) < 1.35) & (y > 32.15) & (y < 33.7)
        folds = np.arange(len(y)) % 5
        for n in range(5):
            T, W, crest, curve, _ = dome(u, v, y, a, b, folds != n)
            test = candidates & (folds == n)
            control.extend(abs(y[test] - crest + curve * np.hypot(u[test] - T, v[test] - W) ** 2))

        def heights(key):
            return mesh.rendered(row[key], [0, 0, 0], x[inside], z[inside], y[inside])[0]

        errors = heights("points")
        assert np.isfinite(errors).all()
        assert np.median(errors) < 0.055
        print(row["id"], len(errors), np.percentile(errors, [50, 90]).round(3))
        new.extend(errors)
        if "before" in row:
            prior = heights("before")
            assert (errors < 0.12).sum() > (prior < 0.12).sum()
            paired.extend(errors)
            old.extend(prior)
    shifts = np.array(shifts)
    lean = [
        np.linalg.norm(shift - np.median(np.delete(shifts, i, axis=0), axis=0))
        for i, shift in enumerate(shifts)
    ]
    print(
        "radii",
        np.round(radii, 2),
        "lean",
        np.median(shifts, axis=0).round(2),
        "held",
        np.round(lean, 2),
    )
    assert max(lean) < 0.46
    for tag, values in [("before", old), ("paired", paired), ("full", new), ("held", control)]:
        e = np.array(values)
        print(
            tag,
            len(e),
            np.isfinite(e).sum(),
            (e < 0.12).sum(),
            np.percentile(e[np.isfinite(e)], [50, 90]).round(3),
        )
    assert np.percentile(control, 90) < 0.1


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
