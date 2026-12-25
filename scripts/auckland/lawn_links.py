"""Verify the registered pedestrian ribbons against 15 cm orthophoto samples and 1 m heights."""

from importlib import import_module
from pathlib import Path
import argparse, json
import cv2
import numpy as np
from loading_surfaces import heights

controls = import_module("entrance-controls")


def strips(x, z, line, radius):
    # Use each original pixel centre once, even at corners.
    keep = np.zeros_like(x, dtype=bool)
    for (a, b), (c, d) in zip(line, line[1:]):
        u, v = c - a, d - b
        length = np.hypot(u, v)
        t = ((x - a) * u + (z - b) * v) / length
        offset = ((x - a) * v - (z - b) * u) / length
        keep |= (t >= 0) & (t <= length) & (np.abs(offset) < radius)
    return keep


def check(site, db, cache):
    key = site["key"]
    x, z, tx, tz, nx, nz = site["frame"]
    plan = site["plan"]
    line = plan["line"]
    a, b = np.mean(line, axis=0)
    name, k, X, Z = controls.keyAt([x + tx * a + nx * b, z + tz * a + nz * b])
    img = cv2.imread(str(db.tile(name)[k]))
    assert img.shape == (512, 512, 3)
    j, i = np.mgrid[0:512, 0:512]
    dx = X + 0.15 * (i + 0.5) - x
    dz = Z + 0.15 * (j + 0.5) - z
    u, v = dx * tx + dz * tz, dx * nx + dz * nz
    ex = x + dx
    ez = z + dz
    di, dj = map(int, key.split("_"))
    _, delta = heights(key, cache)

    def summary(label, points, half):
        # Stay inside the edge. Include the short join to the stair.
        keep = strips(u, v, points, 0.7 * half)
        b, g, r = img[keep].astype(float).T
        y = 0.34 * r + 0.46 * g + 0.2 * b
        residual = delta[(ez[keep] - 1200 * dj).astype(int), (ex[keep] - 1200 * di).astype(int)]
        assert y.min() > 5
        outside = strips(u, v, points, half + 0.76) & ~strips(u, v, points, half + 0.36)
        B, G, R = img[outside].astype(float).T
        adjacent = 0.34 * R + 0.46 * G + 0.2 * B
        assert adjacent.min() > 5
        assert residual.min() > -0.19 and residual.max() < 0.2
        delta_y = int(np.median(y) - np.median(adjacent))
        if label == "walk":
            assert len(y) > 100 and delta_y > 16
            if plan.get("oxide"):
                assert np.mean(r - g > 15) > 0.90
            else:
                assert abs(np.median(r - g)) < 8
        else:
            assert np.median(y) > 115 and abs(np.median(r - g)) < 8
        print(
            site["id"],
            name,
            k,
            label,
            len(y),
            int(np.median(y)),
            delta_y,
            int(np.median(r - g)),
            round(float(residual.min()), 3),
            round(float(residual.max()), 3),
        )

    summary("walk", line, plan["half"])
    if "lane" in plan:
        a, b, c, d, r = plan["lane"]
        summary("drive", [[a, b], [c, d]], r)
    if plan.get("full"):
        a, b, c, d, r = site["drive"]
        summary("original", [[a, b], [c, d]], r)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("traces", type=Path)
    parser.add_argument("images", type=Path, nargs="+")
    args = parser.parse_args()
    db = controls.Cache(args.images)
    for site in json.loads(args.traces.read_text()):
        check(site, db, args.survey)
