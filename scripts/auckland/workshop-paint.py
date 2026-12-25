"""Check projected port paint coordinates against BA32_1000_3506 RGB."""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.ndimage import map_coordinates


def check(tile, strokes):
    with rasterio.open(tile) as image:
        assert image.crs.to_epsg() == 2193
        assert np.allclose(image.transform[:6], [.075, 0, 1758400, 0, -.075, 5921520], rtol=0)
        rgb = image.read([1, 2, 3], window=Window(0, 8192, 2048, 1408)).astype(np.float32)

    # Compare across the stroke at its rendered location, before any
    # antialiasing. Distances in the plan are metres and south is +z.
    def pixels(p):
        col = (p[..., 0]-2400)/.075-.5
        row = (p[..., 1]+1920)/.075-8192.5
        return np.stack([map_coordinates(layer, [row, col], order=1) for layer in rgb], axis=-1)

    bars, symbols, lines, amber = [], [], [], []
    for shape, source, w, points in json.loads(strokes.read_text()):
        p = np.asarray(points)
        if shape == 'rect':
            a, b, c, d = p
            at = p.mean(axis=0)
            u, v = b-a, d-a
            if source == '#25fdff':
                x = at+np.linspace(-.37, .37, 13)[:, None]*u
                y = np.linspace(-.57, .57, 39)[:, None]*v/np.linalg.norm(v)
                strip = pixels(x[:, None]+y).mean(axis=(0, 2))
                bars.append([strip[19], max(strip[0], strip[-1])])
            if source in ('#25e9ff', '#25e9bf'):
                f = np.linspace(-.36, .36, 13)[:, None]
                mask = pixels(at+(u*f)[:, None]+v*f)
                symbols.append(np.median(mask[..., 1]-mask[..., 0]))
        elif shape == 'line' and w < .28:
            gold = source in ('#25ddff', '#25ddbf')
            for a, b in zip(p[:-1], p[1:]):
                t = b-a
                length = np.linalg.norm(t)
                if length < 2.1:
                    continue
                normal = np.array([-t[1], t[0]])/length
                x = a+np.linspace(.09, .91, round(length/.25))[:, None]*t
                y = np.linspace(-.45, .45, 19)[:, None]*normal
                q = pixels(x[:, None]+y)
                strip = q[..., 0]-q[..., 2] if gold else q.mean(axis=2)
                ink = strip[:, 6:13].max(axis=1)
                ground = np.median(strip[:, [0, 1, 17, 18]], axis=1)
                (amber if gold else lines).extend(ink-ground)
    ink, ground = np.asarray(bars).T
    print('Crossing bars', len(bars), 'contrast', (ink-ground).round())
    print('Symbols', len(symbols), 'green excess', np.round(symbols))
    white = np.count_nonzero(np.asarray(lines) > 15)
    yellow = np.count_nonzero(np.asarray(amber) > 8)
    print('White edges', white, len(lines), 'amber', yellow, len(amber))
    assert len(bars) == 16 and min(ink-ground) > 37
    assert len(symbols) == 14 and min(symbols) > 6
    assert len(lines) > 2100 and white > .90*len(lines)
    # Gold paint is weathered and partly occupied in the aerial.
    assert len(amber) > 1550 and yellow > .74*len(amber)


if __name__ == '__main__':
    args = ArgumentParser()
    args.add_argument('tile', type=Path)
    args.add_argument('strokes', type=Path)
    opts = args.parse_args()
    check(opts.tile, opts.strokes)
