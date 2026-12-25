"""Review the palm groups behind the Onehunga arch and Nixon spire.

Pass the same directory as measure_monuments.py. Requires laspy[lazrs]
and NumPy. The coordinates below seed an inspection, not a city-wide
classifier. Review the cross sections and the photographs in monuments.md
before accepting a new survey. Write the numerical rows to stdout only.
"""
import argparse
from pathlib import Path

import laspy
import numpy as np


def points(root, sheet, tile, x, z, r):
    file = root / f'CL2_{sheet}_2024_1000_{tile}.laz'
    if not file.exists():
        file = root / f'{sheet}_{tile}.laz'
    rows = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for block in reader.chunk_iterator(400000):
            u = np.asarray(block.x)-1756000
            v = 5919600-np.asarray(block.y)
            keep = (abs(u-x) < r) & (abs(v-z) < r)
            if keep.any():
                rows.append(np.c_[u[keep], v[keep], np.asarray(block.z)[keep],
                                  np.asarray(block.classification)[keep]])
    return np.concatenate(rows).T


def measure(data, seeds, shared=False, hidden=False):
    x, z, y, code = data
    uv = np.c_[x, z]
    feet, tips = np.split(np.asarray(seeds), 2, axis=1)
    # Keep the three shafts separate as they diverge from a single bed.
    def nearest(centres):
        return np.argmin(np.stack([np.hypot(x-a, z-b) for a, b in centres]), axis=0)
    bases = nearest(feet)
    crowns = nearest(tips)
    for j, ((a, b), (u, v)) in enumerate(zip(feet, tips)):
        d = np.hypot(x-a, z-b)
        ground = np.median(y[(d < (2 if shared or hidden else 3.18)) & (code == 2)])
        high = y-ground
        plant = (code >= 3) & (code <= 5)
        trunk = plant & (d < 2.15) & (bases == j) & (high > .85) & (high < (13.55 if shared else 10))
        if not hidden:
            assert trunk.sum() >= 12
            if shared:
                # A straight line suffices over the bare portion below the fronds.
                a, b = np.polyfit(high[trunk], uv[trunk], 1)[1]
            else:
                a, b = np.median(uv[trunk], axis=0)
        keep = plant & (crowns == j) & (np.hypot(x-u, z-v) < 3) & (high > (10 if hidden else 11))
        centre = np.median(uv[keep], axis=0)
        dist = np.hypot(x-centre[0], z-centre[1])
        inner = keep & (dist < 1.0)
        assert inner.sum() >= 12
        height = np.percentile(high[inner], 98.5)
        r = np.percentile(dist[keep], 95)
        lean = centre-[a, b]
        lean *= min(1, .067*height/max(.01, np.linalg.norm(lean)))
        row = np.round([a, b, ground, height, r, *lean], 2).tolist()
        print('  '+str(row).replace(' ', '')+',',
              '//', int(trunk.sum()) if not hidden else 'obscured', 'shaft,', inner.sum(), 'inner crown')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tiles', type=Path)
    args = cli.parse_args()
    park = points(args.tiles, 'BA32', '4706', 2533, 6857, 37)
    # Onehunga. Three stems at the forecourt, a line on the south walk
    # and two pairs to either side of the lawn.
    measure(park, [(2504.64, 6833.87, 2504.47, 6832.86),
                   (2504.2, 6834.72, 2503.27, 6835.16),
                   (2505, 6834.97, 2506.02, 6835.55)], shared=True)
    walk = [(2516.5, 6846.5), (2522.5, 6849.5), (2530.5, 6853.5), (2537.5, 6856.5),
            (2544.5, 6859.5), (2552.5, 6861.5), (2559.5, 6862.5), (2567.5, 6862.5),
            (2519.5, 6865.5), (2521.5, 6872.5), (2500.5, 6870.5), (2502.5, 6876.5)]
    measure(park, [pair + pair for pair in walk])
    # Ōtāhuhu. The lower vegetation masks the trunks. The two shaft
    # positions are estimates from the NNW view and low returns.
    reserve = points(args.tiles, 'BB32', '0218', 8271, 10525, 10)
    measure(reserve, [(8271.3, 10526.14, 8270.46, 10525.76),
                      (8273.36, 10525.97, 8274.06, 10525.7)], hidden=True)
