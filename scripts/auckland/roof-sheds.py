"""Measure small roof colours from registered 7.5 and 15 cm strips, offline only."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import cv2
import numpy as np
import shapely as sh

from loading_surfaces import heights, photo

overview = import_module('architecture-overview')
courses = overview.courses
palette = import_module('roof-interior')
survey = courses.survey
cv2.setNumThreads(1)


def centres(bounds, left, top, step):
    l, t, r, b = bounds
    x = np.arange(np.floor((l - left) / step), np.ceil((r - left) / step), dtype=int)
    z = np.arange(np.floor((t - top) / step), np.ceil((b - top) / step), dtype=int)
    col, row = np.meshgrid(x, z)
    return col, row, left + (col + .5) * step, top + (row + .5) * step


def median(pixels):
    return np.rint(np.median(pixels, axis=0)).astype(int)


def render(rgb):
    return palette.tone(rgb[None], np.zeros(1, dtype=bool))[0]


def measure(source, scale, key, row, cells, terrain, surface, overview):
    area = scale * scale
    # One small rectangle on one sheet. Reject newly ambiguous coverage
    # rather than extending an observation to an adjacent roof.
    planar = survey.shape(key, row[:9])
    mask = planar.buffer(-.65)
    if row[9] or not planar.is_valid or not 10 < planar.area < 110 or mask.area < 5:
        return
    base = np.array(list(map(int, key.split('_')))) * 1200
    j, k, cm = np.asarray(cells).T
    inside = sh.contains_xy(mask, j + base[0] + .5, k + base[1] + .5)
    delta = surface[k, j] + terrain[k, j] - cm * .01
    fit = (np.abs(delta) < .42) & (surface[k, j] > 1.7)
    n = (fit & inside).sum()
    minimum = .80 if scale == 2 else .70
    if (n < max(7, minimum * inside.sum()) or np.any(surface[k[inside], j[inside]] < 1)
            or np.median(abs(delta[inside & fit])) > .20):
        return
    visible = np.zeros((k.max() - k.min() + 1, j.max() - j.min() + 1), bool)
    visible[k - k.min(), j - j.min()] = fit

    def agrees(x, z):
        return visible[(z - base[1]).astype(int) - k.min(), (x - base[0]).astype(int) - j.min()]

    tile, left, top = survey.tile(*mask.centroid.coords[0])
    col, line, x, z = centres(mask.bounds, left, top, .075 * scale)
    if col.min() < 0 or line.min() < 0 or col.max() >= 6400 // scale or line.max() >= 9600 // scale:
        return
    crop = sh.contains_xy(mask, x, z)
    x, z, col, line = (a[crop] for a in (x, z, col, line))
    stride = 13 if scale == 1 else 7
    chips = col // 512 + stride * (line // 512)
    pixels = np.empty((len(x), 3), dtype=np.int16)
    for part in np.unique(chips):
        keep = chips == part
        image = source.chip(tile, part % 13, part // 13) if scale == 1 else source.image(tile, part)
        pixels[keep] = image[line[keep] % 512, col[keep] % 512]
    if not pixels.any(axis=1).all():
        return
    corners = np.array(planar.exterior.coords[:-1])
    axis = corners[1] - corners[0]
    axis /= np.linalg.norm(axis)
    frame = np.array([axis, [-axis[1], axis[0]]])
    u, v = (np.stack([x, z], axis=1) - corners.mean(axis=0)).dot(frame.T).T
    eligible = agrees(x, z)
    strips = np.floor(v / (.225 * scale)).astype(int) % 3
    training = strips != 0
    fit = eligible & training
    if fit.sum() * area < 600:
        return
    # Use the local 60 cm page as a separate scale check. Its pixel
    # centres are registered independently of the native strip grid.
    ix, iz, mx, mz = centres(mask.bounds, *base, .6)
    use = sh.contains_xy(mask, mx, mz)
    softer = overview[iz[use], ix[use]][agrees(mx[use], mz[use])]
    red, green, blue = pixels.T
    leaf = (2 * green - red - blue > 20) & (green - red > -2) & (green - blue > 11)
    fraction = leaf[fit].mean()
    canopy = fraction > .20
    if canopy:
        # Some vegetation is high enough to distinguish it from green
        # metal. Keep neutral colours only where the laser sees the roof.
        if (scale > 1 or n < 12 or fraction > .60 or len(pixels) < 2600
                or (inside & (delta > 1)).sum() < 2):
            return
        eligible &= ~leaf & (np.ptp(pixels, axis=1) < 22)
        if eligible[fit].mean() < .40:
            return
        fit &= eligible
        softer = softer[np.ptp(softer, axis=1) <= 13]
        if fit.sum() < 660:
            return
    elif fraction > .07:
        return
    if len(softer) < 9:
        return
    rgb = median(pixels[fit])
    r, g, b = rgb
    if g > r * 1.122 and g > b * 1.224:
        return
    lum = pixels[fit].mean(axis=1)
    if not 60 <= rgb.mean() <= 244 or ((lum < 45) | (lum >= 245)).mean() > .08:
        return
    low, mid, high = np.percentile(lum, [10, 15, 90])
    if canopy:
        if rgb.mean() < 190 or np.ptp(rgb) > 12 or mid < 137 or high - mid > 105:
            return
    elif high - low > 52 or np.quantile(abs(pixels[fit] - rgb).max(axis=1), .80) > 26:
        return
    if abs(median(softer) - rgb).max() > (15 if canopy else 13):
        return
    # Avoid mistaking a bright face, dormer or neighbouring surface
    # for the entire roof. Check both axes and a deeper inset.
    tint, prior = render(rgb), survey.split(row[10])
    counts = []
    regions = [sh.contains_xy(planar.buffer(-1.05), x, z), u < 0, u > 0, v < 0, v > 0]
    if scale == 2:
        regions.extend([strips == 1, strips == 2])
    for side in regions:
        band = pixels[fit & side]
        if len(band) * area < 90 or abs(median(band) - rgb).max() > (25 if canopy else 13):
            return
        if scale == 2:
            # A single 15 cm pixel can mix shade, vegetation and sheet
            # metal. Require a gain in every region and both strip groups.
            ref = render(median(band))
            if (abs(tint - ref).sum() >= abs(prior - ref).sum()
                    or np.ptp(np.percentile(band.mean(axis=1), [10, 90])) > 64):
                return
        counts.append(len(band))
    if abs(rgb - survey.split(row[5])).max() > (82 if canopy else 60):
        return
    change = abs(tint - prior)
    if change.max() < 8 or change.mean() < 4:
        return
    check = pixels[eligible & ~training]
    if len(check) * area < 150:
        return
    evidence = dict(controls=int(inside.sum()), matched=int(n), native=int(fit.sum()),
                    bands=counts, overview=median(softer).tolist(), withheld=len(check),
                    reference=render(median(check)).tolist())
    return [row, 'canopy' if canopy else 'strip', rgb.tolist(), tint.tolist(), evidence]


def run(plans, root, rgb, output):
    sources = {1: courses.Source(rgb), 2: overview.Source(rgb)}
    with output.open('w') as dest:
        for line in plans.open():
            key, rows, resolution = json.loads(line)
            assert resolution == 1
            ground, surface = heights(key, root)
            image = photo(key)[:, :, ::-1]
            groups = {1: [], 2: []}
            for row, cells, scale in rows:
                q = measure(sources[scale], scale, key, row, cells, ground, surface, image)
                if q:
                    groups[scale].append(q)
            for scale, proposals in groups.items():
                if proposals:
                    print(json.dumps([key, scale * .075, proposals], separators=(',', ':')), file=dest)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('plans', type=Path)
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--rgb', type=Path, nargs='+', required=True)
    args = cli.parse_args()
    run(args.plans, args.root, args.rgb, args.output)
