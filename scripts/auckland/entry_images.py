"""Optional high-resolution check from CC BY 4.0 LINZ COG windows.
No photo files are included in the published survey or viewer.
"""

from argparse import ArgumentParser
from pathlib import Path
import json
from PIL import Image, ImageDraw
import garage_chips as gc


def overlay(img, q):
    out = img.copy()
    pen = ImageDraw.Draw(out)
    half = 0.5 * q['width']

    def coord(u, v):
        s = u + v * (q['nz'] * q['dx'] - q['nx'] * q['dz'])
        a = q['nx'] * q['dx'] + q['nz'] * q['dz']
        return 180 + s * 360 / 21, 160 + v * a * 360 / 21

    pen.line([coord(-half, 4.23), coord(-half, 0), coord(half, 0), coord(half, 4.23)], fill='#00ffff')
    return out


def collect(work):
    rows = json.loads((work / 'approved.json').read_text())
    target = work / 'native-chips'
    target.mkdir(exist_ok=True)

    def key(q):
        return gc.key_at(q['gx'], q['gz'], 1000)

    gc.native = {key(q) for q in rows}
    with gc.rio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
        GDAL_HTTP_MULTIRANGE='YES',
        GDAL_HTTP_TIMEOUT='19',
        GDAL_HTTP_MAX_RETRY='1',
        GDAL_HTTP_RETRY_DELAY='1',
        CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tiff',
    ):
        for q in sorted(rows, key=key):
            name = target / (str(q['id']) + '.png')
            check = target / (str(q['id']) + '-check.png')
            if name.exists():
                overlay(Image.open(name), q).save(check)
                continue
            print(key(q), q['id'], flush=True)
            xy = [q[k] for k in ('gx', 'gz', 'nx', 'nz')]
            try:
                img = gc.native_photo({'edge': [*xy, 5, 5, 5]})
            except gc.rio.errors.RasterioIOError as e:
                print(e)
                continue
            if img:
                img.save(name)
                overlay(img, q).save(check)


if __name__ == '__main__':
    p = ArgumentParser()
    p.add_argument('work', type=Path)
    collect(p.parse_args().work)
