"""Synthetic checks for the offline panel survey. No external data is needed."""

import runpy
from pathlib import Path
from types import SimpleNamespace

import numpy as np

survey = runpy.run_path(Path(__file__).resolve().parents[1] / 'scripts/auckland/panel-tints.py')
Wall, Horizon = survey['Wall'], survey['Horizon']
w = Wall({'id': 1, 'lines': [[-4, -12, 4, -12, 5]], 'y': 0, 'wall': 5}, 0)
p = [999, 0, 0, 1.6, 0, 0, 0, 0.56, 0, 0.375]
ground = np.array([[-12, -16, 0, 2], [12, 2, 0, 2]])
clear = Horizon(ground, []).cutoff(w, p, 0)
assert np.all(clear <= 1)
near = {'lines': [[-3, -6], [-0.3, -6], [-0.3, -6.5], [-3, -6.5]], 'y': 0, 'wall': 4}
lo = Horizon(ground, [near]).cutoff(w, p, 0)
x = w.positions(0, 0)[:, 0]
assert np.all(lo[x < -1.2] > 5) and np.all(lo[x > 1.2] <= 1)

# One branch interrupts the upper ray. The lower ray still reaches the wall.
depth, grid = survey['leaf_depth'](p, np.array([[0, -8, 3.2]]))
uv, z = survey['project'](p, np.array([[0, -12, 4], [0, -12, 1.6]]))
u, v = np.int32(uv * grid).T
assert list(depth[v, u] < z) == [True, False]


def patch(rgb):
    return np.full((42, 80, 3), rgb, dtype='u1')


frames = [patch([121, 92, 61]), patch([123, 94, 63]), patch([122, 93, 62])]
assert survey['fields'](frames[0])[0].all()
for reject in [[255, 255, 255], [8, 9, 9], [90, 143, 81], [91, 168, 228]]:
    assert not survey['fields'](patch(reject))[0].any()
mask = np.ones((42, 80), bool)
u, y = np.meshgrid(np.arange(80) / 22, np.arange(42) / 22)
q = SimpleNamespace(
    src=[(None, None, None, mask, mask)] * 3,
    u=u,
    y=y,
    views=[[1, i, 1, 1, 40, []] for i in [10, 11, 12]],
    align=lambda k, d: frames[k],
)
match, check = survey['match'], survey['median_test']
m = match(q, 0, 1, 0)[0]
scores, index, medians = check(q, 0, 1, m, 0)
assert index == 2 and scores[1] == 0 and scores[2] == 1
# A grossly changed check frame cannot affect the fitted area or its RGB.
frames[2] = patch([91, 168, 228])
assert np.array_equal(match(q, 0, 1, 0)[0], m)
scores, index, updated = check(q, 0, 1, m, 0)
assert index == 2 and scores[1] > 13 and scores[2] < 0.52
assert medians[:2] == updated[:2]
mask[:] = False
assert match(q, 0, 1, 0) is None
print('Occlusion, foliage, colour rejection and third-frame separation passed')
