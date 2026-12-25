"""Check the Symonds St profiles against BA32_1000_3703.laz (NZTM2000)."""
import argparse
from math import cos, sin

import laspy
import numpy as np


def survey(filename):
    rows = []
    with laspy.open(filename) as cloud:
        for p in cloud.chunk_iterator(250_000):
            x = np.asarray(p.x) - 1757239.295
            z = 5919393.709 - np.asarray(p.y)
            keep = (abs(x) < 10) & (abs(z) < 10) & (p.classification < 7)
            if keep.any():
                rows.append(np.array([x[keep], z[keep], np.asarray(p.z)[keep]]))
    if not rows:
        raise ValueError("No coverage of the shelter, check the sheet and CRS")
    x, z, h = np.hstack(rows)
    c, s = cos(2.045), sin(2.045)
    return x*c+z*s, z*c-x*s, h


def inspect(u, v, h):
    def report(label, values):
        p = np.percentile(values, [5, 50, 95])
        print(f"{label:25} {len(values):4d}  {p[0]:7.3f} {p[1]:7.3f} {p[2]:7.3f}")

    print("Metres                     n     p05     p50     p95")
    walls = (h > 72.64) & (h < 74.65)
    for name, axis, mask in [
        ("Front", v, (v > 2.02) & (v < 2.78) & (abs(u) < 4.86)),
        ("Rear", v, (v < -2.12) & (v > -3.1) & (abs(u) < 4.8)),
        ("Left", u, (u < -4.31) & (u > -5.13) & (abs(v) < 2.42)),
        ("Right", u, (u > 4.71) & (u < 5.53) & (abs(v) < 2.42))
    ]:
        report(name, axis[mask & walls])
    inner = (v > -2.58) & (v < 1.61) & (h > 74.65) & (h < 78.44)
    report("Ridge", h[inner & (abs(u) < .15)])
    report("Valleys", h[inner & (abs(abs(u)-2.68) < .15)])
    report("Centre crest", h[(abs(u) < .15) & (v > 1.79) & (v < 2.71) & (h > 76) & (h < 78.44)])
    # Survey-only roof samples from well behind the facade, retaining
    # ridge caps and edge upstands. No filtering by distance to the fit.
    mid = inner & (abs(u) < 4.73)
    predicted = np.interp(abs(u[mid]), [0, 2.68, 4.88], [76.52, 74.95, 75.266])
    report("Roof absolute error", abs(h[mid]-predicted))
    # Reserve every other 16 cm strip across the curved verandah.
    hood = (v > 2.72) & (v < 5.09) & (abs(u) < 4) & (h > 74.8) & (h < 75.81)
    reserve = hood & ((v // .16) % 2 == 0)
    train = hood & ~reserve
    fit = np.polyfit(v[train], h[train], 2)
    report("Canopy withheld error", abs(h[reserve]-np.polyval(fit, v[reserve])))
    print("Canopy edges", np.quantile(u[hood], [.002, .998]).round(3))
    print("Full quadratic", np.polyfit(v[hood], h[hood], 2).round(6))
    report("Threshold approach", h[(v > 2.67) & (v < 3.17) & (abs(u) < 2.36) & (h < 73)])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", help="Auckland 2024 Part 1 BA32_1000_3703 tile")
    inspect(*survey(parser.parse_args().file))
