"""Review the Auckland 2024 LiDAR sections for the measured memorials.

Pass a folder containing the CL2_*.laz tiles listed in monuments.md.
Requires laspy[lazrs] and NumPy. No downloads or changes to runtime data.
"""
import argparse
from pathlib import Path

import laspy
import numpy as np

# Sheet, tile, fitted centre relative to E1756000/N5919600, viewer yaw.
sites = {
    'onehunga': ('BA32', '4706', 2492.89, 6829.54, -1.743),
    'epsom': ('BA32', '4205', 2217.225, 3215.406, 2.125),
    'nixon': ('BB32', '0218', 8271.55, 10517.64, 2.808),
    'northcote': ('BA31', '3049', -486.985, -5093.051, .7463),
    'waikumete': ('BA31', '4433', -8563, 4890.47, .065),
    'warkworth': ('AZ31', '1736', -6774.81, -50651.29, .235),
    'portAlbert': ('AY30', '4850', -24105.26, -64490.414, .115),
    'wellsford': ('AZ31', '0110', -19301.28, -62386.4, .908),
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
    window = 11 if name in {'waikumete', 'wellsford', 'northcote', 'onehunga'} else 5
    chunks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for record in reader.chunk_iterator(400000):
            dx = np.asarray(record.x) - (1756000+x)
            dz = 5919600-z - np.asarray(record.y)
            keep = (abs(dx) < window) & (abs(dz) < window)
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
    if name in {'onehunga', 'epsom'}:
        # The centreline of each Jellicoe Park passage is oblique to
        # the front wall. Use the signed width measured along that wall.
        wide = name == 'onehunga'
        a = u+.695*v if wide else u
        roof = ((abs(v) < (2.1 if wide else 1.34)) & (abs(a) < (4.8 if wide else 2.8))
                & (h > 2.9) & (h < (5.5 if wide else 3.8)))
        print(name, 'ground NZVD2016', round(ground, 3), 'central roof returns', int(roof.sum()))
        print('    median, 95% elevations over ground', np.percentile(h[roof], [50, 95]).round(3))
        print('    depth band 1–99%', np.percentile(v[roof], [1, 99]).round(3))
        if wide:
            wing = (abs(a) > 6.02) & (abs(a) < 8.95) & (abs(v) < 2.07) & (h > 2.7) & (h < 4)
            print('    wing median', round(np.median(h[wing]), 3), 'returns', int(wing.sum()))
        return
    if name == 'northcote':
        roof = (classes == 6) & (np.hypot(u, v) < 4.4) & (y > 34.569) & (y < 36.029)
        surface = 35.909 - .5847*np.maximum(abs(u), abs(v)-.641)
        print(name, 'ground NZVD2016', round(ground, 3), 'roof returns', int(roof.sum()))
        print('    highest', round(y[roof].max(), 3), 'median absolute residual',
              round(np.median(abs(surface[roof]-y[roof])), 3))
        beams = (h > 2.68) & (h < 3.38) & (abs(u) < 7.8)
        for row in (-3.154, -5.928):
            q = beams & (abs(v-row) < .18)
            print('    pergola [setback, top]', np.median(np.c_[v, h][q], 0).round(3))
        return
    if name == 'wellsford':
        print(name, 'ground NZVD2016', round(ground, 3))
        for sign in [-1, 1]:
            pier = (abs(u-sign*2.992) < .75) & (abs(v) < .75) & (h > 1.65) & (h < 2.5)
            end = (np.hypot(u-sign*9.45, v+(4.46 if sign < 0 else 3.9)) < .42) & (h < 2)
            print('    pier [along, setback, top]', np.median(np.c_[u, v, h][pier], 0).round(3),
                  'end post upper return', round(h[end].max(), 3))
        return
    if name == 'waikumete':
        r = np.hypot(u, v)
        for sign in [-1, 1]:
            seat = (v*sign > 1.65) & (r > 4.6) & (r < 6.4) & (h > .48) & (h < .83)
            print('    seat side', sign, 'radii 1-99%', np.percentile(r[seat], [1, 99]).round(3),
                  'median', round(np.median(h[seat]), 3))
    # Sparse tips can be classified as isolated high returns. Report
    # these separately. Never promote them automatically to a height.
    limit = 14 if name == 'nixon' else 9
    axis = (abs(u) < .45) & (abs(v) < .45) & (h > 1) & (h < limit)
    if name == 'nixon':
        for low, high in [(1.78, 2.13), (6.1, 6.77), (7.8, 8.4), (9.37, 9.89), (11.1, 11.66)]:
            band = (h > low) & (h < high) & (radius < 1.15)
            print('    height', low, high, 'median distance to flat',
                  round(np.median(radius[band]), 3), 'returns', int(band.sum()))
    # Outer sites beneath a canopy have branches offset from the narrow
    # granite shaft. Print only its inner 240 mm radius at these two sites.
    if name in {'portAlbert', 'warkworth'}:
        axis &= np.hypot(u, v) < .24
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
