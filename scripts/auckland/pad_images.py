"""Optional 2024–25 native photo windows for garage approach checks."""
from argparse import ArgumentParser
import json
from pathlib import Path
from PIL import Image, ImageDraw
import garage_chips as gc

STEP = 21/360
OFFSET = 1.75


def origin(q):
    g = q['old']
    return g['x']+OFFSET*g['nx'], g['z']+OFFSET*g['nz'], g['nx'], g['nz']


def key(q):
    return gc.key_at(*origin(q)[:2], 1000)


def marked(photo, q):
    draw = ImageDraw.Draw(photo)
    x0, y0 = 180, 160-OFFSET/STEP
    g = q['old']

    def pair(leaf, colour, outward):
        x = x0+(leaf['t']-g['t'])/STEP
        w = leaf['w']*.5/STEP
        draw.line([(x-w, y0+outward), (x-w, y0), (x+w, y0), (x+w, y0+outward)], fill=colour)
        draw.line([(x, y0), (x, y0+outward*.6)], fill=colour)

    pair(g, '#ff7471', -14)
    pair(q['now'], '#39ffff', 16)
    for p, colour in [(q['previous'], '#ff7471'), (q['route'], '#37ffff')]:
        for sign in [-1, 1]:
            u, v = p['ax']-g['x'], p['az']-g['z']
            dx, dz = p['bx']-p['ax'], p['bz']-p['az']
            length = (dx**2+dz**2)**.5
            for i in range(6, 42, 3):
                t = min(i*.24, length)/length
                a = u+t*dx+sign*p['half']*dz/length
                b = v+t*dz-sign*p['half']*dx/length
                x = x0+(a*g['nz']-b*g['nx'])/STEP
                y = y0+(a*g['nx']+b*g['nz'])/STEP
                draw.rectangle((x-1, y-1, x+1, y+1), fill=colour)
    draw.rectangle((0, 0, 104, 22), fill='black')
    draw.text((6, 5), str(q['id']), fill='white')
    return photo


def collect(input, output, limit):
    rows = json.loads(input.read_text())
    output.mkdir(exist_ok=True)
    rows.sort(key=lambda r: -r['pad'][2])
    rows = rows[:limit]
    gc.native = {key(q) for q in rows}
    with gc.rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES',
                    GDAL_HTTP_TIMEOUT='19', GDAL_HTTP_MAX_RETRY='1', GDAL_HTTP_RETRY_DELAY='1',
                    CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tiff'):
        for q in sorted(rows, key=key):
            target = output/f"{q['id']}.jpg"
            if target.exists():
                continue
            print(key(q), q['id'], flush=True)
            try:
                img = gc.native_photo({'edge': [*origin(q), 5, 6, 8]})
            except gc.rio.errors.RasterioIOError as e:
                print(e, flush=True)
                continue
            if img:
                marked(img, q).save(target, quality=93)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--limit', type=int, default=68)
    collect(**vars(parser.parse_args()))
