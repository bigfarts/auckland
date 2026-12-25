"""Coverage, geometry and sampling controls for the offline mesh check."""
from importlib import import_module
from math import sqrt, isclose
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
sample = import_module('mesh-sample')
report = import_module('mesh-report')

outer = [0, 0, 100, 0, 100, 100, 0, 100]
hole = [30, 30, 50, 30, 50, 50, 30, 50]
r = [1, 2, 1, 100, 53, 61, 0, 0, outer, [hole]]
assert sample.strata(r, None) == ('house', 'modelled', 'medium', 'sparse')
assert sample.area(r) == 96
inside, rim, counts = sample.points(r, np.random.default_rng(1))
assert counts == [52, 44]
assert len(inside) == 52 and len(rim) == 32
assert all(1 <= x < 9 and 1 <= y < 9 and not (2 <= x <= 5 and 2 <= y <= 5 and (3 <= x <= 4 or 3 <= y <= 4)) for x, y in inside)
assert not set(map(tuple, inside)).intersection(map(tuple, rim))
assert sample.family([*r[:5], 250], None) == 'tall'
assert sample.family(r, [0]*3 + [1] + [0]*8 + [2500]) == 'tall'

base = dict(key='0_0', id=1, stamp=2)
probes = [[x, 0, 8000 + 100*x, 3000] for x in range(20)]
site = dict(**base, interior=20, population=3, drawn=2, probes=probes, support='edges')
mesh = dict(**base, excluded=[1], crowd=False, base=30, faces=[2, 1],
            levels=[[y-200, y-200, y+300] for _, _, y, _ in probes])
mesh['levels'][1] = [34000]*3
q = report.stats(site, mesh)
assert q['supported'] and q['paired'] and q['measured'] == 19
assert isclose(q['mae'], .2) and isclose(q['bias'], -.2) and q['step'] < 1e-10
assert isclose(q['jump'], .5) and q['review'] == 'mesh jump'
for x in range(4):
    mesh['levels'][x][2] = None
q = report.stats(site, mesh)
assert q['supported'] and not q['paired'] and q['far_missing'] == 3
assert q['review'] == 'missing faces'
assert not report.stats(site, dict(mesh, crowd=True))['eligible']
assert not report.stats(dict(site, support='low'), mesh)['supported']
assert not report.stats(dict(site, probes=[[*p[:2], None, None] for p in probes]), mesh)['rated']

a = dict(family='house', profile='modelled', size='small', support='low',
         population=4, drawn=2, weight=2)
b = dict(a, population=1, drawn=1, weight=1, support='sparse')
p, se = report.proportion([dict(a, flag=1), dict(a, flag=0), dict(b, flag=1)],
                          lambda q: True, lambda q: q['flag'])
assert isclose(p, .6) and isclose(se, sqrt(2)/5)
print('Mesh statistics checks passed')
