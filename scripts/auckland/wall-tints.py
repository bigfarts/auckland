"""Replay reviewed, colour-only samples. See wall-tints.md and street-cladding.md."""
import argparse
import json
from pathlib import Path
import runpy

import cv2
import numpy as np


here = Path(__file__).resolve().parent
release = here.parents[1] / 'src/auckland/architecture-wall-tints-data.js'
survey = runpy.run_path(str(here / 'street-cladding.py'))
cv2.setNumThreads(1)


def patch(photo, row, box, photos):
    left, right, low, high = box
    if not (low >= 1 and high < row[16] / 10 and (right-left)*(high-low) >= .24):
        raise ValueError('Sample too small or near the base or roof')
    points = survey['plane'](row, box, 100)
    pixels = survey['view'](photo, points, photos).astype(float)
    red, green, blue = np.moveaxis(pixels, -1, 0)
    # Additional vetoes after manual checks. A neutral roof or fence
    # can still pass these, so require the paired rectified wall review.
    forbidden = ((green > red + 6) & (green > blue + 8)) | (blue > red + 15)
    spread = np.ptp(np.percentile(pixels, [10, 90], axis=(0, 1)), axis=0)
    if forbidden.mean() > .04 or spread.max() > 28 or np.mean((pixels < 12) | (pixels > 246)) > .01:
        raise ValueError('Mixed, clipped, green or blue sample')
    return np.median(pixels, axis=(0, 1))


def sample(source, row, photos):
    indices, light, boxes = row[12:15]
    if len(indices) != 3 or len(set(indices)) != 3 or len(boxes) != 2:
        raise ValueError('Two fitting views, an audit view and two wall patches are required')
    if boxes[1][0] < boxes[0][1] + .15 and boxes[0][0] < boxes[1][1] + .15:
        raise ValueError('Keep the panels separate')
    frames = [source['frames'][str(i)] for i in indices]
    if len({f[0] for f in frames}) != 3:
        raise ValueError('Repeated image')
    raw = np.array([[patch(f, row, box, photos) for box in boxes] for f in frames])
    if np.ptp(raw[:2], axis=0).max() > 12 or np.ptp(raw[:2], axis=1).max() > 16:
        raise ValueError('Inconsistent panels or uncertain lighting')
    balanced = raw * [233, 232, 226] / source['white'][light]
    # Neither held-out patch participates in this calculation.
    fit = np.rint(np.median(balanced[:2], axis=(0, 1)).clip(16, 242)).astype(int)
    return fit, balanced[2]


def replay(document, controls, photos):
    readings = []
    priors, current, held = [], [], []
    for seq, sites in document['sequences'].items():
        basis = controls['sequences'][seq]
        for index, frame in sites['frames'].items():
            if index in basis['frames'] and basis['frames'][index] != frame:
                raise ValueError('Conflicting camera')
        source = dict(basis, frames={**basis['frames'], **sites['frames']})
        for row in sites['walls']:
            body, audit = sample(source, row, photos)
            before = np.array([row[17] >> k & 255 for k in (16, 8, 0)])
            value = int(body @ [65536, 256, 1])
            readings.append([*row[:5], *row[15:17], *row[6:10], value])
            priors.append(before)
            current.append(body)
            held.append(audit)
    # Audit both spatial checks separately. Exposure perturbation is
    # relative to the neutral, which has already removed common gain.
    for factor in (1., .85, 1.15):
        target = np.clip(np.array(held)*factor, 16, 242)
        def error(group):
            return np.abs(np.array(group)[:, None, :] - target).mean(axis=(1, 2))
        earlier, latest = error(priors), error(current)
        print(f'Exposure {factor:.2f}, MAE {earlier.mean():.2f} -> {latest.mean():.2f}, '
              f'improved {sum(latest < earlier)} of {len(latest)}')
        if factor == 1 and np.any(latest >= earlier):
            raise ValueError('A third view contradicts the fitted improvement')
    return readings


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('photos', nargs='+', type=Path)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    rows = replay(json.loads((here / 'wall-tints.json').read_text()),
                  json.loads((here / 'street-cladding.json').read_text()), args.photos)
    table = ('// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See scripts/auckland/wall-tints.md.\n'
             'export const wallTints=[\n' +
             ',\n'.join('  '+json.dumps(r, separators=(',', ':')) for r in rows) + '\n]\n')
    if args.check:
        if table != release.read_text():
            raise ValueError('Published wall tints differ from measurements')
    else:
        release.write_text(table)


if __name__ == '__main__':
    main()
