"""Replay every inset DSM cell of selected plans across a change of owner geometry.

The original pages supply the sampled points, the current pages the shape
checks used by mesh-heights.mjs. Keep sites with moved sheet keys, missing
survey values or overlapping neighbours out of a paired comparison.
"""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import shapely as sh

sample = import_module('mesh-sample')


def selected(path, ids):
    result = {}
    with (gzip.open(path, 'rb') if path.suffix == '.gz' else path.open('rb')) as f:
        for key, rows in map(json.loads, f):
            for r in rows:
                if r[0] in ids:
                    if r[0] in result:
                        raise ValueError(f'Multiple owners for {r[0]}')
                    result[r[0]] = (key, r)
    if result.keys() != ids:
        raise ValueError(f'Missing {ids-result.keys()}')
    return result


def cells(r):
    def ring(p):
        return np.array(p).reshape(-1, 2) * .1
    plan = sh.Polygon(ring(r[8]), list(map(ring, r[9] or [])))
    if not plan.is_valid:
        raise ValueError(f'Invalid original plan {r[0]}')
    l, t, w, h = plan.bounds
    x, z = np.meshgrid(np.arange(int(np.floor(l)), int(np.ceil(w))),
                       np.arange(int(np.floor(t)), int(np.ceil(h))))
    keep = sh.contains_xy(plan.buffer(-.65), x+.5, z+.5)
    return np.c_[x[keep], z[keep]]


def replay(args):
    ids = set(args.id)
    prior = selected(args.original, ids)
    current = selected(args.current, ids) if args.current else prior
    read = sample.readings(args.survey, sample.tiles(args.survey))
    meshes = {}
    if args.result:
        with args.result.open('rb') as f:
            meshes = {r['id']: r for r in map(json.loads, f)}
        if meshes.keys() != ids:
            raise ValueError('Mesh IDs differ')
    totals = []
    for fid in sorted(ids, key=lambda n: (current[n][0], n)):
        key, record = current[fid]
        source, old = prior[fid]
        if source != key:
            raise ValueError(f'Sheet changed for {fid}')
        probes = read(key, cells(old))
        if not probes or any(None in q for q in probes):
            raise ValueError(f'Missing survey at {fid}')
        n = len(probes)
        if not args.result:
            print(json.dumps(dict(id=fid, key=key, stamp=record[1], interior=n, probes=probes)))
            continue
        q = meshes[fid]
        if q['key'] != key or q['stamp'] != record[1] or q['crowd'] or q['excluded']:
            raise ValueError(f'Changed or overlapping owner {fid}')
        hits = np.asarray(q['levels'], dtype=float)
        if hits.shape != (n, 3) or not np.isfinite(hits).all():
            raise ValueError(f'Missing mesh hits at {fid}')
        result = np.column_stack((abs(hits[:, 0] - np.asarray(probes)[:, 2]),
                                  abs(hits[:, 0] - hits[:, 2]), np.ptp(hits, axis=1))) / 1000
        totals.append(result)
        describe(fid, result)
    if totals:
        describe('combined', np.vstack(totals))


def describe(fid, a):
    print(fid, len(a), 'mean', round(float(np.mean(a[:, 0])), 4), 'median/p90',
          np.percentile(a[:, 0], [50, 90]).round(4), 'max jump near/far and any',
          a[:, 1:].max(axis=0).round(4))


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('original', type=Path)
    p.add_argument('survey', type=Path)
    p.add_argument('id', type=int, nargs='+')
    p.add_argument('--current', type=Path)
    p.add_argument('--result', type=Path)
    replay(p.parse_args())
