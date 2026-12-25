"""Refit selected joined 1 m infill contours as separate measured roof groups.

Run from repository root. See inferred-groups.md. Shapely 2, NumPy,
Rasterio and Pillow only. Coordinates are sheet metres in EPSG:2193,
with positive v towards the south at zero rotation.
"""
from pathlib import Path
from collections import defaultdict
import json
import math
import sys

import numpy as np
import rasterio as rio
import shapely as sh
from replacement_sites import photo, tiles


def rotation(angle):
    a = math.radians(angle)
    return np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]])


def shape(site, coords):
    points = np.array(coords).reshape(-1, 2)
    if len(points) == 2:
        (a, b), (c, d) = points
        points = np.array([[a, b], [a, d], [c, d], [c, b]])
    raw = np.asarray(site["origin"]) + points @ rotation(site["angle"]).T
    poly = sh.Polygon(np.round(raw, 1))
    assert poly.is_valid and poly.area >= 40
    return poly


def readings(site, polygon, source, index):
    # Read the complete plan, including adjoining photo or elevation tiles
    # for structures with a centroid on just one side of a sheet seam.
    i, j = map(int, site["sheet"].split("_"))
    a, b, c, d = polygon.bounds
    u, v, w, h = int(a // 1), int(b // 1), math.ceil(c), math.ceil(d)
    value = np.full((2, h - v, w - u), -9999.0)
    for di in range(u // 1200, (w - 1) // 1200 + 1):
        for dj in range(v // 1200, (h - 1) // 1200 + 1):
            tile = index[f"{i + di}_{j + dj}"]
            x0, x1 = max(u, di * 1200), min(w, di * 1200 + 1200)
            z0, z1 = max(v, dj * 1200), min(h, dj * 1200 + 1200)
            for k, band in enumerate(("dem", "dsm")):
                with rio.open(source / band / tile) as src:
                    x = 1756000 + 1200 * i + x0 - int(src.bounds.left)
                    z = int(src.bounds.top) - 5919600 + 1200 * j + z0
                    cut = rio.windows.Window(x, z, x1 - x0, z1 - z0)
                    value[k, z0-v:z1-v, x0-u:x1-u] = src.read(1, window=cut)
    z, x = np.mgrid[v:h, u:w]
    ok = sh.contains_xy(polygon, x + .5, z + .5)
    dem, dsm = value[:, ok]
    cell = np.column_stack([x[ok], z[ok]])
    return cell + .5, dem, dsm, (cell[:, 0] + 3 * cell[:, 1]) % 5


def tint(site, points):
    # Reproject interior points into the apparent slant of the photo.
    # No assumption about the imaged roof material or paint name.
    i, j = map(int, site["sheet"].split("_"))
    pos = np.floor(points / .6).astype(int)
    groups = defaultdict(list)
    for x, z in pos:
        di, dj = x // 2000, z // 2000
        groups[f"{i + di}_{j + dj}"].append((x % 2000 + 1, z % 2000 + 1))
    colours = []
    for key, group in groups.items():
        pic = photo(key)
        for x, z in group:
            colours.append(pic[z, x])
    r, g, b = np.rint(np.median(colours, axis=0)).astype(int)
    return int(r * 65536 + g * 256 + b)


def fit(site, poly, levels, xy, dem, heights, learn):
    # Candidate ridges are controlled by the manually traced eave axes.
    # A short off-axis ridge can rise above a much flatter return.
    # Clip descending planes at the shared wall to keep that apron.
    ring = np.asarray(poly.exterior.coords[:-1])
    corner = ring.min(axis=0)
    bottom = int(round(np.median(dem[learn]) * 10))
    min_wall = 23 * levels
    h = heights - bottom * .1
    best = None

    def offer(form, wall, pitch=None, support=None, skew=0):
        nonlocal best
        if wall < min_wall or wall > levels * 39:
            return
        model = wall * .1
        high = wall
        if pitch:
            high += pitch[2]
            model += np.maximum(0, pitch[2] * .1 - pitch[1] * .01 * support)
        err = np.abs(h - model)
        loss = np.minimum(err[learn], 1).mean() + .019 * bool(form) + skew * .004
        if best is None or loss < best[0]:
            best = loss, bottom, wall, high, form, pitch, err

    offer(0, int(round(np.median(h[learn]) * 10)))
    for extra in (0, 90):
        angle = (site["angle"] + extra) % 180
        basis = rotation(angle)
        uv = (ring - corner) @ basis
        u, v = ((xy - corner) @ basis).T
        (a, b), (c, d) = uv.min(axis=0), uv.max(axis=0)
        y = h[learn]
        mid = (b + d) * .5
        half = (d - b) * .5
        distance = min(half, (c - a) * .5)
        for t in (0, -.2, .2, -.4, .4, -.55, .55, 1, -1):
            k = round((mid + t * half) * 10)
            mono = abs(t) == 1
            for hip in ([False] if mono else [True, False]):
                # A compact hip floating above a level perimeter creates an artificial
                # shelf. Only offset gables may have a flatter attached return.
                if hip and (t or distance + .05 < half):
                    continue
                lo, stop = ((a + distance, c - distance) if hip else (a - .2, c + .2))
                start, end = round(lo * 10), round(stop * 10)
                support = np.abs(v - k * .1)
                if hip:
                    support = np.maximum(support, np.maximum(start * .1 - u, u - end * .1))
                width = (2 if mono else 1 - abs(t)) * (half if not hip else distance)
                response = np.maximum(0, width - support[learn])
                if np.ptp(response) < .7:
                    continue
                keep = np.ones(len(y), dtype=bool)
                for _ in range(3):
                    a0, b0 = response[keep], y[keep]
                    center = a0.mean()
                    gain = ((a0 - center) @ (b0 - b0.mean())) / max(.01, np.sum((a0 - center)**2))
                    base = b0.mean() - gain * center
                    residual = abs(y - base - gain * response)
                    keep = residual <= max(.20, np.quantile(residual, .83))
                slope, rise = round(gain * 100), round(width * gain * 10)
                if not 5 <= slope <= 100 or not 4 <= rise <= 39:
                    continue
                wall = round(float(np.median(y - np.maximum(0, rise * .1 - slope * .01 * support[learn]))) * 10)
                pitch = [int(round(4 * angle)), slope, rise, start, end, k]
                offer(3 if mono else 1 if hip else 2, wall, pitch, support, abs(t))
    return best


def resolve(site, source, index, controls):
    shapes = [shape(site, spec[2:]) for spec in site["homes"]]
    result = []
    for slot, ((levels, kind, *_), poly) in enumerate(zip(site["homes"], shapes)):
        gap = min((poly.distance(other) for other in shapes if poly != other), default=999)
        xy, dem, h, bucket = readings(site, poly, source, index)
        valid = (dem > -50) & (h > -50)
        inner = sh.contains_xy(poly.buffer(-.65), *xy.T) & valid
        learn = inner & (bucket < 4)
        checked = inner & (bucket == 4)
        fid = site["id"] - slot * 1_000_000_000_000
        fit_result = fit(site, poly, levels, xy, dem, h, learn)
        assert fit_result is not None, fid
        _, bottom, wall, peak, form, pitch, error = fit_result
        photo_points = xy[inner] + np.clip((h - dem)[inner, None], 0, 10) * site["lean"]
        swatch = tint(site, photo_points)
        ring = np.rint(np.array(poly.exterior.coords[:-1]) * 10).astype(int).ravel().tolist()
        row = [fid, ring, bottom, wall, peak, swatch, kind, levels, form]
        if pitch:
            row += ["", [], [], pitch]
        tall = valid & (h - dem >= 1.75)
        print(fid, round(gap, 1), len(xy), int(tall.sum()), round(tall.mean(), 3), round(tall[inner].mean(), 3),
              checked.sum(), 'mae', round(error[checked].mean(), 3), round(np.median(error[checked]), 3),
              'in', round(error[inner].mean(), 2), round(np.quantile(error[inner], .9), 2),
              "height", bottom, wall, peak, "form", form, "rgb", hex(swatch))
        assert valid.all() and tall.mean() >= .94 and tall[inner].mean() >= .96, fid
        assert learn.sum() >= 25 and checked.sum() >= 8 and gap > 1.5, fid
        assert error[inner].mean() < .48, fid
        controls[fid] = np.column_stack([xy[checked], h[checked]]).round(4).tolist()
        result.append(row)
    return result


if __name__ == "__main__":
    source = Path(sys.argv[1])
    lookup = tiles(source)
    output, controls = {}, {}
    for site in json.loads(Path(sys.argv[2]).read_text()):
        records = resolve(site, source, lookup, controls)
        output[site["id"]] = records
    Path(sys.argv[3]).write_text(json.dumps(output))
    Path(sys.argv[4]).write_text(json.dumps(controls))
