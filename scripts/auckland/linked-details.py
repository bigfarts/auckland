"""Check the 3703824 detail controls against local laser and optional ortho data."""
from importlib import import_module
from pathlib import Path
import argparse
import json
import numpy as np


def observe(row, path):
    x, z, c, s = row['base']
    points = import_module('terrace-bands').samples(path, [x, z], np.array([[c, s], [s, -c]]))
    u, w, elevation, kind, first = points.T
    y = elevation - row['datum']
    # Coordinates here start at the first corner of the long photographed
    # wall. Select the two height bands independently of the fitted shaft.
    a, b = row['path'][9]
    stack = (kind == 6) & (first == 1) & (u-a > 11.4) & (u-a < 12.95) & (w-b > 2.5)
    for k, (l, r, depth) in enumerate(((5.47, 6.45, 3.72), (6.5, 7.05, 4.72))):
        mask = stack & (y > l) & (y < r) & (w-b < depth)
        assert mask.sum() >= (17, 10)[k]
        centre = np.median(points[mask, :2], axis=0)
        target = row['brickFlue'] if not k else row['brickFlue'][-1]
        assert np.linalg.norm(centre-target[:2]) < .025
        peak = np.max(y[mask])
        assert abs(peak-target[5 if not k else 3]) < .035
        print(('Shaft', 'Aerial')[k], mask.sum(), centre.round(3), round(peak, 3))

    deck = row['screenDeck']
    trace = np.asarray(deck['trace'])
    # Adjacent sides can use the same corner returns. These are residuals
    # over a fixed search band, not independent holdout measurements.
    for p, q, minimum in zip(trace, trace[1:], (16, 110, 60, 11)):
        length = np.linalg.norm(q-p)
        d, e = (q-p)/length
        t = (u-p[0])*d + (w-p[1])*e
        dist = np.abs((w-p[1])*d - (u-p[0])*e)
        mask = (t > 0) & (t < length) & (dist < .33) & (y > 1.91) & (y < 3.55)
        residual, peak = np.median(dist[mask]), np.max(y[mask])
        assert mask.sum() >= minimum and residual < .15 and abs(peak-deck['top']) < .16
        print('Screen', mask.sum(), round(residual, 3), round(peak, 3))
    mask = ((u-a > 6.95) & (u-a < 13.5) & (w-b > -1.8) & (w-b < -.5)
            & (y > 1.05) & (y < 2.5))
    floor = np.median(y[mask])
    assert mask.sum() > 300 and abs(floor-deck['floor']) < .03
    print('Deck', mask.sum(), round(floor, 3))


def tone(row, path):
    import cv2
    cv2.setNumThreads(1)
    # One 512 px JPEG block from the 15 cm overview. Only compare
    # brightness ordering within this image. The roof slopes differ.
    image = cv2.imread(str(path))
    assert image.shape == (512, 512, 3)
    a, b = row['path'][9]
    x, z, c, s = row['base']
    values = []
    for l, r, v, d in ((1.2, 6, .7, 3.4), (7.3, 10.8, 1.1, 2.6), (3.1, 7.1, 9, 11.5)):
        u, w = np.meshgrid(a+np.arange(l, r, .15), b+np.arange(v, d, .15))
        i = np.floor((x+c*u+s*w+9120)/.15).astype(int)-1024
        j = np.floor((z+s*u-c*w+585.6)/.15).astype(int)
        assert min(i.min(), j.min()) >= 0 and max(i.max(), j.max()) < 512
        values.append(np.median(image[j, i, ::-1], axis=(0, 1)))
    print('Roof samples', values)
    assert np.all(values[0]-values[1] > 40) and np.all(values[0]-values[2] > 110)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('las', type=Path)
    args.add_argument('--ortho', type=Path)
    options = args.parse_args()
    source = json.loads(Path(__file__).with_name('linked-steps.json').read_text())
    model = next(row for row in source if row['id'] == 3703824)
    observe(model, options.las)
    if options.ortho:
        tone(model, options.ortho)
