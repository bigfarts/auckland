"""Refit selected joined 1 m infill contours as separate measured roof groups.

Run from repository root. See inferred-groups.md. Shapely 2, NumPy,
Rasterio and Pillow only. Coordinates are sheet metres in EPSG:2193,
with positive v towards the south at zero rotation.
"""
from pathlib import Path
from collections import defaultdict
import base64
import json
import math
import struct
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


def fit(site, poly, levels, xy, dem, heights, learn, gables=None, cross=None):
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
                # Broad hips can have an estimated rise just above the limit.
                # Test the limiting pitch, keeping the eave and error checks.
                if hip and 39 < rise <= 48 and slope <= 100:
                    slope, rise = round(390 / width), 39
                if not 5 <= slope <= 100 or not 4 <= rise <= 39:
                    continue
                wall = round(float(np.median(y - np.maximum(0, rise * .1 - slope * .01 * support[learn]))) * 10)
                pitch = [int(round(4 * angle)), slope, rise, start, end, k]
                offer(3 if mono else 1 if hip else 2, wall, pitch, support, abs(t))
    if gables:
        # A continuous terrace can have several distinct ridge crests.
        # Keep the whole address group together. The local U offsets
        # come from the visible ridges, independently of the street IDs.
        axis = int(round(4 * ((site["angle"] + 90) % 180)))
        basis = rotation(axis * .25)
        along = ((ring - corner) @ basis)[:, 0]
        start, end = round(along.min() * 10) - 2, round(along.max() * 10) + 2
        peaks = (np.array(site["origin"]) - corner
                 + np.column_stack([gables, np.zeros(len(gables))]) @ rotation(site["angle"]).T)
        offsets = np.round(((peaks @ basis)[:, 1]) * 10).astype(int)
        v = ((xy - corner) @ basis)[:, 1]
        separation = np.abs(v[:, None] - offsets * .1)
        support = separation.min(axis=1)
        assert np.min(np.diff(np.sort(offsets))) >= 35
        assert np.all((separation[learn] < 1.25).sum(axis=0) >= 8)
        for slope in range(20, 86, 2):
            for rise in range(8, 36):
                # Shared eave height, slope and rise. Same clipped planes
                # as a single gable with a flat apron on either side.
                wall = round(float(np.median(h[learn] - np.maximum(0, rise * .1 - slope * .01 * support[learn]))) * 10)
                pitch = [axis]
                for k in offsets:
                    pitch.extend([slope, rise, start, end, int(k)])
                offer(2, wall, pitch, support)

    if cross:
        # The survey shows a long ridge and full transverse crests on a
        # terrace. A negative pitch in architecture-ridges.js transposes
        # the two axes. The upper plane at each cell uses the lesser fall.
        axis = round(4 * (site["angle"] % 180))
        basis = rotation(axis * .25)
        uv = (ring - corner) @ basis
        u, v = ((xy - corner) @ basis).T
        a, b = np.floor(uv.min(axis=0) * 10).astype(int) - 1
        c, d = np.ceil(uv.max(axis=0) * 10).astype(int) + 1
        assert not gables and len(cross) >= 2
        joints = np.column_stack([cross[1:], np.full(len(cross) - 1, cross[0])])
        points = np.array(site["origin"]) + joints @ rotation(site["angle"]).T
        offsets = np.rint((points - corner) @ basis * 10).astype(int)
        k, side = int(offsets[0, 1]), offsets[:, 0]
        assert b + 20 < k < d - 20 and np.all((side > a + 20) & (side < c - 20))
        assert np.all(np.diff(np.sort(side)) >= 35)
        along = abs(v - k * .1)
        widths = abs(u[:, None] - side * .1)
        assert ((along[learn] < 1.25) & (widths[learn].min(axis=1) > 2)).sum() >= 8
        assert np.all(((widths[learn] < 1.25) & (along[learn, None] > 2)).sum(axis=0) >= 8)
        width = widths.min(axis=1)
        for slope in range(13, 26):
            for other in range(22, 51, 2):
                support = np.minimum(along, width * other / slope)
                for rise in range(9, 18):
                    gain = np.maximum(0, rise * .1 - slope * .01 * support[learn])
                    wall = round(float(np.median(h[learn] - gain)) * 10)
                    pitch = [axis, slope, rise, int(a), int(c), k]
                    for x in side:
                        pitch.extend([-other, rise, int(b), int(d), int(x)])
                    offer(2, wall, pitch, support)
        assert best and best[5] and len(best[5]) == 1 + 5 * len(cross), site["id"]

    return best


def fit_arrays(site, polygon, xy, dem, heights, learn):
    """Recover one straight pitch under all arrays without sliding a module.

    The reference packet holds the original solar stamp, count and rectangles.
    Estimate the gradient from elevation samples, then search hip lengths and
    eave levels on the rest of the roof. Only the other three sides can change.
    """
    data = base64.b64decode(site["arrays"], validate=True)
    assert data[4] > 0 and len(data) == 5 + data[4] * 13
    ring = np.asarray(polygon.exterior.coords[:-1])
    corner = ring.min(axis=0)
    axis = int(round(4 * ((site["angle"] + 90) % 180)))
    basis = rotation(axis * .25)
    bottom = int(round(np.median(dem[learn]) * 10))
    h = heights - bottom * .1
    u, v = ((xy - corner) @ basis).T
    cover = np.zeros(len(xy), bool)
    vertices = []
    for x, z, turn, w, d, *_ in struct.iter_unpack("<5H3B", data[5:]):
        centre = (np.array([x, z]) - 1200) * .02
        frame = rotation(turn * 180 / 65536)
        half = np.array([w, d]) * .005
        face = (xy - centre) @ frame
        sample = learn & (np.abs(face) < half + .4).all(axis=1)
        assert sample.sum() >= 2
        cover |= sample
        rectangle = np.array([[1, 1], [1, -1], [-1, -1], [-1, 1]]) * half @ frame.T + centre
        assert polygon.contains(sh.Polygon(rectangle).buffer(.12))
        vertices.extend((rectangle - corner) @ basis)
    # A measured pitch must be close to parallel to the traced eave. No
    # unconstrained or flat fallback when the evidence is inconsistent.
    assert cover.sum() >= 10
    a = np.column_stack([u[cover], v[cover], np.ones(cover.sum())])
    gradient, _, rank, _ = np.linalg.lstsq(a, h[cover], rcond=None)
    assert rank == 3 and abs(gradient[0]) < .08 and .1 < abs(gradient[1]) < .85
    sign = 1 if gradient[1] > 0 else -1
    v = v * sign
    slope = round(abs(gradient[1]) * 100)
    residual = h[cover] - v[cover] * slope * .01
    intercept = np.median(residual)
    assert np.mean(np.abs(residual - intercept)) < .1

    pu, pv = np.asarray(vertices).T
    pv = pv * sign
    bounds = (ring - corner) @ basis
    low, high = round(bounds[:, 0].min() * 10), round(bounds[:, 0].max() * 10)
    best = None
    for k in range(math.ceil(pv.max() * 10) + 1, round((bounds[:, 1] * sign).max() * 10) - 9):
        peak = round(10 * (intercept + slope * .01 * k * .1))
        for start in [low - 2, *range(low + 15, low + 61, 10)]:
            for end in [high + 2, *range(high - 15, high - 61, -10)]:
                # All array corners must sit inside the same plane.
                if end <= start or np.min(np.minimum(pu - start * .1, end * .1 - pu) + k * .1 - pv) < .12:
                    continue
                distance = np.maximum(abs(v - k * .1), np.maximum(start * .1 - u, u - end * .1))
                surface = peak * .1 - slope * .01 * distance
                for wall in range(max(23, peak - 39), min(40, peak - 3)):
                    if wall * .1 + .06 > peak * .1 - slope * .01 * (k * .1 - pv.min()):
                        continue
                    error = abs(h - np.maximum(wall * .1, surface))
                    loss = np.minimum(error[learn], 1).mean()
                    if best is None or loss < best[0]:
                        pitch = [axis, slope, peak - wall, start, end, k * sign]
                        form = 1 if start > low or end < high else 2
                        best = loss, bottom, wall, peak, form, pitch, error
    return best


def resolve(site, source, index, controls, laser=None):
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
        if "flights" in site:
            # A canopy can hide most of a roof even in the surface model.
            # Separate ground, roof and foliage with two raw laser strips.
            from survey_hips import solve
            assert len(shapes) == levels == kind == 1 and valid.all() and inner.sum() >= 30
            assert np.all(h - dem >= 1.75)
            bottom, wall, peak, pitch, controls[fid], visible = solve(
                site, poly, xy, dem, h, inner, rotation(site["angle"]), laser or source / "laser")
            swatch = tint(site, xy[visible] + (h - dem)[visible, None] * site["lean"])
            ring = np.rint(np.array(poly.exterior.coords[:-1]) * 10).astype(int).ravel().tolist()
            result.append([fid, ring, bottom, wall, peak, swatch, kind, levels, 1, "", [], [], pitch])
            continue
        if slot == 0 and "arrays" in site:
            assert levels == 1 and kind == 1
            fit_result = fit_arrays(site, poly, xy, dem, h, learn)
        else:
            # Terraces can follow a curved street. Their corners remain
            # in the common tracing frame. Measure ridges within each
            # roof's own rotated axes, keeping the group origin.
            turn = site.get("turn", {}).get(str(slot), 0)
            frame = dict(site, angle=site["angle"] + turn)
            fit_result = fit(frame, poly, levels, xy, dem, h, learn,
                              site.get("gables", {}).get(str(slot)),
                              site.get("cross", {}).get(str(slot)))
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
    laser = Path(sys.argv[5]) if len(sys.argv) > 5 else None
    for site in json.loads(Path(sys.argv[2]).read_text()):
        records = resolve(site, source, lookup, controls, laser)
        output[site["id"]] = records
    Path(sys.argv[3]).write_text(json.dumps(output))
    Path(sys.argv[4]).write_text(json.dumps(controls))
