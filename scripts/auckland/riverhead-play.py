"""Recover both laser sections of the timber play frame at Riverhead School."""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
from riverhead import ORIGIN, ROTATION, survey

# Rectangles within the deck edges, excluding posts, safety rails and
# suspension joints. The last two stations overlap the lower landings.
# Keep the low and high returns there separate.
SECTIONS = [
    ('deck', -.57, -31.36, .92, -29.91, 19.1, 22.4),
    ('upper', -.57, -27.16, .92, -25.71, 19.1, 22.4),
    ('slide', -.09, -33.28, .57, -31.8, 19.1, 22.4),
    ('overhead', 3.43, -32.0, 4.54, -29.38, 19.1, 22.4),
    ('step', 3.49, -32.82, 4.54, -31.98, 19.1, 20),
    ('landing', 3.2, -29.21, 4.2, -28.2, 19.1, 20),
]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('las', type=Path, help='BA31_1000_2122 (LAZ with flight IDs)')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    data = survey(args.las)
    u, v = ((data[:, :2]-ORIGIN)@ROTATION).T
    y, flight = data[:, 2], data[:, 5]
    result = {}
    for name, l, t, r, b, low, high in SECTIONS:
        select = (u > l) & (u < r) & (v > t) & (v < b) & (y > low) & (y < high)
        stations = data[select, :3]
        result[name] = stations.round(3).tolist()
        assert set(flight[select]) == {2331, 2531}
        print(name, len(stations), np.quantile(stations[:, 2], [.05, .5, .95]).round(3))
    args.output.write_text(json.dumps(result, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
