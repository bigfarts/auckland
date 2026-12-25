"""Check two false tree peaks over Seddon Fields against the actual returns."""

import argparse
from importlib import import_module
from pathlib import Path

import numpy as np
import shapely as sh

open_pitch = import_module("open-pitches")
survey = import_module("hockey-pitches")
source = open_pitch.source


def check(args):
    targets = [(-2883.5, 152.5), (-2919.5, 191.5)]
    native = source.Native(args.native, download=args.download)
    x, z, y, _ = survey.cloud(args.laser / "BA31_3744.laz", [sh.Point(t).buffer(5) for t in targets])
    for j, (X, Z) in enumerate(targets):
        d = np.hypot(x - X, z - Z)
        nearby = d < 2.8
        high = nearby & (y > (19 if j == 0 else 7)) & (y < 25)
        upper = np.percentile(y[high], [0, 50, 100])
        if j == 0:
            # Returns trace a thin horizontal bank above the field.
            assert high.sum() >= 20 and upper[0] > 20.7 and np.ptp(upper) < 0.35
            assert not np.any(nearby & (y > 8) & (y < 19))
        else:
            # The rear of the portable goal is lower than the front crossbar.
            assert high.sum() > 110 and upper[1] > 7.1 and upper[2] < 7.8
        u, v = np.mgrid[-3:3:0.075, -3:3:0.075]
        rgb = open_pitch.pixels(native, np.stack([X + u, Z + v], axis=-1))
        light = (rgb.min(-1) > 170) & (np.ptp(rgb, axis=-1) < 36)
        assert np.mean(light) > 0.025
        print(X, Z, high.sum(), upper.round(2), light.sum(), len(light.ravel()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
