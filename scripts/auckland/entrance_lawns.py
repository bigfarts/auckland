"""Check inferred front walks against grass on both sides of the pedestrian line.

Uses the same private entrance alignments, terrain and 60 cm imagery
as entrance_walks.py. Distinct native pixel centres count once each.
Run locally from the viewer root with the street-surveys cache.
"""

import argparse
from collections import Counter
import json
from pathlib import Path
import sys

import numpy as np

from drive_sides import locations
from vehicle_crossings import sheet


def segment(q):
    # The survey records positions relative to the proposed public opening.
    x, z, tx, tz, side, a, h = q[3:10]
    return [x, z, x + tx * a - tz * side * h, z + tz * a + tx * side * h]


def measure(page, origin, q, control=False):
    image, delta = page
    leg = segment(q)
    a, h, margin = q[8:11]
    # Keep the full approach in frame, with a distinct private section.
    # The entry may be directly on the public pavement on very small lots.
    if abs(a) > 0.354 * h or margin > h - 2.42 or margin < 0.48:
        return
    samples = locations(origin, leg, 1.46, 0.6, control)
    if samples is None:
        return
    i, j, t, u, length = samples
    if length < 5.08:
        return
    # Exclude the public sidewalk and the last part under the stair.
    inside = (t > 0.98) & (t < length - 0.68)
    core = inside & (abs(u) < 0.62)
    if not control and core.sum() < 10:
        return
    b, g, r = image[j + 1, i + 1].astype('i2').T
    light = 0.3 * b + 0.4 * g + 0.3 * r
    green = (((g - r > 5) & (g - b > 16)) | ((g - r > 0) & (g - b > 24))) & (light > 44) & (light < 196)
    mineral = (g - b < 15) & (2 * g - r - b < 19) & (abs(b - r) < 27) & (light > 56) & (light < 239)
    if not control:
        if green[core].mean() < 0.91 or mineral[core].mean() > 0.035:
            return
        strip = inside & (abs(u) < 1.23)
        if green[strip].mean() < 0.82 or mineral[strip].mean() > 0.095:
            return
        # Require a grassy opening at both ends. A green median, short
        # tree shadow or interruption in an otherwise paved lane fails.
        for mask in (
            core & (t < margin + 1.2),
            core & (t > length - 2.7),
            strip & (u < -0.51),
            strip & (u > 0.51),
        ):
            if mask.sum() < 2 or green[mask].mean() < 0.67:
                return

    heights = locations(origin, leg, 1.46, 1.0, control)
    if heights is None:
        return
    i, j, along, across, _ = heights
    lane = (along > 1.02) & (along < length - 0.76) & (abs(across) < 0.84)
    y = delta[j[lane], i[lane]]
    low = (y > -0.35) & (y < 0.36)
    if control:
        return tuple(int(v.sum()) for v in (core, green & core, mineral & core, lane, low))
    # Raised canopies and garden walls can be as green as a lawn.
    if y.size < 5 or low.mean() < 0.82 or y.max() >= 1.31:
        return
    # A compressed image may retain a green tint over a narrow bright
    # line. Require extra support if there is no finer image check.
    central = inside & (abs(u) < 0.67)
    chroma = 2 * g - r - b
    return bool(
        light[central].max() < 161
        and light[central].std() < 14
        and np.percentile(chroma[central], 10) >= 31
        and y.max() < 0.71
    )


def survey(lines, cache):
    counts = Counter()
    for line in lines:
        i, j, rows = json.loads(line)
        page = sheet(cache, f"{i}_{j}")
        counts['rows'] += len(rows)
        if page is None or page[0].shape[:2] != (2002, 2002):
            continue
        counts['pages'] += 1
        origin = np.array([i, j]) * 1200
        for q in rows:
            strict = measure(page, origin, q)
            if strict is not None:
                counts['proposals'] += 1
                yield [i, j, q, measure(page, origin, q, True), strict]
    print(counts, file=sys.stderr)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames', type=Path)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    with args.frames.open() as lines:
        for record in survey(lines, args.cache):
            print(json.dumps(record, separators=(',', ':')))
