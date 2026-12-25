"""Check the Straddle Station walls, stair and roof against Auckland BA32_3506."""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares


def measure(tile):
    theta = np.pi/9-np.arctan(.017)
    c, s = np.cos(theta), np.sin(theta)
    rows = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as laser:
        for points in laser.chunk_iterator(200000):
            dx, dz = np.asarray(points.x)-1758311.114, 5920855.021-np.asarray(points.y)
            u, v = c*dx+s*dz, c*dz-s*dx
            mask = (u > 177) & (u < 198) & (v > -30) & (v < -12)
            if mask.any():
                rows.append(np.c_[u[mask], v[mask], np.asarray(points.z)[mask],
                                  np.asarray(points.classification)[mask]])
    u, v, y, code = np.vstack(rows).T
    x, z = 2311.114+c*u-s*v, -1255.021+c*v+s*u
    held = (np.floor(2*u)*7+np.floor(2*v)*3) % 5 == 0

    def region(l, r, a, b, low, high):
        return (u > l) & (u < r) & (v > a) & (v < b) & (y > low) & (y < high)

    def plane(m, target):
        train, test = m & ~held, m & held

        def height(mask, p):
            return p[0]+(u[mask]-185.8)*p[1]+(v[mask]+20.6)*p[2]

        p = least_squares(lambda t: height(train, t)-y[train],
                          [np.median(y[train]), 0, 0], loss='cauchy', f_scale=.032).x
        residual = np.abs(height(test, p)-y[test])
        error = np.quantile(residual, [.5, .9])
        change = max(np.abs(height(test, p)-height(test, target)))
        print('Plane', train.sum(), test.sum(), p.round(5), error, change)
        assert train.sum() >= 28 and test.sum() >= 5
        assert error[0] < .043 and error[1] < .15 and change < .061
        return np.c_[x[test], z[test], y[test]].round(3).tolist()

    roof = plane((code == 6) & region(179.82, 191.63, -24.86, -16.24, 16.92, 18.26),
                 [17.70044, .00027, -.05239])
    # The low cover is largely unclassified. Include the separate
    # class-1 hits and require an aerial match to the stepped roof.
    lean = plane(np.isin(code, [1, 6]) & region(187.25, 196.18, -15.78, -13.38, 4.93, 5.6),
                 [5.17483, -.00398, .01827])

    # The high wall at the west is continuous. Only the north and south
    # end posts produce returns near x=191.90, above the visible apron.
    for target, axis, rect in [
            (-25.07, v, [179.7, 191.77, -25.44, -24.63]),
            (-16.16, v, [179.65, 196.7, -16.51, -15.82]),
            (179.625, u, [179.37, 179.94, -25.05, -16.15])]:
        m = region(*rect, 3.22, 17.04)
        residual = abs(axis[m]-target)
        print('Wall', target, len(residual), np.median(residual))
        assert len(residual) > 112 and np.median(residual) < .076
    opening = region(191.44, 192.2, -24.14, -16.95, 3.2, 16.8)
    apron = region(180, 191.99, -24.66, -16.39, 2.14, 3.)
    print('Central mouth', opening.sum(), 'interior apron', apron.sum())
    assert opening.sum() < 3 and apron.sum() >= 80 and min(u[apron]) < 188.24
    # The tapered continuation is on a single plane with the southern
    # side. Several different longitudinal bins must touch its top.
    screen = region(192.11, 196.73, -16.38, -15.96, 4.7, 16.98)
    edge = 17.47-1.598*(u[screen]-191.901)-y[screen]
    print('Screen', screen.sum(), np.quantile(edge, [.01, .10]))
    assert screen.sum() > 60 and np.quantile(edge, .01) > -.53
    assert (edge < .85).sum() >= 5

    # Four flat clusters bracket inclined bands in the north return.
    # Several stair returns are class 5, so use point positions and
    # the aerial trace instead of interpreting that code as a tree.
    for h, a, b in [(5.563, 184.68, 186), (8.118, 180.03, 181.42),
                    (10.718, 184.68, 186), (13.327, 180.03, 181.42)]:
        m = region(a, b, -27.87, -25.4, h-.23, h+.23)
        print('Landing', h, m.sum(), np.median(y[m]))
        assert m.sum() >= 4 and abs(np.median(y[m])-h) < .131
    for a, b in [(8.118, 5.563), (13.327, 10.718)]:
        m = region(181.32, 184.7, -27.76, -26.45, b-.13, a+.13)
        r = abs(y[m]-a-(u[m]-181.311)*(b-a)/3.412)
        print('Descending', a, len(r), np.median(r))
        assert len(r) >= 5 and np.median(r) < .192
    return {'roof': roof, 'lean': lean}


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('tile', type=Path)
    parser.add_argument('witnesses', type=Path)
    args = parser.parse_args()
    args.witnesses.write_text(json.dumps(measure(args.tile), separators=(',', ':'))+'\n')
