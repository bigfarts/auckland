"""Draw a weighted probability sample of current Auckland plans, before meshing."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from functools import lru_cache
from hashlib import blake2b
from importlib import import_module
from pathlib import Path
import json
import math

import numpy as np
import rasterio
import shapely as sh

from replacement_sites import tiles

atlas = import_module('outline-report')
# Size, survey support and profile are crossed within each of these groups.
# All plans tall in either source are a separate census, including weak
# survey support. These are sampling strata, not ground-truth building uses.
TARGET = dict(house=2350, compact=1250, multi=590, retail=540, industrial=580,
              public=440, shed=930, cover=260, tall=None)


def family(r, laser):
    k = r[2]
    if r[5] >= 250 or laser and laser[3] and laser[12] >= 2500:
        return 'tall'
    return {1: 'house', 2: 'compact', 3: 'multi', 4: 'retail', 5: 'retail',
            6: 'industrial', 9: 'shed', 11: 'cover', 13: 'cover'}.get(k, 'public')


def area(r):
    def planar(ring):
        n = len(ring)
        return abs(sum(ring[i-2]*ring[i+1] - ring[i-1]*ring[i] for i in range(0, n, 2))) / 200
    return planar(r[8]) - sum(map(planar, r[9] or []))


def strata(r, laser):
    size = area(r)
    plan = 'small' if size < 80 else 'medium' if size < 250 else 'large'
    return family(r, laser), atlas.PROFILE[r[6]], plan, atlas.support(laser)


def rank(seed, key, fid):
    return int.from_bytes(blake2b(f'{seed}|{key}|{fid}'.encode(), digest_size=8).digest(), 'little')


def selection(folder, seed):
    pools = defaultdict(list)
    offsets = atlas.table(folder/'laser.jsonl')
    with (folder/'laser.jsonl').open('rb') as stream:
        for key, rows in map(json.loads, (folder/'pages.jsonl').open('rb')):
            laser = {}
            if key in offsets:
                stream.seek(offsets.pop(key))
                name, active = json.loads(stream.readline())
                assert name == key
                laser = {a[0]: a for a in active}
            for r in rows:
                sample = laser.pop(r[0], None)
                assert not sample or sample[1] == r[1], (key, r[0], 'stale laser')
                group = strata(r, sample)
                pools[group].append((rank(seed, key, r[0]), key, r[0]))
            assert not laser
    assert not offsets
    population, roots = Counter(), Counter()
    for group, pool in pools.items():
        population[group[0]] += len(pool)
        roots[group[0]] += math.sqrt(len(pool))
    chosen, counts = {}, Counter()
    for group, pool in sorted(pools.items()):
        f, n = group[0], len(pool)
        # Half proportional and half square-root allocation. Small strata
        # get at least four plans, or a census when smaller.
        fraction = .5 * (n / population[f] + math.sqrt(n) / roots[f])
        quota = n if TARGET[f] is None else min(n, max(4, round(fraction * TARGET[f])))
        counts[f] += quota
        for _, key, fid in sorted(pool)[:quota]:
            chosen[key, fid] = [group, n, quota]
    print('population', sum(population.values()), dict(population))
    print('draw', len(chosen), dict(counts), 'strata', len(pools), flush=True)
    return chosen


def points(r, random):
    to_ring = lambda p: np.array(p).reshape(-1, 2) * .1
    p = sh.Polygon(to_ring(r[8]), list(map(to_ring, r[9] or [])))
    if p.is_empty or not p.is_valid:
        return [], [], [0, 0]
    a, b, c, d = p.bounds
    cols, rows = np.meshgrid(np.arange(math.floor(a), math.ceil(c)),
                             np.arange(math.floor(b), math.ceil(d)))
    x, z = cols + .5, rows + .5
    footprint = sh.contains_xy(p, x, z)
    interior = footprint & sh.contains_xy(p.buffer(-.65), x, z)
    # Reserve a separate rim comparison. Do not substitute edge samples
    # when the footprint is too narrow for interior measurements.
    def subset(mask, count):
        positions = np.flatnonzero(mask)
        if len(positions) > count:
            positions = np.sort(random.choice(positions, count, replace=False))
        return np.column_stack((cols.flat[positions], rows.flat[positions]))
    rim = footprint & ~interior
    return subset(interior, 160), subset(rim, 32), [int(interior.sum()), int(rim.sum())]


def readings(survey, grid):
    @lru_cache(maxsize=6)
    def sources(name):
        return [rasterio.open(survey/layer/name) for layer in ('dsm', 'dem')]

    def sample(key, xy):
        if not len(xy):
            return []
        i, j = map(int, key.split('_'))
        x, z = (np.asarray(xy, dtype=int) + [i*1200, j*1200]).T
        y = np.full((2, len(x)), np.nan)
        # A long outline can extend into a neighbouring survey sheet.
        for a, b in set(zip(x//1200, z//1200)):
            name = grid.get(f'{a}_{b}')
            if not name:
                continue
            take = (x//1200 == a) & (z//1200 == b)
            for index, src in enumerate(sources(name)):
                u = x[take] + int(1756000 - src.bounds.left)
                v = z[take] + int(src.bounds.top - 5919600)
                window = rasterio.windows.Window(u.min(), v.min(), np.ptp(u)+1, np.ptp(v)+1)
                y[index, take] = src.read(1, window=window)[v-v.min(), u-u.min()]
        result = []
        for (col, row), (top, ground) in zip(xy, y.T):
            good = -100 < top < 1100 and -100 < ground < 1100
            result.append([int(col), int(row), round(top*1000) if good else None,
                           round(ground*1000) if good else None])
        return result
    return sample


def draw(folder, survey, output, seed):
    selected = selection(folder, seed)
    ids = {fid for _, fid in selected}
    matches = {}
    for line in (folder/'matched.jsonl').open('rb'):
        fid = int(line[1:line.index(b',')])
        if fid in ids:
            matches[fid] = json.loads(line)
    records = defaultdict(list)
    for key, rows in map(json.loads, (folder/'pages.jsonl').open('rb')):
        for r in rows:
            if (key, r[0]) in selected:
                records[key].append(r)
    grid = tiles(survey)
    measure = readings(survey, grid)
    total = 0
    order = lambda key: tuple(map(int, key.split('_')))
    with output.open('w') as f:
        for key in sorted(records, key=order):
            for r in sorted(records[key], key=lambda r: r[0]):
                fid = r[0]
                group, population, drawn = selected.pop((key, fid))
                match = matches.get(fid)
                assert not match or match[1] == r[1], (key, fid, 'stale polygon')
                rng = np.random.default_rng(rank(seed+1, key, fid))
                inside, rim, census = points(r, rng)
                data = measure(key, [*inside, *rim])
                total += len(data)
                record = dict(key=key, id=fid, stamp=r[1], family=group[0], profile=group[1],
                              size=group[2], support=group[3], landmark=r[7], area=round(area(r), 2),
                              population=population, drawn=drawn, origin='LINZ' if fid > 0 else
                              'OSM' if fid > -10**11 else 'inferred', outline=atlas.compare(match),
                              vintage=match[4] if match else None, census=census,
                              interior=len(inside), probes=data)
                f.write(json.dumps(record, separators=(',', ':')) + '\n')
    assert not selected
    print('pages', len(records), 'positions', total)


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('atlas', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--seed', type=int, default=365123)
    args = parser.parse_args()
    draw(args.atlas, args.survey, args.output, args.seed)
