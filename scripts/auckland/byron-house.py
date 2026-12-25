"""Survey the office setbacks and four arcade roofs on 5–7 Byron Avenue."""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
import shapely as sh

from mahunga import controls, original
from takapuna import survey, local


def section(u, y):
    # Fit the opposite slopes independently. Their intersection locates
    # the ridge without including the rolled edge or the fall to the hip.
    delta = u[:, None]-u
    mask = delta > .65
    rise = np.median((y[:, None]-y)[mask]/delta[mask])
    fit = (rise, np.median(y-rise*u))
    for threshold in [.26, .13, .09]:
        keep = np.abs(y-np.polyval(fit, u)) < threshold
        assert keep.sum() >= 14
        fit = np.polyfit(u[keep], y[keep], 1)
    return fit


def canopy(u, v, y, flight):
    centres = []
    for i in range(4):
        guess = 5 + i*10
        m = (v > 4.17) & (v < 6.27) & (y > 22.7)
        a = m & (u > guess-4.2) & (u < guess-.54)
        b = m & (u < guess+4.2) & (u > guess+.54)
        l, m = section(u[a], y[a])
        r, n = section(u[b], y[b])
        centre = (n-m)/(l-r)
        height = l*centre+m
        c = (np.abs(u-centre) < 1.34) & (v > 6.86) & (v < 9.77) & (y > 22.7)
        assert all(len(np.unique(flight[m])) == 2 for m in [a, b, c])
        fall, _ = section(v[c], y[c])
        print('canopy', i, 'centre, height, falls', np.round([centre, height, l, r, fall], 3))
        assert .535 < l < .647 and -.647 < r < -.535 and -.663 < fall < -.5
        assert abs(height - 25.829) < .104
        centres.append(centre)
    assert max(abs(np.diff(centres)-9.802)) < .17


def arcade(data):
    # Oblique low returns under the glass include shrubs and railings.
    # Include multiple returns. The roof obscures the rear of each box.
    u, v = local(data, [2073.75706, -7292.00314], -31.92)
    y = data[:, 2]
    m = (v > 4) & (v < 9.62) & (y > 19.67) & (y < 21.55)
    for a, b, x, z, h, least in [(0, 4.5, 2.32, 8.46, 20.43, 55),
                                (5, 8, 7.16, 6.63, 20.25, 15),
                                (15, 20, 17.44, 6.73, 20.22, 11),
                                (25, 30, 28.01, 6.72, 20.24, 6)]:
        pts = np.column_stack((u, v, y))[m & (u > a) & (u < b)]
        mid = np.median(pts, axis=0)
        print('forecourt', len(pts), np.round(mid, 2))
        assert len(pts) >= least
        assert np.all(np.abs(mid-[x, z, h]) < [.46, 1., .23])


def main():
    args = ArgumentParser(description=__doc__)
    args.add_argument('las', type=Path, help='Auckland 2024 CL2_BA32_2024_1000_2705.laz')
    args.add_argument('output', type=Path)
    opt = args.parse_args()
    data = survey(opt.las, (2050, -7350, 2122, -7273))
    arcade(data)
    pts = data[(data[:, 3] == 6) & (data[:, 5] == 1)]
    u, v = local(pts, [2073.75706, -7292.00314], -31.92)
    y, flight = pts[:, 2], pts[:, 4]
    assert set(np.unique(flight)) == {2243, 2244}
    canopy(u, v, y, flight)
    # Check the two coverage strips separately. Both inform the fit.
    for f in [2243, 2244]:
        mask = flight == f
        print('flight', f)
        for x1, x2, z1, z2, expected, spread in [
            (7, 26.9, -7.9, -1, 71.993, .154),
            (9, 21, -17.8, -10, 78.593, .184),
            (13.4, 24.8, -23.7, -19.4, 74.673, .227),
            (29.2, 35.3, -26.1, -17.3, 47.468, .145),
            (29.2, 35.3, -15.4, -9.3, 43.127, .166),
            (29.2, 35.3, -6.4, -1.1, 33.209, .117),
        ]:
            # Oblique hits include the low podium below each plate in
            # the same flight. Separate all upper roofs at one threshold.
            z = y[mask & (u > x1) & (u < x2) & (v > z1) & (v < z2) & (y > 28)]
            print('deck', expected, len(z), np.round(np.quantile(z, [.1, .5, .9]), 3))
            assert len(z) > 30 and abs(np.median(z) - expected) < spread

    # The width of the opaque central core and the two return blades
    # is also legible on vertical hits between the upper decks.
    for a, b, at, lo, hi in [(u, v, 5.472, -18.51, -8.8), (v, u, 0, 8.41, 11.96),
                              (v, u, -27.37, 8.41, 11.96)]:
        hits = b[(y > 49) & (y < 69) & (abs(a-at) < .142)]
        print('core', at, len(hits), np.round(np.quantile(hits, [.027, .973]), 3))
        assert len(hits) > 96
        assert abs(np.quantile(hits, .027) - lo) < .38
        assert abs(np.quantile(hits, .973) - hi) < .38

    # The four canopy planes replace the slot 4 lid. The five archived
    # probes still sample the same ground coordinates.
    for x, z, h in [(34.621, 5.783, 25.683), (33.172, 4.287, 24.973),
                    (36.116, 4.334, 24.956), (36.069, 7.278, 24.827), (33.125, 7.231, 24.854)]:
        q = y[(u-x)**2+(v-z)**2 < .34**2]
        print('former slot 4', x, z, len(q), round(np.median(q), 3))
        assert len(q) >= 4 and np.abs(np.median(q)-h) < .151
    roof = original('1_-7', [1200, -8400])[3788511]
    assert sh.is_valid(roof)
    opt.output.write_text(json.dumps(controls(pts[:, :3], roof), separators=(',', ':')))


if __name__ == '__main__':
    main()
