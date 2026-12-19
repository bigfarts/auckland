"""Measure low linear crests independently of taller tree crowns.

    python scripts/auckland/frontage_laser.py *.laz [--check]

Input is native LINZ Auckland 2024 classified point cloud in NZTM2000,
NZVD2016. Supply any set of complete 480 x 720 m tiles. Coverage outside
those tiles stays with the regular surface and photographic profile survey.
The same deterministic fit is used in every tile. The published set uses
the NZTopo sheet subdivisions in frontage_laser.tiles.
"""
from argparse import ArgumentParser
from collections import defaultdict
import base64
import math
from pathlib import Path

import cv2
import laspy
import numpy as np
from scipy.spatial import cKDTree

from frontage_profiles import parcel, packet, ROOT

TARGET = Path('src/auckland/streetscape-laser-data.js')


def fit(points, length):
    # Estimate the most continuous raised strip, not the densest cluster
    # of branches. Each 82 cm cell votes at most once for a candidate.
    n = math.ceil(length / .82)
    x, z, y, cls = points.T
    keep = (cls != 2) & (np.abs(z) <= 82) & (y >= 61) & (y <= 249)
    if keep.sum() < max(7, .72 * n):
        return
    x, z, y = x[keep], z[keep], y[keep]
    cell = np.minimum(n - 1, (x / (length * 100) * n).astype('i4'))
    lateral = np.rint((z + 85) / 8).astype('i4')
    rise = np.rint((y - 56) / 7).astype('i4')
    mass = np.zeros((23, 30, n), 'u1')
    mass[lateral, rise, cell] = 1
    votes = cv2.dilate(mass, np.ones((5, 5), 'u1')).sum(axis=2)
    i, j = np.unravel_index(votes.argmax(), votes.shape)
    if votes[i, j] < max(6, .49 * n):
        return
    match = (np.abs(lateral - i) <= 2) & (np.abs(rise - j) <= 2)
    centre = np.median(z[match])
    height = np.median(y[match])
    narrow = (np.abs(z - centre) <= 18) & (np.abs(y - height) <= 16)
    if narrow.sum() < max(6, .76 * length, .18 * len(x)):
        return
    bands = np.unique(cell[narrow])
    if len(bands) < .49 * n or np.ptp(bands) + 1 < .66 * n:
        return
    centre = np.median(z[narrow])
    height = np.median(y[narrow])
    if not 73 <= height <= 226 or abs(centre) > 66:
        return
    # A continuous volume above the candidate is more consistent with
    # a tree, wall or roof face than with the top of a garden screen.
    above = (np.abs(z - centre) <= 26) & (y > height + 21) & (y < height + 71)
    if len(np.unique(cell[above])) > .218 * n:
        return
    if np.mean(np.abs(z[narrow] - centre)) > 10.5:
        return
    return centre, height


def profile(points, length):
    # Exclude a reproducible fifth before fitting. Require returns in
    # at least three distinct metre bins from this reserved sample too.
    x, z, y, cls = points.T
    test = (x * 17 + z * 23 + y * 29) % 5 == 0
    pair = fit(points[~test], length)
    if pair is None:
        return
    v, h = pair
    witness = test & (cls != 2) & (np.abs(z - v) < 27) & (np.abs(y - h) < 23)
    if len(np.unique(x[witness] // 100)) < 3:
        return
    observed = fit(points, length)
    if not observed or abs(observed[0] - v) > 24 or abs(observed[1] - h) > 15:
        return
    # The narrow band samples the face directly beneath the top, about
    # 9 cm below it. Subtract the 13 cm ground finish used in geometry.
    return min(55, round((observed[1] - 4) / 4))


def frontage_points(path, seen, *, limit=30, hedge=False):
    """Local centimetres along, across and above a parcel edge, then LAS class.

    The hedge survey needs wider transects and the return order and intensity.
    Keep the narrower crest survey's mask and ground neighbourhood unchanged.
    """
    minimum, maximum = (5.6, 50.8) if hedge else (6.4, limit)
    width, reach = (2.21, 1.72) if hedge else (1.35, 1.43)
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        header = src.header
        x, z = round(header.x_min - 1756000), round(5919600 - header.y_max)
        bounds = (round(header.x_max - header.x_min), round(header.y_max - header.y_min))
        if bounds != (480, 720):
            raise ValueError(f'Expected one native Auckland tile in {path}')
        if (x, z) in seen:
            raise ValueError(f'Duplicate survey tile in {path}')
        seen.add((x, z))
        mask = np.zeros((720, 480), 'u1')
        lines = []
        for i in range(x // 1200, (x + 480) // 1200 + 1):
            for j in range(z // 1200, (z + 720) // 1200 + 1):
                key = i, j
                if not (ROOT / ('%d_%d.js' % key)).exists():
                    continue
                rec = parcel(key)
                if hedge:
                    # The compact shrub records have a 13-bit ordinal.
                    rec = rec[:8192]
                    shapes = rec['points'] * .05 + [i * 1200 - x, j * 1200 - z]
                else:
                    shapes = rec['points'] * .05 + np.array(key) * 1200 - [x, z]
                length = np.linalg.norm(shapes[:, 1] - shapes[:, 0], axis=1)
                ids = np.flatnonzero(
                    (rec['kind'] == 1) & (rec['flags'] == 0)
                    & (length >= minimum) & (length <= maximum)
                    & (shapes.min(axis=1) > [3, 3]).all(axis=1)
                    & (shapes.max(axis=1) < [477, 717]).all(axis=1)
                )
                for k in ids:
                    segment = shapes[k]
                    lines.append((key, int(k), segment, length[k]))
                    cv2.line(mask, *np.rint(segment).astype('i4'), 1, 8 if hedge else 6)
        if not lines:
            return
        samples = []
        for cloud in src.chunk_iterator(250000):
            u = np.asarray(cloud.x) - (1756000 + x)
            v = (5919600 - z) - np.asarray(cloud.y)
            cls = np.asarray(cloud.classification)
            use = mask[v.astype('i4').clip(0, 719), u.astype('i4').clip(0, 479)] != 0
            use &= (cls >= 1) & (cls <= 6) & ~np.asarray(cloud.withheld, dtype=bool)
            if hedge:
                use &= (cls == 2) | (cls >= 4)
            if use.any():
                columns = [u[use], v[use], np.asarray(cloud.z)[use], cls[use]]
                if hedge:
                    columns.extend((np.asarray(cloud.return_number)[use], np.asarray(cloud.intensity)[use]))
                samples.append(np.column_stack(columns))
    if not samples:
        return
    pts = np.vstack(samples)
    del samples
    index = cKDTree(pts[:, :2])
    for key, k, line, length in lines:
        tx, tz = (line[1] - line[0]) / length
        ids = index.query_ball_point(np.mean(line, axis=0), length * .5 + (4 if hedge else 4.1))
        block = pts[ids]
        uv = (block[:, :2] - line[0]) @ np.array([[tx, -tz], [tz, tx]])
        across = np.abs(uv[:, 1])
        ground = block[(block[:, 3] == 2) & (across <= 4 if hedge else across < 4)]
        if len(ground) < 16:
            continue
        inside = (uv[:, 0] >= 0) & (uv[:, 0] <= length) & (across <= width)
        if hedge:
            inside &= block[:, 3] != 2
            if inside.sum() < 45:
                continue
        q = block[inside]
        d, near = cKDTree(ground[:, :2]).query(q[:, :2], 3)
        # Normalise against the nearest ground returns at each station,
        # including steep and laterally sloping verges.
        valid = d[:, 1] < reach
        h = q[:, 2] - np.median(ground[near, 2], axis=1)
        if hedge:
            valid &= (h > .4) & (h < 4)
            if valid.sum() < 45:
                continue
        data = np.column_stack((uv[inside][valid] * 100, h[valid] * 100, q[valid, 3:]))
        yield key, k, float(length), np.rint(data).astype('i4')


def tile(path, seen):
    for key, k, length, data in frontage_points(path, seen):
        value = profile(data, length)
        if value:
            yield key, k, value


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('tiles', type=Path, nargs='+')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--output', type=Path, default=TARGET)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    results = defaultdict(list)
    seen = set()
    for i, path in enumerate(sorted(args.tiles)):
        for key, k, value in tile(path, seen):
            results[key].append((k, value, None))
        if not i % 10:
            print(i + 1, 'tiles', sum(map(len, results.values())), 'profiles', flush=True)
    if not results:
        raise ValueError('No confirmed profiles')
    text = '// Generated by scripts/auckland/frontage_laser.py\nexport default {\n'
    for key in sorted(results):
        data = packet(parcel(key), sorted(results[key]))
        text += '  "%d_%d":"%s",\n' % (*key, base64.b64encode(data).decode())
    text += '}\n'
    if args.check:
        if args.output.read_text() != text:
            raise ValueError('Survey results changed')
    else:
        args.output.write_text(text)
    print(len(seen), 'tiles', len(results), 'pages', sum(map(len, results.values())), 'profiles')


if __name__ == '__main__':
    main()
