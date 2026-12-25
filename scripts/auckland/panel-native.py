"""Recheck the colour samples for the manual panel review.
Use public TIFFs already on disk or named scratch crops.
"""
from pathlib import Path
from argparse import ArgumentParser
import json
import numpy as np
import rasterio as rio
from PIL import Image
from garage_chips import key_at, rgb


def window(root, tile, x, z):
    path = root / (tile + '.tiff') if root else '/vsicurl/' + rgb + tile + '.tiff'
    with rio.open(path) as src:
        assert src.crs.to_epsg() == 2193 and src.res == (0.075, 0.075)
        j, i = src.index(1756000 + x, 5919600 - z)
        radius = min(112, j, i, src.width - i, src.height - j)
        if radius < 72:
            return
        crop = rio.windows.Window(i - radius, j - radius, 2 * radius, 2 * radius)
        return src.read((1, 2, 3), window=crop).transpose(1, 2, 0)


def review(chips, source, online):
    chips.mkdir(parents=True, exist_ok=True)
    controls = json.loads(Path(__file__).with_name('panel-review.json').read_text())
    n = 0
    for ident, _, _, _, ax, az, bx, bz, tile, status, post, dx, dz, green, _ in controls:
        x, z = (ax + bx) / 2, (az + bz) / 2
        assert tile == key_at(x, z, 1000)
        if green is None:
            assert status == 'hold'
            continue
        path = chips / (str(ident) + '.png')
        if path.exists():
            image = np.asarray(Image.open(path))
        elif source or online:
            image = window(source, tile, x, z)
            assert image is not None
            Image.fromarray(image).save(path)
        else:
            raise FileNotFoundError(path)
        # Diagnostic target is the fitted mailbox, or the middle of a
        # panel without one. Offsets use the original orthophoto grid.
        i, j = image.shape[1] // 2 + dx, image.shape[0] // 2 + dz
        r, g, b = image[j - 3 : j + 4, i - 3 : i + 4].astype('f4').reshape(49, 3).T
        y = 0.24 * r + 0.63 * g + 0.13 * b
        value = round(float(np.median((2 * g - r - b) / (1 + y))) * 1000)
        assert value == green, (ident, value, green)
        if post and status != 'hold':
            assert value >= 120 if status == 'lawn' else value <= 110
        n += 1
    print(n, 'native photo measurements checked')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('chips', type=Path)
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--source', type=Path, help='local directory of TIFFs')
    source.add_argument('--online', action='store_true', help='read missing windows from public LINZ imagery')
    args = parser.parse_args()
    with rio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
        GDAL_HTTP_TIMEOUT='18',
        GDAL_HTTP_MAX_RETRY='1',
        GDAL_HTTP_RETRY_DELAY='1',
        CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tiff',
    ):
        review(args.chips, args.source, args.online)
