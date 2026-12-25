"""Check repeats on low pitches from cached LINZ native RGB blocks and 1 m LiDAR."""

from collections import defaultdict
from importlib import import_module
from pathlib import Path
import argparse
import json

import numpy as np
import shapely as sh

courses = import_module("architecture-courses")
survey = courses.survey


def repeats(a):
    # Reuse the directional tests from architecture-appearance.evidence,
    # removing its pitch prior and the weak-direction exception for iron.
    slope, f, power, along, fa, pa, across, fb, pb = a[:, [5, 11, 12, 14, 15, 16, 17, 18, 19]].T
    step = 0.075 * np.hypot(1, slope) / np.maximum(f, 0.001)
    rows = (along > 0.36) & (along > across + 0.16) & (pa > 0.028) & (abs(f - fa) < 0.02)
    rows &= (step > 0.26) & (step < 0.41)
    ribs = (across > 0.32) & (across > along + 0.16) & (pb > 0.025) & (abs(f - fb) < 0.02)
    ribs &= (f > 0.31) & (f < 0.426) & (power > 0.025)

    def coherent(mask, interval):
        # Demand two disjoint native windows in addition to a third hit.
        if mask.sum() < 3 or np.ptp(a[mask, :2], axis=0).max() < 4.8:
            return
        values = interval[mask]
        if np.ptp(np.quantile(values, [0.1, 0.9])) >= 0.025:
            return
        return round(1000 * np.median(values))

    return coherent(rows, step), coherent(ribs, 0.075 / f)


def check(catalog, grids, paths):
    source = courses.Source(paths)
    by_chip = defaultdict(list)
    for page, fid, outline in catalog:
        p = survey.shape(page, [fid, outline])
        if not p.is_valid or p.is_empty:
            continue
        x, z = p.centroid.coords[0]
        key, left, top = survey.tile(x, z)
        k = key, int((x - left) / 38.4), int((z - top) / 38.4)
        by_chip[k].append((fid, p))
    checked = tiled = ribbed = 0
    for k, sites in sorted(by_chip.items()):
        try:
            source.chip(*k)
        except FileNotFoundError:
            continue
        h = courses.field(grids, *survey.corner(*k))
        data = list(survey.texture(grids, source, k, step=20, min_inband=0.35, field=h))
        if not data:
            continue
        a = np.asarray(data)
        a = a[(a[:, 10] > 0.21) & (a[:, 6] < 0.14)]
        points = sh.points(a[:, :2])
        for fid, p in sites:
            q = a[sh.contains(p.buffer(-1.45), points)]
            if len(q) < 2:
                continue
            checked += 1
            rows, ribs = repeats(q)
            tiled += rows is not None
            ribbed += ribs is not None
            if rows or ribs:
                print(k[0], k[1] + 13 * k[2], fid, len(q), "rows mm", rows, "ribs mm", ribs)
    print("Samples", checked, "with rows", tiled, "with ribs", ribbed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("grids", type=Path)
    parser.add_argument("images", nargs="+", type=Path)
    args = parser.parse_args()
    check(json.loads(args.catalog.read_text()), args.grids, args.images)
