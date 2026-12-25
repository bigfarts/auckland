"""Fit parallel gable sections from NZ24_Auckland CL2_BA31_2024_1000_3946.

Run with a LAZ path and a destination for the optional point-by-point
browser mesh test. See ridge-sections.md for registration and limitations.
"""
import argparse
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares


def crop(source):
    chunks = []
    with laspy.open(source) as las:
        for block in las.chunk_iterator(500000):
            x = np.asarray(block.x) - 1756000
            z = 5919600 - np.asarray(block.y)
            mask = (x >= -2015) & (x <= -1910) & (z >= 1140) & (z <= 1225)
            if mask.any():
                chunks.append(np.column_stack([
                    np.asarray(q)[mask] for q in (
                        x, z, block.z, block.classification, block.number_of_returns,
                        block.gps_time, block.point_source_id, block.return_number
                    )
                ]))
    return np.vstack(chunks)


def basis(timber):
    # Original LINZ outline on the same 100 mm grid as the viewer.
    pair = [[4471, 11815], [4538, 11783]] if timber else [[4296, 11884], [4380, 11836]]
    p, q = np.asarray(pair) * .1 + [-2400, 0]
    a, b = (q - p) / np.linalg.norm(q - p)
    return p, np.array([[a, b], [b, -a]])


def rotation(data, timber):
    origin, axis = basis(timber)
    u, v = ((data[:, :2] - origin) @ axis).T
    y, cls = data[:, 2:4].T
    mask = ((u >= -2) & (u < 12) & (v >= -2) & (v < 20)
            & (cls == 6) & (y > 15.43) & (y < 36))
    if timber:
        u, v = 7.42 - u, 9.1 - v
        origin = origin + axis @ [7.42, 9.1]
        axis = -axis
    # Keep the spatial split in the original frame, including during
    # the second, nonlinear fit in the measured frame.
    check = (np.floor(2*u) + 2*np.floor(2*v)) % 5 == 0
    u, v, y = u[mask], v[mask], y[mask]
    width = 7.42 if timber else 9.67
    use = ~check[mask]
    ranges = ([(0, 1.36), (1.78, 3.35), (3.67, 4.84), (5.42, 6.9), (7.18, 9.3)]
              if timber else [(0, 1.17), (1.7, 5.26), (5.55, 8.75), (9.23, 11.14),
                              (11.5, 14.09), (14.4, 16.4), (16.82, 18)])
    planes = []
    for low, high in ranges:
        m = use & (u > 0) & (u < width) & (v >= low) & (v < high)
        planes.append(least_squares(lambda q: q[0] + q[1]*v[m] + q[2]*u[m] - y[m],
                                    [18, 0, 0], loss='soft_l1', f_scale=.046).x)
    angle = np.arctan(np.median([-q[2]/q[1] for q in planes[1:5]]))
    c, s = np.cos(angle), np.sin(angle)
    turn = np.array([[c, -s], [s, c]])
    u, v = (np.column_stack([u, v]) @ turn).T
    axis = axis @ turn
    print('Origin and direction', origin, axis[:, 0])
    slopes = []
    for (a, b), seed in zip(ranges, planes):
        m = use & (u > 0) & (u < width) & (v >= a) & (v < b)
        line = least_squares(lambda q: q[0] + q[1]*v[m] - y[m], seed[:2],
                             loss='cauchy', f_scale=.04).x
        print('Plane', a, b, int(m.sum()), line.round(5))
        slopes.append(line)
    for j, k in zip(slopes, slopes[1:]):
        t = (k[0]-j[0])/(j[1]-k[1])
        print('Intersection', round(t, 3), round(j[0]+t*j[1], 3))
    u, v = ((data[:, :2] - origin) @ axis.round(8)).T
    return u, v, check


def pulses(data, mask):
    # A later return from the same pulse several metres lower is evidence
    # against a continuous hard surface at the upper elevation.
    pairs = {}
    for i, r in enumerate(data):
        if r[4] > 1:
            pairs.setdefault(tuple(r[5:7]), []).append(i)
    counts = dict(multiple=0, lower=0, near_roof=0, building=0)
    for r in data[mask]:
        if r[4] < 2:
            continue
        counts['multiple'] += 1
        matches = data[pairs[tuple(r[5:7])]]
        lower = matches[(matches[:, 7] > r[7]) & (matches[:, 2] < r[2]-2)]
        counts['lower'] += int(len(lower) > 0)
        counts['near_roof'] += int(((lower[:, 2] > 16.24) & (lower[:, 2] < 17.15)).any())
        counts['building'] += int((lower[:, 3] == 6).any())
    print('Elevated returns', int(mask.sum()), counts)


def witness(data, uid):
    timber = uid == 3965681
    u, v, check = rotation(data, timber)
    y, cls = data[:, 2:4].T
    if timber:
        interior = (u > 1.36) & (u < 7.92) & (v > .27) & (v < 8.92)
        corner = interior & (u > 5.4) & (v < 2.3) & (y > 19.4)
        pulses(data, corner)
        pulses(data, corner & (cls == 6))
    else:
        interior = (((u > -.38) & (u < 7.8) & (v > .63) & (v < 16.54))
                    | ((v > 16.49) & (v < 18) & (u > 2.72) & (u < 4.87)))
    keep = interior & (cls == 6) & (y > 15.5)
    print(uid, keep.sum(), 'points, including', (keep & check).sum(), 'checks')
    return np.round(np.column_stack([data[:, :3], check])[keep], 3).tolist()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    points = crop(args.source)
    args.output.write_text(json.dumps({uid: witness(points, uid) for uid in [3965685, 3965681]}))
