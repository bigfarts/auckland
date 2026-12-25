"""Two independent industrial roof falls, with spatially held-out cells."""
from argparse import ArgumentParser
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path

import numpy as np
import shapely as sh


spec = spec_from_file_location('halls', Path(__file__).with_name('high-bays.py'))
halls = module_from_spec(spec)
spec.loader.exec_module(halls)

# Zero-based upper contour, cross-ridge direction in the previous
# survey frame, approximate offset from centroid in metres. Start
# the two fits on opposite sides of the observed watershed.
profiles = {
    4136693: (3, 0, 6.2),
    4102561: (0, 0, 0),
    -1134679022: (0, 1, 0),
    4013926: (6, 1, -.1),
    4067514: (0, 0, None),
}


def fit(design, sample):
    # Independent least squares on each face. Exclude equipment and
    # edge outliers without using the final set of control blocks.
    inliers = np.ones(len(sample), bool)
    for threshold in [.48, .24, .16]:
        assert inliers.sum() > 200
        coef = np.linalg.lstsq(design[inliers], sample[inliers], rcond=None)[0]
        inliers = np.abs(design @ coef - sample) < threshold
    assert inliers.mean() > .89
    return np.linalg.lstsq(design[inliers], sample[inliers], rcond=None)[0]


def vertices(outline, params):
    out = []
    prev = outline[-1]
    for point in outline:
        a, b = params @ prev, params @ point
        out.append(point)
        if len(params) == 2:
            left, right = a[0]-a[1], b[0]-b[1]
            if left*right < 0:
                out.append(prev + left/(left-right)*(point-prev))
        prev = point
    return np.asarray(out)


def check(entry, roots):
    r, i, j = entry['r'], entry['i'], entry['j']
    index, direction, offset = profiles[r[0]]
    height, path = r[10][index]
    world = np.asarray(path).reshape(-1, 2)*.1+[i*1200, j*1200]
    origin = world.min(axis=0)
    shape = sh.Polygon(world)
    assert shape.is_valid
    x, z, y = halls.surface(shape, roots)
    cells = sh.contains_xy(shape.buffer(-1.25), x, z)
    assert np.isfinite(y[cells]).all()
    x, z, y = x[cells], z[cells], y[cells]
    design = np.column_stack((x-origin[0], z-origin[1], np.ones(len(y))))
    take = (np.floor(x/5) + 2*np.floor(z/3)) % 5 != 3
    angle = r[13][0]*np.pi/720 + direction*np.pi*.5
    normal = np.array([np.cos(angle), np.sin(angle)])
    if offset is None:
        masks = [take]
    else:
        cross = (np.column_stack((x, z))-shape.centroid.coords[0]) @ normal
        masks = [take & (cross < offset-.36), take & (cross > offset+.36)]
    planes = np.array([fit(design[m], y[m]) for m in masks])
    grade = np.linalg.norm(planes[:, :2], axis=1)
    assert np.all((grade > .043) & (grade < .098))
    if len(masks) == 2:
        assert planes[0, :2] @ planes[1, :2] < -.98*np.prod(grade)
    loop = np.column_stack((world-origin, np.ones(len(world))))
    lower = (loop @ planes.T).min()
    wall = np.floor((lower-.08)*10)/10
    planes[:, 2] -= wall
    fixed = np.rint(planes*10000).astype(int)
    params = fixed*.0001
    upper = np.min(vertices(loop, params) @ params.T, axis=1).max()
    top = np.rint(upper*1000).astype(int)
    data = [int(round(wall*10)), int(top), len(params), *fixed.ravel().tolist(),
            (1 << len(params))-1]
    prior = np.abs(y-(r[2]+height)*.1)
    residual = np.abs(y - (wall + (design @ params.T).min(axis=1)))
    controls = ~take
    p90 = np.quantile(residual[controls], .9)
    assert p90 < .115 and p90 < np.quantile(prior[controls], .9)*.15
    print(r[0], index, len(y), controls.sum(), np.round(grade, 4),
          np.round([np.median(prior[controls]), np.quantile(prior[controls], .9),
                    np.median(residual[controls]), p90], 3))
    print([i, j, index, *data])
    rays = np.column_stack((x[controls], z[controls], y[controls])).round(3).tolist()
    return [data, rays]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('dsm', nargs='+', type=Path)
    args = parser.parse_args()
    results = {}
    for item in json.loads(args.plans.read_text()):
        key = item['r'][0]
        if key in profiles:
            results[key] = check(item, args.dsm)
    assert results.keys() == profiles.keys()
    args.output.write_text(json.dumps(results, separators=(',', ':')))
