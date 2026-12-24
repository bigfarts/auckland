"""Check raster estimates against the classified 2024 returns on separate tiles.

The two products share a survey campaign. These checks measure agreement
with the points, not construction type, access rights or current conditions.
"""
from argparse import ArgumentParser
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np

from frontage_edges import GAP, PANEL, PLANTS, existing, profiles, sections
from frontage_laser import frontage_points


def measure(points, length, band):
    kind, *fields = band
    a, b = (fields[0] / 8, fields[1] / 8) if fields else (0, length)
    offset = ((fields[3] & 15) - 8) * .15 if kind == PLANTS else 0
    s, v, y, cls = points.T
    u, z, h = s * .01, v * .01, y * .01
    n = int(np.ceil((b - a) / 1.02))
    index = np.floor((u - a) * n / (b - a)).astype("i4").clip(0, n - 1)
    near = (u >= a) & (u < b) & (abs(z - offset) < (.79 if kind == PLANTS else .64))
    raised = near & (cls != 2) & (h > .48) & (h < (3.6 if kind == PLANTS else 2.61))
    ground = near & (cls == 2) & (abs(h) < .25)
    top = np.zeros(n)
    np.maximum.at(top, index[raised], h[raised])
    support = np.count_nonzero(top) / n
    coverage = len(np.unique(index[ground])) / n
    if kind <= GAP:
        return support, coverage
    target = fields[2] * .05 if kind == PLANTS else (fields[2] & 63) * .04 + .132
    height = np.median(top[top > 0]) if top.any() else 0
    centre = np.median(z[raised]) if raised.any() else np.nan
    return support, coverage, abs(target - height), abs(offset - centre)


def survey(cache, paths):
    cv2.setNumThreads(1)
    sites = defaultdict(dict)
    seen = set()
    for path in sorted(paths):
        for key, k, _, points in frontage_points(path, seen, limit=38):
            sites[key][k] = points
    known = existing()
    groups = defaultdict(list)
    for path in sorted((cache / "dsm").glob("*.tiff")):
        for key, k, length, h, im in sections(path, cache, known, sites):
            for band in profiles(length, h, im):
                groups[max(GAP, band[0])].append(measure(sites[key][k], length, band))
    return groups


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("controls", type=Path, nargs="+")
    opt = parser.parse_args()
    groups = survey(opt.cache, opt.controls)
    for kind, name in [(GAP, "open intervals"), (PANEL, "panel runs"), (PLANTS, "green runs")]:
        if not groups.get(kind):
            raise ValueError(f"No matched {name}")
        data = np.array(groups[kind])
        occupied = data[:, 0]
        hits = (occupied < .4) if kind == GAP else (occupied > .6)
        print(name, len(data), "consistent", int(hits.sum()), "mean ground coverage",
              round(data[:, 1].mean(), 3))
        if kind != GAP:
            print("Median absolute difference in metres, height and position",
                  np.round(np.nanmedian(data[:, 2:], axis=0), 3))


if __name__ == "__main__":
    main()
