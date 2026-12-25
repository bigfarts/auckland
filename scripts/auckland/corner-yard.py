"""Recheck the Onekiritea corner court against local, unmodified survey files.

Pass a BA31 2735 LAZ and one or more native imagery caches (or the full
BA31_1000_2735.tiff). Optionally pass the original frame 26 from sequence
3595337. Prints measurements in the tint-volumes.json frame, in metres.
"""
import argparse
import json
from importlib import import_module
from pathlib import Path

import laspy
import numpy as np
from scipy.ndimage import map_coordinates


record = next(q for q in json.loads(Path(__file__).with_name("tint-volumes.json").read_text())
              if q["id"] == -157243307433)
X, Z, C, S = record["base"]


def walk(paths):
    courses = import_module("architecture-courses")
    src = courses.Source(paths)
    tile, left, top = courses.survey.tile(X, Z)
    # 25 cm profiles on the ground. Look for the transition from pale
    # concrete to darker front yards within a corridor around the parcels.
    u = np.arange(-4.75, 64.5, .25)
    axis = np.arange(-10.1, -8.94, .025)
    delta = np.array([-.19, -.12, -.06, .06, .12, .19])
    w = axis[None, :, None] + delta[None, None, :] - .017 * u[:, None, None]
    i = (X + C*u[:, None, None] + S*w - left)/.075 - .5
    j = (Z + S*u[:, None, None] - C*w - top)/.075 - .5
    chip = (i//512).astype(int) + 13*(j//512).astype(int)
    rgb = np.zeros(i.shape+(3,), np.uint8)
    for k in np.unique(chip):
        img = src.chip(tile, int(k % 13), int(k // 13))
        m = chip == k
        for t in range(3):
            rgb[..., t][m] = map_coordinates(img[..., t], [j[m] % 512, i[m] % 512],
                                             order=1, mode="nearest")
    tone = rgb.mean(axis=-1)
    slope = (tone[:, :, :3]-tone[:, :, 3:]).mean(axis=-1)
    p = slope.argmax(axis=1)
    strong = (slope[np.arange(len(p)), p] > 4) & (p > 1) & (p < len(axis)-2)
    inner = axis[p] - .017*u
    # Separate alternating profiles before rejecting large fit residuals.
    # Nearby samples are correlated. This checks repeatability, not an
    # independent absolute accuracy estimate for the orthophoto.
    train = strong & (u % .5 < .1)
    test = strong & ~train
    first = np.polyfit(u[train], inner[train], 1)
    kept = train & (abs(np.polyval(first, u)-inner) < .19)
    fit = np.polyfit(u[kept], inner[kept], 1)
    proposed = -10.36 - .019*u
    old = -9 - 2.08*(u + 6.86)/71.99
    print(tile, "blocks", np.unique(chip).tolist(), "inward edge W = mU + b", fit.round(4))
    print("held profiles", test.sum(), "fit, archived, revised median errors")
    for line in [np.polyval(fit, u), old+.78, proposed+.78]:
        print(round(float(np.median(abs(line[test]-inner[test]))), 3))
    assert test.sum() >= 105 and np.median(abs(proposed[test]+.78-inner[test])) < .12


def returns(path):
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        for q in src.chunk_iterator(200000):
            x = np.asarray(q.x) - 1756000 - X
            z = 5919600 - np.asarray(q.y) - Z
            u, w = x*C+z*S, x*S-z*C
            m = ((u > -10) & (u < 65) & (w > -18) & (w < 7)
                 & (np.asarray(q.return_number) == 1))
            if m.any():
                rows.append(np.column_stack((u[m], w[m], np.asarray(q.z)[m]-16.5,
                                             np.asarray(q.intensity)[m])))
    u, w, h, intensity = np.vstack(rows).T
    # Alternating bands avoid testing on the exact same roof hits as
    # the fit. Leave all outliers on the test side in the residuals.
    roof = (u > 4.88) & (u < 6.65) & (w > -4.57) & (w < 2.77) & (h > 3) & (h < 3.91)
    train = roof & (np.floor((w+7)*1.8) % 2 == 0)
    test = roof & ~train
    points = np.column_stack((np.ones_like(u), u-5, w))
    p = np.linalg.lstsq(points[train], h[train], rcond=None)[0]
    keep = train & (abs(points @ p-h) < .12)
    p = np.linalg.lstsq(points[keep], h[keep], rcond=None)[0]
    error = np.quantile(abs((points @ p-h)[test]), [.5, .9])
    print("covered side H = a + b(U-5) + cW", p.round(4), "fit", keep.sum(),
          "test", test.sum(), "median, P90", error.round(3))
    assert test.sum() >= 30 and error[0] < .03 and error[1] < .07
    # Returns on the upright side, away from roof, berm and gate.
    side = (u > 6.8) & (u < 7.31) & (w > -3.92) & (w < 1.7) & (h > .32) & (h < 3.04)
    print("return wall", side.sum(), "U and H limits", np.median(u[side]).round(3),
          np.quantile(h[side], [0, 1]).round(3))
    assert side.sum() >= 12 and abs(np.median(u[side])-7.05) < .062
    print("first returns, H quantiles 5/50/90, median intensity")
    for name, l, r, a, d in [
        ("street", -4, -1, -15.9, -14.4), ("crossing", 1.45, 6.4, -13.36, -11.35),
        ("footpath", 1.45, 6.44, -11.11, -9.68), ("court", 1.47, 6.15, -9.25, -5.1),
        ("front", -5.8, 0, -9.37, -8.25), ("lawn", -4.1, -.6, -8, -7),
        ("berm crown", -2.4, -1.34, -12.41, -11.57), ("right planting", 6.95, 8, -9.24, -7.15),
        ("passage", 7.2, 7.85, -4.74, 3.82)
    ]:
        mask = (u > l) & (u < r) & (w > a) & (w < d)
        print(name, mask.sum(), np.quantile(h[mask], [.05, .5, .9]).round(3),
              round(float(np.median(intensity[mask]))))
        if name == "court":
            assert mask.sum() > 100 and np.quantile(h[mask], .9) < .14
        if name == "front":
            assert mask.sum() > 50 and 1 < np.median(h[mask]) < 1.6
    west = (abs(u+.137*(w+9.4)+5.78) < .34) & (w > -9.33) & (w < 5.81)
    print("side boundary", west.sum(), np.quantile(h[west], [.1, .5, .9]).round(3))
    # The public concrete ribbon continues into two recessed groups.
    # Normalise only for the gentle longitudinal fall along their fronts.
    v = w+.019*u
    z = h+.007*u
    for l, r in [(12.65, 30.19), (39.43, 56.21)]:
        span = (u >= l) & (u < r)
        apron = span & (v < -11.47) & (w > -13.55)
        court = span & (v > -9.49) & (v < -7.59)
        print("court", l, r, "crossing and setback intensity, coverage")
        for mask in [apron, court]:
            level = mask & (abs(z) < .38)
            print(level.sum(), mask.sum(), np.median(intensity[level]))
        assert np.count_nonzero(apron & (abs(z) < .38)) > .84*apron.sum()
        assert np.count_nonzero(court & (abs(z) < .38)) > .52*court.sum()
    for l, r in [(8.3, 12.14), (30.68, 34.17), (35.74, 38.61), (56.92, 59.32)]:
        bed = (u >= l) & (u < r) & (v > -9.52) & (v < -8.51)
        print("planted end", l, r, bed.sum(), "median", np.median(z[bed]).round(2))
        assert bed.sum() >= 10 and np.median(z[bed]) > 1.05
    for l, r in [(35.35, 39.7), (56.6, 61.1)]:
        crown = (u >= l) & (u < r) & (v < -11.1) & (w > -14.4-.005*u) & (h > .78) & (h < 6)
        print("berm", l, r, crown.sum(), "top", np.quantile(z[crown], .95).round(2))
        assert crown.sum() >= 60
    for centre in [16.65, 21.27, 25.94]:
        rail = (abs(u-centre) < .136) & (w > -9.32) & (w < -5.1) & (h > .25) & (h < 1.1)
        print("divider", centre, rail.sum(), "along", np.ptp(w[rail]).round(2))
        assert rail.sum() >= 4 and np.ptp(w[rail]) > 1.88


def photo(path):
    from PIL import Image
    with Image.open(path) as frame:
        assert frame.size == (4000, 3000)
        a = np.asarray(frame)
    fence = np.median(a[1725:1811, 632:776], (0, 1))
    veneer = np.median(a[1160:1404, 150:227], (0, 1))
    print("frame 26, dark palings and brick channel medians", fence, veneer)
    assert (fence < veneer).all()


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("cloud", type=Path)
    args.add_argument("imagery", type=Path, nargs="+")
    args.add_argument("--frame", type=Path)
    opts = args.parse_args()
    walk(opts.imagery)
    returns(opts.cloud)
    if opts.frame:
        photo(opts.frame)
