"""Compare paired bridge edges against the cached LINZ surface returns.

Stdin is a list of four-corner patches in local east, south, height metres.
Each output row has the low and median surface residual and median clearance.
"""
from collections import defaultdict
import json
from pathlib import Path
import sys

import numpy as np
from sample import catalog, layer


def sample_top(root, x, z):
    index = catalog(root)
    east = np.floor(x).astype(int).ravel()
    south = np.floor(z).astype(int).ravel()
    groups = defaultdict(list)
    for i, (u, v) in enumerate(zip(east, south)):
        for src, name, left, top, w, h in index.get((int(u//1200), int(v//1200)), ()):
            if src.startswith('part') and left <= u < left+w and top <= v < top+h:
                groups[src, name, left, top].append(i)

    raw = np.full(len(east), -999., 'f4')
    sky = raw.copy()
    for (src, name, left, top), indices in groups.items():
        data = layer(root/'heights'/(name+'-'+src[-1]+'.npz'))
        if data is None:
            continue
        _, dem, dsm, *_ = data
        ids = np.array(indices)
        u = east[ids]-left
        v = south[ids]-top
        # source.heights stores the survey relative to a bilinear 2 m
        # terrain grid. Use the same pixel centres and clamp at its rim.
        dx = (u*.5-.25).clip(0, dem.shape[1]-1)
        dy = (v*.5-.25).clip(0, dem.shape[0]-1)
        i = np.floor(dx).astype(int).clip(max=dem.shape[1]-2)
        j = np.floor(dy).astype(int).clip(max=dem.shape[0]-2)
        s, t = dx-i, dy-j
        a = dem[j, i]*(1-s) + dem[j, i+1]*s
        b = dem[j+1, i]*(1-s) + dem[j+1, i+1]*s
        ground = (a*(1-t) + b*t)*.02
        rise = dsm[v, u].astype('f4')**2/128.
        np.maximum.at(raw, ids, ground)
        np.maximum.at(sky, ids, ground + rise + np.where(rise > 0, .16, .05))
    return raw.reshape(x.shape), sky.reshape(x.shape)


def measure(root, corners):
    t = np.linspace(.08, .92, 5)[None, :, None]
    f = np.linspace(.11, .89, 5)[None, None, :]

    def interpolate(i):
        a, b, c, d = (corners[:, j, i, None, None] for j in range(4))
        return (a*(1-t) + c*t)*(1-f) + (b*(1-t) + d*t)*f

    ground, dsm = sample_top(root, interpolate(0), interpolate(1))
    height = interpolate(2)
    low, median = np.quantile(dsm-height, [.15, .5], axis=(1, 2))
    clearance = np.median(height-ground, axis=(1, 2))
    return np.column_stack([low, median, clearance])


if __name__ == '__main__':
    result = measure(Path(sys.argv[1]), np.array(json.load(sys.stdin)))
    json.dump(np.round(result, 3).tolist(), sys.stdout)
