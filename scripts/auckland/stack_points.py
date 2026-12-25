"""Optional dense-return check on the same 2024 Auckland survey flights.

Supply the stack scan, an output filename and one or more classified
1:1,000 LAZ tiles. Uses non-ground, non-noise returns over the masonry cap,
including returns not classified as roof.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import laspy
import numpy as np
from scipy.spatial import cKDTree


def plans(rows):
    for key, entries in map(json.loads, rows.open()):
        origin = np.array(key.split('_'), int)*1200
        for ident, height, x, z, c, s, h, edge, *_ in entries:
            if edge >= 2.07:
                yield (ident, 1756000+origin[0]+x, 5919600-origin[1]-z, c, s, h, height)


def windows(path, candidates):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        x, t, _ = src.header.mins
        r, b, _ = src.header.maxs
        fitted = candidates[(candidates[:, 1] > x+3) & (candidates[:, 1] < r-3)
                            & (candidates[:, 2] > t+3) & (candidates[:, 2] < b-3)]
        if not len(fitted):
            return
        tree = cKDTree(fitted[:, 1:3])
        table = []
        for part in src.chunk_iterator(180000):
            codes = np.asarray(part.classification)
            use = (codes != 2) & (codes != 7) & (codes != 18)
            xy = np.column_stack([np.asarray(part.x)[use], np.asarray(part.y)[use]])
            distance, owner = tree.query(xy, distance_upper_bound=2.07)
            select = np.isfinite(distance)
            if not select.any():
                continue
            table.append(np.column_stack([owner[select], xy[select],
                                         np.asarray(part.z)[use][select], codes[use][select],
                                         np.asarray(part.return_number)[use][select]]))
        if not table:
            return
    cloud = np.vstack(table)
    for i, row in enumerate(fitted):
        yield row, cloud[cloud[:, 0] == i, 1:]


def checks(path, candidates):
    for (ident, x, z, c, s, h, control), points in windows(path, candidates):
        px, pz, y, codes, _ = points.T
        a, b = px-x, z-pz
        d = np.hypot(a, b)
        inside = (abs(a*c+b*s) <= .48) & (abs(b*c-a*s) <= .375)
        ring = (d >= 1.06) & (codes == 6)
        if ring.sum() < 17 or inside.sum() < 3:
            continue
        xyz = np.column_stack([np.ones(len(y)), a, b])
        coef = np.linalg.lstsq(xyz[ring], y[ring], rcond=None)[0]
        diff = y - xyz @ coef
        kept = ring & (abs(diff) < .22)
        if kept.sum() < 12:
            continue
        coef = np.linalg.lstsq(xyz[kept], y[kept], rcond=None)[0]
        diff = y - xyz @ coef
        vals = diff[inside]
        yield [int(ident), int(control), int(inside.sum()), int(kept.sum()),
               round(float(vals.max()), 3), round(float(np.median(abs(vals))), 3),
               round(float(abs(y[inside]-h).mean()), 3),
               int((vals > .56).sum()), round(float(diff[d < .78].max()), 3)]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('tiles', type=Path, nargs='+')
    parser.add_argument('--audit', type=Path)
    args = parser.parse_args()
    candidates = np.array(list(plans(args.rows)))
    with args.output.open('w') as out:
        for tile in args.tiles:
            rows = list(checks(tile, candidates))
            print(tile.stem, len(rows), flush=True)
            out.write(json.dumps([tile.stem, rows]) + '\n')
    if args.audit:
        accepted = [row[0] for _, row, _ in json.loads(args.audit.read_text())]
        all_rows = [r for _, group in map(json.loads, args.output.open()) for r in group]
        data = np.array(all_rows)
        target = np.isin(data[:, 0], accepted)
        controls = data[:, 1] > 0
        for name, mask in [('accepted', target), ('measured', controls),
                           ('other', ~target & ~controls)]:
            q = data[mask]
            if not len(q):
                continue
            print(name, len(q), 'caps,', int(q[:, 2].sum()), 'hits,',
                  'p50/p95/max excess', np.percentile(q[:, 4], [50, 95, 100]),
                  'exceeding 56 cm on cap', np.sum(q[:, 4] > .56),
                  'in 78 cm radius', np.sum(q[:, 8] > .56))
