"""Compare detached projecting roof edges to the viewer's 60 cm urban photos.

The low wing must have an optical edge on multiple sides and a roof-like
interior. This check uses no heights from the reserved DSM group.
"""

from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path

import numpy as np
import shapely as sh

from replacement_sites import photo


def lower(data, params):
    poly = np.reshape(data, (-1, 2)) * 0.1
    a, b = params[:2]
    n = len(poly)

    def point(code):
        i, t = divmod(code, 256)
        return poly[i] + t / 256 * (poly[(i + 1) % n] - poly[i])

    end = a if a > b else a + 256 * n
    ring = [point(b)] + [poly[j % n] for j in range(b // 256 + 1, (end - 1) // 256 + 1)] + [point(a)]
    assert len(ring) == 4 and sh.Polygon(ring).is_valid
    return np.asarray(ring)


def edges(ring, image):
    # Each station has two samples on the roof and two outside.
    # Require a sustained change in the mean channel level.
    def gather(xy):
        x, z = np.floor(xy / 0.6).astype(int).T
        return image[1 + z, 1 + x].astype(float)

    for a, b in zip(ring, ring[1:]):
        span = np.linalg.norm(b - a)
        normal = (b - a)[::-1] * np.array([1, -1]) / span
        n = max(2, round((span - 1.08) / 0.56))
        positions = a + np.linspace(0.54, span - 0.54, n)[:, None] / span * (b - a)

        def colour(sign):
            return 0.5 * (
                gather(positions + 0.65 * sign * normal) + gather(positions + 1.13 * sign * normal)
            )

        delta = np.mean(abs(colour(1) - colour(-1)), axis=1)
        yield int((delta >= 18).sum()), n


def confirm(image, ring, stats):
    if image is None:
        stats['missing'] += 1
        return
    box = sh.Polygon(ring)
    a, b, c, d = box.bounds
    if min(a, b) < 1.5 or max(c, d) > 1198.5:
        return
    j, i = np.mgrid[int(b / 0.6) : int(d / 0.6) + 1, int(a / 0.6) : int(c / 0.6) + 1]
    inside = sh.contains_xy(box.buffer(-0.48), 0.6 * i + 0.3, 0.6 * j + 0.3)
    rgb = image[j[inside] + 1, i[inside] + 1].astype(int)
    if len(rgb) < 10 or rgb.max(axis=1).min() < 6:
        return
    r, g, b = rgb.T
    foliage = (g >= r - 5) & (g >= b + 8) & (2 * g - r - b >= 19)
    luma = rgb.mean(axis=1)
    if np.median(luma) < 24 or foliage.mean() > 0.16:
        stats['obscured'] += 1
        return
    measures = list(edges(ring, image))
    hits, total = np.sum(measures, axis=0)
    if hits / total < 0.48 or sum(hit >= n * 0.41 for hit, n in measures) < 2:
        stats['edges'] += 1
        return
    return [len(rgb), int(foliage.sum()), int(hits), int(total)]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('candidates', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    stats = Counter()
    with args.output.open('w') as output:
        for key, rows in map(json.loads, args.candidates.open()):
            image = photo(key)
            kept = []
            for row in rows:
                stats['candidate'] += 1
                check = confirm(image, lower(row[2], row[3]), stats)
                if check:
                    row[-1].append(check)
                    kept.append(row)
                    stats['accepted'] += 1
            if kept:
                output.write(json.dumps([key, kept], separators=(',', ':')) + '\n')
    print(stats)


if __name__ == '__main__':
    main()
