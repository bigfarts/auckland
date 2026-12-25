"""Compare the exact stack positions with the measured roof around them."""
from argparse import ArgumentParser
from pathlib import Path
from collections import Counter
from struct import pack
from base64 import b64encode
import json

import numpy as np
import rasterio as rio

from drive_sides import palette, tiles


def score(rows, image, surface):
    x, z, c, s, base = np.array(rows, dtype=float)[:, 2:7].T[:, :, None]

    def window(n, step):
        i, j = np.mgrid[-n:n+1, -n:n+1].reshape(2, -1)
        i = i + (x / step).astype('i4')
        j = j + (z / step).astype('i4')
        a = (i + .5) * step - x
        b = (j + .5) * step - z
        d = np.hypot(a, b)
        # Keep every centre sample for vetoes. Reserve a fifth of
        # remaining cells as a test set before fitting the surface.
        train = ((i + 3*j) % 5 != 4) | (d < .8)
        return i, j, a, b, d, train

    i, j, a, b, d, train = window(2, 1)
    h = surface[j, i] - base
    # The centre of a surface cell must intersect the proposed shaft.
    inset = (abs(a*c+b*s) < .385) & (abs(b*c-a*s) < .29)
    sample = inset.any(axis=1)
    core = d < 1.09
    annulus = (d >= 1.09) & (d < 2.07)
    ring = annulus & train
    fit = train & (core | annulus)
    valid = (abs(h) < 2.2) & np.isfinite(h)
    xyz = np.stack([np.ones_like(a), a, b], axis=2)
    bank = xyz.transpose(0, 2, 1) * ring[:, None, :]
    normal = bank @ xyz
    zval = np.where(ring, h, 0)
    coef = np.linalg.solve(normal + np.eye(3) * 1.e-9, bank @ zval[:, :, None])
    delta = h - (xyz @ coef)[:, :, 0]
    check = (core | annulus) & ~train
    bump = np.max(np.where(core & train, abs(delta), -99), axis=1)
    scatter = np.max(np.where(ring, abs(delta), -99), axis=1)
    basegap = np.abs(coef[:, 0, 0])
    slope = np.hypot(coef[:, 1, 0], coef[:, 2, 0])
    usable = (ring.sum(axis=1) >= 5) & np.all(valid | ~fit, axis=1)
    test = np.max(np.where(check, abs(delta), -99), axis=1)
    obs = np.max(np.where(core & train, h, -99), axis=1)
    ncheck = check.sum(axis=1)

    i, j, a, b, d, train = window(3, .6)
    rgb = image[j + 1, i + 1].astype('f4')
    blue, green, red = rgb.transpose(2, 0, 1)
    light = .24 * red + .63 * green + .13 * blue
    roof = (d < 1.58) & train
    test_rgb = (d < 1.58) & ~train
    inner = (d < .81) & train
    outer = roof & ~inner
    mean = (rgb * outer[:, :, None]).sum(axis=1) / outer.sum(axis=1)[:, None]
    tone = (light * roof).sum(axis=1) / roof.sum(axis=1)
    chroma = np.max(abs(rgb - mean[:, None, :]), axis=2)
    darkest = np.min(np.where(roof, light, 256), axis=1)
    brightest = np.max(np.where(roof, light, 0), axis=1)
    bright = brightest - darkest
    contrast = np.max(np.where(inner, chroma, 0), axis=1)
    greenish = (green - blue > 15) & (green - red >= 6)
    leafy = (greenish & roof).sum(axis=1)
    verify = np.max(np.where(test_rgb, chroma, -99), axis=1)
    nrgb = test_rgb.sum(axis=1)
    return np.column_stack((usable, sample, obs, bump, scatter, basegap, slope, tone,
                            bright, contrast, leafy, ncheck, test, nrgb, verify))


def scan(spots, survey, keep=None):
    names = tiles(survey)
    for key, rows in map(json.loads, spots.open()):
        if key not in names:
            continue
        if keep:
            rows = [r for r in rows if keep(r)]
        batch = np.array(rows)
        if batch.ndim < 2:
            continue
        origin = np.array(key.split('_'), int)*1200
        with rio.open(survey/'dsm'/names[key]) as dataset:
            assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
            surface = dataset.read(1, window=rio.windows.Window(
                    1756000+origin[0]-dataset.bounds.left,
                    origin[1]+dataset.bounds.top-5919600, 1200, 1200))
        image = palette.read_page(key, 1)
        if image.shape[0] != 2002:
            continue
        yield key, batch, score(rows, image, surface)


def classify(rows, scores):
    (use, hit, obs, bump, scatter, gap, slope, tone, span, contrast,
     foliage, nlaser, laser, nrgb, aerial) = scores.T
    eligible = (use > 0) & (hit > 0) & (rows[:, 7] >= 2.07)
    fit = (eligible & (obs < .46) & (bump < .19) & (scatter < .27)
           & (gap < .35) & (slope < .70) & (tone > 53) & (tone < 229)
           & (span < 22) & (contrast < 14) & (foliage == 0))
    # Require corroboration from both reserved pixel sets. A large
    # departure on either grid vetoes the inferred absence.
    passed = fit & (nlaser >= 1) & (laser < .36) & (nrgb >= 1) & (aerial < 24)
    return eligible, fit, passed


def run(args):
    stats, pages, checks = Counter(), {}, []
    ids, audit = set(), []
    for key, rows, scores in scan(args.spots, args.survey):
        eligible, fit, passed = classify(rows, scores)
        control = rows[:, 1] > 0
        for name, mask in [('eligible', eligible), ('fit', fit), ('passed', passed)]:
            stats[name] += int(np.sum(mask & ~control))
            stats['controls_' + name] += int(np.sum(mask & control))
        checks.extend(scores[fit & ~control, -4:])
        entries = []
        for row, scores_at_site in zip(rows[passed & ~control], scores[passed & ~control]):
            ident, stamp = int(row[0]), int(row[8])
            assert ident > 0 and ident not in ids
            entries.append((ident, stamp))
            ids.add(ident)
            stats['aerials'] += int(row[9])
            if args.audit:
                audit.append([key, row.tolist(), scores_at_site.tolist()])
        if entries:
            page = b''.join(pack('<II', *item) for item in sorted(entries))
            pages[key] = b64encode(page).decode()
    if not pages:
        raise ValueError('No supported exclusions')
    stats['pages'] = len(pages)
    print(dict(stats))
    for source, pair in zip(['DSM', 'RGB'], np.split(np.array(checks), 2, axis=1)):
        values = pair[pair[:, 0] > 0, 1]
        print(source, 'checks', len(values), 'p50/p90/p98', np.percentile(values, [50, 90, 98]))
    if args.audit:
        args.audit.write_text(json.dumps(audit, separators=(',', ':')) + '\n')
    if stats['controls_fit']:
        raise ValueError('A known rooftop fixture passed the absence screen. Review the thresholds.')
    args.output.write_text('// Generated by scripts/auckland/stack_surface.py. See stack-survey.md.\n'
                           + 'export const clearRoofs=' + json.dumps(pages, indent=2) + '\n')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('spots', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--audit', type=Path)
    run(parser.parse_args())
