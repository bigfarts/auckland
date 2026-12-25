"""Check Karekare and Gribblehirst against the original Auckland 2024 point clouds."""
from argparse import ArgumentParser
from math import cos, sin
import laspy
import numpy as np


def survey(path, east, north, theta):
    # Keep last and intermediate returns. The roof can sit well below
    # the first recorded height and be assigned the same class as the tree.
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for pts in cloud.chunk_iterator(200_000):
            dx, dz = np.asarray(pts.x)-east, north-np.asarray(pts.y)
            keep = (abs(dx) < 18) & (abs(dz) < 18)
            if keep.any():
                rows.append(np.stack([dx[keep], dz[keep], np.asarray(pts.z)[keep],
                                      np.asarray(pts.classification)[keep], np.asarray(pts.intensity)[keep]]))
    if not rows:
        raise ValueError('Wrong NZTM sheet')
    dx, dz, y, kind, intensity = np.concatenate(rows, axis=1)
    c, s = cos(theta), sin(theta)
    return c*dx+s*dz, c*dz-s*dx, y, kind, intensity


def errors(label, mask, residual):
    d = np.abs(residual[mask])
    md, p90 = np.percentile(d, [50, 90])
    print(f'{label}  n={len(d)}  median={md:.3f} m  p90={p90:.3f} m')
    return len(d), md, p90


def karekare(path):
    u, v, y, code, _ = survey(path, 1733611.875, 5905334.275, .078384)
    centre = (u > -1.92) & (u < 4.93) & (v > -4.9) & (v < 3.49)
    roof = centre & (code == 5) & (y > 290.3) & (y < 294.53)
    n, med, tail = errors('Appliance hall', roof, y-(294.218-abs(u-1.475)))
    assert n > 430 and med < .058 and tail < .14
    print('Class 6 building points in gable rectangle', int(np.sum(centre & (code == 6))))
    released = (u < -2.49) & (u > -3.78) & (abs(v) < 4.2)
    print('Ground points under previous west wall', int(np.sum(released & (code == 2))))
    radius = np.hypot(u-9.138, v+4.065)
    tank = (radius < 1.67) & (y > 288.7) & (y < 289.6)
    n, med, _ = errors('Adjacent tank', tank, y-(289.373-.194*radius))
    assert n > 45 and med < .044


def gribblehirst(path):
    u, v, y, code, intensity = survey(path, 1754853.435, 5916899.760, .022)
    roof = (code == 6) & (u > -5.74) & (u < 3.19) & (abs(v) < 9.4)
    print('Roof class points above 44 m', int(np.sum(roof & (y > 44))))
    roof &= (y > 36.45) & (y < 40.6)
    delta = y-(39.3895-.02487*u+.00098*v)
    n, med, tail = errors('Main shed', roof, delta)
    assert n > 2350 and med < .05 and tail < .115
    for t in [-2.86, -.014, 2.834]:
        light = roof & (abs(u-1.18) < .59) & (abs(v-t) < .61) & (delta > .108)
        print('Raised rooflight returns', int(light.sum()), 'at', t, 'm')
        assert 3 <= light.sum() <= 42
    wing = (code == 6) & (u > -3.9) & (u < .83) & (v > 10.66) & (v < 12.86)
    n, med, _ = errors('South return', wing & (y < 40.2), y-38.8)
    assert n > 85 and med < .075
    for name, left, right in [('Apron', -8.05, -6.37), ('Garden', -11.4, -9.85)]:
        g = (code == 2) & (u > left) & (u < right) & (abs(v) < 8.8)
        print(name, int(g.sum()), 'ground samples at', round(float(np.median(y[g])), 3),
              'm, median intensity', float(np.median(intensity[g])))
    treads = ((u > -3.74) & (u < .95) & (v > -11.51) & (v < -10.31) &
              (code <= 6) & (y > 32.9) & (y < 36.39))
    y_step = 33.095+.171*np.floor((u+3.742)/.276)
    n, med, _ = errors('North flight', treads, y-y_step)
    assert n > 40 and med < .147


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('karekare', help='CL2_BB31_2024_1000_0704.laz')
    parser.add_argument('gribblehirst', help='CL2_BA31_2024_1000_4148.laz')
    args = parser.parse_args()
    karekare(args.karekare)
    gribblehirst(args.gribblehirst)
