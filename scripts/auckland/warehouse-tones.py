"""Check whether each exposed roof level has its own stable aerial tone."""

from importlib import import_module
import json
from pathlib import Path
import sys
import cv2
import numpy as np
import shapely as sh

cv2.setNumThreads(1)
palette = import_module("roof-interior")


def paint(rgb):
    return palette.tone(rgb, np.zeros(len(rgb), bool))


def estimate(shape, image):
    # Distances are to either wall, including the step and any inside corner.
    x, z, u, v = np.array(shape.bounds) / 0.6
    if min(x, z) < 0 or max(u, v) > 2000:
        return
    j, i = np.mgrid[int(z) : int(v) + 1, int(x) : int(u) + 1]
    train = (i + 3 * j) % 5 < 4
    medians = []
    for inset, minimum in [(1.3, 75), (2.2, 40), (3.2, 0)]:
        inside = sh.contains_xy(shape.buffer(-inset), (i + 0.5) * 0.6, (j + 0.5) * 0.6)
        mask = inside & train
        if mask.sum() < minimum:
            return
        if mask.sum() < 20:
            break
        rgb = image[j[mask] + 1, i[mask] + 1].astype(float)
        red, green, blue = rgb.T
        lum = rgb.mean(1)
        low, centre, high = np.quantile(lum, [0.1, 0.5, 0.9])
        med = np.median(rgb, axis=0).round().astype(int)
        chroma = rgb - lum[:, None]
        if (
            not 52 <= centre <= 243
            or high - low > min(67, 0.58 * centre)
            or np.mean((lum > 247) | (lum < 22)) > 0.095
            or np.mean((green > red * 1.08 + 2) & (green > blue * 1.1 + 2)) > 0.026
            or np.quantile(abs(chroma - (med - med.mean())).max(1), 0.87) > 14
        ):
            return
        if inset == 2.2:
            # Exclude the last group until the two colours are fixed.
            control = inside & ~train
        medians.append(med)
    if np.ptp(medians, axis=0).max() > 7:
        return
    return medians[1], image[j[control] + 1, i[control] + 1]


def inspect(image, r):
    poly = sh.Polygon(np.reshape(r[1], (-1, 2)) * 0.1)
    upper = sh.Polygon(np.reshape(r[10][0][1], (-1, 2)) * 0.1)
    if not (poly.is_valid and upper.is_valid and poly.contains(upper)):
        return
    pair = [estimate(p, image) for p in (poly.difference(upper), upper)]
    if not all(pair):
        return
    shades = paint(np.array([rgb for rgb, _ in pair]))
    lo, hi = shades
    # Shadow at a higher wall can produce a false dark strip. Require
    # a consistently brighter lower surface and clear separation on all three channels.
    if lo.min() < 95 or (lo - hi).min() < 21:
        return
    prior = palette.split(np.array([r[5]]))[0]
    if np.any(prior < hi - 22) or np.any(prior > lo + 22):
        return
    report = []
    for shade, (_, test) in zip(shades, pair):
        control = paint(test.astype(float))
        report.append([len(control), int(abs(prior - control).sum()), int(abs(shade - control).sum())])
    return [r, lo.tolist(), hi.tolist(), report]


def main(source, out):
    rows = {}
    for key, page in map(json.loads, source.open()):
        path = Path("Auckland-data/detail") / (key + ".js")
        if not path.exists():
            continue
        image = palette.read_page(key, 1)[:, :, ::-1]
        if image.shape[0] != 2002:
            continue
        for r in page:
            row = inspect(image, r)
            if row:
                rows.setdefault(key, []).append(row)
    out.write_text(json.dumps(rows, separators=(',', ':')) + '\n')
    print(len(rows), 'sheets', sum(map(len, rows.values())), 'pairs')


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
