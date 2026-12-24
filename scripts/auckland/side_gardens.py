"""Evaluate only unmeasured, generated side drives at standalone houses.

Keep the crossing survey intact. Reserve a one-fifth spatial
holdout of colour and height cells before measuring the whole side yard.
"""

import argparse
import json
from collections import Counter
from pathlib import Path

import numpy as np

from drive_sides import locations
from vehicle_crossings import sheet


def section(origin, leg, image, heights, width, rim, test):
    p = locations(origin, leg, width + 1.32, 0.6, test)
    h = locations(origin, leg, width + 1.32, 1, test)
    if p is None or h is None:
        return
    i, j, v, u, length = p
    blue, green, red = image[j + 1, i + 1].astype('f4').T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    spread = np.maximum(np.maximum(abs(blue-red), abs(green-red)), abs(green-blue))
    grass = ((green - blue >= 17) & (green - red >= 5)) | ((green - blue >= 26) & (green - red >= -3))
    grass &= (light > 44) & (light < 196)
    hard = (green - blue < 15) & (2*green - red - blue < 19)
    hard &= (light > 56) & (light < 239) & (spread < 27)
    # Exclude the first metre of road and the end of the private strip.
    core = (abs(u) < width - .12) & (v > .91) & (v < length - .68)
    inside = core & (v > max(1.14, rim+.38))
    lip = core & (v < rim + 1.64)
    shoulder = (v > max(1.14, rim)) & (v < length - .68) & (abs(u) > width) & (abs(u) < width+.98)
    i, j, a, b, _ = h
    height = heights[j, i]
    valid = np.isfinite(height) & (height < 90)
    lane = (abs(b) < width - .12) & (a > 1.04) & (a < length - .73)
    low = valid & (height > -.39) & (height < .34)
    if test:
        return [int(q.sum()) for q in (
            inside & grass, inside & hard, inside, lip & hard, lip, low & lane, lane & valid)]
    if min(core.sum(), inside.sum(), lip.sum(), lane.sum()) < 5:
        return
    if not valid[lane].all() or (light[core] <= 2).any():
        return

    def rate(m, area):
        return round(float(m[area].mean()), 3) if area.any() else -1

    l, r = inside & (u < -.27), inside & (u > .27)
    if min(rate(grass, l), rate(grass, r)) < .73 or rate(grass, shoulder) < .42:
        return False
    return (rate(grass, inside) >= .85 and rate(hard, inside) <= .08
            and rate(grass, lip) >= .46 and rate(hard, lip) <= .38
            and rate(low, lane) >= .72 and height[lane].max() <= 3.5)


def accepted(rows, survey):
    counts = Counter()
    records, checks = [], []
    for key, plans in map(json.loads, rows.open()):
        page = sheet(survey, key)
        if page is None or page[0].shape[0] != 2002:
            continue
        origin = np.array(key.split('_'), int) * 1200
        counts['pages'] += 1
        for ident, stamp, x, z, nx, nz, width, rim, length in plans:
            leg = [x, z, x+length*nx, z+length*nz]
            score = section(origin, leg, *page, width, rim, False)
            if score is not None:
                counts['sampled'] += 1
            if score:
                records.append([ident, [stamp, key]])
                checks.append(section(origin, leg, *page, width, rim, True))
    if not records or len({row[0] for row in records}) != len(records):
        raise ValueError('Missing or duplicate identifiers')
    print(counts, len(records), 'controls', np.sum(checks, axis=0))
    return sorted(records)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    entries = accepted(args.rows, args.source)
    args.output.write_text(
        '// Generated side parking strips over surveyed garden. ODbL 1.0.\n'
        '// ID, prior crossing checksum, page. See scripts/auckland/side-gardens.md.\n'
        'export default new Map([\n'
        + ',\n'.join('  ' + json.dumps(r, separators=(',', ':')) for r in entries)
        + '\n])\n'
    )
