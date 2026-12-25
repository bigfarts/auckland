"""Check inferred outbuilding openings against the 2024 bare-earth and surface grids."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json

import numpy as np
import rasterio as rio

from shed_surveys import mapped, pages, sample, tiles
from unserved_survey import measure


def ground_profile(q, origin, terrain, surface):
    x, z = np.asarray(q['garage'][:2]) - origin
    nx, nz = q['wall'][q['front']][2:4]
    i, j = int(x), int(z)
    j, i = np.mgrid[j-7:j+8, i-7:i+8]
    dx, dz = i+.5-x, j+.5-z
    u, v = dx*nz-dz*nx, dx*nx+dz*nz
    ground = terrain[j, i]
    height = surface[j, i] - ground
    valid = (ground > -30) & (surface[j, i] > -30) & np.isfinite(height)
    test = (i + 3*j) % 5 == 4
    span = q['garage'][3]
    forward = (v > .28) & (v < 4.85) & (abs(u) < span*.5-.11)
    if (forward & ~valid & ~test).any():
        return
    levels = []
    # Compare the apron and the next 3 metres. At each feasible vehicle
    # centre, test both wheels together and allow room for a small car.
    for shift in sorted(set((0., max(0., span*.5-1), min(0., 1-span*.5)))):
        line = forward & (abs(u-shift) < 1.15) & ~test
        near = ground[line & (v < 1.91)]
        far = ground[line & (v > 3.04)]
        if len(near) < 2 or len(far) < 2:
            return
        levels.append(round(float(np.median(near) - np.median(far)), 2))
    held = forward & test & valid
    diff = ground[held & (v < 2.58)]
    tail = ground[held & (v >= 2.58)]
    delta = (round(float(np.median(diff)-np.median(tail)), 2)
             if diff.size and tail.size else None)
    return [min(levels), max(levels), delta]


def main():
    p = ArgumentParser(description=__doc__)
    for arg in ['proposals', 'ways', 'survey', 'output']:
        p.add_argument(arg, type=Path)
    opt = p.parse_args()
    rows = dict(map(json.loads, opt.proposals.open()))
    tags = mapped(rows, opt.ways)
    stats = Counter()
    source = tiles(opt.survey)
    with opt.output.open('w') as out:
        for key, items in rows.items():
            if key not in source:
                continue
            image = pages.read_page(key, 1)
            if image.shape[0] != 2002:
                continue
            origin = np.array(key.split('_'), int) * 1200

            def raster(layer):
                with rio.open(opt.survey / layer / source[key]) as dataset:
                    assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
                    window = rio.windows.Window(origin[0]+1756000-dataset.bounds.left,
                                                origin[1]+dataset.bounds.top-5919600, 1200, 1200)
                    return dataset.read(1, window=window)
            terrain = raster('dem')
            surface = raster('dsm')
            matches = []
            for q in items:
                evidence = sample(key, q, image, surface, terrain)
                if evidence is None:
                    continue
                x, z, t, w, _ = q['garage']
                nx, nz = q['wall'][q['front']][2:4]
                plan = dict(ring=q['shape'][0], obstacle=q.pop('obstacle'),
                            shutter=[x-origin[0], z-origin[1], nx, nz, w, t])
                q['survey'] = measure(plan, image, terrain, surface)
                stats['measured'] += 1
                if q['survey'] and q['survey']['blocks']:
                    stats['obstacles'] += 1
                q['evidence'] = evidence
                q['mapped'] = tags.get(q['id'], [])
                q['grade'] = ground_profile(q, origin, terrain, surface)
                stats['profiles'] += int(q['grade'] is not None)
                matches.append(q)
            if matches:
                print(json.dumps([key, matches], separators=(',', ':')), file=out)
            stats['sheets'] += 1
            if stats['sheets'] % 200 == 0:
                print(stats)
    print(stats)


if __name__ == '__main__':
    main()
