"""Check paired vehicle strips in cached LINZ 15 cm imagery and 1 m surface residuals."""

from importlib import import_module
from pathlib import Path
import argparse
import json
import cv2
import numpy as np
from loading_surfaces import heights

controls = import_module("entrance-controls")
# Original projected lines displaced onto grass. These are negative controls.
prior = {
    4132434: [-5.736, 14.67, -6.836, -2.91, 2.48, 2.48],
    3846183: [-7.32, 12.767, -7.32, -2.816, 1.397, 1.397],
}


def ribbon(u, v, line):
    a, b, c, d, r, w = line
    length = np.hypot(c - a, d - b)
    station = ((u - a) * (c - a) + (v - b) * (d - b)) / length
    offset = ((u - a) * (d - b) - (v - b) * (c - a)) / length
    width = r + (w - r) * station / length
    return (station > 1.02) & (station < length - 1.97) & (np.abs(offset) < width * 0.7)


def check(site, db, survey):
    key = site["key"]
    owner = site["id"]
    x, z, tx, tz, nx, nz = site["frame"]
    i, j = map(int, key.split("_"))
    dem, delta = heights(key, survey)
    if owner == 3846183:
        # A public DEM grid cell is a metre square. Validate the actual
        # upper and lower reference cells, independent of mesh vertices.
        controls_path = Path(__file__).with_name("apron-banks.json")
        for a, b, p, q, high, low in json.loads(controls_path.read_text()):
            for side, (c, r, height) in ((1, high), (-1, low)):
                assert abs(dem[r, c] - height) < 0.001
                assert abs(delta[r, c]) < 0.19
                dx = 1200 * i + c + 0.5 - x
                dz = 1200 * j + r + 0.5 - z
                du = dx * tx + dz * tz - a
                dv = dx * nx + dz * nz - b
                assert (du * p + dv * q) * side > 0.59 and abs(du * q - dv * p) < 0.72
    # Both axes, at each site, lie within the same overview block.
    name, k, X, Z = controls.keyAt([x, z])
    img = cv2.imread(str(db.tile(name)[k]))
    assert img.shape == (512, 512, 3)
    jz, ix = np.mgrid[0:512, 0:512]
    dx = X + 0.15 * (ix + 0.5) - x
    dz = Z + 0.15 * (jz + 0.5) - z
    u, v = dx * tx + dz * tz, dx * nx + dz * nz

    def inspect(label, keep):
        assert not keep[[0, -1], :].any() and not keep[:, [0, -1]].any()
        b, g, r = img[keep].astype(float).T
        light = 0.3 * r + 0.4 * g + 0.3 * b
        assert light.min() > 5
        residual = delta[
            (z + dz[keep] - 1200 * j).astype(int), (x + dx[keep] - 1200 * i).astype(int)
        ]
        green = (
            (((g - r > 5) & (g - b > 16)) | ((g - r > 0) & (g - b > 24)))
            & (light > 44)
            & (light < 196)
        )
        mineral = (
            (g - b < 15)
            & (2 * g - r - b < 19)
            & (np.abs(b - r) < 27)
            & (light > 56)
            & (light < 239)
        )
        flat = np.mean(np.abs(residual) < 0.2)
        assert len(r) > (70 if label == "wing" else 700) and flat > 0.55
        if label == "previous":
            assert green.mean() > 0.7 and mineral.mean() < 0.22
        else:
            assert green.mean() < 0.012 and mineral.mean() > 0.75
        print(
            owner,
            name,
            k,
            label,
            len(r),
            round(green.mean() * 1000),
            round(mineral.mean() * 1000),
            round(flat * 1000),
        )

    for n, line in enumerate(site["lines"]):
        inspect(f"lane{n}", ribbon(u, v, line))
    if owner in prior:
        inspect("previous", ribbon(u, v, prior[owner]))
    for index, points in enumerate(site.get("aprons", [])):
        keep = np.ones_like(u, dtype=bool)
        for (a, b), (c, d) in zip(points, points[1:] + points[:1]):
            keep &= ((v - b) * (c - a) - (u - a) * (d - b)) > 0.38 * np.hypot(c - a, d - b)
        inspect("rear" if index else "wing", keep)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("traces", type=Path)
    parser.add_argument("images", type=Path, nargs="+")
    args = parser.parse_args()
    db = controls.Cache(args.images)
    for site in json.loads(args.traces.read_text()):
        check(site, db, args.survey)
