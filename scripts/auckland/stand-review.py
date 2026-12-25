"""Census of interior rays for the registered stands. See grandstands.md."""
import argparse
from importlib import import_module
import json
from pathlib import Path
import numpy as np
import shapely as sh

sample = import_module('mesh-sample')
REGISTRY = {3757167, 3997405, 3997407, 3994873, 3994889, 3994890}


def sites(atlas, survey, output):
    readings = sample.readings(survey, sample.tiles(survey))
    remaining = set(REGISTRY)
    with (atlas/'pages.jsonl').open() as source, output.open('w') as out:
        for key, rows in map(json.loads, source):
            for fid, stamp, *_, outer, holes in rows:
                if fid not in REGISTRY:
                    continue
                remaining.remove(fid)
                assert not holes
                ring = np.array(outer).reshape(-1, 2) * .1
                polygon = sh.Polygon(ring)
                a, b, c, d = polygon.bounds
                x, z = np.meshgrid(np.arange(np.floor(a), np.ceil(c)),
                                   np.arange(np.floor(b), np.ceil(d)))
                cells = np.column_stack((x.ravel(), z.ravel()))
                inside = sh.contains_xy(polygon.buffer(-.65), *(cells + .5).T)
                probes = readings(key, cells[inside].astype(int))
                row = dict(id=fid, key=key, stamp=stamp, probes=probes, interior=len(probes))
                out.write(json.dumps(row, separators=(',', ':')) + '\n')
    assert not remaining


def report(points, measurements):
    def error(delta):
        values = np.abs(delta[np.isfinite(delta)])
        return round(float(values.mean()), 3) if len(values) else None

    remaining = set(REGISTRY)
    totals = np.zeros(5, int)
    print('id, cells, valid, missed, elevated, elevated_misses, MAE near, middle, far, change, near_with_ground')
    with points.open() as a, measurements.open() as b:
        for site, mesh in zip(map(json.loads, a), map(json.loads, b), strict=True):
            fid = site['id']
            remaining.remove(fid)
            assert all(site[k] == mesh[k] for k in ('id', 'key', 'stamp'))
            assert not mesh['crowd'] and not mesh['excluded']
            data = np.asarray(site['probes'], float)
            levels = np.asarray(mesh['levels'], float)/1000
            assert len(data) == len(levels) == site['interior']
            surface, terrain = data[:, 2:].T/1000
            valid = np.isfinite(surface + terrain)
            high = valid & (surface - terrain >= 3.5)
            missed = ~np.isfinite(levels[:, 0])
            stats = [len(data), valid.sum(), missed.sum(), high.sum(), (missed & high).sum()]
            totals += stats
            values = [error(y[valid]-surface[valid]) for y in levels.T]
            jump = error(levels[:, 2]-levels[:, 0])
            floor = np.where(missed, terrain, levels[:, 0])
            print(fid, *stats, *values, jump, error(floor[valid]-surface[valid]), sep=', ')
    assert not remaining
    print('total', *totals)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(required=True)
    for method, args in [(sites, ['atlas', 'survey', 'output']), (report, ['points', 'measurements'])]:
        task = sub.add_parser(method.__name__)
        task.set_defaults(run=method)
        for name in args:
            task.add_argument(name, type=Path)
    config = vars(parser.parse_args())
    config.pop('run')(**config)
