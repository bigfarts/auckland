"""Replay the Auckland port dome profile and export reserved roof observations."""

from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares


def cloud(path):
    parts = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
        for g in file.chunk_iterator(230000):
            x = np.asarray(g.x)-1758310
            z = 5920855-np.asarray(g.y)
            keep = ((abs(x) < 75) & (abs(z) < 89)
                    & (g.classification != 7) & (g.classification != 18))
            parts.append(np.column_stack((x[keep], z[keep], np.asarray(g.z)[keep])))
    return np.vstack(parts).round(3).T


def loader(x, z, y, u, v, frozen, target):
    # Refit on the same training cells used for the dome. Keep all
    # eligible withheld returns inside the uninterrupted roof field.
    field = ((x > -22.3) & (x < -10) & (z > -55.2) & (z < -30.8)
             & (y > 8.4) & (y < 10.3))
    fit = field & ~frozen
    test = field & frozen
    matrix = np.column_stack((np.ones(fit.sum()), x[fit], z[fit]))
    plane = least_squares(lambda p: matrix @ p - y[fit], [8, -.09, 0],
                          loss='cauchy', f_scale=.06).x
    assert np.allclose(plane, [7.976, -.08685, -.00072], atol=.0001)
    print('Shed', int(fit.sum()), 'fit', plane, 'test', int(test.sum()))

    # Three independent top surfaces of the loading frame. The west
    # platform is visible without passing through the vessel or hoist.
    platform = ((x > -39.8) & (x < -37.1) & (z > -29.3) & (z < -22.9)
                & (y > 16) & (y < 17))
    head = ((x > -35.23) & (x < -31.5) & (z > -27.95) & (z < -25.98) & (y > 25.5))
    lid = ((np.hypot(x+33.35, z+26.15) < 3.03) & (z > -25.2) & (y > 24) & (y < 25))
    for mask, level in [(platform, 16.59), (head, 26.32), (lid, 24.76)]:
        assert mask.sum() > 50 and abs(np.median(y[mask])-level) < .04
        print('Loader level', level, int(mask.sum()), np.median(y[mask]))
    sets = [np.column_stack((u[m]+2310, v[m]-1255, y[m])).round(3).tolist()
            for m in (test, platform | head | lid)]
    target.write_text(json.dumps(sets, separators=(',', ':'))+'\n')


def measure(path, loading=None):
    u, v, y = cloud(path)
    # Reserve one fifth of 2 m horizontal cells, excluding them from the
    # sphere and lower wall estimates. Use the pilot centre for the mask.
    frozen = (np.floor(u/2)*7+np.floor(v/2)*3) % 5 == 0
    radius = np.hypot(u-1.114, v+.021)
    side = (radius > 7.6) & (radius < 20.5) & (y > 10)
    mask = side & ~frozen

    def residual(p, selected=mask):
        a, b, h, r = p
        return np.sqrt((u[selected]-a)**2+(v[selected]-b)**2+(y[selected]-h)**2)-r

    sphere = least_squares(residual, [1, 0, 10, 20.6], loss='cauchy', f_scale=.06).x
    assert np.rint(100*sphere).tolist() == [111, -2, 974, 2053]
    errors = abs(residual(sphere, side & frozen))
    print('Sphere', sphere.round(4), 'fit', int(mask.sum()), 'test', len(errors),
          'median and P90', np.quantile(errors, [.5, .9]).round(4))
    assert np.median(errors) < .03 and np.quantile(errors, .9) < .08

    # The lower barrel tapers gently between the blue perimeter runs.
    for bottom, bound in ((4.5, 20.86), (7, 20.71), (9, 20.63)):
        use = (~frozen & (y >= bottom) & (y < bottom+1.5)
               & (radius > 19.8) & (radius < 21.5))
        assert use.sum() > 100 and abs(np.median(radius[use])-bound) < .03
        print('Barrel', bottom, int(use.sum()), round(float(np.median(radius[use])), 3))

    angle = np.deg2rad(20)
    c, s = np.cos(angle), np.sin(angle)
    x, z = (u-1.114)*c+(v+.021)*s, (v+.021)*c-(u-1.114)*s
    if loading:
        loader(x, z, y, u, v, frozen, loading)
    # The measured gangway crosses the shell between x=-2.2 and +1.
    # Omit its entire corridor, the central head and the near-vertical rim.
    test = (frozen & side & (radius < 19.5) & (y < 30)
            & ((z > -7) | (abs(x) > 2.35)))
    result = np.column_stack((u[test]+2310, v[test]-1255, y[test])).round(3)
    deck = (abs(x) < 5.6) & (abs(z) < 3.4) & (y > 32)
    assert deck.sum() >= 320 and abs(np.median(y[deck])-32.17) < .03
    print('Roof height controls', len(result), 'head', int(deck.sum()), np.median(y[deck]))
    return result.tolist()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('controls', type=Path)
    parser.add_argument('loading', type=Path, nargs='?')
    args = parser.parse_args()
    args.controls.write_text(json.dumps(measure(args.laz, args.loading), separators=(',', ':'))+'\n')
