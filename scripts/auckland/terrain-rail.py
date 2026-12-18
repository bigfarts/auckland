"""Constrain bridge grades while following the measured wearing course."""
from collections import defaultdict
import json
from pathlib import Path
import runpy
import sys

import numpy as np
import osqp
from scipy.sparse import coo_matrix


def measure(rows, root):
    sample_top = runpy.run_path(str(Path(__file__).with_name('terrain-spans.py')))['sample_top']
    points = [(p, w['half']) for w in rows for p in w['points']]
    x, z, u, v, width = np.array([
        [p['x'], p['z'], p['nx'], p['nz'], d] for p, d in points
    ]).T
    # A transect with five along-road offsets. Sample the inner lanes,
    # clear of parapets. A low quantile rejects cars and canopy.
    f = np.linspace(-.82, .82, 13)[None, :, None] * width.clip(.53, 5.25)[:, None, None]
    t = np.linspace(-.91, .91, 5)[None, None, :] / np.hypot(u, v)[:, None, None]
    xx = x[:, None, None] + u[:, None, None]*f - v[:, None, None]*t
    zz = z[:, None, None] + v[:, None, None]*f + u[:, None, None]*t
    dem, dsm = sample_top(root, xx, zz)
    obs = np.quantile(dsm, [.12, .26, .46, .68], axis=(1, 2)).T
    for (p, _), q, h in zip(points, obs, np.median(dem, axis=(1, 2))):
        p['obs'] = q.tolist()
        p['ground'] = float(h)


# Physical junctions shared with station stairs or freeway tapers, plus
# exposed elevated landings clearly resolved by the DSM. Keys are local
# east/south metres; the wearing surface is 52 mm above these controls.
controls = {
    (3163.45, 2860.90): 86.248, (3151.35, 2870.55): 86.148,  # Remuera
    (3139.05, 2879.85): 86.113, (3136, 2882.2): 86.066,  # Remuera undercroft
    (3138.95, 2889.20): 85.455, (3140.85, 2891.35): 85.438,
    (3143.95, 2897.55): 85.463,
    (4109.50, 3696.10): 63.038,  # Greenlane
    # Grafton station portals, west bridge and Mt Albert ramp.
    (1821.55, 1016.75): 70.981, (1823.55, 1009.55): 71.456,
    (1825.80, 1001.40): 71.923, (1695.70, 1049.80): 71.983,
    (1725, 1040.25): 72.268,
    (-3162.30, 2960.55): 50.940,
    (2613.65, 2029.40): 69.91,  # Saint Marks Road
    (3186, 2860.95): 86.06, (3192.4, 2841.95): 86.16,  # Market Road
    # Porters Avenue pedestrian crossing and the head of either stair
    (537.45, 1336.65): 76.055, (511.10, 1297.35): 76.064,
    (513.60, 1293.65): 76.069, (535.05, 1340.15): 76.073,
    (536.00, 1342.10): 76.073,
    # Kaka Street and Bridge Street now have made-up approach banks.
    (7222.80, 10423.60): 15.415, (7222.30, 10431.00): 15.528,
    (7232, 10415.30): 16.081, (7303.90, 10422.50): 16.872,
    (7302.65, 10407.80): 16.853,
    (9119.40, 14750.85): 25.916, (9073.65, 14770.75): 24.32,
    (9122.95, 14759.80): 26.054, (9086.50, 14775.60): 24.989,
    # Point Resolution has a lookout and a transverse flight of steps.
    (3817.80, -804.15): 9.345, (3819.15, -803): 9.349,
    (3836, -822.55): 9.036, (3834.80, -821.20): 9.095,
    (3833.35, -822.50): 9.112, (3823.85, -830.55): 2.943,
    # Carrington's outside path is alongside its raised cycleway.
    (-3178.15, 2925.80): 50.117, (-3202.25, 2904.30): 48.225,
    (-3126.30, 2970.65): 49.538,
}


def solve(rows):
    nodes = {}
    objective = []
    constraints = []
    joints = defaultdict(list)

    def smooth(a, b, c, d, e, w):
        objective.append(([(a, 1/d), (b, -1/d-1/e), (c, 1/e)], 0, w))

    degree = defaultdict(int)
    rise = defaultdict(float)
    for r in rows:
        points = r['points']
        gap = max([0] + [h-(1-t)*points[i]['y']-t*points[i+1]['y']
                         for i, t, h in r['limits']])
        for p in points:
            key = round(p['x'], 2), round(p['z'], 2)
            degree[key] += 1
            rise[key] = max(rise[key], gap, controls.get(key, p['y'])-p['y'])

    for r in rows:
        points = r['points']
        road, steps = r['k'] <= 9, r['k'] == 14
        k = []
        gap = max(rise[round(p['x'], 2), round(p['z'], 2)] for p in points)
        for j, p in enumerate(points):
            pos = round(p['x'], 2), round(p['z'], 2)
            i = nodes.setdefault(pos, len(nodes))
            k.append(i)
            y = p['y']
            pole = [(i, 1)]
            if pos in controls or p['fixed']:
                h = controls.get(pos, y)
                constraints.append((pole, h, h))
            elif p['seat'] and degree[pos] == 1:
                objective.append((pole, y, 32))
            # Don't move a plausible seat just because a railway cutting
            # is dark or a different motorway crosses directly above it.
            prior = (.031 if r['fit'] else .095) / (1 + gap**2)
            objective.append((pole, y, .0001 if steps else prior))
            if steps:
                continue
            q = p['obs']
            h = q[1] - .052
            low = max(.12, q[2]-q[0])
            nearby = [s['obs'][1]-.052-s['y'] for s in points[max(0, j-2):j+3]]
            good = min(8.26, 1.85+gap*1.55)
            if -.23 < h-y < min(good, np.median(nearby)+.58):
                strength = min(1, .54/low) * (1 if r['fit'] else .71)
                objective.append((pole, h, strength))
        r['nodes'] = k
        for i, t, h in r['limits']:
            constraints.append(([(k[i], 1-t), (k[i+1], t)], h, np.inf))
        d = np.diff([p['u'] for p in points])
        for j, length in enumerate(d):
            pair = [(k[j], -1/length), (k[j+1], 1/length)]
            grade = .71 if steps else .117 if road else .192
            constraints.append((pair, -grade, grade))
            objective.append((pair, 0, .085 if steps else 7.6))
            if j:
                smooth(*k[j-1:j+2], d[j-1], length, 590 if steps else 205 if road else 86)
        if not steps:
            for a, b, dist in [(0, 1, d[0]), (-1, -2, d[-1])]:
                x = (points[b]['x']-points[a]['x'])/dist
                z = (points[b]['z']-points[a]['z'])/dist
                joints[k[a]].append((k[b], dist, x, z, road))

    for i, ends in joints.items():
        for j, (a, d, x, z, road) in enumerate(ends):
            for b, e, tx, tz, other in ends[:j]:
                if x*tx+z*tz < -.91 and road == other:
                    smooth(a, i, b, d, e, 190 if road else 71)

    def matrix(data):
        rows, cols, values = zip(*[(i, j, v) for i, (terms, *_) in enumerate(data) for j, v in terms])
        return coo_matrix((values, (rows, cols)), shape=(len(data), len(nodes))).tocsc()

    a = matrix(objective)
    y, weight = np.array([r[1:] for r in objective]).T
    b = matrix(constraints)
    lower, upper = np.array([r[1:] for r in constraints]).T
    aw = a.multiply(weight[:, None])
    model = osqp.OSQP()
    model.setup(P=(a.T @ aw).tocsc(), q=-(aw.T @ y), A=b, l=lower, u=upper,
                eps_abs=1e-7, eps_rel=1e-8, max_iter=30000, polishing=True, verbose=False)
    solution = model.solve()
    if solution.info.status != 'solved':
        raise ValueError(solution.info.status)
    return {r['id']: np.rint(1000 * solution.x[r['nodes']]).astype(int).tolist() for r in rows}


if __name__ == '__main__':
    data = json.load(sys.stdin)
    measure(data, Path(sys.argv[1]))
    json.dump(solve(data), sys.stdout)
