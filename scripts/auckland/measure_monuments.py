"""Review the Auckland 2024 LiDAR sections for the six measured sites.

Pass a folder containing the CL2_*.laz tiles listed in monuments.md.
Requires laspy[lazrs] and NumPy. No downloads or changes to runtime data.
"""
import argparse
from pathlib import Path

import laspy
import numpy as np

# Sheet, tile, fitted centre relative to E1756000/N5919600, viewer yaw.
sites = {
    'beacon': ('BA32', '3504', 1454.69, -1501.13, -.327),
    'howick': ('BA32', '4333', 15777.72, 4248.94, .347),
    'manurewa': ('BB32', '1327', 12638.02, 18460.03, -.281),
    'clevedon': ('BB33', '0903', 25210.13, 15865.05, .032),
    'drury': ('BB32', '2637', 17530.35, 27634.77, .191),
    'waiuku': ('BB31', '4945', -2490.96, 44212.36, .358),
}


def measure(root, name):
    block, tile, x, z, yaw = sites[name]
    path = root / f'CL2_{block}_2024_1000_{tile}.laz'
    if not path.exists():
        path = root / f'{block}_{tile}.laz'
    chunks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for record in reader.chunk_iterator(400000):
            dx = np.asarray(record.x) - (1756000+x)
            dz = 5919600-z - np.asarray(record.y)
            keep = (abs(dx) < 5) & (abs(dz) < 5)
            if keep.any():
                chunks.append(np.column_stack((dx[keep], dz[keep], np.asarray(record.z)[keep],
                                               np.asarray(record.classification)[keep])))
    if not chunks:
        raise ValueError(f'No point coverage for {name} in {path}')
    dx, dz, y, classes = np.concatenate(chunks).T
    u = dx*np.cos(yaw) - dz*np.sin(yaw)
    v = dx*np.sin(yaw) + dz*np.cos(yaw)
    radius = np.maximum(abs(u), abs(v))
    if name == 'beacon':
        radius = np.maximum(radius, (abs(u)+abs(v))/np.sqrt(2))
    if name == 'clevedon':
        radius = np.hypot(u, v-v.clip(-.318, .649))
    ground = np.median(y[(np.hypot(u, v) < 4) & (classes == 2)])
    h = y-ground
    # Sparse tips can be classified as isolated high returns. Report
    # these separately. Never promote them automatically to a height.
    axis = (abs(u) < .45) & (abs(v) < .45) & (h > 1) & (h < 9)
    main = axis & ~np.isin(classes, [7, 18])
    print(name, 'ground NZVD2016', round(ground, 3), 'upper returns above ground', sorted(h[main].round(3).tolist())[-5:])
    print('    flagged near axis', sorted(h[axis & ~main].round(3).tolist())[-5:])
    if name == 'clevedon':
        tablet = (abs(u-.17) <= .6) & (abs(v+3.432) <= .33) & (h < 2)
        print('    secondary stone', round(h[tablet].max(), 3))
    print('    radius, sample count, median relative level')
    for r in np.arange(.6, 2.11, .2):
        bins = (abs(radius-r) <= .1) & (h > -.5) & (h < 1.5)
        if bins.any():
            print(f'    {r:.1f} {bins.sum():3} {np.median(h[bins]):.3f}')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tiles', type=Path)
    cli.add_argument('--site', choices=sites)
    opt = cli.parse_args()
    for key in [opt.site] if opt.site else sites:
        measure(opt.tiles, key)
