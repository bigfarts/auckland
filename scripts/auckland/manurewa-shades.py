"""Manurewa fabric surface controls and verification of apparent shrubs."""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
from mahunga import survey

# Floor of the recorded peak coordinates in the source. The visual
# frames are at x+.5,z+.5. Verify in the LAZ before filtering.
PEAKS = [
    (12688, 18326), (12674, 18332), (12684, 18341), (12653, 18354),
    (12616, 18356), (12649, 18357), (12645, 18359), (12635, 18363),
    (12612, 18364), (12630, 18372), (12636, 18373), (12644, 18373),
    (12617, 18375), (12662, 18376), (12657, 18380), (12665, 18380),
    (12659, 18383), (12667, 18396)
]
KEEP = [(12650, 18334), (12630, 18338), (12652, 18367)]


def school(x, z):
    c, s = np.cos(-.372), np.sin(-.372)
    return (x-12608)*c+(z-18358)*s, (z-18358)*c-(x-12608)*s


def verify(las):
    import laspy
    parts = []
    with laspy.open(las, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for chunk in reader.chunk_iterator(300000):
            x, z = np.asarray(chunk.x)-1756000, 5919600-np.asarray(chunk.y)
            m = (x > 12608) & (x < 12693) & (z > 18323) & (z < 18401)
            if m.any():
                parts.append(np.c_[x[m], z[m], np.asarray(chunk.z)[m],
                                   np.asarray(chunk.classification)[m]])
    x, z, h, k = np.vstack(parts).T
    u, v = school(x, z)
    for X, Z in PEAKS+KEEP:
        mask = (x-X-.5)**2 + (z-Z-.5)**2 < 1.25**2
        ground = h[mask & (k == 2)]
        mask &= (h > 39.32) & (h < 65)
        building = mask & (k == 6)
        vegetation = mask & (k >= 3) & (k <= 5)
        print(X, Z, 'ground', 'covered' if not ground.size else round(np.median(ground), 2),
              'roof', building.sum(), 'vegetation', vegetation.sum())
        if (X, Z) in KEEP:
            assert vegetation.sum() > 90 and not building.any()
        elif (X, Z) == (12644, 18373):
            # Single-return surface of the narrow connecting cover.
            err = abs(h[mask]-(39.892+.295*(u[mask]-27.21)/2.43))
            print('link', len(err), np.quantile(err, [.5, .95]))
            assert len(err) > 78 and np.quantile(err, .95) < .12 and np.median(err) < .02
        else:
            assert building.sum() > 26 and building.sum() > 5*vegetation.sum()
            if vegetation.any():
                assert (X, Z) == (12635, 18363) and np.ptp(h[vegetation]) < .19


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BB32_1000_1327 LAZ or class 6 cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.las.suffix != '.npz':
        verify(args.las)
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 12608000) & (x < 12646000) & (z > 18363000) & (z < 18388000)]*.001
    x, z, h = laser.T
    u, v = school(x, z)
    # Include fringe echoes and missing canopy hits in the check.
    mask = (u > 0) & (u < 24.6) & (v > 17.72) & (v < 28.95) & (h > 39.916) & (h < 44)
    cells = laser[mask]
    print('canopy samples', len(cells))
    assert len(cells) > 1800
    args.output.write_text(json.dumps(cells.tolist(), separators=(',', ':')))


if __name__ == '__main__':
    main()
