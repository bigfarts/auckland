"""Exercise the small-roof estimator and optionally compare with finer imagery."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json
import sys

import numpy as np
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
regional = import_module('roof-regional')
strips = regional.strips


def checks():
    row = [1, [110, 110, 170, 110, 170, 180, 110, 180], 300, 30, 30, 0x989898,
           9, 1, 0, 0, 0x878787, 0]
    ground = np.full((32, 32), 30.)
    height = np.full_like(ground, 3.)
    image = np.full((64, 64, 3), 204, dtype=np.uint8)

    def observe(subject=row):
        return regional.measure(subject, 11, 11, 6, [300] * 42, ground, height, image)

    assert observe()[2] == [204] * 3
    assert not observe([*row[:9], 1, *row[10:]])
    assert not observe([*row[:10], 0xbbbbbb, 0])
    height[12:16] = 8
    assert not observe()
    height[:] = 3
    height[15, 15] = .2
    assert not observe()
    height[:] = 3
    image[:, 23:] = [95, 107, 74]
    assert not observe()
    image[:] = 204
    line, col = np.indices(image.shape[:2])
    image[(line + col * 3) % 5 == 0] = 123
    assert not observe()


def finer(source, scale, shape, base, accepted):
    """Read true projected pixel centres independently of the viewer page."""
    key, left, top = strips.survey.tile(*shape.centroid.coords[0])
    col, line, x, z = strips.centres(shape.bounds, left, top, .075 * scale)
    use = sh.contains_xy(shape, x, z)
    col, line, x, z = (a[use] for a in (col, line, x, z))
    valid = accepted[(z - base[1]).astype(int), (x - base[0]).astype(int)]
    col, line = col[valid], line[valid]
    stride = 13 if scale == 1 else 7
    tiles = col // 512 + stride * (line // 512)
    pixels = []
    for index in np.unique(tiles):
        image = source.chip(key, index % 13, index // 13) if scale == 1 else source.image(key, index)
        mask = tiles == index
        pixels.append(image[line[mask] % 512, col[mask] % 512])
    return regional.render(regional.median(np.vstack(pixels)))


def compare(plans, terrain, rgb):
    # Input is the disjoint --sheds inventory, before fine colour selection.
    sources = {1: strips.courses.Source(rgb), 2: strips.overview.Source(rgb)}
    losses = []
    for line in plans.open():
        key, items, _ = json.loads(line)
        base = np.asarray(key.split('_'), dtype=int) * 1200
        dem, height = regional.heights(key, terrain)
        page = regional.photo(key)[:, :, ::-1]
        for row, cells, scale in items:
            j, k, cm = np.asarray(cells).T
            width = j.max() - j.min() + 1
            q = regional.measure(row, j.min(), k.min(), width, cm - row[2] * 10, dem, height, page)
            if not q:
                continue
            supported = np.zeros_like(dem, dtype=bool)
            delta = abs(dem[k, j] + height[k, j] - cm * .01)
            supported[k, j] = (delta < .42) & (height[k, j] > 1.7)
            shape = strips.survey.shape(key, row[:9]).buffer(-.65)
            ref = finer(sources[scale], scale, shape, base, supported)
            losses.append([abs(ref - c).mean() for c in (regional.split(row[10]), q[3])])
    before, after = np.asarray(losses).T
    print(len(losses), 'fine references, MAE', before.mean(), 'to', after.mean(),
          'better', np.sum(after < before), 'worse', np.sum(after > before))
    assert before.mean() > after.mean()


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--plans', type=Path)
    cli.add_argument('--terrain', type=Path)
    cli.add_argument('--rgb', type=Path, nargs='+')
    args = cli.parse_args()
    checks()
    if args.plans:
        compare(args.plans, args.terrain, args.rgb)
