"""Validate the reviewed open bowling greens without editing the archive."""

from importlib import import_module
from pathlib import Path
import argparse
import json

import numpy as np
import rasterio
import shapely as sh

from bowling_greens import core, distance, green_ring, tiles, pair, world


source = import_module("architecture-appearance")


def pixels(native, points):
    flat = points.reshape(-1, 2)
    rgb = np.full((len(flat), 3), np.nan)
    sheets = np.floor((flat + [0, 26400]) / [480, 720])
    for i, j in np.unique(sheets, axis=0):
        key, x, z = source.tile(i*480 + 240, j*720 - 26400 + 360)
        px = np.floor((flat - [x, z]) / .075).astype(int)
        cr = px // 512
        selected = (sheets == [i, j]).all(axis=1)
        for c, r in np.unique(cr[selected], axis=0):
            use = selected & (cr == [c, r]).all(axis=1)
            chip = native.chip(key, int(c), int(r))
            rgb[use] = chip[px[use, 1] % 512, px[use, 0] % 512]
    assert np.isfinite(rgb).all()
    return rgb.reshape(points.shape[:-1] + (3,))


def grid(ground, top, polygon, inset):
    p = polygon.buffer(-inset)
    x0, z0, x1, z1 = p.bounds
    i, j = ground.index(1756000 + x0, 5919600 - z0)
    end, right = ground.index(1756000 + x1, 5919600 - z1)
    rows, cols = end-i+1, right-j+1
    window = rasterio.windows.Window(j, i, cols, rows)
    a = ground.read(1, window=window)
    b = top.read(1, window=window)
    assert a.shape == b.shape == (rows, cols)
    u, v = ground.xy(i, j)
    dz, dx = np.mgrid[:rows, :cols]
    use = sh.contains_xy(p, dx+u-1756000, dz+5919600-v)
    assert np.all(np.isfinite(a[use]+b[use]) & (a[use] > -5) & (b[use] > -5))
    return (b-a)[use]


def native_boundary(native, f):
    # At 60 evenly spaced stations on each side count visible
    # transitions in a 0.825 m strip centred 4 cm outside the trace.
    length, width = f[2:4]
    t = np.linspace(-.432, .432, 60)[:, None]
    d = .075 * np.arange(-5, 7)
    u, v = length*.5 + d + t*0, width*.5 + d + t*0
    a, b = length*t + d*0, width*t + d*0
    points = world(f, np.stack([u, a, -u, a]), np.stack([b, v, b, -v]))
    colours = pixels(native, points)
    jumps = distance(colours[:, :, 1:] - colours[:, :, :-1])
    return (jumps.max(axis=2) > 42).sum(axis=1)


def check_club_bank(native, f, colour):
    # At the clubhouse end the paving is a second, stronger transition.
    # Check the inner one across the width and keep the darker adjoining
    # strip out of the pitch. All offsets are relative to the host frame.
    t = np.linspace(-17, 17, 96)[:, None]
    d = np.arange(-48, 40) * .025
    rgb = pixels(native, world(f, f[2]*.5 + d, t))
    changed = distance(rgb - colour) > 50
    first = d[changed.argmax(axis=1)]
    assert changed.any(axis=1).all() and np.max(abs(first - .1)) <= .25
    outside = pixels(native, world(f, f[2]*.5 + 1, t))
    assert np.array_equal(np.median(outside, axis=(0, 1)), [101, 131, 105])


def verify(row, results, root, files, native):
    fid, key = row["id"], row["key"]
    host, record, laser, match = results[fid]
    assert key == host and record[1] == row["stamp"] == laser[1] == match[1]
    assert row["survey"] == [*match[3:5], match[-1], *laser[3:5], *laser[7:9]]
    assert laser[2] == laser[3] and abs(laser[12]) <= 3
    sheets = source.rows(Path("Auckland-data/sheets"), key)
    shape = source.shape(key, sheets[fid])
    dem, dsm = pair(root, files[key])
    control = source.shape(key, sheets[row["witness"][0]])
    raised = grid(dem, dsm, control, 1.3) > 1.8
    assert len(raised) >= 60 and raised.mean() >= .94
    print(fid, "standing reference", raised.sum(), "/", len(raised))
    crops = []
    for way, x, z, length, width, angle, colour, _, mottled in row["greens"]:
        f = x, z, length, width, angle, 1
        crop = green_ring(f)
        assert crop.intersection(shape).area >= crop.area*.94
        crops.append(crop)
        h = grid(dem, dsm, crop, 1.3)
        low = np.abs(h) < .20
        # At Kohimarama short clusters up to 1.61 m occur near the ends.
        # Require a clear inner square as well as low pitch-wide occupancy.
        centre = grid(dem, dsm, crop, 5)
        assert len(centre) >= 500 and (np.abs(centre) < .20).mean() >= .995
        assert len(h) >= 900 and low.mean() >= .95 and (h > 1.5).mean() < .009
        rgb = pixels(native, core(f))
        assert np.array_equal(np.median(rgb, axis=(0, 1)), colour)
        gap = np.percentile(distance(rgb - colour), 80)
        assert gap < 12 and bool(mottled) == (gap > 7)
        if way == row.get("clubBank"):
            check_club_bank(native, f, colour)
        sides = native_boundary(native, f)
        assert min(sides) >= 35
        print(way, "within 20 cm of terrain", low.sum(), "/", len(h), "edges", sides, "RGB", colour)
    coverage = sh.union_all(crops).intersection(shape).area / shape.area
    assert coverage > .78
    print("measured footprint share", round(coverage, 4))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("empty", type=Path, help="empty.json from the pre-change outline report")
    parser.add_argument("survey", type=Path, help="Directory containing the dem and dsm sheets")
    parser.add_argument("native", type=Path, help="Local 7.5 cm TIFF block cache")
    parser.add_argument("--download", type=int, default=0, help="Maximum optional public range bytes")
    args = parser.parse_args()
    review = json.loads(Path(__file__).with_name("open-pitches.json").read_text())
    results = {r[1][0]: r for r in json.loads(args.empty.read_text())}
    files = tiles(args.survey)
    native = source.Native(args.native, download=args.download)
    for row in review:
        verify(row, results, args.survey, files, native)
    print(native.used, "bytes fetched")
