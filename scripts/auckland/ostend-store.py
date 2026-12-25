"""Check Ostend Domain tank lids and three panels on the service roof."""

from importlib import import_module
from pathlib import Path
from subprocess import check_output
import argparse
import json

import numpy as np
from scipy.optimize import least_squares

club = import_module("ostend-club")
photo = import_module("architecture-appearance")
key = "BA33_1000_2905"
axis = (26056.1, -6097.1, .972)
box = (26038.562, -6080.92, -.47852)


def colours(native, panels):
    origin = photo.corner(key, 3, 4)
    lower = np.hstack([native.chip(key, i, 4) for i in [2, 3]])
    upper = native.chip(key, 3, 3)

    def pixel(x, z):
        i, j = (np.floor((k-o)/.075).astype(int) for k, o in zip([x, z], origin))
        result = np.empty((*i.shape, 3))
        result[j < 0] = upper[j[j < 0]+512, i[j < 0]]
        result[j >= 0] = lower[j[j >= 0], i[j >= 0]+512]
        return result

    m, n = np.mgrid[-1.21:1.21:.075, -1.21:1.21:.075]
    for x, z, target in [(26041.7, -6087.82, [135, 141, 132]), (26044.26, -6084.51, [100, 105, 102])]:
        rgb = np.median(pixel(x+m, z+n), axis=(0, 1))
        print("Lid", x, rgb)
        assert np.max(abs(rgb-target)) < 3
    x, z, theta = box
    c, s = np.cos(theta), np.sin(theta)
    for a, b in [(-3.87, -1.59), (-1.59, 1.79), (1.79, 3.87)]:
        u, v = np.mgrid[a+.16:b-.16:.075, -.95:.95:.075]
        rgb = np.median(pixel(x+c*u-s*v, z+s*u+c*v), axis=(0, 1))
        print("Roof bay", a, rgb)
        if a == -1.59:
            assert min(rgb) > 225
        else:
            assert rgb[0]-rgb[2] > 30 and max(rgb) < 220

    # Compare the relative aerial values with the actual red channel
    # in each linear half-float batch, normalising the paint tint away.
    for (l, r), red in zip([(-3.43, -1.61), (2.01, 3.69)], panels):
        m, n = np.mgrid[-.0751:.076:.075, -.0751:.076:.075]
        u = np.linspace(l, r, 8)[None, :, None, None]+m
        v = np.linspace(-1.18, .841, 9)[:, None, None, None]+n
        rgb = np.median(pixel(x+c*u-s*v, z+s*u+c*v), axis=(2, 3))
        luminance = (rgb@[.2126, .7152, .0722])**2.2
        expected = np.rint(100*luminance.ravel()/luminance.mean())
        actual = np.array(red, dtype=np.uint16).view(np.float16).astype(float)
        error = abs(100*actual/actual.mean()-expected)
        print("Maximum difference in relative lightness (percentage points)", error.max())
        assert error.max() < 1


def compare(model, u, v, y, hold):
    for tag in ["walk", "packed"]:
        result = {}
        for name in (tag+"Before", tag):
            error, _ = club.rendered(model[name], axis, u, v, y)
            result[name] = error
            use = np.isfinite(error)
            print(name, int(use.sum()), "/", len(y), "covered. Median, p90",
                  np.round(np.quantile(error[use], [.5, .9]), 3),
                  "within 15 cm", int((error < .15).sum()),
                  "of which reserved", int((error[hold] < .15).sum()), "/", int(hold.sum()))
        before, after = result[tag+"Before"], result[tag]
        common = np.isfinite(before+after)
        assert common.sum() >= len(y)*.78
        assert (after < .15).sum() > (before < .15).sum()
        assert np.median(after[common]) < np.median(before[common])
        assert np.median(after[common]) < .04


def verify(model, path):
    # Reuse the hall loader with a shifted origin to include the western
    # end of the store. Convert back to the common local coordinates.
    c, s = np.cos(axis[2]), np.sin(axis[2])
    shifted = axis[0]-13*s, axis[1]+13*c, axis[2]
    u, v, y, kind, strip = club.survey(path, shifted)
    v += 13
    for lo, hi in [(-2.6, 1.52), (1.52, 5.71)]:
        choose = (u >= lo) & (u < hi) & (v >= 14.8) & (v < 19.2) & (y > 3) & (y < 5.45)
        assert set(kind[choose]) == {4, 5}
        a, b, h = u[choose], v[choose], y[choose]
        hold = np.arange(len(h)) % 5 == 0

        def residual(p):
            return p[2]-p[3]*np.hypot(a-p[0], b-p[1])-h

        result = least_squares(lambda p: residual(p)[~hold],
                               [(lo+hi)/2, 16.92, max(h), .16], loss="soft_l1", f_scale=.037)
        print("Cone u, v, peak, fall", np.round(result.x, 4))
        assert np.median(abs(residual(result.x)[hold])) < .04
        compare(model["4265022"], a, b, h, hold)

    take = (kind == 5) & (v > 19) & (v < 28) & (u > 0) & (u < 6)
    a, b, h = u[take], v[take], y[take]
    x, z = axis[0]+a*c-b*s-box[0], axis[1]+a*s+b*c-box[1]
    c, s = np.cos(box[2]), np.sin(box[2])
    along, across = x*c+z*s, z*c-x*s
    hold = np.zeros(len(h), bool)
    for l, r in [(-3.87, -1.59), (-1.59, 1.79), (1.79, 3.87)]:
        section = (along >= l) & (along < r)
        hold[np.flatnonzero(section)[::5]] = True
        # Check the fitted grade without every fifth height per bay.
        plane = np.column_stack([np.ones(len(h)), along, across])
        train = section & ~hold
        fit = np.linalg.lstsq(plane[train], h[train], rcond=None)[0]
        check = section & hold
        error = abs(plane[check]@fit-h[check])
        print("Plane excluding reserved heights", np.round(fit, 5),
              "held-out median, p90", np.round(np.quantile(error, [.5, .9]), 3))
        assert np.quantile(error, .9) < .06
    compare(model["4265025"], a, b, h, hold)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path, help="BA33_2905.laz")
    parser.add_argument("native", type=Path, help="7.5 cm COG block cache")
    parser.add_argument("--download", type=int, default=0, help="Optional public aerial range byte limit")
    args = parser.parse_args()
    shapes = json.loads(check_output(["node", "test/ostend-store.mjs", "--surfaces"],
                                     cwd=Path(__file__).resolve().parents[2]))
    verify(shapes, args.laser)
    colours(photo.Native(args.native, download=args.download), shapes['panels'])
