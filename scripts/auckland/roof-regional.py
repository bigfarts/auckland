"""Resolve small roofs from the registered 60 cm pages and 1 m elevations."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import shapely as sh

from loading_surfaces import grid, heights, photo

strips = import_module('roof-sheds')
median, render = strips.median, strips.render
split = strips.survey.split


def choose(row, col, line, pixels, matches, controls):
    """Demand a stable improvement on both halves of each roof axis."""
    if row[9] or len(pixels) < 17:
        return
    groups = (line + 3 * col) % 5
    fit = groups != 0
    if fit.sum() < 13 or (~fit).sum() < 3:
        return
    red, green, blue = pixels.T
    if ((2 * green - red - blue > 20) & (green - red > -2) & (green - blue > 11)).any():
        return
    colour = median(pixels[fit])
    r, g, b = colour
    if g > 1.122 * r and g > 1.224 * b:
        return
    if np.max(abs(colour - split(row[5]))) > 55:
        return
    tint, prior = render(colour), split(row[10])
    if abs(tint - prior).mean() < 10:
        return
    lum = pixels[fit].mean(axis=1)
    if (np.ptp(np.percentile(lum, [10, 90])) > 51 or np.median(lum) < 60
            or (lum > 244).mean() > .05 or (lum < 40).mean() > .10):
        return

    ring = np.asarray(row[1]).reshape(-1, 2) * .1
    axis = ring[1] - ring[0]
    axis /= np.linalg.norm(axis)
    frame = np.array([axis, [-axis[1], axis[0]]])
    x, z = (col + .5) * .6, (line + .5) * .6
    u, v = (np.stack([x, z], axis=1) - ring.mean(axis=0)).dot(frame.T).T
    core = sh.contains_xy(sh.Polygon(ring).buffer(-1.05), x, z)

    def agrees(band, minimum):
        if len(band) < minimum:
            return False
        rgb = median(band)
        if abs(rgb - colour).max() > 10:
            return False
        ref = render(rgb)
        return abs(ref - tint).sum() < abs(ref - prior).sum()

    counts = []
    for side in (core, u < 0, u > 0, v < 0, v > 0):
        band = pixels[fit & side]
        if not agrees(band, 4):
            return
        counts.append(len(band))
    # Group zero is outside the fit but still has veto power. This makes
    # a striped shadow or the edge of an adjacent roof harder to accept.
    for group in range(5):
        if not agrees(pixels[groups == group], 2):
            return
    evidence = dict(controls=int(controls), matched=int(matches), fitted=int(fit.sum()),
                    bands=counts, checked=int((~fit).sum()),
                    reference=render(median(pixels[~fit])).tolist())
    return [row, 'page', colour.tolist(), tint.tolist(), evidence]


def measure(row, left, top, width, cm, ground, surface, image):
    ring = sh.Polygon(np.asarray(row[1]).reshape(-1, 2) * .1)
    if not ring.is_valid or not 14 <= ring.area <= 110:
        return
    inner = ring.buffer(-.65)
    if inner.area < 5.4:
        return
    expected = np.asarray(cm).reshape(-1, width) * .01 + row[2] * .1
    v, u = np.mgrid[top:top + expected.shape[0], left:left + width]
    mask = sh.contains_xy(inner, u + .5, v + .5)
    above = surface[v, u]
    delta = abs(ground[v, u] + above - expected)
    ok = (delta < .42) & (above > 1.7)
    count = (ok & mask).sum()
    if (count < max(8, .80 * mask.sum()) or np.any(above[mask] < 1)
            or np.median(delta[mask & ok]) > .16):
        return
    col, line, x, z = strips.centres(inner.bounds, 0, 0, .6)
    use = sh.contains_xy(inner, x, z)
    hit = ok[z[use].astype(int) - top, x[use].astype(int) - left]
    j, k = col[use][hit], line[use][hit]
    return choose(row, j, k, image[k, j].astype(np.int16), count, mask.sum())


def run(plans, root, output):
    # The compact per-sheet height arrays avoid millions of repeated
    # coordinates. Read neighbouring sheets together in source tile order.
    with gzip.open(plans) as f:
        pages = dict(json.loads(line) for line in f)
    with output.open('w') as dest:
        for key in sorted(pages, key=grid):
            if not all((root / part / (grid(key)[0] + '.tiff')).is_file() for part in ('dem', 'dsm')):
                continue
            ground, surface = heights(key, root)
            image = photo(key)[:, :, ::-1]
            proposals = []
            for item in pages[key]:
                q = measure(*item, ground, surface, image)
                if q:
                    proposals.append(q)
            if proposals:
                print(json.dumps([key, .6, proposals], separators=(',', ':')), file=dest)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('plans', type=Path)
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    args = cli.parse_args()
    run(args.plans, args.root, args.output)
