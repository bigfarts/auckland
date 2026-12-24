"""Check the Court of Honour section against Auckland's 2024 survey.

Run with the LINZ/OpenTopography point cloud and optional LINZ orthophoto:
  python measure_memorial.py CL2_BA32_2024_1000_3806.laz --photo BA32_1000_3806.tiff
The raw surveys are needed for development only. Both use NZTM2000.
https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3806.laz
https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3806.tiff
See public/credits.txt for attribution. Requires laspy[lazrs], NumPy,
and optionally rasterio and SciPy for rectified tread spacing.
"""
import argparse
import math
from pathlib import Path
import laspy
import numpy as np

E, N = 1758479.082, 5919165.3
S = .015
C = -math.sqrt(1-S*S)


def returns(source):
    chunks = []
    with laspy.open(source, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for p in reader.chunk_iterator(400000):
            dx, dz = np.asarray(p.x)-E, N-np.asarray(p.y)
            u, v = C*dx-S*dz, S*dx+C*dz
            ok = (abs(u) < 46) & (v > -2) & (v < 73)
            chunks.append(np.stack([u[ok], v[ok], np.asarray(p.z)[ok],
                                    np.asarray(p.classification)[ok]], axis=1))
    return np.concatenate(chunks).T


def measure(path):
    u, v, h, k = returns(path)
    z = (k == 2) & (abs(u) < 14) & (abs(u) > 5)
    print('v, ground, samples')
    for d in [4.5, 11, 16, 18.9, 22.2, 24, 35, 42, 48, 51.5, 58, 65, 68]:
        y = h[z & (abs(v-d) < .22)]
        print(d, round(np.median(y), 3), len(y))
    court = z & (v >= 22.3) & (v <= 48.5)
    print('Measured court gradient', round(np.polyfit(v[court], h[court], 1)[0], 5))
    top = (abs(u) < 1.45) & (abs(v-35.41) < 2.4) & (h > 84.3) & (h < 86) & (k != 18)
    print('Cap centre and highest return', np.median(u[top]).round(2),
          np.median(v[top]).round(2), h[top].max().round(3))
    for x, y in [(18.13, 22.21), (41.24, 23.15), (42.18, 35.41), (21.5, 49.35)]:
        near = (abs(abs(u)-x) < 1.1) & (abs(v-y) < .65) & (h > 77) & (h < 81)
        print('Lantern pair', x, y, round(h[near].max(), 2) if near.any() else 'no return')
    for x, z in [(20, 14.5), (32, 14.6), (41, 17.5), (32, 19.7), (20, 21)]:
        near = (abs(abs(u)-x) < .6) & (abs(v-z) < .53) & (k == 2)
        print('Ramp', x, z, np.median(h[near]).round(3))


def treads(photo):
    import rasterio
    from scipy.ndimage import map_coordinates
    from scipy.signal import find_peaks

    u, v = np.meshgrid(np.arange(-13, 13, .04), np.arange(15, 23, .04))
    x, y = E+C*u+S*v, N+S*u-C*v
    with rasterio.open(photo) as src:
        win = rasterio.windows.from_bounds(E-15, N+14, E+15, N+24, src.transform)
        win = rasterio.windows.Window(math.floor(win.col_off), math.floor(win.row_off), 420, 146)
        i, j = ~src.window_transform(win) * (x, y)
        grey = src.read([1, 2, 3], window=win).mean(axis=0)
    light = map_coordinates(grey, [j-.5, i-.5], order=1).mean(axis=1)
    peaks = find_peaks(light, distance=5, prominence=5)[0]
    positions = v[peaks, 0]
    print('Bright stair arrises, m', positions.round(2))
    if len(positions) < 3:
        raise ValueError('Stair edges unresolved. Check the source resolution and survey tile.')
    gaps = np.diff(positions)
    print('Median tread spacing', round(np.median(gaps[gaps < .45]), 3))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source', type=Path)
    cli.add_argument('--photo', type=Path)
    options = cli.parse_args()
    measure(options.source)
    if options.photo:
        treads(options.photo)
