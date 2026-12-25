"""Measure actual roof projection and laser coverage against LINZ wall and roof plans."""
import argparse
import gzip
from importlib import import_module
import json
from pathlib import Path
import re
import sys

import laspy
import numpy as np
import shapely as sh
from shapely.affinity import affine_transform


def outlines(snapshot, ids):
    source = import_module('outline-match').source
    selected = {}
    # Most pages contain none of the affected IDs. Use a byte prefilter
    # before decoding, then use the normal outline-audit ring projection.
    ids = {int(i) for i in ids}
    names = b'|'.join(str(i).encode() for i in ids)
    pattern = re.compile(rb'"building_id"\s*:\s*(?:' + names + rb')\b')
    for path in sorted(snapshot.glob('*.json.gz')):
        with gzip.open(path) as f:
            page = f.read()
        if not pattern.search(page):
            continue
        for item in json.loads(page):
            key = item['attributes']['building_id']
            if key in ids:
                assert key not in selected
                selected[key] = source(item['geometry']['rings'])
    assert selected.keys() == ids
    return selected


def clouds(files, plans):
    # Clip once per supplied LAZ. Keep just classified ground and the
    # first classified building returns. Roof fit checks use a separate
    # interior subset. Here all observed edges and overhangs count.
    result = {key: [] for key in plans}
    for path in files:
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as tile:
            for chunk in tile.chunk_iterator(240000):
                category = np.asarray(chunk.classification)
                keep = (category == 2) | ((category == 6) & (np.asarray(chunk.return_number) == 1))
                x = np.asarray(chunk.x)[keep] - 1756000
                z = 5919600 - np.asarray(chunk.y)[keep]
                if not len(x):
                    continue
                bounds = (x.min(), z.min(), x.max(), z.max())
                for key, (l, a, r, b) in plans.items():
                    if bounds[0] > r or bounds[1] > b or bounds[2] < l or bounds[3] < a:
                        continue
                    valid = (x >= l) & (x <= r) & (z >= a) & (z <= b)
                    if valid.any():
                        result[key].append(np.column_stack([x[valid], z[valid], category[keep][valid]]))
    for key, parts in result.items():
        if not parts:
            raise ValueError(f'Missing laser tile for {key}')
        yield key, np.vstack(parts).T


def check(row, outline):
    x, z, c, s = row['base']
    # Count overlapping sheets once, including open porches and awnings.
    sheets = [affine_transform(sh.box(l, a, r, b), [c, s, s, -c, x, z])
              for l, r, a, b in row['boxes']]
    expected = sh.union_all(sheets)
    walls = sh.Polygon(row['walls'])
    projections = [sh.union_all(sh.polygons(tri)) for tri in row['walks']]
    assert len(projections) == 3 and walls.is_valid
    for shape in projections:
        assert shape.symmetric_difference(expected).area < .002
    active = projections[0]
    # A packed owner cell may contain other roofs, so test only for
    # gaps. The maximum diagonal shift from rounding both axes to
    # 1/32 m is just over 22 mm.
    owner = sh.union_all(sh.polygons(row['packed']))
    assert (expected - owner.buffer(.023)).area < .002
    extra = []
    start = walls
    for sheet in sheets:
        extra.append(round(((sheet-start) & outline).area, 3))
        start = start | sheet
    common = outline & active
    print(row['id'], 'wall, LINZ, roof, common m²',
          np.round([walls.area, outline.area, active.area, common.area], 3).tolist(),
          'roof IoU', round(common.area / (outline | active).area, 4))
    print('  outside wall inside LINZ, by sheet', extra,
          'outside roof', round((outline-active).area, 3),
          'packed shortfall', round((active-owner).area, 3))
    return active


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('snapshot', type=Path)
    parser.add_argument('las', type=Path, nargs='+')
    args = parser.parse_args()
    rows = {v['id']: v for v in map(json.loads, sys.stdin)}
    assert rows
    source = outlines(args.snapshot, rows)
    roofs = {key: check(v, source[key]) for key, v in rows.items()}
    plans = {key: (source[key] | roofs[key]).bounds for key in rows}
    for key, (x, z, category) in clouds(args.las, plans):
        original = sh.contains_xy(source[key], x, z)
        current = sh.contains_xy(roofs[key], x, z)
        building, ground = category == 6, category == 2
        print(key, 'building returns retained / in LINZ',
              (building & original & current).sum(), '/', (building & original).sum(),
              'newly covered', (building & ~original & current).sum(),
              'ground inside LINZ outside roof', (ground & original & ~current).sum())
        assert (building & current).sum() > 100


if __name__ == '__main__':
    main()
