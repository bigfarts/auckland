"""Assess the size, role and possible approaches of small detached roofs.

Use the filtered building extract. Keep source map labels independent
of the surface and aerial evidence for a cross-check on the decision.
"""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import gzip
import json
import numpy as np
import cv2
import rasterio as rio
import shapely as sh

from replacement_sites import tiles

pages = import_module("roof-interior")
cv2.setNumThreads(1)


def mapped(input, ways):
    # The ways are in NZTM, already rounded to the nearest 5 cm.
    # There is no need to retain tags, titles, addresses or coordinates.
    cells = {}
    for key, items in input.items():
        sites = [sh.Polygon(np.asarray(item['shape'][0]).reshape(-1, 2) * 0.1) for item in items]
        cells[key] = (sh.STRtree(sites), sites, items)
    overlaps = defaultdict(list)
    with gzip.open(ways) as f:
        for line in f:
            if b'"building":"yes"' in line and not any(
                x in line for x in (b'building:part', b'building:use', b'amenity')
            ):
                continue
            way, points, tags = json.loads(line)
            kind = tags.get('building:use', tags.get('building', 'other'))
            if kind == 'yes' and not ('building:part' in tags or 'amenity' in tags):
                continue
            a, b = points[0]
            i, j = int((a - 1756000) // 1200), int((5919600 - b) // 1200)
            cell = cells.get(f'{i}_{j}')
            if cell is None:
                continue
            index, sites, items = cell
            # All candidates are more than 50 m inside the sheet.
            # Ignore large, distant ways after the first vertex.
            if not len(
                index.query(
                    sh.box(
                        (a - 1756000) - 1200 * i - 28,
                        (5919600 - b) - 1200 * j - 28,
                        (a - 1756000) - 1200 * i + 28,
                        (5919600 - b) - 1200 * j + 28,
                    )
                )
            ):
                continue
            polygon = sh.Polygon([(x - 1756000 - 1200 * i, 5919600 - z - 1200 * j) for x, z in points])
            if not polygon.is_valid:
                continue
            if any(k in tags for k in ('building:part', 'amenity', 'construction', 'name')):
                kind = 'other'
            for k in index.query(polygon):
                ring = sites[k]
                if not ring.is_valid:
                    continue
                area = ring.intersection(polygon).area
                if area < 0.16 * ring.area:
                    continue
                overlap = area / max(ring.area, polygon.area)
                role = (
                    kind if kind in {'garage', 'garages', 'shed', 'hut', 'carport', 'roof'} else 'other'
                )
                overlaps[items[k]['id']].append([role, round(overlap, 3)])
    return overlaps


def ratio(mask, area):
    n = area.sum()
    return round(float(mask[area].mean()), 3) if n else -1


def rear_edge(key, q, surface):
    """Look for a step down behind the footprint along the old vehicle axis."""
    origin = np.array(key.split('_'), int) * 1200
    nx, nz = q['wall'][q['front']][2:4]
    x, z = np.array(q['garage'][:2]) - origin
    depth = q['evidence'][0]
    a, b = int(x), int(z)
    j, i = np.mgrid[b-8:b+9, a-8:a+9]
    dx, dz = (i+.5)-x, (j+.5)-z
    inward = -(dx*nx+dz*nz)
    strip = abs(dx*nz-dz*nx) < 1.16
    train = (i+3*j) % 5 != 4
    core = strip & train & (inward > .31) & (inward < depth-.31)
    beyond = strip & (inward > depth+.37) & (inward < depth+1.96)
    high = surface[j, i]
    if core.sum() < 2 or not ((high[core | beyond] > -30) & np.isfinite(high[core | beyond])).all():
        return
    drop = np.median(high[core]) - high
    rear = drop[beyond & train]
    held = drop[beyond & ~train]
    if len(rear) < 2:
        return
    return [len(rear), int(np.sum(rear > .81)), round(float(np.median(rear)), 2),
            len(held), int(np.sum(held > .81))]


def sample(key, q, image, surface, ground):
    origin = np.array(key.split('_'), int) * 1200
    ring = np.asarray(q['shape'][0]).reshape(-1, 2) * 0.1
    cx, cz, nx, nz, width = q['wall'][q['front']]
    center = ring.mean(0)
    rim = np.array([nx, nz])
    side = np.array([nz, -nx])
    span = np.ptp((ring - center) @ side)
    depth = np.ptp((ring - center) @ rim)

    def region(step):
        pad = 9.6
        x, z = np.floor((center - pad) / step).astype(int)
        j, i = np.mgrid[z : z + int(2 * pad / step) + 1, x : x + int(2 * pad / step) + 1]
        i, j = i.ravel(), j.ravel()
        cells = (np.column_stack((i, j)) + 0.5) * step
        delta = cells - center
        # Hold one fifth of each source grid out for validation.
        train = (i + 3 * j) % 5 != 4
        return cells, i, j, train, abs(delta @ side), abs(delta @ rim)

    P, i, j, A, t, s = region(0.6)
    blue, green, red = image[j + 1, i + 1].astype('f4').T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    spread = np.maximum(np.maximum(abs(blue - red), abs(green - red)), abs(green - blue))
    vegetation = (
        ((green - red > 3) & (green - blue > 5))
        | ((green - blue > 13) & (green - red > -4))
        | ((green - blue > 24) & (green - red > -9))
    )
    mineral = (~vegetation) & (spread < 24) & (light > 46) & (light < 232)
    roof = A & (t < span * 0.5 - 0.36) & (s < depth * 0.5 - 0.36)
    if roof.sum() < 7 or (light[roof] <= 1).any():
        return
    colour = np.column_stack((red, green, blue))[roof]
    med = np.median(colour, axis=0)
    uniform = np.max(abs(colour - med), axis=1) < 46
    H, i, j, B, t, s = region(1)
    dem = ground[j, i]
    height = surface[j, i] - dem
    valid = np.isfinite(height) & (surface[j, i] > -30) & (dem > -30)
    interior = (t < span * 0.5 - 0.31) & (s < depth * 0.5 - 0.31)
    core = interior & B
    if core.sum() < 3 or not valid[core].all():
        return
    high = height > 1.76
    low = (height > -0.46) & (height < 0.42)
    crest = height > 0.95
    roof_support = [
        int(core.sum()),
        ratio(high, core),
        round(float(np.median(height[core])), 2),
        round(float(np.percentile(height[core], 85) - np.percentile(height[core], 15)), 2),
        ratio(vegetation, roof),
        round(float(uniform.mean()), 3),
    ]

    def wall(index, g):
        x, z = g[:2]
        nx, nz = q['wall'][index][2:4]
        normal = np.array([nx, nz])
        across = np.array([nz, -nx])
        dxz = np.array([x, z]) - origin

        def along(rows):
            delta = rows - dxz
            return delta @ normal, abs(delta @ across)

        s, t = along(P)
        half = min(1.66, max(1.043, g[3] * 0.5 - 0.16))
        lane = (t < half) & (s > 0.88) & (s < 4.95)
        inner = lane & (s < 3.01) & A
        outer = lane & (s >= 3.01) & A
        street = lane & A
        if min(inner.sum(), outer.sum()) < 5 or (light[street] <= 1).any():
            return
        s, t = along(H)
        strip = (s > 1.04) & (s < 4.97) & (t < half)
        fit = B & strip
        if fit.sum() < 5 or not valid[fit].all():
            return
        plant = ratio(vegetation, street)
        paving = ratio(mineral, street)
        features = [
            plant,
            paving,
            ratio(mineral, inner),
            ratio(mineral, outer),
            ratio(low, fit),
            ratio(crest, fit),
            round(float(height[fit].max()), 2),
            round(float(np.ptp(dem[fit])), 2),
        ]
        exposed = (~A) & lane
        held = (~B) & strip & valid
        test = [
            int((mineral & exposed).sum()),
            int(exposed.sum()),
            int((low & held).sum()),
            int(held.sum()),
        ]
        return features, test

    before = wall(q['front'], q['garage'])
    if before is None:
        return
    other = {str(i): view for i, g, _ in q['alternatives'] if (view := wall(i, g)) is not None}
    held = (~B) & interior & valid
    return [
        round(float(depth), 2),
        roof_support,
        before,
        other,
        [int((held & high).sum()), int(held.sum())],
    ]


def main():
    parser = ArgumentParser(description=__doc__)
    for arg in ('proposals', 'ways', 'survey', 'output'):
        parser.add_argument(arg, type=Path)
    opt = parser.parse_args()
    input = dict(map(json.loads, opt.proposals.open()))
    tags = mapped(input, opt.ways)
    print('mapped', len(tags), Counter(label[0] for group in tags.values() for label in group))
    count = Counter()
    source = tiles(opt.survey)
    with opt.output.open('w') as out:
        for key, items in input.items():
            if key not in source:
                continue
            image = pages.read_page(key, 1)
            if image.shape[0] != 2002:
                continue
            origin = np.array(key.split('_'), int) * 1200

            def raster(name):
                with rio.open(opt.survey / name / source[key]) as dataset:
                    assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
                    return dataset.read(
                        1,
                        window=rio.windows.Window(
                            origin[0] + 1756000 - dataset.bounds.left,
                            origin[1] + dataset.bounds.top - 5919600,
                            1200,
                            1200,
                        ),
                    )

            surface, ground = raster('dsm'), raster('dem')
            rows = []
            for row in items:
                probe = sample(key, row, image, surface, ground)
                if probe is None:
                    continue
                count['measured'] += 1
                row['mapped'] = tags.get(row['id'], [])
                row['evidence'] = probe
                if 'unfit' in row:
                    row['rear'] = rear_edge(key, row, surface)
                rows.append(row)
            if rows:
                print(json.dumps([key, rows], separators=(',', ':')), file=out)
            count['sheets'] += 1
            if count['sheets'] % 100 == 0:
                print(count)
    print(count)


if __name__ == '__main__':
    main()
