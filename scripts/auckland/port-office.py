"""Replay 2024 Auckland structural fits for 3920709. Export actual mesh witnesses."""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares


def measure(file):
    c, s = np.cos(np.pi/9-np.arctan(.017)), np.sin(np.pi/9-np.arctan(.017))
    rows = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as laser:
        for points in laser.chunk_iterator(200000):
            dx = np.asarray(points.x)-1758311.114
            dz = 5920855.021-np.asarray(points.y)
            u, v = c*dx+s*dz, c*dz-s*dx
            mask = (u > 100) & (u < 158) & (v > -65) & (v < -38)
            if mask.any():
                rows.append(np.c_[u[mask], v[mask], np.asarray(points.z)[mask],
                                  np.asarray(points.classification)[mask]])
    u, v, y, code = np.vstack(rows).T
    x, z = 2311.114+c*u-s*v, -1255.021+c*v+s*u
    hold = (np.floor(1.5*u)*7+np.floor(1.5*v)*3) % 5 == 0
    roof = np.zeros(len(y), bool)

    def region(l, r, a, b, low, high):
        return (u > l) & (u < r) & (v > a) & (v < b) & (y > low) & (y < high)

    def test(name, rectangle, plane, target, start, classes=(6,)):
        valid = np.isin(code, classes) & region(*rectangle)
        train, held = valid & ~hold, valid & hold
        fit = least_squares(lambda p: plane(train, p)-y[train], start,
                            loss='cauchy', f_scale=.038)
        assert fit.success and valid.sum() >= 20 and train.sum() >= 14 and held.sum() >= 4
        difference = abs(plane(held, target)-plane(held, fit.x))
        residual = abs(plane(held, fit.x)-y[held])
        error = np.quantile(residual, [.5, .90])
        print(name, train.sum(), held.sum(), fit.x.round(6), error, max(difference))
        assert error[0] < .076 and error[1] < .16 and max(difference) < .086
        roof[held] = True

    def pitched(m, p):
        d = u[m]-128
        return p[0]+d*p[4]-p[1]*abs(v[m]-p[2]-d*p[3])

    test('West hall', (106.84, 140.61, -62.83, -40.47, 8, 15), pitched,
         [13.25849, .26556, -51.63906, .00421, -.0000338], [13, .25, -51.62, 0, 0])
    test('Raised centre', (141.7, 155.26, -56.69, -46.62, 9.7, 15), pitched,
         [12.66653, .28521, -51.63082, .00244, -.000613], [12.7, .3, -51.6, 0, 0])
    test('Shoulders', (141.7, 155.26, -62.7, -40.58, 6.7, 9.73), pitched,
         [10.82961, .26823, -51.77397, .009383, -.00187], [10.83, .267, -51.63, 0, 0])

    def flat(m, p):
        return p[0]+p[1]*(u[m]-104)+p[2]*(v[m]+58)

    # At the steep edge both levels return at the same plan positions.
    # Avoid that 0.8 m transition. Verify the lower and upper surfaces
    # separately there, without treating every point as a roof hit.
    test('Steep', (102.054, 103.76, -61.26, -54.26, 6.24, 9.32), flat,
         [8.8065, 1.2207, .0049], [8.79, 1, 0])
    test('Return', (104.74, 106.17, -61.42, -54.23, 5.9, 7.1), flat,
         [6.9402, -.3627, -.0027], [7, -.4, 0])
    edge = (code == 6) & region(103.87, 104.39, -61.24, -54.2, 6.4, 9.45)
    assert (edge & (y > 8.4)).sum() >= 12 and (edge & (y < 7.2)).sum() >= 8
    test('Hip', (102.01, 104.47, -63.07, -61.68, 5.9, 7.1), flat,
         [7.977, -.0024, .3547], [8.0, 0, .35])
    # The adjoining monopitch is predominantly unclassified. Require
    # a stable plane across its full depth and the matching aerial roof.
    test('Low wing', (102.68, 106.17, -53.7, -47.91, 4.99, 5.83), flat,
         [4.5935, -.0008, .1037], [4.6, 0, .1], (1, 6))

    # Stair treads, the porch edges and vents also have non-building
    # classifications. Verify them separately from the roof sample.
    stair = region(156.1, 157.5, -60, -47, 3, 9)
    level = np.interp(v[stair], [-58.31, -54.18, -53.58, -49.96],
                      [2.822, 5.766, 5.766, 8.463])
    residual = abs(y[stair]-level)
    print('Stair', stair.sum(), np.quantile(residual, [.5, .95]))
    assert stair.sum() >= 40 and np.quantile(residual, .95) < .26
    support = []
    for a in [109.97, 117.64, 123.35, 129.9, 136.6]:
        for sign in [-1, 1]:
            b = -51.63906+.00421*(a-128)+sign*.846
            raised = region(a-.44, a+.44, b-.44, b+.44, 13.16, 13.74)
            rises = y[raised]-pitched(raised, [13.25849, .26556, -51.63906, .00421, -.0000338])
            support.append(int((rises > .18).sum()))
    print('Paired vents', support)
    assert min(support) >= 2
    cover = region(104.37, 106.41, -44.16, -40.14, 4.76, 5.24)
    error = abs(5.023+.02756*(u[cover]-105.5)+.01371*(v[cover]+42)-y[cover])
    assert cover.sum() >= 46 and np.quantile(error, .90) < .05
    for l, r, a, b, h in [(101.01, 102.35, -50.46, -47.46, 4.518),
                          (103.13, 104.48, -43.51, -40.38, 4.222)]:
        tops = region(l, r, a, b, 3.84, 4.69)
        assert tops.sum() >= 21 and abs(np.median(y[tops])-h) < .075
    for l, r, a, b, wall, top, slope in [
            (141.51, 145.39, -64.03, -63.32, -63.07, 6.289, -.706),
            (146.49, 150.23, -64.03, -63.32, -63.07, 6.265, -.707),
            (143.53, 146.31, -39.74, -38.99, -40.17, 5.864, -.163)]:
        pts = region(l, r, a, b, 5.55, 6.2)
        err = abs(y[pts]-top-slope*abs(v[pts]-wall))
        print('Porch', pts.sum(), np.median(err))
        assert pts.sum() >= 6 and np.median(err) < .05
    for l, r, a, b, axis, target in [
            (107, 140, -63.46, -62.66, v, -63.07), (107, 140, -40.45, -39.82, v, -40.17),
            (106.13, 106.96, -62.94, -40.26, u, 106.57),
            (155.35, 156.02, -62.94, -40.26, u, 155.84)]:
        walls = region(l, r, a, b, 3.2, 7.26)
        print('Wall', target, walls.sum(), np.median(axis[walls]))
        assert walls.sum() >= 32 and abs(np.median(axis[walls])-target) < .16
    print('Total roof witnesses', roof.sum())
    return np.c_[x[roof], z[roof], y[roof]].round(3).tolist()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('tile', type=Path)
    parser.add_argument('witnesses', type=Path)
    args = parser.parse_args()
    args.witnesses.write_text(json.dumps(measure(args.tile), separators=(',', ':'))+'\n')
