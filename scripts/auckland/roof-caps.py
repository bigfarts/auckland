"""Measure every 1 m cell centre inside recovered upper roof plates.

Use test/roof-cap-ranges.mjs --all --list to identify source contours.
See roof-caps.md for the comparison workflow.
"""
from argparse import ArgumentParser
from importlib import import_module
import json
from math import floor, ceil
from pathlib import Path

import numpy as np
import shapely as sh


def rows(file):
    with file.open() as f:
        yield from map(json.loads, f)


def prepare(rings, survey, cells):
    sample = import_module('mesh-sample')
    measure = sample.readings(survey, sample.tiles(survey))
    with cells.open('w') as f:
        for r in rows(rings):
            poly = sh.Polygon(np.asarray(r['ring']).reshape(-1, 2)*.1)
            assert poly.is_valid and poly.area > 0, r['id']
            a, b, c, d = poly.bounds
            x, z = np.meshgrid(np.arange(floor(a), ceil(c)), np.arange(floor(b), ceil(d)))
            keep = sh.contains_xy(poly, x+.5, z+.5)
            probes = measure(r['key'], np.column_stack((x[keep], z[keep])))
            data = dict(key=r['key'], id=r['id'], stamp=r['stamp'], interior=len(probes),
                        level=r['level'], probes=probes)
            f.write(json.dumps(data, separators=(',', ':'))+'\n')


def score(cells, before, after):
    results = []
    positions = 0
    buildings = 0
    supported = 0
    for src, a, b in zip(rows(cells), rows(before), rows(after), strict=True):
        for key in ['key', 'id', 'stamp']:
            assert src[key] == a[key] == b[key]
        assert not a['crowd'] and not b['crowd'] and a['excluded'] == b['excluded']
        old = np.asarray(a['levels'], dtype=float).reshape(-1, 3)*.001
        new = np.asarray(b['levels'], dtype=float).reshape(-1, 3)*.001
        np.testing.assert_equal(old[:, :2], new[:, :2])
        dsm = np.asarray(src['probes'], dtype=float).reshape(-1, 4)[:, 2]*.001
        keep = np.isfinite(old).all(axis=1) & np.isfinite(new).all(axis=1)
        keep[b['excluded']] = False
        positions += len(old)
        assert keep.any() and np.all(abs(new[keep, 2]-src['level']) <= .00051), b['id']
        buildings += 1
        valid = keep & np.isfinite(dsm)
        if valid.any():
            supported += 1
            prior = np.mean(abs(old[valid, 2]-dsm[valid]))
            current = np.mean(abs(new[valid, 2]-dsm[valid]))
            if current > prior:
                print('Higher survey residual', b['key'], b['id'], prior, current)
        results.append(np.column_stack((old, new[:, 2], dsm))[keep])
    near, mid, old, new, dsm = np.concatenate(results).T
    print('Roofs, with DSM, positions, paired', buildings, supported, positions, len(near))
    for label, reference in [('Walking', near), ('Block', mid), ('2024 DSM', dsm)]:
        a, b = abs(reference-old), abs(reference-new)
        print(label, np.isfinite(a).sum(), 'mean absolute errors in m',
              round(np.nanmean(a), 3), round(np.nanmean(b), 3),
              'better / worse by over 25 cm', int((a-b > .25).sum()), int((b-a > .25).sum()))


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    tasks = p.add_subparsers(dest='task', required=True)
    for command, fields in [('prepare', ('rings', 'survey', 'cells')), ('score', ('cells', 'before', 'after'))]:
        task = tasks.add_parser(command)
        for field in fields:
            task.add_argument(field, type=Path)
    args = p.parse_args()
    if args.task == 'prepare':
        prepare(args.rings, args.survey, args.cells)
    else:
        score(args.cells, args.before, args.after)
