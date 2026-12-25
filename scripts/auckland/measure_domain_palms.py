"""Review the four feather palms around the Pukekawa bandstand.

Supply the folder containing the 2024 BA32_3805 laser tile. This reuses
measure_park_fans.py and requires SciPy. Check the shaft cross sections
against LINZ urban imagery layer 121752 and the photographs referenced
in bandstands.md. Species and transmitted light are visual estimates.

After editing vegetation-palms.js regenerate both sky tables with
node scripts/auckland/canopy-changes.mjs --cells=1_0 --jobs=1
and run node test/rotunda-palms.mjs.
"""
import argparse
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from measure_park_fans import points


def survey(data, u, v, light, window=None):
    x, z, y, code = data

    def radius(a, b):
        return np.hypot(x-a, z-b)

    d = radius(u, v)
    ground = np.median(y[(d < 3) & (code == 2)])
    shaft = (d < 2.15) & (y > ground+.7) & (y < ground+5.5) & (code < 7)
    if window:
        a, b, limit = window
        shaft &= radius(a, b) < limit

    def stem(p):
        return radius(*p[:2])[shaft]-p[2]

    assert shaft.sum() >= 18
    start = [np.median(x[shaft]), np.median(z[shaft]), .46]
    a, b, girth = least_squares(stem, start, loss='soft_l1', f_scale=.084).x
    assert .39 < girth < .55 and np.median(abs(stem([a, b, girth]))) < .11
    d = radius(a, b)
    near = (y > ground+12.1) & (d < 5.64) & (code == 5)
    fit = near & (y > ground+14.3) & (d < 4.5)

    def err(p):
        r = radius(*p[:2])
        return p[2]+r*(p[3]+p[4]*r)-y

    # Trim unrelated lower trees before locating the high frond whorl.
    p = [a, b, ground+19.6, -.36, -.21]
    for _ in range(4):
        p = least_squares(lambda q: err(q)[fit], p, loss='soft_l1', f_scale=.45).x
        fit = near & (abs(err(p)) < 1.54)
    assert fit.sum() > 450
    upper = (d < 4) & (y > np.percentile(y[fit], 89)) & (code == 5)
    cx, cz = np.median(x[upper]), np.median(z[upper])
    r = radius(cx, cz)
    crown = (r < 5.7) & (code == 5) & (y > ground+13.5)
    # The northern crown touches a neighbour in three of twelve sectors.
    theta = np.arctan2(z-cz, x-cx)
    edges = [np.percentile(r[(abs(np.angle(np.exp(1j*(theta-s)))) < .263) & crown], 94)
             for s in np.arange(12)*np.pi/6]
    height = np.percentile(y[crown], 99.8)-np.median(y[(d < 2.33) & (code == 2)])
    row = [100*a, 100*b, 10*height, 100*np.median(edges), 100*(cx-a), 100*(cz-b), 1, 3, light]
    print([round(float(t)) for t in row], 'shaft samples', shaft.sum(), 'frond samples', fit.sum())


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tiles', type=Path)
    cloud = points(cli.parse_args().tiles, 'BA32', '3805', 2290.31, 302.65, 33)
    survey(cloud, 2296.5, 287.5, 14)
    survey(cloud, 2274.5, 299.5, 15)
    survey(cloud, 2282.5, 315.5, 15)
    # Separate the fourth shaft from the low branches to its east.
    survey(cloud, 2298.5, 315.5, 14, (2297.71, 316.47, 1.18))
