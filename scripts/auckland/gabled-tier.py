"""Check a stepped roof against 2024 returns and local KartaView observations.

Usage and source terms in street-cladding.md. No images are emitted.
"""
import argparse
import json
from pathlib import Path
import runpy

import laspy
import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).resolve().parent


def select(tile):
    # Use the same x east, z south basis and NZVD2016 datum as the archive.
    groups = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for points in cloud.chunk_iterator(180000):
            x = np.asarray(points.x) - 1756000
            z = 5919600 - np.asarray(points.y)
            valid = ((np.abs(x-14799) < 12) & (np.abs(z-13380) < 14)
                     & (points.return_number == 1) & (points.classification == 6))
            if valid.any():
                groups.append(np.column_stack([x[valid], z[valid], np.asarray(points.z)[valid]]))
    x, z, y = np.concatenate(groups).T
    # Edge 0 at 4100186. U along the wall, W inwards. The rear hip has
    # a shallower sheet at its right. Keep lower hits near all four edges.
    dx, dz = x-14806.3, z-13373.4
    u = (-5.3*dx-1.2*dz) / np.hypot(5.3, 1.2)
    w = (-1.2*dx+5.3*dz) / np.hypot(5.3, 1.2)
    y = y-41.3
    keep = ((u > .22) & (u < 11.12) & (w < 16.85)
            & (w > np.where(u > 5.48, -1.3, .15)) & (y > 2.25))
    return u[keep], w[keep], y[keep], np.column_stack([x[keep], z[keep], y[keep]])


def fit(tile, output):
    u, d, y, xyz = select(tile)
    reserve = (np.floor(u)+3*np.floor(d)) % 5 == 4
    rear, front = 13.42, -.26
    use = (((d > rear+.2) | ((d < rear-.3) & (u > .8) & (y > 5.14))) & ~reserve)
    # Topology and seams are interpreted from the returns and the two
    # pairs of images. Reserve complete square metres from regression.
    seed = np.array([4.86, 10.89, 5.15, 11.45, 3.3, 2.25, .46,
                     4.1, .089, 2.9, 4.7, .436, 10.6])

    def error(par):
        a, b, c, k, e, f, s, g, h, t, z, l, j = par
        right, back = b-u*s, k-d*s
        upper = np.minimum(np.minimum(a+u*s, right), np.minimum(c+d*s, back))
        gable = np.minimum(np.minimum(np.where(d > front, e, f)+u*s, right), back)
        low = np.maximum(g-d*h, np.minimum(np.minimum(t+u*l, z-u*l), j-d*l))
        q = np.where(d > rear, np.maximum(2.55, low), np.maximum(5.2, np.maximum(upper, gable)))
        return np.r_[q[use]-y[use], .5*(par-seed)]

    fit = least_squares(error, seed, loss='soft_l1', f_scale=.041).x
    print('Training', use.sum(), 'Reserved', reserve.sum(), 'Planes', fit.round(4))
    adopted = [4.93, 10.99, 5.20, 11.56, 3.34, 2.36, .466,
               4.09, .087, 2.94, 4.76, .467, 10.58]
    np.testing.assert_allclose(fit, adopted, atol=.005, rtol=0)
    if output:
        output.write_text(json.dumps(xyz[reserve].round(4).tolist()))


def photographs(photos):
    tools = runpy.run_path(str(ROOT / 'street-cladding.py'))
    source = json.loads((ROOT / 'street-cladding.json').read_text())['sequences']['3587601']

    def profile(edge, frame, box):
        wall = next(r for r in source['walls'] if r[0] == 4100186 and r[5] == edge)
        plane = tools['plane'](wall, box, 100)
        rgb = tools['view'](source['frames'][str(frame)], plane, photos)
        return np.median(rgb @ [.299, .587, .114], axis=1)

    # These are image-plane coordinates on the registered wall. Parallax
    # moves the farther gable away from its actual NZVD height.
    for frame in [35, 36]:
        strip = profile(0, frame, [2.67, 3.48, 4.99, 5.65])
        contrast = strip[:-4]-strip[4:]
        assert max(contrast[18:27]) > 45 and min(contrast[37:44]) < -25
        assert max(contrast[44:50]) > 11
    for frame, inside, outside in [(38, 1.98, 4.26), (39, 2.10, 4.)]:
        def edge(u):
            strip = profile(2, frame, [u-.04, u+.04, 5.96, 7.04])
            return 7.02 - .01*np.flatnonzero(strip[:-4]-strip[4:] > 45)[0]

        peaks = [edge(inside), edge(3.2), edge(outside)]
        print('Frame', frame, 'inner, valley, outer', np.round(peaks, 2))
        assert 6.68 < peaks[0] < 6.85 and 6.42 < peaks[2] < 6.59
        assert peaks[0] > peaks[2]+.15 and peaks[1] < peaks[2]-.11


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tile', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--photos', type=Path, nargs='+')
    args = parser.parse_args()
    fit(args.tile, args.output)
    if args.photos:
        photographs(args.photos)
