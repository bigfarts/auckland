"""Contrast possible access strips on an existing street-facing wall.

Use each source cell centre at most once per section. Hold a fifth of
each grid outside the fit before evaluating paving or clearance.
"""

from collections import Counter
from pathlib import Path
from argparse import ArgumentParser
from importlib import import_module
import json
import cv2
import numpy as np
import rasterio as rio

from replacement_sites import tiles

cv2.setNumThreads(1)
palette = import_module("roof-interior")


def locations(origin, leg, pad, step, test):
    a = np.array(leg[:2]) - origin
    b = np.array(leg[2:4]) - origin
    u, v = (a - b) * -1
    run = np.hypot(u, v)
    x, z = np.floor((np.minimum(a, b) - pad) / step).astype(int)
    r, t = np.ceil((np.maximum(a, b) + pad) / step).astype(int)
    if min(x, z) < 0 or max(r, t) > 1200 / step:
        return
    j, i = np.mgrid[z:t, x:r]
    use = ((i + 3 * j) % 5 == 4) == test
    i, j = i[use], j[use]
    dx, dz = (i + 0.5) * step - a[0], (j + 0.5) * step - a[1]
    return i, j, (u * dx + v * dz) / run, (v * dx - u * dz) / run, run


def measure(origin, item, plan, photo, surface, ground, test=False):
    leg = plan[2]
    width = item['prior'][1]
    half = 1.84 if width > 4 else 1.07
    pad = 5.75
    p = locations(origin, leg, pad, 0.6, test)
    h = locations(origin, leg, pad, 1, test)
    if p is None or h is None:
        return
    i, j, along, across, run = p
    gate = run - plan[4] - 0.68
    core = (abs(across) < half) & (along >= 1.24) & (along <= run - 1.03)
    near = core & (along < gate - 0.4)
    rim = core & (abs(along - gate) <= 1.01)
    bywall = core & (along < min(4.45, gate))
    crossing = core & (along >= gate + 0.34)
    side = (along > 1.7) & (along < gate + 0.68) & (abs(across) > half + 0.64) & (abs(across) < half + 1.54)
    blue, green, red = photo[j + 1, i + 1].astype(float).T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    foliage = (
        ((green - red > 3) & (green - blue > 5))
        | ((green - blue > 13) & (green - red > -4))
        | ((green - blue > 24) & (green - red > -9))
    )
    spread = np.maximum(np.maximum(abs(blue - red), abs(green - red)), abs(green - blue))
    mineral = (~foliage) & (spread < 24) & (light > 46) & (light < 232)
    if not test and (
        min(near.sum(), bywall.sum(), rim.sum()) < 5 or core.sum() < 15 or np.any(light[core] <= 1)
    ):
        return

    def rate(ok, area):
        return round(float(ok[area].mean()), 3) if area.any() else -1.0

    # Classify both approaches in the same source rasters. The street
    # sample ends before the carriageway at the head of the crossing.
    i, j, along, across, _ = h
    dem = ground[j, i]
    height = surface[j, i] - dem
    strip = (along > 1.18) & (along < run - 0.97) & (abs(across) < half)
    roof = (along < -1) & (along > -4.96) & (abs(across) < 1.13)
    valid = np.isfinite(height) & (surface[j, i] > -30) & (dem > -30)
    if not test and (strip.sum() < 6 or roof.sum() < 4 or not valid[strip | roof].all()):
        return
    low = (height < 0.37) & (height > -0.45) & valid
    tall = (height > 0.83) & valid
    sheltered = (height > 2.1) & valid
    if test:
        return [
            int((core & mineral).sum()),
            int(core.sum()),
            int((low & strip).sum()),
            int((strip & valid).sum()),
        ]
    return dict(
        pave=rate(mineral, core),
        inner=rate(mineral, near),
        wall=rate(mineral, bywall),
        rim=rate(mineral, rim),
        outer=rate(mineral, crossing),
        green=rate(foliage, core),
        garden=rate(foliage, near),
        sides=rate(foliage, side),
        low=rate(low, strip),
        tall=rate(tall, strip),
        roof=rate(sheltered, roof),
        run=round(float(run), 2),
        relief=round(float(np.ptp(dem[strip])), 2),
        crest=round(float(height[strip].max()), 2),
    )


def walk(origin, plan, photo, surface, ground):
    p = locations(origin, plan[3], 2, 0.6, False)
    h = locations(origin, plan[3], 2, 1, False)
    if p is None or h is None:
        return
    i, j, along, across, run = p
    core = (along >= 1.09) & (along <= run - 0.46) & (abs(across) < 0.51)
    if core.sum() < 4:
        return
    blue, green, red = photo[j[core] + 1, i[core] + 1].astype(float).T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    mineral = ~(((green - red > 3) & (green - blue > 5)) | ((green - blue > 13) & (green - red > -4)))
    mineral &= (abs(red - blue) < 27) & (light > 44) & (light < 229)
    i, j, along, across, _ = h
    core = (along > 1.18) & (along < run - 0.38) & (abs(across) < 0.54)
    if not core.any():
        return
    if not np.all((surface[j[core], i[core]] > -30) & (ground[j[core], i[core]] > -30)):
        return
    height = surface[j[core], i[core]] - ground[j[core], i[core]]
    return [round(float(mineral.mean()), 3), round(float(np.mean(height > 0.57)), 3)]


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("plans", type=Path)
    p.add_argument("survey", type=Path)
    p.add_argument("out", type=Path)
    opt = p.parse_args()
    sources = tiles(opt.survey)
    count = Counter()
    with opt.out.open("w") as file:
        for key, rows in map(json.loads, opt.plans.open()):
            if not rows or key not in sources:
                continue
            origin = np.array(key.split('_'), int) * 1200

            def raster(layer):
                with rio.open(opt.survey / layer / sources[key]) as src:
                    assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
                    return src.read(
                        1,
                        window=rio.windows.Window(
                            origin[0] + 1756000 - src.bounds.left,
                            origin[1] + src.bounds.top - 5919600,
                            1200,
                            1200,
                        ),
                    )

            photo = palette.read_page(key, 1)
            if photo.shape[0] != 2002:
                continue
            data = photo, raster('dsm'), raster('dem')
            page = []
            for item in rows:
                count['rows'] += 1
                pair = 'after' in item
                scenarios = ['before', 'after'] if pair else ['before']
                a = measure(origin, item, item['before'], *data)
                b = measure(origin, item, item['after'], *data) if pair else None
                if not a or (pair and not b):
                    continue
                count['coverage'] += 1
                c = walk(origin, item['before'], *data)
                d = walk(origin, item['after'], *data) if pair else None
                if not c or (pair and not d):
                    continue
                count['paired' if pair else 'single'] += 1
                item['checks'] = [a, b, c, d]
                view = [measure(origin, item, item[k], *data, test=True) for k in scenarios]
                item['control'] = view
                page.append(item)
            if page:
                print(json.dumps([key, page], separators=(',', ':')), file=file)
            count['pages'] += 1
            if count['pages'] % 100 == 0:
                print(count)
    print(count)


if __name__ == "__main__":
    main()
