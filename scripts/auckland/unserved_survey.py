"""Measure the full shutter width against both the roof and the approach."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json

import numpy as np
import rasterio as rio
import shapely as sh

from drive_sides import palette, tiles


def rate(mask, scope):
    return round(float(mask[scope].mean()), 3) if scope.any() else -1


def tally(mask, scope):
    return [int((mask & scope).sum()), int(scope.sum())]


def measure(q, image, dem, dsm):
    x, z, nx, nz, w, _ = q['shutter']
    half = w*.5 - .11

    def cells(step):
        pad = int(np.ceil(7.6/step))
        a, b = int(x/step), int(z/step)
        j, i = np.mgrid[b-pad:b+pad+1, a-pad:a+pad+1].reshape(2, -1)
        u, v = (i+.5)*step, (j+.5)*step
        outward = (u-x)*nx + (v-z)*nz
        along = abs((u-x)*nz - (v-z)*nx)
        fit = (i+3*j) % 5 != 4
        return i, j, u, v, outward, along, fit

    i, j, a, b, d, t, fit = cells(1)
    height = dsm[j, i] - dem[j, i]
    valid = np.isfinite(height) & (dsm[j, i] > -30) & (dem[j, i] > -30)
    low = (height > -.43) & (height < .42)
    tall = height > 1.74
    inner = (d < -.51) & (d > -3.53) & (t < half+.11)
    owner = sh.Polygon(np.array(q['ring']).reshape(-1, 2)*.1)
    inner &= sh.contains_xy(owner, a, b)
    strip = (d > 1.03) & (d < 6.26) & (t < half)
    core, drive = inner & fit, strip & fit
    if core.sum() < 4 or drive.sum() < 7 or not valid[core | drive].all():
        return
    roof = [int(core.sum()), rate(tall, core), round(float(np.median(height[core])), 2)]
    relief = [int(drive.sum()), rate(low, drive), rate(tall, drive),
              round(float(height[drive].max()), 2)]

    i, j, u, v, depth, shift, rgbfit = cells(.6)
    colour = image[j+1, i+1].astype('f4')
    blue, green, red = colour.T
    light = .24*red + .63*green + .13*blue
    vegetation = (((green-red > 3) & (green-blue > 5)) |
                  ((green-blue > 13) & (green-red > -4)) |
                  ((green-blue > 24) & (green-red > -9)))
    grass = vegetation & (green-red >= 3) & (green-blue > 8) & (light > 38)
    hard = (~vegetation) & (np.ptp(colour, axis=1) < 24) & (light > 46) & (light < 232)
    aperture = (depth > .84) & (depth < 6.32) & (shift < half)
    area = aperture & rgbfit
    near = area & (depth < 2.78)
    far = area & (depth >= 4.22)
    side = (depth > 1.49) & (depth < 5.73) & (shift > half+.29) & (shift < half+1.13) & rgbfit
    if min(near.sum(), far.sum()) < 7 or (light[area] <= 1).any():
        return
    # A narrow concrete or asphalt drive can pick up green chroma
    # from adjacent verges in the 60 cm compressed imagery. Demand
    # excess green in the centre and across most of the full width.
    centre = area & (shift < min(.68, w*.32))
    if centre.sum() < 5:
        return
    chroma = (2*green-red-blue)/(1+light)
    tone = [round(float(np.median(chroma[centre])), 3),
            round(float(np.quantile(chroma[area], .25)), 3),
            round(float(np.median(light[centre])), 2)]
    yard = [int(area.sum()), rate(vegetation, area), rate(grass, area), rate(hard, area),
            rate(vegetation, near), rate(vegetation, far), rate(vegetation, side),
            rate(hard, near), rate(hard, far)]
    check = [*tally(tall, inner & ~fit & valid), *tally(low, strip & ~fit & valid),
             *tally(vegetation, aperture & ~rgbfit), *tally(hard, aperture & ~rgbfit)]

    blocks = []
    if q['obstacle']:
        # Test the entire corridor of possible vehicle centres, even
        # where a double door could admit a car on either side.
        run = np.arange(.81, 3.52, .15)
        widths = np.linspace(-w*.5+.59, w*.5-.59, 24)
        px = x + nx*run[:, None] + nz*widths
        pz = z + nz*run[:, None] - nx*widths
        for ident, stamp, ring in q['obstacle']:
            neighbour = sh.Polygon(np.array(ring).reshape(-1, 2)*.1)
            if not neighbour.is_valid:
                continue
            cross = sh.contains_xy(neighbour, px, pz).all(axis=1)
            match = np.flatnonzero(cross[:-2] & cross[1:-1] & cross[2:])
            if not len(match):
                continue
            inset = (d > .74) & (d < 4.62) & (t < half+.19)
            inset &= sh.contains_xy(neighbour, a, b)
            under = inset & fit
            if under.sum() < 3 or not valid[under].all():
                continue
            approach = (depth > .73) & (depth < 3.4) & (shift < half)
            approach &= ~sh.contains_xy(neighbour, u, v)
            exposed = approach & rgbfit
            blocks.append([ident, stamp, round(float(run[match[0]]), 2),
                           int(under.sum()), rate(tall, under), int(exposed.sum()),
                           rate(hard, exposed), rate(vegetation, exposed),
                           round(float(np.median(height[under])), 2),
                           *tally(tall, inset & ~fit & valid), *tally(hard, approach & ~rgbfit)])
    return dict(roof=roof, relief=relief, yard=yard, tone=tone, check=check, blocks=blocks)


def run(rows, survey, output):
    source = tiles(survey)
    counts = Counter()
    with output.open('w') as out:
        for key, items in map(json.loads, rows.open()):
            if key not in source:
                continue
            origin = np.array(key.split('_'), int)*1200

            def raster(name):
                with rio.open(survey/name/source[key]) as dataset:
                    assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
                    return dataset.read(1, window=rio.windows.Window(
                        1756000+origin[0]-dataset.bounds.left,
                        origin[1]+dataset.bounds.top-5919600, 1200, 1200))

            dem, dsm = raster('dem'), raster('dsm')
            photo = palette.read_page(key, 1)
            if photo.shape[0] != 2002:
                continue
            measured = []
            for q in items:
                evidence = measure(q, photo, dem, dsm)
                if evidence is None:
                    continue
                counts['validation' if q['control'] == 'validation' else
                       'control' if q['control'] else 'inferred'] += 1
                if evidence['blocks']:
                    counts['blocked'] += 1
                measured.append(dict(q, evidence=evidence))
            if measured:
                print(json.dumps([key, measured], separators=(',', ':')), file=out)
            counts['pages'] += 1
            if counts['pages'] % 200 == 0:
                print(counts, flush=True)
    print(counts)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    run(args.rows, args.survey, args.output)
