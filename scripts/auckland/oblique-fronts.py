"""Fit oblique photos to surveyed control points. No images or textures are required.

Run python3 scripts/auckland/oblique-fronts.py [observations.json].
Measurements are local to each site's laser registration. U is along the
street, W into the building, and H above the site datum. See oblique-fronts.md.
"""
import json
from pathlib import Path
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares


def calibrate(spec):
    scale = spec["scale"]
    cx, cy = (np.array(spec["size"]) * .5 - spec["crop"]) * scale
    q = np.asarray(spec["controls"], float)
    target, spread = spec["focal"]

    def project(camera, points):
        cam = points[:, [0, 2, 1]] * [1, -1, 1]
        x, y, z = (cam @ cv2.Rodrigues(camera[:3])[0].T + camera[3:6]).T
        return np.column_stack([cx + camera[6] * x / z, cy + camera[6] * y / z])

    # A loose focal estimate and a near-level horizon limit degeneracy on
    # shallow roofs. Orthogonal principal axes and no lens model are assumed.
    def loss(cam):
        raw = (project(cam, q) - q[:, 3:]).ravel()
        return np.r_[raw, cam[2] * 48, (cam[6] - target) / spread]

    result = least_squares(loss, spec["guess"], loss="soft_l1", f_scale=1.25)
    error = np.sqrt(np.mean(result.fun[:-2] ** 2)) / scale
    print("Camera residual per coordinate %.2f pixels" % error)
    assert result.success and result.x[6] > 0 and error < 2.8
    return lambda p: project(result.x, p[None, :])[0] / scale


def on_walls(site, camera):
    # With one view the depth cannot be recovered. Use only independently
    # constrained wall planes, checking spans against the recorded frames.
    assert len(site["sources"][0]["controls"]) >= 8
    for name, (axis, plane, pixels, widths) in site["planes"].items():
        assert axis in (0, 1) and len(pixels) == 2 * len(widths)
        assert any(abs(wall[axis] - plane) < .01 for wall in site["walls"]) or any(
            abs(joint[2+axis] - plane) < .01 for joint in site["joints"])
        uv = []
        for target in pixels:
            def loss(q):
                return camera(np.insert(q, axis, plane)) - target

            result = least_squares(loss, [1., 2.4])
            assert result.success and np.linalg.norm(result.fun) < .01
            uv.append(result.x)
        print(name, ("W" if axis == 0 else "U"), "H", np.round(uv, 2).tolist())
        for (a, _), (b, _), width in zip(uv[::2], uv[1::2], widths):
            assert abs(b - a - width) < .18


def register(site):
    cameras = [calibrate(v) for v in site["sources"]]
    if len(cameras) == 1:
        return on_walls(site, cameras[0])
    assert len(cameras) >= 2
    scales = np.asarray([v["scale"] for v in site["sources"]])[:, None]
    residuals = []
    for name, points in site["ties"].items():
        coords = []
        for tie in points:
            target = np.asarray(tie).reshape(-1, 2) / scales

            def loss(p):
                return (np.array([project(p) for project in cameras]) - target).ravel()

            result = least_squares(loss, [8, .4, 2.4])
            assert result.success
            coords.append(result.x)
            residuals.extend(result.fun)
        positions = np.round(coords, 2)
        w = np.median(positions[:, 1])
        print(name, "U W H", positions.tolist(), "median W %.2f" % w)
        if name in site["targets"]:
            assert abs(w - site["targets"][name]) <= .13
    rms = np.sqrt(np.mean(np.square(residuals)))
    print("Tied feature residual %.2f pixels per coordinate" % rms)
    assert rms < 1.4


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_suffix(".json")
    for item in json.loads(path.read_text()):
        print("Plan", item["id"])
        register(item)
