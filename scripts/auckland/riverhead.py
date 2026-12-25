"""Measure the Riverhead School roofs, keeping the two 2024 survey dates distinct."""
from argparse import ArgumentParser
from pathlib import Path
import json
import math

import laspy
import numpy as np
import shapely as sh
from mahunga import original, controls

ORIGIN = [-13660.8, -11646.6]
ANGLE = math.atan2(7.4, 22.6)
C, S = math.cos(ANGLE), math.sin(ANGLE)
ROTATION = np.array([[C, -S], [S, C]])


def survey(las):
    pieces = []
    with laspy.open(las, laz_backend=laspy.LazBackend.Lazrs) as reader:
        for q in reader.chunk_iterator(300000):
            x, z = np.asarray(q.x)-1756000, 5919600-np.asarray(q.y)
            m = (x > -13772) & (x < -13615) & (z > -11720) & (z < -11600)
            if not m.any():
                continue
            pieces.append(np.c_[x[m], z[m], np.asarray(q.z)[m],
                                 np.asarray(q.classification)[m],
                                 np.asarray(q.number_of_returns)[m],
                                 np.asarray(q.point_source_id)[m],
                                 np.asarray(q.gps_time)[m]])
    return np.vstack(pieces)


def outline(points):
    return sh.Polygon(np.asarray(points)@ROTATION.T+ORIGIN)


def pitched(axes, left, top, right, bottom):
    return outline([axes(left, top), axes(left, bottom),
                    axes(right, bottom), axes(right, top)])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA31_1000_2122 LiDAR (LAZ with source IDs)')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    data = survey(args.las)
    x, z, h, kind, n, flight, gps = data.T
    for k in (2331, 2531):
        print(k, 'GPS adjusted', gps[flight == k].min(), gps[flight == k].max())
    assert gps[flight == 2331].max()+30*86400 < gps[flight == 2531].min()
    single = (kind == 6) & (n == 1)
    latest = single & (flight == 2531)
    u, v = ((data[:, :2]-ORIGIN)@ROTATION).T

    def west(u, v):
        return [u, v+(u+34)*(.0303 if u < -34 else -.0155)]

    def old(u, v):
        return [u-.019*v, v+.019*u]

    def wing(u, v):
        return [u-.046*v, v+.046*u]

    # The lower floor remains open at the gallery. Measure roofs separately
    # from the footprints used by the pedestrian collision system.
    main_block = sh.union_all([
        pitched(west, -79.25, -7.14, -65.9, 7.12),
        pitched(west, -65.9, -4.55, -34, 10.12),
        pitched(west, -34, -4.55, -12.1, 10.12),
        pitched(west, -80, -10.88, -65.9, -7.05),
        pitched(west, -65.9, -9.06, -35, -2.65)
    ])
    eastern = sh.union_all([
        pitched(old, 8.02, -39.9, 20.02, -19.46),
        pitched(old, 6.37, -19.46, 20.12, -6.76),
        pitched(old, -2.4, -17.93, 6.37, -6.76),
        pitched(old, -5.94, -17.93, -2.4, -12.394),
        outline([old(-2.4, -6.76), old(14.82, -6.76), wing(14.82, 2.86), wing(-2.4, 2.86)]),
        pitched(wing, -7.84, 2.58, 19.76, 18.53),
        pitched(wing, -7.71, 1.82, -2.4, 2.86),
        outline([[-13, 3.32], [-7.66, 3.32], [-7.66, 8.91], [-13, 8.91]])
    ])
    cover = sh.union_all([main_block, eastern])
    prior = original('-12_-10', [-14400, -12000])
    former = prior.pop(3773507)
    early = prior.pop(2664934)
    # Does the ground that was occupied by the old walls still have
    # building returns? Ignore ambiguous boundaries around neighbouring roofs.
    area = former.buffer(-.48).difference(cover.buffer(.44))
    for p in prior.values():
        if p.distance(area) < 1:
            area = area.difference(p.buffer(.42))
    mask = sh.contains_xy(area, x, z)
    print('old main m2', round(former.area), 'exposed m2', round(area.area),
          'roof returns', int((mask & single).sum()),
          'ground', int((mask & (kind == 2)).sum()))
    assert area.area > 640 and (mask & single).sum() < .33*area.area
    assert (mask & (kind == 2)).sum() > 4*area.area
    print('old east m2', round(early.area), 'new coverage m2', round(eastern.difference(early).area))
    assert min(p.distance(cover) for p in prior.values()) > .3
    # Test the open lower landing independently of roof point labels.
    # There are returns both at grade and on the deck above it.
    uu = (u+.019*v)/(1+.019**2)
    vv = (v-.019*u)/(1+.019**2)
    band = (uu > -6) & (uu < 10.92) & (vv > -18.4) & (vv < -14.3)
    deck = band & (h >= 21.7) & (h < 22.1)
    base = band & (h >= 18.4) & (h < 19.3)
    print('gallery ground, upper', int(base.sum()), int(deck.sum()))
    assert base.sum() > 187 and deck.sum() > 110
    # Positive distance runs diagonally away from the half landing.
    along = .675*(uu-5.5)+.737*(vv+22.46)
    across = .737*(uu-5.5)-.675*(vv+22.46)
    for a, b, low, high in [(.03, 1.18, 20.25, 20.45), (4.08, 4.72, 21.69, 22.02)]:
        landing = (along > a) & (along < b) & (across > -2.36) & (across < .12)
        selected = h[landing & (h > low) & (h < high)]
        print('landing height', len(selected), round(float(np.median(selected)), 3))
        assert len(selected) > 8
    for label, axes, box, span in [
        ('office', west, (-78.5, -6.6, -66.5, 6.31), (25.76, 27.99)),
        ('front', west, (-64.5, -4, -34.5, .33), (25.65, 27.69)),
        ('rear', west, (-33.5, 1.4, -13, 9.54), (26.10, 27.65)),
        ('canopy', west, (-63, -8.67, -36, -5.12), (21.63, 22.22)),
        ('gallery', old, (8.62, -38.91, 13.23, -20.33), (24.47, 25.85)),
        ('return', old, (10, -18.82, 16, -16.51), (26.1, 26.86)),
        ('extension', wing, (-2.91, 5.71, 8.21, 12.36), (26.54, 28.43)),
        ('rear eave', wing, (-6.33, 13.51, 18.65, 18.11), (25.37, 26.47)),
        ('link', wing, (-1.71, -5.8, 8.37, -1.2), (26.39, 27.37))
    ]:
        inside = sh.contains_xy(pitched(axes, *box), x, z)
        fit = inside & latest
        heights = h[fit]
        coords = np.c_[np.ones(fit.sum()), u[fit], v[fit]]
        training = ((x[fit]//2+7*(z[fit]//2)) % 5 != 0)
        keep = training & (heights > span[0]) & (heights < span[1])
        for _ in range(5):
            p = np.linalg.lstsq(coords[keep], heights[keep], rcond=None)[0]
            keep = training & (abs(coords@p-heights) < .11)
        errors = abs(coords@p-heights)[~training]
        print(label, 'plane', p.round(5), 'hold', len(errors),
              'median/P90', np.quantile(errors, [.5, .9]).round(3))
        assert len(errors) > 14 and np.median(errors) < .07
        if label == 'link':
            for k in (2331, 2531):
                band = inside & single & (flight == k)
                close = (band & (abs(h-p[0]-p[1]*u-p[2]*v) < .2)).sum()
                print(label, k, int(band.sum()), 'within 20cm', int(close))
                assert close < 4 if k == 2331 else close > 380
    result = controls(data[latest, :3], cover)
    args.output.write_text(json.dumps(result, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
