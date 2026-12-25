"""Check the Albany Memorial Library and gate against CL2_BA31_2024_1000_1741.laz."""
import argparse
from math import cos, sin
import laspy
import numpy as np


def samples(path):
    rows = []
    with laspy.open(path) as cloud:
        for points in cloud.chunk_iterator(250_000):
            x = np.asarray(points.x) - 1751528.881
            z = 5934134.488 - np.asarray(points.y)
            c, s = cos(2.5433), sin(2.5433)
            u, v = c*x+s*z, c*z-s*x
            select = (abs(u) < 8) & (v > -5) & (v < 20)
            if select.any():
                rows.append(np.array([u[select], v[select], np.asarray(points.z)[select],
                                      np.asarray(points.classification)[select]]))
    if not rows:
        raise ValueError("No library returns. Check the NZTM sheet.")
    return np.hstack(rows)


def verify(u, v, h, k):
    def report(label, values):
        p = np.percentile(values, [5, 50, 95])
        print(f"{label:25} {len(values):4d}  {p[0]:7.3f} {p[1]:7.3f} {p[2]:7.3f}")

    print("Metres                     n     p05     p50     p95")
    # Deliberately cover the full original main room, including the
    # strip where the archived rear wall extended over grass.
    main = (u > -3.79) & (u < 3.51) & (v > -3.54) & (v < 3.81)
    for code in [2, 5, 6]:
        report(f"Main class {code}", h[main & (k == code)])
    rear = main & (v < -.61) & (abs(u) < 3.45)
    report("Rear ground", h[rear & (k == 2)])
    report("Rear face", v[(abs(u) < 3.4) & (v > -1.2) & (v < .5) & (h > 22.77) & (h < 25.65)])
    # The porch projects down the centre. Leave it out of the roof fit,
    # and assess residuals on the whole side including the turned edges.
    main_roof = (k == 6) & (abs(u) > 1.517) & (abs(u) < 3.415) & (v > 2.01) & (v < 4.442)
    report("Main roof error", abs(h[main_roof]-(27.986-.956*(v[main_roof]-1.889))))
    # Several low returns on the little gable were coded as vegetation.
    # Include them in a bounded window with no residual-based exclusions.
    porch = (abs(u) < 1.461) & (v > 4.482) & (v < 5.876) & (h > 25.492) & (h < 27.28)
    report("Porch absolute error", abs(h[porch]-(27.161-1.015*abs(u[porch]))))
    for start, end in [(4.874, 5.644), (5.644, 5.932), (5.932, 6.22), (6.22, 6.508)]:
        step = (abs(u) < .817) & (v >= start) & (v < end) & (h > 22.469) & (h < 23.21)
        report(f"Step {start} to {end}", h[step])
    arch = (abs(u) < 1.744) & (v > 16.4) & (v < 17.73) & (h > 24.25) & (h < 24.82)
    report("Stone arch height", h[arch])
    report("Stone arch v", v[arch])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", help="Auckland 2024 Part 1 LAZ file")
    verify(*samples(parser.parse_args().file))
