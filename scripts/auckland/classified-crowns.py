"""Small isolated crowns from Auckland 2024 classified LAS/LAZ surveys.

python scripts/auckland/classified-crowns.py LAZ_DIRECTORY WORK.json
python scripts/auckland/classified-crowns.py LAZ_DIRECTORY scan.json \
    --scan BA31_2735 --bounds -7660 -7320 -7550 -7220

Scan bounds are west, north, east, south in viewer metres. The scan is
diagnostic. Only the independently reviewed 1 m cells can be published.
See classified-crowns.md for source credits, review criteria and checks.
"""
import argparse
import json
from pathlib import Path
import laspy
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def returns(tile, lo, hi, cells):
    # Use first returns for independent pulses. Ground may be the last
    # echo under a tree. Keep edge neighbours until fitting is complete.
    # Reviewed sites can span an entire sheet. Read it once, retaining
    # the same eight-metre neighbourhood around each checked cell.
    if cells:
        active = np.zeros(hi-lo+16, dtype=bool)
        for i, j in np.array(cells)-lo:
            active[i:i+17, j:j+17] = True
    parts = []
    with laspy.open(tile) as source:
        for records in source.chunk_iterator(200000):
            x = np.asarray(records.x) - 1756000
            z = 5919600 - np.asarray(records.y)
            c = np.asarray(records.classification)
            ground = c == 2
            first = (records.return_number == 1) & ((c == 1) | ((c >= 3) & (c <= 6)))
            keep = (ground | first) & (records.withheld == 0)
            keep &= (x >= lo[0]-8) & (x < hi[0]+8) & (z >= lo[1]-8) & (z < hi[1]+8)
            if cells and keep.any():
                i = np.floor(x[keep]).astype(int)-lo[0]+8
                j = np.floor(z[keep]).astype(int)-lo[1]+8
                keep[keep] = active[i, j]
            if keep.any():
                parts.append(np.column_stack([x[keep], z[keep], np.asarray(records.z)[keep],
                                              c[keep], np.asarray(records.number_of_returns)[keep]]))
    if not parts:
        raise ValueError(f'No returns in {tile} matching the requested bounds')
    cloud = np.concatenate(parts)
    return cloud[cloud[:, 3] == 2], cloud[cloud[:, 3] != 2]


def groups(positions):
    # Approximately two pulse spacings in a standard single strip.
    pairs = cKDTree(positions).query_pairs(.675, output_type='ndarray')
    graph = coo_matrix((np.ones(len(pairs), dtype=np.uint8), pairs.T), (len(positions), len(positions)))
    _, labels = connected_components(graph, directed=False)
    for group in np.split(np.argsort(labels), np.cumsum(np.bincount(labels))[:-1]):
        if len(group) >= 12:
            yield positions[group]


def measure(tile, lo, hi, cells=None):
    ground, pulses = returns(tile, lo, hi, cells)
    if len(ground) < 8 or len(pulses) < 12:
        return
    distance, index = cKDTree(ground[:, :2]).query(pulses[:, :2], 8)
    soil = np.median(ground[index, 2], axis=1)
    keep = (distance[:, -1] < 3) & (pulses[:, 2] > soil+1.7)
    points = pulses[keep]
    soil = soil[keep]
    if len(points) < 12:
        return
    tree = cKDTree(points[:, :2])
    # In street shadows a tree can be entirely unclassified. Such a
    # pulse must have a second echo to contribute to the footprint.
    candidate = (points[:, 3] != 6) & ((points[:, 3] >= 3) | (points[:, 4] > 1))
    for xy in groups(points[candidate, :2]):
        left, right = np.percentile(xy, [3, 97], axis=0)
        centre = (left+right)*.5
        if not (np.all(centre >= lo) and np.all(centre < hi)):
            continue
        radius = (right-left)*.5+.1
        if min(radius) < .56 or max(radius) > 2.5:
            continue
        minor, major = np.linalg.eigvalsh(np.cov(xy.T))
        if minor < .25*major:
            continue
        # Reintroduce single first returns *inside* the supported cap to
        # include its peak, then test roof contamination and penetration.
        ix = np.asarray(tree.query_ball_point(centre, 1.05*max(radius)))
        ix = ix[np.sum(((points[ix, :2]-centre)/radius)**2, axis=1) <= 1.05**2]
        p = points[ix]
        multi = np.count_nonzero(p[:, 4] > 1)
        if len(p) < 12 or multi < max(10, .35*len(p)) or np.any(p[:, 3] == 6):
            continue
        top = np.percentile(p[:, 2], 99)
        base = np.median(soil[ix])
        if not 2.4 < top-base < 6.2 or top-np.percentile(p[:, 2], 5) < .45:
            continue
        # Estimate top independently on alternating half-metre cells.
        split = np.floor(2*p[:, :2]).sum(axis=1) % 2 == 0
        if min(split.sum(), (~split).sum()) < 3:
            continue
        delta = abs(np.percentile(p[split, 2], 98)-np.percentile(p[~split, 2], 98))
        if delta > .75:
            continue
        yield [*np.round(centre, 2), round(top, 2), *np.round(radius, 2), round(base, 2),
               len(p), int(multi), int((p[:, 3] >= 3).sum()), round(delta, 2)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--scan')
    parser.add_argument('--bounds', type=float, nargs=4)
    args = parser.parse_args()
    approved = json.loads(Path(__file__).with_suffix('.json').read_text())
    if args.scan:
        if not args.bounds:
            parser.error('--scan requires --bounds')
        lo, hi = np.array(args.bounds).reshape(2, 2)
        approved = {args.scan: None}
    rows = []
    for tile, cells in approved.items():
        if cells:
            lo, hi = np.min(cells, axis=0), np.max(cells, axis=0)+1
        if cells and np.any(hi-lo > [480, 720]):
            parser.error(f'Review exceeds the source sheet {tile}')
        if not cells and (np.any(hi <= lo) or np.any(hi-lo > 140)):
            parser.error('Use a survey window up to 140 m on each side')
        found = {}
        for row in measure(args.directory/(tile+'.laz'), lo, hi, cells):
            key = tuple(np.floor(row[:2]).astype(int))
            if key in found:
                raise ValueError(f'Ambiguous cell {key} in {tile}')
            found[key] = row
        for cell in cells or sorted(found):
            if tuple(cell) not in found:
                raise ValueError(f'Unsupported crown in {tile} at {cell}')
            rows.append(found[tuple(cell)])
    args.output.write_text(json.dumps(rows, indent=1)+'\n')


if __name__ == '__main__':
    main()
