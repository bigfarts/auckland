"""Check measured open shade roofs and lower returns at Riverhead School."""
from argparse import ArgumentParser
from pathlib import Path
import json

import shapely as sh
from mahunga import original, controls
from riverhead import outline, survey

# Approximate outer corners in the measured campus frame. Control samples
# omit the bowed edges. Use both strips, including points classified as
# vegetation where the blue or turquoise fabric admits a second return.
SITES = [
    (3657124, [[-64.0, -45.04], [-55.79, -44.8], [-55.94, -38.68], [-64.12, -38.95]]),
    (3657153, [[-10.05, -39.91], [-5.15, -39.82], [-5.21, -33.57], [-10.06, -33.6]]),
    (3657154, [[-15.6, -39.98], [-10.45, -39.93], [-10.4, -33.72], [-15.47, -33.76]]),
    (3657155, [[-11.46, -29.28], [-4.29, -29.08], [-4.48, -21.92], [-11.64, -22.11]]),
    (3657156, [[-1.54, -40.28], [6.8, -40.07], [6.64, -33.89], [-1.7, -34.1]])
]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA31_1000_2122 LiDAR file')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    prior = original('-12_-10', [-14400, -12000])
    points = survey(args.las)
    x, z, h, kind, n = points[:, :5].T
    paths = []
    result = []
    for key, corners in SITES:
        old = prior.pop(key)
        plan = outline(corners)
        assert plan.intersection(old).area > .6*old.area
        paths.append(plan)
        inside = sh.contains_xy(old, x, z)
        ground = inside & (kind == 2)
        middle = inside & (h > 19.55) & (h < 20.39)
        print(key, 'old m²', round(old.area, 2), 'ground', int(ground.sum()),
              'middle', int(middle.sum()))
        assert ground.sum() > 120 and middle.sum() < 12
        data = points[(h > 20.43) & (h < 23.4), :3]
        if key == 3657124:
            # The adjacent tree overhangs the edge of the hood. Avoid
            # mixing its foliage into the roof surface at this site.
            data = points[(kind == 6) & (n == 1), :3]
        samples = controls(data, plan.buffer(-.176))
        assert len(samples) > 52
        result.append([key, samples])
    assert len(sh.union_all(paths).geoms) == 5
    assert min(plan.distance(p) for plan in paths for p in prior.values()) > .3
    args.output.write_text(json.dumps(result, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
