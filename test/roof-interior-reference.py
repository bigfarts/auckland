"""Photometric checks against unused local pixels of the same survey campaign."""

from argparse import ArgumentParser
from collections import Counter
from importlib import import_module
from pathlib import Path
import json
import math
import sys

import numpy as np
import shapely as sh

scripts = Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'
sys.path.insert(0, str(scripts))
estimate = import_module('roof-interior')


def validate(rows):
    before, after = np.asarray(rows).T
    better = np.count_nonzero(after < before)
    worse = np.count_nonzero(after > before)
    print(len(before), 'roofs, mean absolute RGB error', round(before.mean(), 3),
          'to', round(after.mean(), 3), 'better', better, 'worse', worse)
    assert after.mean() < before.mean()


def evaluate(records):
    # Use the same reference transformation for both alternatives. Also
    # report raw RGB without the in-game transformation or its shoulder.
    rows = [r for r, _ in records]
    reference = np.stack([ref for _, ref in records])
    prev = estimate.split(np.asarray([r['swatch'] for r in rows]))
    post = estimate.split(np.asarray([r['tone'] for r in rows]))
    reason = np.asarray([r['reason'] for r in rows])
    observed = estimate.tone(reference, np.ones(len(rows), dtype=bool))
    surface = np.stack([np.abs(c - observed).mean(axis=1) for c in (prev, post)], axis=1)
    print('Sheets', len({r['key'] for r in rows}), 'tone')
    validate(surface)
    # Subtract integer channel sums before dividing to avoid rounding
    # errors at exact multiples of one third of a level.
    expense = (np.abs(post - observed).sum(axis=1) - np.abs(prev - observed).sum(axis=1)) / 3
    area = np.asarray([q['observations'][0 if q['reason'] == 'narrow' else 1][0] for q in rows])
    if np.any(expense > 0):
        print('Worse cases, median / mean / maximum', np.median(expense[expense > 0]),
              np.mean(expense[expense > 0]), np.max(expense))
        for limit in (2, 4, 8, 12):
            print('Loss >=', limit, np.count_nonzero(expense >= limit), 'with <96 fit pixels',
                  np.count_nonzero((expense >= limit) & (area < 96)))
    for k in np.unique(reason):
        group = surface[reason == k]
        print(k, end=' ')
        if len(group) >= 20:
            validate(group)
        else:
            print(len(group), 'roofs, too few to assess separately')
    valid = reason != 'fallback'
    raw = estimate.split(np.asarray([r['raw'] for r in rows]))
    fixed = np.asarray([r['colour'] for r in rows])
    print('Unadjusted RGB', end=' ')
    validate(np.stack([np.abs(c - reference).mean(axis=1) for c in (raw, fixed)], axis=1)[valid])


def high_resolution(report, plans, directories, native=False):
    # These overview blocks were selected for other work, prior to this
    # colour survey. Clip the last row and column at each GeoTIFF edge.
    overview = import_module('architecture-overview')
    survey = overview.survey
    if native:
        source = overview.courses.Source(directories)
        manifests = [overview.courses.MANIFEST]
        stride, cell = 13, 0.075
    else:
        source = overview.Source(directories)
        manifests = [overview.MANIFEST, scripts / 'architecture-density.json']
        stride, cell = 7, 0.15
    span = 512 * cell
    keys, bounds = [], []
    for path in manifests:
        for key, blocks in json.loads(path.read_text()).items():
            x, z = survey.corner(key)
            for n in blocks:
                u, v = x + (n % stride) * span, z + (n // stride) * span
                bounds.append((u, v, min(u + span, x + 480), min(v + span, z + 720)))
                keys.append((key, n))
    assert len(keys) == len(set(keys))
    tree = sh.STRtree(sh.box(*np.asarray(bounds).T))
    for line in plans.open():
        page, rows, _ = json.loads(line)
        for r in rows:
            q = report.get(r[0])
            if not q:
                continue
            assert page == q['key'] and q['raw'] == r[5]
            shape = survey.shape(page, r)
            if not len(tree.query(shape)):
                continue
            core = shape.buffer(-1.0 if q['reason'] == 'narrow' else -1.8)
            if core.is_empty or core.area < 7:
                continue
            left, top, right, bottom = core.bounds
            pieces = []
            for i in tree.query(core):
                x, z, u, v = bounds[i]
                a, b = max(0, math.floor((left-x)/cell)), min(round((u-x)/cell), math.ceil((right-x)/cell))
                c, d = max(0, math.floor((top-z)/cell)), min(round((v-z)/cell), math.ceil((bottom-z)/cell))
                if a >= b or c >= d:
                    continue
                xs = x + (np.arange(a, b) + 0.5) * cell
                zs = z + (np.arange(c, d) + 0.5) * cell
                key, index = keys[i]
                block = source.chip(key, index % stride, index // stride) if native else source.image(key, index)
                pixels = block[c:d, a:b]
                inside = sh.contains_xy(core, xs[None, :], zs[:, None]) & np.any(pixels, axis=2)
                if inside.any():
                    pieces.append(pixels[inside])
            if pieces:
                pixels = np.vstack(pieces)
                if len(pixels) * cell**2 >= 0.95 * core.area:
                    yield q, np.median(pixels, axis=0)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('report', type=Path)
    cli.add_argument('--plans', type=Path)
    cli.add_argument('--rgb', type=Path, nargs='+')
    cli.add_argument('--native', action='store_true')
    cli.add_argument('--pigment', action='store_true')
    cli.add_argument('--hues', type=Path)
    args = cli.parse_args()
    report = {r['id']: r for r in json.loads(args.report.read_text())}
    print('Matched', len(report), 'plans on', len({r['key'] for r in report.values()}), 'sheets')
    for field in ['reason', 'kind', 'resolution']:
        print(field, Counter(q[field] for q in report.values()))
    print('Unused pixels on the source pages')
    controls = []
    for q in report.values():
        sample = q['observations'][3 if q['reason'] == 'narrow' else 4]
        if sample[1] >= 5:
            controls.append((q, sample[2:5]))
    evaluate(controls)
    if args.hues:
        print('Equal-luminance hue check on unchanged roofs')
        import_module('roof-pigment').unchanged(args.hues, report, estimate.split, validate)
    if args.rgb and args.plans:
        print('15 cm overview pixels')
        rows = list(high_resolution(report, args.plans, args.rgb))
        evaluate(rows)
        for parity, label in enumerate(['Diagnostic sheets', 'Reserved sheets']):
            print(label)
            evaluate([(q, ref) for q, ref in rows if sum(map(int, q['key'].split('_'))) % 2 == parity])
        if args.pigment:
            pigment = import_module('roof-pigment')
            for label, sample in [('All', rows), ('Reserved', [(q, r) for q, r in rows
                                  if sum(map(int, q['key'].split('_'))) % 2])]:
                print(label, 'equal-luminance hue check')
                for packed in [False, True]:
                    pigment.controls(sample, packed, estimate.split, validate)
        if args.native:
            print('7.5 cm native pixels')
            evaluate(list(high_resolution(report, args.plans, args.rgb, True)))
