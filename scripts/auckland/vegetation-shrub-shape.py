"""Sample normalised shoulder profiles of small anonymous Auckland canopy peaks."""
import argparse
import base64
import gzip
from pathlib import Path
import struct

import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / 'Auckland-data/sheets'
SIZE = 1200
RAYS = np.arange(24) * (np.pi / 12)
DISTANCE = np.linspace(0, 1, 101)
X = np.cos(RAYS[:, None]) * DISTANCE
Z = np.sin(RAYS[:, None]) * DISTANCE


def peaks(i, j):
    path = PAGES / f'{i}_{j}.js'
    if not path.exists():
        return
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    magic, a, b, length = struct.unpack_from('<4siiI', raw)
    assert magic == b'AKL2' and (i, j) == (a, b)
    cells = np.frombuffer(raw, 'u1', length, 20 + 301*301*2 + 225000).reshape(-1, 9)
    # Anonymous, outside groves, within the size range of the shrub form.
    ok = (cells[:, 8] & 135) == 0
    ok &= (cells[:, 4] >= 15) & (cells[:, 4] <= 21)
    ok &= (cells[:, 5:7] >= 18).all(axis=1)
    for a, b, c, d, h, rx, rz, offset, _ in cells[ok].astype(int):
        x, z = a+256*b, c+256*d
        if min(x, z, SIZE-1-x, SIZE-1-z) < 6:
            continue
        if np.sqrt(rx*rz) / 12 < .41 * .2 * h:
            continue
        yield x, z, h*.2, rx/12, rz/12, ((offset & 15)-8)*.5, ((offset >> 4)-8)*.5


def section(field, rx, rz, dx, dz):
    # Avoid the heavily merged crowns and unrelated higher structures.
    v, u = np.indices(field.shape) - 5
    t = np.clip(field, 0, 1)
    radius = np.hypot((u-t*dx)/rx, (v-t*dz)/rz)
    if np.any(field[radius <= 1.1] > 1.3) or np.quantile(field[radius > .99], .2) > .2:
        return
    if not .75 <= field[5, 5] <= 1.25:
        return
    # Interpolate radial crossings, stopping at the first gap. The
    # hundredths of a radius are numerical steps, not survey precision.
    u = 5 + X*rx + .65*dx
    v = 5 + Z*rz + .65*dz
    values = map_coordinates(field, [v, u], order=1)
    edge = np.argmax(np.column_stack([values < .65, np.ones(len(values))]), axis=1)
    return np.minimum(1., edge*.01)


def profiles(folder):
    for path in sorted((folder / 'dsm').glob('*_10000_*.tiff')):
        with rasterio.open(path) as dsm, rasterio.open(folder / 'dem' / path.name) as dem:
            assert dsm.transform == dem.transform and dsm.crs == dem.crs
            x0 = int(dsm.bounds.left - 1756000)
            z0 = int(5919600 - dsm.bounds.top)
            for da in range(0, dsm.width, SIZE):
                for db in range(0, dsm.height, SIZE):
                    i, j = (x0 + da) // SIZE, (z0 + db) // SIZE
                    if (i + 7*j) % 17:
                        continue
                    for x, z, h, rx, rz, dx, dz in peaks(i, j):
                        window = Window(da+x-5, db+z-5, 11, 11)
                        top = dsm.read(1, window=window)
                        base = dem.read(1, window=window)
                        if min(top.min(), base.min()) < -999:
                            continue
                        extents = section((top-base)/h, rx, rz, dx, dz)
                        if extents is not None and extents.mean() > 0:
                            yield i, j, extents.mean(), extents.std()/extents.mean()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    args = parser.parse_args()
    rows = list(profiles(args.survey))
    print(len(rows), 'small crowns on', len({q[:2] for q in rows}), 'pages')
    for name, values in zip(['mean reach', 'relative spread'], zip(*[q[2:] for q in rows])):
        print(name, np.quantile(values, [.25, .5, .75]).round(3))
