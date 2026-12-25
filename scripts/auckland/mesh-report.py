"""Summarize paired roof mesh samples. Weights belong to plans, never to rays."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
import csv
import json
import math
from pathlib import Path
import numpy as np

BINS = [.25, .5, 1, 2, 5]


def group(q):
    return q['family'], q['profile'], q['size'], q['support']


def slope_error(xz, surface, walking):
    # Paired one-metre steps in either local axis. No smoothing or
    # interpolation. Include abrupt roof breaks and clutter in this test.
    index = {tuple(key): i for i, key in enumerate(xz)}
    edges = []
    for start, (x, z) in enumerate(xz):
        for end in ((x+1, z), (x, z+1)):
            if end in index:
                edges.append((start, index[end]))
    if len(edges) < 8:
        return
    a, b = np.asarray(edges).T
    return float(np.median(abs((surface[b]-surface[a]) - (walking[b]-walking[a]))))


def stats(q, mesh):
    probes = np.asarray(q['probes'], dtype=float).reshape(-1, 4)
    heights = np.asarray(mesh['levels'], dtype=float).reshape(-1, 3) / 1000
    assert len(probes) == len(heights)
    assert all(q[k] == mesh[k] for k in ['id', 'stamp', 'key'])
    row = {k: v for data in (q, mesh) for k, v in data.items()
           if k not in ('levels', 'probes', 'excluded', 'faces', 'census')}
    near, mid, far = heights.T
    y, ground = probes[:, 2:].T / 1000
    count = q['interior']
    sampled = np.arange(len(near)) < count
    core = sampled.copy()
    core[mesh['excluded']] = False
    valid = np.isfinite(y + ground)
    top = np.isfinite(near)
    packed = np.isfinite(far)
    paired = core & top & packed
    compared = core & top & valid
    eligible = bool(count >= 12 and core.sum() >= .90*count and not mesh['crowd'])
    row.update(weight=q['population']/q['drawn'], core=int(core.sum()), measured=int(compared.sum()),
               overlapping=int(count-core.sum()), near_missing=int((core & ~top).sum()),
               mid_missing=int((core & ~np.isfinite(mid)).sum()),
               far_missing=int((core & ~packed).sum()), near_faces=mesh['faces'][0],
               low_face=int((core & valid & (y-ground >= 1.6) & (near-ground < 1.0)).sum()),
               eligible=eligible, paired=bool(eligible and paired.sum() >= .90*count),
               rated=bool(eligible and compared.sum() >= .90*count))
    row['supported'] = row['rated'] and q['support'] in ('edges', 'volume')
    if paired.any():
        shift = abs(far[paired] - near[paired])
        row.update(jump=np.mean(shift), jump90=np.quantile(shift, .9), jumpmax=max(shift))
    simple = core & top & np.isfinite(mid)
    if simple.any():
        row['middle'] = float(np.mean(abs(near[simple]-mid[simple])))
    rim = ~sampled & valid & top
    if rim.any():
        row['rim'] = float(np.mean(abs(near[rim]-y[rim])))
    if compared.any():
        residual = near[compared]-y[compared]
        bias = np.median(residual)
        survey = y[compared]
        walk = near[compared]
        g = ground[compared]
        row.update(mae=np.mean(abs(residual)), bias=bias,
                   centred=np.mean(abs(residual-bias)), signed=np.mean(residual),
                   p90=np.quantile(abs(residual), .9), worst=max(abs(residual)),
                   surface=np.median(survey), relative=np.median(survey-g),
                   top=np.median(walk), base_bias=.1*mesh['base']-np.median(g),
                   relief=np.ptp(np.quantile(survey, [.1, .9])),
                   shape=np.ptp(np.quantile(walk, [.1, .9])),
                   step=slope_error(probes[compared, :2], survey, walk))
    shared = paired & valid
    if eligible and shared.sum() >= .90*count:
        row['near_pair'] = np.mean(abs(near[shared]-y[shared]))
        row['far_pair'] = np.mean(abs(far[shared]-y[shared]))
    row['review'] = review(row)
    return row


def review(q):
    # Review queue only. A detected change is never a geometry correction.
    if not q['eligible']:
        return 'small or overlap'
    if max(q['near_missing'], q['far_missing'], q['mid_missing']) > .1*q['core']:
        return 'missing faces'
    if q['paired'] and q['jump'] >= .3:
        return 'mesh jump'
    if not q['supported']:
        return 'check occupancy'
    if q['mae'] < .5:
        return 'low residual'
    if abs(q['bias']) >= .5 and q['centred'] < .35:
        return 'mesh higher' if q['bias'] > 0 else 'mesh lower'
    if q['relief'] > q['shape'] + .75:
        return 'extra relief in survey'
    if q['shape'] > q['relief'] + .75:
        return 'extra relief in mesh'
    return 'mixed residual'


def weighted(rows, field, quantile=None):
    ordered = sorted((q[field], q['weight']) for q in rows if q.get(field) is not None)
    den = sum(w for _, w in ordered)
    if not ordered:
        return float('nan')
    if quantile is None:
        return sum(v*w for v, w in ordered)/den
    cursor = 0
    for value, weight in ordered:
        cursor += weight
        if cursor >= quantile*den:
            return value


def proportion(rows, denominator, success):
    # Linearized standard error of the stratified ratio. This covers
    # sampling variation alone. Flight and surface biases are shared.
    groups = defaultdict(list)
    num = den = 0
    for q in rows:
        active = int(denominator(q))
        hit = int(active and success(q))
        groups[group(q)].append((q, hit, active))
        num += hit*q['weight']
        den += active*q['weight']
    if not den:
        return float('nan'), float('nan')
    estimate, var = num/den, 0
    for values in groups.values():
        n = len(values)
        first = values[0][0]
        N = first['population']
        assert first['drawn'] == n and N >= n
        if n < N:
            v = np.var([hit-estimate*active for _, hit, active in values], ddof=1)
            var += N*N*(1-n/N)*v/n
    return estimate, math.sqrt(var)/den


def summarize(rows):
    def total(data):
        return round(sum(q['weight'] for q in data))
    print('all', len(rows), 'weighted', total(rows), 'pages', len({q['key'] for q in rows}))
    print('format', dict(Counter(q['format'] for q in rows)))
    print('metric   sample   estimated   rate_%   SE_pp')
    for name, valid, flag in [
        ('interior', lambda q: True, lambda q: q['eligible']),
        ('paired', lambda q: True, lambda q: q['paired']),
        ('rated', lambda q: True, lambda q: q['rated']),
        ('supported', lambda q: True, lambda q: q['supported']),
        ('mae>=0.5', lambda q: q['supported'], lambda q: q['mae'] >= .5),
        ('mae>=1', lambda q: q['supported'], lambda q: q['mae'] >= 1),
        ('jump>=0.3', lambda q: q['paired'], lambda q: q['jump'] >= .3),
        ('missing', lambda q: q['eligible'], lambda q: q['review'] == 'missing faces'),
    ]:
        selected = [q for q in rows if valid(q) and flag(q)]
        p, se = proportion(rows, valid, flag)
        print(name, len(selected), total(selected), round(100*p, 2), round(100*se, 2))
    print('group   sample   estimated   mean   median   p90   bias   step   MAE bins %')
    def line(name, data):
        if not data:
            return
        bins = np.histogram([q['mae'] for q in data], bins=[0, *BINS, np.inf],
                            weights=[q['weight'] for q in data])[0]
        values = [weighted(data, 'mae', cut) for cut in (None, .5, .9)]
        values += [weighted(data, 'bias', .5), weighted(data, 'step', .5)]
        print(name, len(data), total(data), *(f'{v:.3f}' for v in values),
              ' '.join(f'{100*x/sum(bins):.1f}' for x in bins))
    line('all rated', [q for q in rows if q['rated']])
    for support in ('edges', 'volume', 'mixed', 'low', 'sparse'):
        line(support, [q for q in rows if q['rated'] and q['support']==support])
    primary = [q for q in rows if q['supported']]
    line('supported', primary)
    for field in ['family', 'use', 'size', 'profile', 'origin', 'outline']:
        for value in sorted({q[field] for q in primary}):
            line(f'{field}/{value}', [q for q in primary if q[field] == value])
    for use in ['house', 'terrace', 'apartments', 'nonresidential', 'outbuilding']:
        for profile in ['fitted', 'modelled', 'stepped']:
            line(f'{use}/{profile}', [q for q in primary if q['use'] == use and q['profile'] == profile])
    nominal = [q for q in primary if q['family'] == 'tall' and q['peak'] >= 250]
    line('recorded peak >=25', nominal)
    line('survey high only', [q for q in primary if q['family'] == 'tall' and q['peak'] < 250])
    line('walking median >=25', [q for q in primary if q['top'] - q['base']*.1 >= 25])
    print('recorded peak >=25, signed median above/below two metres',
          sum(q['bias'] > 2 for q in nominal), sum(q['bias'] < -2 for q in nominal))
    paired = [q for q in rows if q['paired']]
    print('paired near-to-distant jump median, p90, p99',
          *(round(weighted(paired, 'jump', t), 4) for t in [.5, .9, .99]))
    missing = [q for q in rows if q['review'] == 'missing faces']
    print('missing by stratum', dict(Counter(q['family'] for q in missing)))
    dual = [q for q in primary if 'near_pair' in q]
    print('paired DSM', len(dual), *(round(weighted(dual, k), 4) for k in ['near_pair', 'far_pair']))
    print('review labels', dict(Counter(q['review'] for q in rows)))


def report(sites, meshes, output):
    with sites.open() as a, meshes.open() as b:
        rows = [stats(*pair) for pair in zip(map(json.loads, a), map(json.loads, b), strict=True)]
    summarize(rows)
    with output.open('w') as f:
        writer = csv.DictWriter(f, sorted({k for r in rows for k in r}))
        writer.writeheader()
        for row in rows:
            writer.writerow({k: round(float(v), 6) if isinstance(v, (float, np.floating)) else v
                             for k, v in row.items()})


if __name__ == '__main__':
    parser = ArgumentParser()
    for name in ['sites', 'meshes', 'output']:
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    report(args.sites, args.meshes, args.output)
