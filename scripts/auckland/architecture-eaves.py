"""Re-fit ordinary fallback roof envelopes to the published 1 m surface.

Run with the local survey cache used by sample.py. A roof's plan, ridge
direction, storey count and ground datum are fixed. Each observation then
provides a linear equation in just the eave height and rise. The independent
sample partition prevents a few high pixels from tilting a whole building.

  python scripts/auckland/architecture-eaves.py CACHE [--work DIR] [--resume]

Use the same walking and AKV2 archive for both phases. Reuse a working
directory only for the same input revision and survey cache.
"""
from argparse import ArgumentParser
from functools import lru_cache
import json
import math
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import cv2
import numpy as np
import shapely as sh


def sheet(sample, cache, key):
    i, j = map(int, key.split('_'))
    terrain, structure, image = sample.gather(cache, (i, j), 80, False)
    dem = cv2.resize(terrain, structure.shape[::-1])
    # Undo the small downward offset used to separate vegetation from ground
    # in source.py. Both fields are interpolated at the same pixel centres.
    surface = dem + structure + .16
    red, green, blue = np.moveaxis(image, -1, 0)
    trees = (green > red * 1.105) & (green > blue * 1.26)
    green = cv2.resize(trees.astype('u1'), surface.shape[::-1],
                       interpolation=cv2.INTER_NEAREST)
    return surface, green, dem, i * 1200 - 80, j * 1200 - 80


def observe(grid, model):
    poly = sh.Polygon(model['ring'])
    if not poly.is_valid or not 16 <= poly.area <= 5000:
        return
    surface, green, dem, x0, z0 = grid
    left, top, right, bottom = poly.bounds
    if (left < x0 or top < z0 or right > x0 + surface.shape[1]
            or bottom > z0 + surface.shape[0]):
        return
    x, z = np.meshgrid(np.arange(math.floor(left), math.ceil(right)) + .5,
                       np.arange(math.floor(top), math.ceil(bottom)) + .5)
    inside = sh.contains_xy(poly, x, z)
    x, z = x[inside], z[inside]
    if not 16 <= x.size <= 5000:
        return
    j = np.floor(x - x0).astype('i4')
    i = np.floor(z - z0).astype('i4')
    roof = surface[i, j] - model['base']
    ground = dem[i, j] - model['base']
    keep = ((green[i, j] == 0) & (roof - ground > 1.65)
            & (roof > 1.3) & (roof < 38))
    if keep.sum() < 16 or keep.mean() < .58:
        return
    x, z, roof, ground = x[keep], z[keep], roof[keep], ground[keep]
    inner = sh.contains_xy(poly.buffer(-.72), x, z)
    if inner.sum() < 7 or inner.all():
        return
    # These are the same competing pitch planes used by ridge() in roofs.js.
    slopes = [a * x + b * z + c for a, b, c in model['planes']]
    fraction = np.clip(np.minimum.reduce(slopes), 0., 1.)
    check = (np.floor(x) + 2 * np.floor(z)) % 5 == 0
    if check.sum() < 3:
        return
    return roof, ground, inner, fraction, check


def pitched(x, y, inner):
    # Require independent observations towards both the ridge and the eave.
    low, high = x < .38, x > .61
    if (min(low.sum(), high.sum()) < 3 or x.min() > .35
            or x.max() < .632 or x.std() < .207):
        return
    rise = ((np.median(y[high]) - np.median(y[low]))
            / (np.median(x[high]) - np.median(x[low])))
    wall = np.median(y - x * rise)
    confidence = np.where(inner, 1., .702)
    # Four iterations of robust weighted least squares, rejecting returns
    # below the overhang and high outliers from trees or chimneys.
    for _ in range(4):
        residual = np.abs(y - wall - x * rise)
        weight = confidence * np.minimum(1., .227 / np.maximum(.001, residual)) ** 1.65
        xc, yc = (x @ weight) / weight.sum(), (y @ weight) / weight.sum()
        spread = ((x - xc) ** 2) @ weight
        if spread < .01:
            return
        rise = (((x - xc) * (y - yc)) @ weight) / spread
        wall = yc - rise * xc
    if rise < .16 or rise > 6.8:
        return
    rise = np.clip(rise, .35, 6.3)
    return np.median(y - x * rise), rise


def levels(model, samples):
    roof, ground, inner, fraction, check = samples
    learn = ~check
    y = roof[learn]
    x = fraction[learn]
    shed = model['kind'] == 9
    old = round(model['wall'] * 10)
    minimum = 2.1 if shed else 2.38 * model['n'] + .14
    minimum = max(minimum, np.quantile(ground, .85) + (2.12 if shed else 2.55))
    floor = math.ceil(minimum * 10)
    if not model['roofstyle']:
        if not (inner & learn).any():
            return
        wall = max(floor, round(np.median(roof[inner & learn]) * 10))
        yield wall, wall
        return

    # Two constraints on an uncertain pitch. First project both levels.
    # Then hold an existing wall fixed or limit its shift to half a metre.
    # An aerial return near a valley can bias an unconstrained extrapolation
    # below the ceiling. The crest itself is usually much better observed.
    high = x > .55
    if high.sum() < 4 or (x < .45).sum() < 3:
        return
    estimate = pitched(x, y, inner[learn])
    if estimate is not None:
        wall, rise = estimate
        yield max(floor, round(10 * wall)), round(10 * (wall + rise))
    else:
        wall = np.median(y) - .12
    limited = max(floor, min(old + 5, max(old - 5, round(10 * wall))))
    for rim in (old, limited):
        rise = np.median((y[high] - rim * .1) / x[high])
        if rise >= -.18:
            yield rim, rim + max(3, round(rise * 10))
        if limited == old:
            break


def fit(model, samples):
    roof, ground, inner, fraction, check = samples
    old_wall = model['wall']
    old_rise = model['peak'] - old_wall
    old = np.abs(roof - old_wall - fraction * old_rise)
    learn = ~check
    selected = None
    best = math.inf
    for wall, peak in levels(model, samples):
        dw = wall - round(old_wall * 10)
        dp = peak - round(model['peak'] * 10)
        if model['roofstyle'] and not 3 <= peak-wall <= min(63, model['span'] * 9.2):
            continue
        if (max(abs(dw), abs(dp)) < 3 or not -32 <= dw <= 8
                or abs(dp) > 48 or (model['kind'] == 9 and wall > 52)):
            continue
        residual = np.abs(roof - wall * .1 - fraction * ((peak - wall) * .1))
        cost = np.minimum(1.37, residual[learn]).mean() + .003 * abs(dw)
        if cost < best:
            selected = wall, peak, dw, dp, residual
            best = cost
    if selected is None:
        return
    wall, peak, dw, dp, new = selected
    support = .745 if model['roofstyle'] else .66
    if (np.median(new) > .35 or np.mean(new < .51) < support
            or np.mean(new + .05 < old) < .55):
        return
    # Test withheld cells separately. A gain at the crest cannot make up for
    # a markedly worse fit along the facade or across the central field.
    for mask in (learn, check):
        before = np.minimum(1.37, old[mask]).mean()
        after = np.minimum(1.37, new[mask]).mean()
        if after >= min(before * .813, before - .067):
            return
    masks = (inner, ~inner, fraction > .78, fraction < .27) if model['roofstyle'] else (inner, ~inner)
    for mask in masks:
        if mask.sum() > 2 and np.median(new[mask]) > np.median(old[mask]) + .058:
            return
    return dict(id=model['id'], wall=wall, peak=peak, dw=dw, dp=dp,
                n=len(roof), check=int(check.sum()),
                old=round(float(np.median(old)), 3),
                new=round(float(np.median(new)), 3),
                before=round(float(before), 3), after=round(float(after), 3))


def run(args, work):
    sys.path.insert(0, str(args.root / 'scripts' / 'auckland'))
    import sample
    sample.layer = lru_cache(5)(sample.layer.__wrapped__)
    cv2.setNumThreads(1)

    def driver(task):
        script = Path(__file__).with_suffix('.mjs')
        subprocess.run(['node', script, task, args.root, work, args.out], check=True)

    if not args.resume or not (work / 'plates').exists():
        driver('catalogue')
    dest = work / 'fits'
    dest.mkdir(exist_ok=True)
    # Group 1200 m pages by their 4.8 × 7.2 km source, starting at z = −26400.
    pages = []
    for path in (work / 'plates').glob('*.json'):
        i, j = map(int, path.stem.split('_'))
        pages.append(((j + 22) // 6, i // 4, path))
    count = 0
    for k, (_, _, path) in enumerate(sorted(pages)):
        out = dest / path.name
        if args.resume and out.exists():
            continue
        grid = sheet(sample, args.cache, path.stem)
        rows = []
        for m in json.loads(path.read_bytes()):
            samples = observe(grid, m)
            if samples is not None:
                result = fit(m, samples)
                if result is not None:
                    rows.append(result)
        del grid
        out.write_text(json.dumps(rows, separators=(',', ':')))
        count += len(rows)
        if not k % 100:
            print('survey', k, len(pages), count, flush=True)
    print('new fits', count, flush=True)
    driver('align')


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('cache', type=Path)
    cli.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[2])
    cli.add_argument('--out', type=Path)
    cli.add_argument('--work', type=Path)
    cli.add_argument('--resume', action='store_true', help='reuse matching intermediate survey data')
    options = cli.parse_args()
    options.root = options.root.resolve()
    options.out = options.out or options.root / 'src/auckland/architecture-eaves-data.js'
    if options.work:
        run(options, options.work)
    else:
        with TemporaryDirectory() as directory:
            run(options, Path(directory))
