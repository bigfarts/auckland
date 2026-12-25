"""Replay the Kowhai Pavilion and Quail roof checks from the 2024 survey."""
from argparse import ArgumentParser
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
import shapely as sh

from mahunga import controls, fit, survey


# OSM ways in projected scene metres. © OpenStreetMap contributors,
# ODbL 1.0. Measure against the independently mapped sampling area.
ways = {
    1105388757: [
        [690.8, -6346.05], [692.7, -6347.35], [694.0, -6348.75], [694.15, -6348.9],
        [695.35, -6350.75], [695.85, -6352.5], [695.95, -6353.25], [696.1, -6354.75],
        [696.15, -6355.75], [696.15, -6356.7], [695.8, -6358.3], [695.65, -6358.95],
        [694.55, -6361.0], [693.65, -6362.1], [692.9, -6362.9], [692.15, -6363.7],
        [690.55, -6364.45], [689.25, -6363.35], [688.05, -6362.15], [687.3, -6361.25],
        [686.55, -6360.15], [685.75, -6358.75], [685.15, -6356.4], [685.1, -6354.5],
        [685.55, -6352.45], [686.3, -6350.6], [687.55, -6348.7], [688.35, -6347.9],
        [688.85, -6347.35],
    ],
    614927766: [
        [687.2, -6371.9], [677.05, -6364.7], [676.55, -6365.35], [669.45, -6360.3],
        [668.55, -6361.5], [658.7, -6354.45], [657.15, -6356.6], [654.15, -6354.45],
        [653.2, -6355.75], [656.3, -6357.95], [654.8, -6360.05], [664.6, -6367.0],
        [665.25, -6366.1], [672.2, -6371.05], [672.65, -6370.45], [683.0, -6377.75],
    ],
}


def calibration():
    # Roof and canopy tips and perimeter posts on the Klein high view.
    # Fit in x, z, elevation order with the centre at [384, 256].
    from scipy.spatial.transform import Rotation
    points = np.array([
        [-9.04, 0, 28.28, 198, 97], [9.55, 0, 28.30, 631, 236],
        [-8.41, 4.82, 27.51, 104, 146], [-4.51, 8.67, 27.51, 62, 208],
        [4.54, 8.49, 27.51, 278, 306], [9.81, 3.21, 27.51, 577, 307],
        [5.18, -9.51, 27.51, 635, 143], [4.54, 8.49, 25.09, 284, 393],
        [9.81, 3.21, 25.08, 569, 395], [-4.51, 8.67, 25.07, 82, 276],
        [5.18, -9.51, 25.01, 625, 209]
    ])

    def image(p, world):
        a = Rotation.from_rotvec(p[:3]).apply(world)+p[3:6]
        return a[:, :2]/a[:, 2:]*p[6]+[384, 256]

    def errors(p):
        return (image(p, points[:, :3])-points[:, 3:]).ravel()

    start = [-.44, -1.32, -2.1, 1.5, -21.8, -41.6, 864]
    pose = least_squares(errors, start, f_scale=5, loss='soft_l1').x
    residual = np.linalg.norm(errors(pose).reshape(-1, 2), axis=1)
    print('camera median/max px', np.median(residual).round(2), residual.max().round(2))
    visible = np.array([[t, 4.202, 25.292] for t in [-3.33, -2.22, -1.11, 0]])
    projected = image(pose, visible)
    observed = np.array([[209, 252], [229, 263], [253, 271], [282, 284]])
    print('independent visible jambs px', np.linalg.norm(projected-observed, axis=1).round(1))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA32_1000_2802 LAZ or single-return cache')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pts = survey(args.las)
    x, z, _ = pts.T
    laser = pts[(x > 627000) & (x < 749000) & (z > -6430000) & (z < -6290000)]*.001
    samples = [controls(laser, sh.Polygon(p)) for p in ways.values()]
    args.output.write_text(json.dumps(samples)+'\n')

    def rotate(a):
        c, s = math.cos(a), math.sin(a)
        return np.array([[c, -s], [s, c]])

    central = (laser[:, :2]-[700.6, -6384.75])@rotate(math.radians(-35.71))
    x, z = ((central-[-25.28, 18.16])@rotate(math.atan2(-15.08, 10.54))).T
    y = laser[:, 2]
    mask = (x > -10.1) & (x < 10.5) & (abs(z) < 6.6) & (y > 28.02) & (y < 29.09)
    m = np.c_[np.ones(len(x)), x, z, x*x, z*z, x*z][mask]
    plane = np.linalg.lstsq(m, y[mask], rcond=None)[0]
    p = least_squares(lambda beta: m@beta-y[mask], plane, loss='cauchy', f_scale=.044).x
    print('double curvature', mask.sum(), p.round(5))
    print('median/P95', np.quantile(abs(m@p-y[mask]), [.5, .95]).round(3))
    for name, l, r, ridge, peak in [
        ('western', -51.15, -40.5, -3.66, 32.76), ('central', -39.21, -31.53, -2.46, 32.75),
        ('eastern', -30.08, -18.62, -1.28, 30.13)
    ]:
        for i, side in enumerate([-1, 1]):
            a, b = sorted([ridge+.22*side, ridge+3*side])
            fit(laser, central, name+' '+str(i), sh.box(l, a, r, b), (peak-2.5, peak+.3))
    calibration()


if __name__ == '__main__':
    main()
