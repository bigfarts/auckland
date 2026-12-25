"""Check the port warehouse and low service roofs against Auckland BA32_3506."""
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
            mask = (u > 161) & (u < 195) & (v > -63) & (v < -38)
            if mask.any():
                rows.append(np.c_[u[mask], v[mask], np.asarray(points.z)[mask],
                                  np.asarray(points.classification)[mask]])
    u, v, y, code = np.vstack(rows).T
    x, z = 2311.114+c*u-s*v, -1255.021+c*v+s*u
    held = (np.floor(2*u)*7+np.floor(2*v)*3) % 5 == 0

    def region(l, r, a, b, low, high):
        return (u > l) & (u < r) & (v > a) & (v < b) & (y > low) & (y < high)

    def profile(m, start, target, gable=False):
        train, test = m & ~held, m & held

        def height(mask, p):
            if gable:
                a = u[mask]-171
                return p[0]+p[4]*a-p[1]*np.abs(v[mask]-p[2]-p[3]*a)
            return p[0]+(u[mask]-181)*p[1]+(v[mask]+51)*p[2]

        p = least_squares(lambda t: height(train, t)-y[train], start,
                          loss='cauchy', f_scale=.032).x
        residual = np.abs(height(test, p)-y[test])
        error = np.quantile(residual, [.5, .9])
        change = max(np.abs(height(test, p)-height(test, target)))
        print('Roof', train.sum(), test.sum(), p.round(6), error, change)
        assert train.sum() >= 38 and test.sum() >= 6
        assert error[0] < .043 and error[1] < .118 and change < .062
        return np.c_[x[test], z[test], y[test]].round(3).tolist()

    roof = profile((code == 6) & region(163.85, 178.39, -60.99, -42.12, 8.21, 12.12),
                   [11.6, .27, -51.5, 0, 0], [11.61818, .26841, -51.45037, .004531, -.001922], True)
    # Two bright service roofs use class 1, the tan roof is class 6.
    # Fit separately and check their footprints against the aerial.
    low = []
    for rect, c0, target in [
            ([179.34, 183.27, -60.37, -54.62], 6, [5.391, -.00105, -.00438]),
            ([180.43, 183.3, -53.33, -47.69], 1, [5.113, .04715, .00704]),
            ([180.4, 183.27, -46.83, -41.11], 1, [5.10221, .0394, -.01026])]:
        m = (code == c0) & region(*rect, 4.83, 5.58)
        low.extend(profile(m, [5.2, 0, 0], target))
        apron = (code == 2) & region(rect[0]+.4, rect[1]-.64, rect[2]+.4, rect[3]-.4, 2, 3.)
        print('Ground under low roof centre', apron.sum())
        assert apron.sum() <= 3

    for target in (163.216, 178.581):
        m = region(target-.22, target+.22, -60.2, -42.61, 3.16, 8.69)
        residual = abs(u[m]-target)
        print('End wall', target, len(residual), np.median(residual))
        assert len(residual) > 56 and np.median(residual) < .089

    # Continuous ground beneath all three covers. The limits of the
    # apron indicate the setback of the wall, not an indoor passage.
    awning = (code == 6) & region(161.86, 162.86, -54.56, -43.96, 4.94, 5.32)
    west = profile(awning, [5.1, 0, 0], [5.21357, .00518, .00172])
    mask = (code == 2) & region(161.86, 163.12, -54.56, -43.96, 2.45, 2.98)
    print('West apron', mask.sum())
    assert mask.sum() > 16
    for z0, z1, slope in [(-61.72, -60.32, .108), (-42.54, -41.29, -.152)]:
        m = region(163.56, 178.46, z0, z1, 6.04, 6.46)
        offset = v[m]-(z0+z1)*.5
        err = np.abs(y[m]-6.28-offset*slope)
        foot = (code == 2) & region(163.56, 178.46, z0, z1, 2.13, 2.99)
        print('Cover', len(err), np.median(err), 'ground', foot.sum())
        assert len(err) >= 48 and np.median(err) < .039 and foot.sum() > 51
    # Only a small, high-level cluster corresponds to the dark thin
    # shadow. These four class-18 points were excluded from roof fits.
    pole = (code == 18) & region(175.84, 176.92, -52.14, -51.19, 15, 15.7)
    assert pole.sum() == 4
    # The yellow stripe beyond the pedestrian crossing is elevated.
    # Independent of the aerial, fit the centre line and upper profile.
    yellow = region(181.6, 194.3, -39.64, -38.98, 2.72, 3.38)
    top = yellow & (y > 3.05)
    offset = u-182
    plan = np.polyfit(offset[yellow], v[yellow], 1)
    crest = np.polyfit(offset[top], y[top], 1)
    print('Barrier', yellow.sum(), top.sum(), plan, crest)
    assert yellow.sum() == 50 and top.sum() == 26
    assert np.ptp(u[yellow]) > 11.9
    assert np.max(np.abs(v[yellow]-np.polyval(plan, offset[yellow]))) < .295
    assert np.allclose(plan, [-.01682, -39.2525], atol=.0001)
    assert np.allclose(crest, [.00224, 3.1137], atol=.0001)
    return {'roof': roof, 'low': low, 'west': west}


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('tile', type=Path)
    parser.add_argument('witnesses', type=Path)
    args = parser.parse_args()
    args.witnesses.write_text(json.dumps(measure(args.tile), separators=(',', ':'))+'\n')
