"""Reproduce the survey fit at Maungakiekie with LAS classification intact.

Usage: python scripts/auckland/measure-shaft.py BA32_4406.laz BA32_4407.laz
Pass LINZ Auckland 2024 airborne laser tiles in this order. Coordinates in
NZTM2000, elevations NZVD2016. Requires laspy[lazrs], numpy and scipy.
"""
import argparse
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares

COURT = np.array([2875.642, 4876.434, .05718])
FOOT = 182.355
RELEASE = [2875.487, 4876.785, .0664, 1.283, .01962]


def sample(paths):
    found = []
    for file in paths:
        with laspy.open(file) as src:
            for p in src.chunk_iterator(250000):
                x = np.asarray(p.x) - 1756000
                z = 5919600 - np.asarray(p.y)
                y = np.asarray(p.z) - FOOT
                ok = ((np.abs(x-COURT[0]) < 5) & (np.abs(z-COURT[1]) < 5)
                      & (y > -.3) & (np.asarray(p.classification) != 18))
                if ok.any():
                    found.append(np.column_stack([x[ok], z[ok], y[ok]]))
    if not found:
        raise ValueError('Expected BA32 4406/4407 laser returns in NZTM2000')
    return np.concatenate(found).T


def frame(cloud, params):
    x, z, angle = params[:3]
    u, v = cloud[0]-x, cloud[1]-z
    c, s = np.cos(angle), np.sin(angle)
    return u*c+v*s, v*c-u*s


def residual(cloud, params):
    # Difference normal to the most distant of the two pairs of planes
    # measured in section. At a corner this is the L-infinity distance.
    u, v = frame(cloud, params)
    return np.maximum(abs(u), abs(v)) - (params[3] - params[4]*(cloud[2]-7))


def main(paths):
    cloud = sample(paths)
    faces = cloud[:, (cloud[2] > 9.6) & (cloud[2] < 28)]
    train = np.arange(faces.shape[1]) % 5 != 2
    if train.sum() < 80:
        raise ValueError('Insufficient shaft returns')
    fit = least_squares(lambda p: residual(faces[:, train], p),
                        [*COURT, 1.37, .02], loss='soft_l1', f_scale=.039).x
    slope = (2.475-1.295) / (np.sqrt(2)*(29.45-7.6))
    old = [*COURT, 2.475/np.sqrt(2)+.6*slope, slope]
    print('Centre x,z; rotation; half-width at +7 m; taper', fit)
    print('Points for fit, check', train.sum(), (~train).sum())
    for label, model in [('old', old), ('fit', fit), ('published', RELEASE)]:
        err = abs(residual(faces[:, ~train], model))
        print(label, 'mean held-out error (cm)', round(err.mean()*100, 3))

    # Lower ledges are much less regular. Side faces and the diagonal
    # buttresses have different profiles. Inspect medians independently.
    u, v = map(abs, frame(cloud, fit))
    h = cloud[2]
    side = np.maximum(u, v)
    brace = (u+v)/np.sqrt(2)
    bins = [.1, .375, .75, 1.3, 1.65, 2.3, 3.4, 4.22, 4.75, 5.15, 5.45, 5.89, 6.37, 6.8, 27.5, 28, 28.5, 29, 29.5]
    print('Lower level   side median m (count)   brace median m (count)')
    for lo, hi in zip(bins, bins[1:]):
        band = (h >= lo) & (h < hi) & (side < 3.95)
        wall = side[band & (np.minimum(u, v) < 1.28)]
        corner = brace[band & (abs(u-v) < .66*np.sqrt(2))]
        print(lo, *(f'{np.median(d):.3f} ({len(d)})' if len(d) else '-' for d in [wall, corner]))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tiles', type=Path, nargs=2)
    main(parser.parse_args().tiles)
