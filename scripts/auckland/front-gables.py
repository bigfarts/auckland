"""Re-fit the two return roofs and check four mixed gables from local survey files.

See street-cladding.md for selection, licensing, axes and replay.
"""
import argparse
import json
from pathlib import Path
import runpy

import laspy
import numpy as np
from scipy.optimize import least_squares
from shapely import contains_xy
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parent

# Archive rings in decimetres from sheet 12_11. The fitted arms use the
# front edge as U and positive depth from the street. Each mask is the
# intersection of its planes. The roof takes the highest complete arm.
SHAPES = {
    4100183: dict(
        edge=11, base=41.1,
        ring=[3940, 1673, 3908, 1824, 3831, 1808, 3825, 1835, 3769, 1824, 3793, 1711,
              3802, 1713, 3811, 1666, 3859, 1675, 3860, 1667, 3885, 1672, 3888, 1662],
        start=9, end=3, bends=[[7.82, 4.04], [11.78, 4.00], [11.90, 11.29], [7.78, 11.37]],
        high=([0, 1, 2, 3, 1, 2, 3, 1], [15, 25, 225],
              [5.3, 9.16, 4.88, 12.68, 7.99, 3.73, 10.91, 10.93, .467, -.026],
              [5.2927, 9.0932, 4.8036, 12.6916, 8.1702, 3.5672, 10.9374, 10.9911, .4708, -.0285]),
        low=([2, 1, 3, 0, 3], [7, 27],
             [1.68, 8.98, 9.68, -1.01, 11.13, .465, -.026],
             [1.872, 8.9782, 9.6194, -1.092, 10.932, .4533, .0136])),
    4100198: dict(
        edge=3, base=41.6,
        ring=[4480, 1871, 4470, 1914, 4320, 1876, 4323, 1864, 4253, 1847, 4270, 1779, 4338, 1796,
              4342, 1781, 4403, 1796, 4406, 1783, 4462, 1797, 4454, 1830, 4474, 1835, 4466, 1867],
        start=10, end=7, bends=[],
        high=([0, 1, 0, 1, 2, 3, 0, 2, 2], [57, 35, 44, 232, 296],
              [5.29, 8., 2.16, 11.14, 4.45, 10.78, 6.1, 3.79, 2.14, .466, .019],
              [5.2947, 7.9913, 2.1222, 11.1964, 4.352, 10.7789, 6.167, 3.5921, 2.1063, .4666, .0104]),
        low=([2, 1, 3], [7],
             [1.46, 10.91, 7.34, .466, .019],
             [1.3827, 11.3762, 7.3353, .4618, .0074])),
}


def select(tile):
    groups = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for points in cloud.chunk_iterator(180000):
            x = np.asarray(points.x) - 1756000
            z = 5919600 - np.asarray(points.y)
            valid = ((np.abs(x-14820) < 55) & (np.abs(z-13380) < 26)
                     & (np.asarray(points.number_of_returns) == 1) & (np.asarray(points.classification) == 6))
            if valid.any():
                groups.append(np.column_stack([x[valid], z[valid], np.asarray(points.z)[valid]]))
    return np.rint(np.concatenate(groups)*1000)*.001


def fit(points, identity, spec):
    coords = np.array(spec['ring']).reshape(-1, 2)[::-1]*.1 + [14400, 13200]
    edge = spec['edge']
    origin = coords[edge]
    direction = coords[(edge+1) % len(coords)] - origin
    c, t = direction / np.linalg.norm(direction)
    axes = np.array([[c, t], [t, -c]])
    ring = (coords-origin) @ axes
    u, d = ((points[:, :2]-origin) @ axes).T
    h = points[:, 2]-spec['base']
    keep = contains_xy(Polygon(ring).buffer(-.12), u, d) & (h > 1.85)
    bends = np.array(spec['bends']).reshape(-1, 2)
    high = Polygon(np.vstack([ring[spec['start']:], ring[:spec['end']+1], bends]))
    upper = contains_xy(high, u, d)
    reserve = (np.floor(u)+3*np.floor(d)) % 5 == 4
    front = ((d < 3) & (u < 5.5) if identity == 4100183 else
             (d < 4.1) & (u > 0) & (u < 11.75))
    groups = [[], []]
    for key, mask in [('high', upper), ('low', ~upper)]:
        orientations, arms, seed, adopted = spec[key]
        selected = keep & mask & ~reserve
        v = np.vstack([u[selected], d[selected]])
        chosen = [(arm & (1 << np.arange(len(orientations)))) != 0 for arm in arms]

        def error(values):
            # Two perpendicular pitches per tier and a small common
            # rotation. The last terms keep weak rear hips near the seed.
            *intercepts, slope, skew = values
            slopes = slope*np.array([[1, skew], [-1, -skew], [-skew, 1], [skew, -1]])[orientations]
            heights = slopes @ v + np.array(intercepts)[:, None]
            surface = np.max([heights[k].min(axis=0) for k in chosen], axis=0)
            return np.r_[surface-h[selected], (values[:-2]-seed[:-2])*.35, (values[-2:]-seed[-2:])*2]

        result = least_squares(error, seed, loss='soft_l1', f_scale=.045).x
        print(identity, key, 'training', selected.sum(), 'reserved', (keep & mask & reserve).sum(), result.round(4))
        np.testing.assert_allclose(result, adopted, atol=.0005, rtol=0)
        for group, selection in zip(groups, [reserve, front]):
            region = keep & mask & selection
            group.extend(np.column_stack([points[region, :2], h[region]]).round(4).tolist())
    return groups


def photographs(photos):
    tools = runpy.run_path(str(ROOT / 'street-cladding.py'))
    source = json.loads((ROOT / 'street-cladding.json').read_text())['sequences']['3587601']
    for identity, edge, head in [(4100183, 11, 5.04), (4100186, 2, 4.86), (4100198, 3, 4.98), (4100198, 5, 4.98)]:
        wall = next(r for r in source['walls'] if r[0] == identity and r[5] == edge)
        left, right = [p[0] for p in wall[-1][:2]]
        centre = (left+right)*.5
        assert len(wall[12]) >= 2
        for frame in wall[12]:
            def swatch(a, b, low, high):
                plane = tools['plane'](wall, [a, b, head+low, head+high], 100)
                return tools['view'](source['frames'][str(frame)], plane, photos)

            # Verify the head contrast, the continued horizontal lap above
            # the head and the sky/roof edge distinctly above the plate.
            def grey(image):
                return np.median(image @ [.299, .587, .114], axis=1)

            glass = grey(swatch(left+.29, right-.25, -.09, .07))
            assert np.max(glass[:-5]-glass[5:]) > 56
            sky = grey(swatch(centre-.08, centre+.08, .95, 1.83))
            crest = sky[:-4]-sky[4:]
            assert 19 <= crest.argmax() <= 44 and crest.max() > 45
            pitch = tools['cycle'](swatch(left+.42, right-.42, .06, .90), 'w', 100)
            assert pitch and .134 <= pitch <= .153
            print(identity, edge, frame, 'rise above head', round(1.81-.01*crest.argmax(), 2),
                  'board pitch mm', round(pitch*1000))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tile', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--photos', type=Path, nargs='+')
    args = parser.parse_args()
    returns = select(args.tile)
    checks = {i: fit(returns, i, spec) for i, spec in SHAPES.items()}
    if args.output:
        args.output.write_text(json.dumps(checks))
    if args.photos:
        photographs(args.photos)
