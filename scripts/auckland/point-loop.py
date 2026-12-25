"""Compare the two Hobsonville Point walkways with independent 2024 observations."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import laspy
import numpy as np
from scipy.spatial import cKDTree

lines = import_module("field-lines")


def read(path, bounds):
    options = laspy.DecompressionSelection.base().decompress_classification().decompress_intensity()
    pieces = []
    x0, z0, x1, z1 = bounds
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=options) as src:
        h = src.header
        for p in src.chunk_iterator(320000):
            x = p.X * h.scales[0] + (h.offsets[0] - 1756000)
            z = 5919600 - h.offsets[1] - p.Y * h.scales[1]
            box = (x > x0) & (x < x1) & (z > z0) & (z < z1)
            take = box & (p.classification == 2) & (p.return_number == 1)
            if take.any():
                pieces.append(np.column_stack([x[take], z[take], p.intensity[take]]))
    return np.concatenate(pieces)


def sections(path):
    d = np.r_[0., np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    along = np.linspace(.2, d[-1] - .2, round(d[-1] / .42))
    centre = np.stack([np.interp(along, d, a) for a in path.T], axis=1)
    left = np.gradient(centre, axis=0)[:, ::-1] * [-1, 1]
    unit = left / np.linalg.norm(left, axis=1)[:, None]
    return centre[:, None, :] + unit[:, None, :] * np.linspace(-2., 2., 41)[None, :, None]


def score(sites, ground, native):
    x, z = sites.transpose(2, 0, 1)
    light = lines.pixels(native, x, z)
    core = light[:, 18:23].mean(1)
    # Compare both flanks. At a bend the two can have different cover.
    flank = (light[:, 2:8].mean(1) + light[:, -8:-2].mean(1)) * .5
    i = cKDTree(ground[:, :2]).query(sites[:, [4, 20, 36]], k=5)[1]
    laser = np.median(ground[i, 2], axis=-1)
    left, mid, right = laser.T
    outer = (left + right) * .5
    return {
        "n": len(core),
        "bright": np.mean(core > 174),
        "bright_margin": np.median(core - flank),
        "nIR_low": np.mean(mid < 3200),
        "nIR_margin": np.median(outer - mid),
    }


def apron(model, native, ground):
    from shapely import contains_xy
    from shapely.geometry import Polygon, LineString

    a = model["apron"]
    def slab(key):
        rings = [np.array(r).reshape(-1, 2) * .05 + [a["x"], a["z"]] for r in a[key]]
        return Polygon(rings[0], rings[1:])

    before, after = slab("rings"), slab("clipped")
    assert before.is_valid and after.is_valid and before.covers(after)
    assert len(after.interiors) == len(before.interiors) == 3
    loop, spur = model["-6"]
    loss = before.difference(after)
    for path in (loop, spur):
        loss = loss.difference(LineString(np.array(path) * .05).buffer(.78))
    assert 37 < loss.area < 39
    left, top, right, bottom = loss.bounds
    z, x = np.mgrid[top:bottom:.1, left:right:.1]
    where = contains_xy(loss, x, z)
    x, z = x[where], z[where]
    light = lines.pixels(native, x, z)
    index = cKDTree(ground[:, :2]).query(np.column_stack([x, z]), k=5)[1]
    intensity = np.median(ground[index, 2], axis=-1)
    print("apron", round(loss.area, 2), "m², removed probes", len(x), "bright",
          round(np.mean(light > 174), 3), "low intensity", round(np.mean(intensity < 3200), 3))
    assert np.mean(light > 174) < .2 and np.mean(intensity < 3200) < .35


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    args = parser.parse_args()
    model = json.loads(check_output([
        "node", "test/point-loop.mjs", "--model"
    ], cwd=Path(__file__).resolve().parents[2]))
    native = lines.photo.Native(args.native, download=args.download)
    ground = read(args.las / "BA31_2735.laz", (-7616, -7228, -7491, -7102))
    apron(model, native, ground)
    result = []
    for label in ["original", "-6"]:
        loop, spur = model[label]
        locations = np.concatenate([sections(np.array(line) * .05) for line in [loop[:-3], spur]])
        metrics = score(locations, ground, native)
        result.append(metrics)
        print(label, {k: round(float(v), 3) for k, v in metrics.items()})
    old, current = result
    assert current["bright"] > .94 and current["nIR_low"] > .9
    assert current["bright_margin"] > 55 and current["nIR_margin"] > 750
    for measure in ["bright", "nIR_low"]:
        assert current[measure] > old[measure] + .5


if __name__ == "__main__":
    main()
