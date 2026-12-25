"""Audit a low parking deck from Auckland 2024 LiDAR, no network.

Read the public BA32_3604 point survey and write validation coordinates
to a scratch directory for deck and street tree mesh tests. The original
selection and elevations were inspected on this capture. Alternating point
groups below check fit stability within it, not independent accuracy.
"""

from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
import shapely as sh


def read(path):
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
        for points in file.chunk_iterator(200000):
            x = np.asarray(points.x) - 1756000
            z = 5919600 - np.asarray(points.y)
            h = np.asarray(points.z)
            k = np.asarray(points.classification)
            strength = np.asarray(points.intensity)
            ok = ((x > 1602) & (x < 1696) & (z > -1137) & (z < -1094)
                  & (h > 2.5) & (h < 24) & (k != 7) & (k != 18))
            if ok.any():
                rows.append(np.column_stack([x[ok], z[ok], h[ok], k[ok], strength[ok]]))
    return np.vstack(rows).T


def trees(x, z, y, code):
    # The covered deck and the street canopy overlap vegetation in plan.
    # Clip their returns in height as well as in the local footway frame.
    stems = [(1609.8, -1128.7), (1629, -1123.1), (1641.1, -1119),
             (1651.2, -1115.6), (1668.9, -1114.8), (1685.7, -1116.3)]
    result = []
    for i, (a, b) in enumerate(stems):
        angle = .299 if i < 4 else -.116
        c, s = np.cos(angle), np.sin(angle)
        u = (x - a) * c + (z - b) * s
        v = (z - b) * c - (x - a) * s
        ok = ((abs(u) < 4.6) & (v > -4.7) & (v < 1.9) & (y > 4.2) & (y < 15.75)
              & (code != 6) & (abs(y - 7.56) > .26))
        if i == 1:
            # Small unclassified crown beside the awning.
            ok &= (abs(u) < 1.7) & (v > -2.5) & (v < .7)
        else:
            ok &= (code == 4) | (code == 5)
        if i == 5:
            # Use the eastern lobe alone at the vehicle crossing.
            ok &= (u > 0) & (u < 3.3) & (v < -.2)
        spread = np.diff(np.percentile([u[ok], v[ok]], [2, 98], axis=1), axis=0)[0] * .5
        top = np.percentile(y[ok], 98)
        result.append([a, b, int(ok.sum()), round(float(top), 2),
                       *spread.round(2).tolist()])
    print('street canopy, OSM root X Z, count, top and two radii', result)
    return result


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    x, z, y, code, strength = read(args.input)
    first = ((np.rint(1000 * x) + 3 * np.rint(1000 * z)).astype(int) % 2 == 0)
    shell = np.array([[1626.48, -1119.17], [1661.57, -1108.62], [1692.27, -1112.2],
                      [1694.11, -1096.96], [1690.2, -1096.83], [1690.8, -1099.6],
                      [1650.2, -1108.7], [1647.68, -1097.4], [1622.1, -1103.8]])
    out = {'pavement': [], 'awning': [], 'slab': []}

    def emit(label, mask):
        out[label].extend(np.column_stack([x[mask], z[mask], y[mask]]).round(3).tolist())

    # Use flat floor returns well clear of all walls, not reflections or
    # the balustrade around them. The raised beam is open on its underside.
    inner = sh.Polygon(shell).buffer(-1.22)
    emit('slab', sh.contains_xy(inner, x, z) & (abs(y - 18.65) < .22))
    for name, a, b, depth in zip(['west', 'east'], shell, shell[1:], [3.03, 2.9]):
        length = np.linalg.norm(b - a)
        c, s = (b - a) / length
        u = (x - a[0]) * c + (z - a[1]) * s
        v = (x - a[0]) * s - (z - a[1]) * c
        along = (u > 0) & (u < length)
        # Multiple levels have the same façade station. Do not treat the
        # high-vegetation classification of the narrow rails as a treetop.
        section = along & (abs(v) < 1) & (y > 8) & (y < 18)
        residual = []
        for train in [first, ~first]:
            fit = np.polyfit(u[section & train], v[section & train], 1)
            check = section & ~train
            residual.extend(abs(v[check] - np.polyval(fit, u[check])))
        print(name, 'façade', len(residual), 'split median / p90 residual',
              np.percentile(residual, [50, 90]).round(3))
        for h in [10.14, 13.14, 22.10]:
            group = along & (abs(v) < .9) & (abs(y - h) < .28)
            print('  edge', h, int(group.sum()), 'split medians',
                  [round(float(np.median(y[group & split])), 3) for split in [first, ~first]])
        emit('pavement', along & (v > 0) & (v < 3.5) & (code == 2) & (abs(y - 3.4) < .35))
        emit('awning', (u > .33) & (u < length - .33) & (v > .25) & (v < depth - .21)
             & (abs(y - 7.56) < .25))

        # Compare ground-only returns either side of the mapped walk.
        # Relative intensity alone cannot identify an exact material.
        station = (u > 0) & (u < 25) if name == 'west' else (u > 24) & (u < 31)
        for lo, hi in [(2, 4), (4.3, 5.8), (5.95, 6.96), (7.5, 10)]:
            band = station & (v >= lo) & (v < hi) & (y > 2.8) & (y < 4)
            ground = band & (code == 2)
            veg = band & ((code == 3) | (code == 4))
            points = np.column_stack([np.ones(ground.sum()), u[ground], v[ground]])
            fit = np.linalg.lstsq(points, y[ground], rcond=None)[0]
            spread = np.percentile(abs(y[ground] - points @ fit), 75)
            print(name, lo, hi, 'm from wall, ground / low vegetation, median intensity, p75',
                  int(ground.sum()), int(veg.sum()), np.median(strength[ground]), round(spread, 3))

    out['trees'] = trees(x, z, y, code)
    args.output.write_text(json.dumps(out, separators=(',', ':')))
    print({k: len(v) for k, v in out.items()})


if __name__ == '__main__':
    main()
