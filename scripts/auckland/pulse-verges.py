"""Short, isolated vegetation outside the 1 m survey's accepted crowns.

Run from the project root. See pulse-verges.md. Coordinates use NZTM2000
metres east and south from (1756000, 5919600). One LAS tile at a time.
"""
import argparse
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

from replacement_sites import photo


def search_band(path, survey):
    # A candidate must have a corroborating metre sample no more than
    # 2.91 m away. Work in the street band, including enough surrounding
    # returns for the full 5.8 m component and its next 0.866 m link.
    from importlib import import_module
    import cv2
    from loading_surfaces import heights
    from sample import extents, tag, SPAN

    x, z, w, d = extents(path.stem.replace("_", "_1000_"))
    road, _ = import_module("vegetation-stems").road_mask(x, z, w, d)
    possible = np.zeros_like(road)
    for i in range(x//SPAN, (x+w-1)//SPAN + 1):
        for j in range(z//SPAN, (z+d-1)//SPAN + 1):
            _, height = heights(tag((i, j)), survey)
            a, b = i*SPAN-x, j*SPAN-z
            u, v, s, t = max(a, 0), max(b, 0), min(a+SPAN, w), min(b+SPAN, d)
            h = height[v-b:t-b, u-a:s-a]
            possible[v:t, u:s] = (h >= 1.49) & (h <= 5.74)
    core = road & cv2.dilate(possible, np.ones((7, 7), "u1"))
    margin = cv2.dilate(core, np.ones((17, 17), "u1"))
    return x, z, core, margin


def read_points(path, band=None):
    # Store the seven contributing classes at mm precision. A compact
    # integer table keeps the working set bounded on denser flight lines.
    chunks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for rows in cloud.chunk_iterator(160000):
            c = np.asarray(rows.classification)
            echo = np.asarray(rows.return_number)
            valid = (c == 2) | ((echo == 1) & (c != 7) & (c != 18))
            if band is not None:
                x, z, _, margin = band
                i = np.asarray(rows.x).astype('i4') - (1756000+x)
                j = np.floor((5919600-z)-np.asarray(rows.y)).astype('i4')
                valid &= margin[j.clip(0, 719), i.clip(0, 479)] != 0
            samples = np.column_stack([
                np.asarray(rows.x)[valid] - 1756000,
                5919600 - np.asarray(rows.y)[valid],
                np.asarray(rows.z)[valid],
            ])
            chunks.append(np.column_stack([np.rint(samples * 1000), c[valid], echo[valid]]).astype('i4'))
    return np.concatenate(chunks)


def blocks(data):
    x0, z0 = data[:, :2].min(axis=0) // 120000
    x1, z1 = data[:, :2].max(axis=0) // 120000
    for i in range(x0, x1 + 1):
        left = i * 120000
        strip = data[(data[:, 0] >= left - 8000) & (data[:, 0] < left + 128000)]
        for j in range(z0, z1 + 1):
            top = j * 120000
            chunk = strip[(strip[:, 1] >= top - 8000) & (strip[:, 1] < top + 128000)]
            if len(chunk) < 64:
                continue
            points = chunk.astype('f8')
            points[:, :3] *= .001
            yield i, j, points


def crowns(points):
    x, z, y, kind, first = points.T
    caps = points[(kind >= 3) & (kind <= 5) & (first == 1), :4]
    if len(caps) < 18:
        return
    # The neighbourhood extends beyond all accepted crown diameters.
    # A component meeting a block boundary is processed at its centre.
    pairs = cKDTree(caps[:, :2]).query_pairs(.866, output_type='ndarray')
    graph = coo_matrix((np.ones(len(pairs), 'u1'), pairs.T), shape=(len(caps),) * 2)
    _, labels = connected_components(graph, directed=False)
    count = np.bincount(labels)
    order = labels.argsort(kind='stable')
    ptr = np.r_[0, np.cumsum(count)]
    candidates = []
    for k in np.flatnonzero((count >= 18) & (count <= 500)):
        a = caps[order[ptr[k]:ptr[k + 1]]]
        if np.ptp(a[:, :2], axis=0).max() <= 5.8:
            candidates.append(a)
    if not candidates:
        return
    ground = points[kind == 2, :3]
    raw = points[first == 1, :4]
    base = cKDTree(ground[:, :2])
    scan = cKDTree(raw[:, :2])
    for tree in candidates:
        origin = np.quantile(tree[:, :2], [.05, .95], axis=0).mean(axis=0)
        local = ground[base.query_ball_point(origin, 2.83)]
        if len(local) < 34:
            continue
        delta = local[:, :2] - origin
        plane = np.column_stack([np.ones(len(local)), delta])
        grade = np.linalg.lstsq(plane, local[:, 2], rcond=None)[0]
        if np.linalg.norm(grade[1:]) > .23 or np.quantile(abs(plane @ grade - local[:, 2]), .9) > .17:
            continue

        def above(a):
            return a[:, 2] - grade[0] - (a[:, :2] - origin) @ grade[1:]

        h = above(tree)
        peak = np.quantile(h, .984)
        if not 2.13 <= peak <= 5.29:
            continue
        cap = tree[h > max(1.46, peak * .51)]
        if len(cap) < 18:
            continue
        centre = np.quantile(cap[:, :2], [.026, .974], axis=0).mean(axis=0)
        minor, major = np.sqrt(np.linalg.eigvalsh(np.cov(cap[:, :2].T)))
        if minor < max(.257, major * .52):
            continue
        spread = np.linalg.norm(cap[:, :2] - centre, axis=1)
        radius = min(np.quantile(spread, .945) * 1.084, peak * .615)
        if not .70 <= radius <= 2.6:
            continue
        # Exclude the end of a hedge, a continuous plantation, high
        # cables and misclassified building edges by comparing the
        # elevated cap with a surrounding metre of raw first returns.
        samples = raw[scan.query_ball_point(centre, radius + 1.025)]
        dist = np.linalg.norm(samples[:, :2] - centre, axis=1)
        heights = above(samples)
        green = (samples[:, 3] >= 3) & (samples[:, 3] <= 5)
        raised = heights > 1.14
        interior = dist < radius
        density = (interior & raised & green).sum() / max(1, interior.sum())
        fringe = ((dist > radius + .22) & raised & green).sum()
        if density < .469 or fringe > max(10, .146 * len(cap)):
            continue
        if np.any((dist < radius + .163) & (heights > peak + .621)):
            continue
        if ((dist < radius + .6) & (samples[:, 3] == 6) & raised).sum() > 1:
            continue
        y = grade[0] + (centre - origin) @ grade[1:]
        yield [*centre, y, peak, radius, len(cap), density, fringe, minor / major]


def green_patch(x, z, radius):
    # The 60 cm image is an independent colour check. Keep the height
    # and radius from the original classified returns without expanding
    # the top to compensate for the coarser 1 m area raster.
    i, j = int(x // 1200), int(z // 1200)
    image = photo(f'{i}_{j}')
    if image is None:
        return
    px = (x - i * 1200) / .6 + .5
    pz = (z - j * 1200) / .6 + .5
    if min(px, pz, 2002 - px, 2002 - pz) < 5:
        return
    v, u = np.mgrid[-4:5, -4:5]
    a, b = round(px) + u, round(pz) + v
    mask = np.hypot(a - px, b - pz) <= min(1.82, max(.8, radius * .94)) / .6
    red, green, blue = image[b[mask], a[mask]].astype(float).T
    ex = 2 * green - red - blue
    ratio = np.mean((green > red * .97) & (green > blue * 1.015) & (ex > 6))
    if ratio >= .54 and ex.mean() > 8.5 and 42 < green.mean() < 152 and green.std() > 4:
        return [green.mean(), ratio, ex.mean()]


def collect(path, survey=None):
    rows = []
    band = None if survey is None else search_band(path, survey)
    if band is not None and not np.any(band[2]):
        return []
    data = read_points(path, band)
    if not len(data):
        return []
    minimum = data[:, :2].min(axis=0) * .001
    maximum = data[:, :2].max(axis=0) * .001
    for i, j, points in blocks(data):
        for row in crowns(points):
            x, z = row[:2]
            if int(x // 120) != i or int(z // 120) != j:
                continue
            if min(x - minimum[0], z - minimum[1], maximum[0] - x, maximum[1] - z) < 6:
                continue
            if band is not None and not band[2][int(z-band[1]), int(x-band[0])]:
                continue
            swatch = green_patch(x, z, row[4])
            if swatch:
                rows.append(np.round(row + swatch, 3).tolist())
    return sorted(rows)


def confirm(survey, rows):
    # Photograph and point tests are independent of this metre grid check.
    # The surface model comes from the same flight as the raw point cloud.
    from loading_surfaces import heights

    out = []
    for key in sorted({(int(x//1200), int(z//1200)) for x, z, *_ in rows}):
        i, j = key
        ground, relief = heights(f"{i}_{j}", survey)
        for row in rows:
            x, z, y, h, radius = row[:5]
            if (int(x//1200), int(z//1200)) != key:
                continue
            u, v = x - 1200*i, z - 1200*j
            if min(u, 1200-u, v, 1200-v) < 4:
                continue
            px, pz = int(u), int(v)
            base = float(ground[pz, px])
            if abs(base-y) > .236:
                continue
            b, a = np.mgrid[pz-3:pz+4, px-3:px+4]
            d = np.hypot(a+.5-u, b+.5-v)
            values = relief[b, a][d < radius+.31]
            top = float(values.max())
            support = int(np.sum(values > h*.48))
            if support >= 2 and abs(top-h) <= .636:
                out.append(row + [round(base, 3), round(top, 3), support])
    return sorted(out)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('tiles', nargs='+', type=Path)
    parser.add_argument('--survey', type=Path)
    args = parser.parse_args()
    selected = {}
    for path in sorted(args.tiles, key=lambda p: p.name):
        assert path.name not in selected
        selected[path.name] = collect(path, args.survey)
        if args.survey:
            selected[path.name] = confirm(args.survey, selected[path.name])
        print(path.name, len(selected[path.name]), flush=True)
    args.output.write_text(json.dumps(selected, separators=(',', ':')))
