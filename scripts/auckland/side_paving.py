"""Assess side-strip surface colour separately from any public footpath."""

import argparse
import json
from pathlib import Path

import numpy as np

from drive_sides import locations
from vehicle_crossings import sheet


def section(origin, leg, image, heights, width, rim, test):
    p = locations(origin, leg, width + 1.32, .6, test)
    h = locations(origin, leg, width + 1.32, 1, test)
    if p is None or h is None:
        return
    i, j, v, u, length = p
    blue, green, red = image[j + 1, i + 1].astype('f4').T
    light = .24 * red + .63 * green + .13 * blue
    spread = np.maximum(np.maximum(abs(blue-red), abs(green-red)), abs(green-blue))
    grass = ((green - blue >= 17) & (green - red >= 5)) | ((green - blue >= 26) & (green - red >= -3))
    hard = (green - blue < 15) & (2*green - red - blue < 19)
    hard &= (light > 56) & (light < 239) & (spread < 27)
    core = (abs(u) < width - .12) & (v > 1.01) & (v < length - .69)
    start = rim + .44
    private = core & (v > start)
    lip = core & (v <= start)
    shoulder = (v > start) & (v < length - .69) & (abs(u) > width) & (abs(u) < width+.98)
    centre = private & (abs(u) < .34)
    left, right = private & (u < -.46), private & (u > .46)
    wheel = left | right
    i, j, a, b, _ = h
    height = heights[j, i]
    valid = np.isfinite(height) & (height < 90)
    lane = (abs(b) < width - .12) & (a > 1.04) & (a < length - .71)
    low = valid & (height > -.39) & (height < .36)
    if test:
        checks = [int(q.sum()) for q in (private & hard, private, lane & low, lane & valid,
                                         centre & grass, centre, wheel & hard, wheel)]
        checks.append(round(float(np.median(light[private])), 1) if private.any() else -1)
        return checks
    if min(private.sum(), lip.sum(), lane.sum(), left.sum(), right.sum()) < 5 or centre.sum() < 3:
        return
    if not valid[lane].all() or (light[core] <= 2).any():
        return

    def rate(m, area):
        return round(float(m[area].mean()), 3) if area.any() else -1
    def med(m, area):
        return round(float(np.median(m[area])), 1) if area.any() else -1

    thirds = [private & (k <= (v-start)*3/(length-.69-start)) &
              ((v-start)*3/(length-.69-start) < k+1) for k in range(3)]
    wheel_min = min(rate(hard, left), rate(hard, right))
    if min(rate(hard, m) for m in thirds) < .68 or wheel_min < .68:
        return
    if rate(hard, lip) < .60 or rate(grass, lip) > .19:
        return
    if rate(low, lane) < .77 or rate(low, lane & (abs(b) < .73)) < .82 or height[lane].max() > 2.63:
        return
    if rate(hard, private) < .86 or rate(grass, private) > .05:
        return
    if rate(hard, centre) < .80 or rate(grass, centre) > .09:
        return

    # The centre is continuously hard. Use only the private wheel tracks
    # for the tone. Leave the estimated finish alone under mixed light or
    # a blue cast shadow. A dark sample also needs a sunlit shoulder.
    lo, mid, hi = np.round(np.percentile(light[wheel], [16, 50, 85]), 1)
    if med(blue-red, wheel) >= 7 or med(blue-green, wheel) >= 3 or hi-lo > 50:
        return 0
    if lo > 129 and mid >= 157 and hi >= 164:
        return 1
    if lo > 103 and 123 <= mid < 157 and hi <= 171 and hi-lo < 35:
        return 2
    if lo > 64 and mid <= 122 and hi < 137 and hi-lo < 33 and rate(light > 117, shoulder) >= .36:
        return 3
    return 0


def measure(rows, survey):
    records, checks = [], []
    levels = {n: [] for n in range(4)}
    for key, plans in map(json.loads, rows.open()):
        page = sheet(survey, key)
        if page is None or page[0].shape[0] != 2002:
            continue
        origin = np.array(key.split('_'), int)*1200
        for ident, stamp, x, z, nx, nz, width, rim, length in plans:
            leg = [x, z, x+length*nx, z+length*nz]
            tone = section(origin, leg, *page, width, rim, False)
            if tone is None:
                continue
            check = section(origin, leg, *page, width, rim, True)
            records.append([ident, [stamp, key, tone]])
            checks.append(check[:8])
            levels[tone].append(check[8])
    if not records or len({row[0] for row in records}) != len(records):
        raise ValueError('Missing or duplicate identifiers')
    print('paving', len(records), 'controls', np.sum(checks, axis=0))
    for tone, sample in levels.items():
        if sample:
            print('tone', tone, len(sample), 'median', round(float(np.median(sample)), 1))
    return sorted(records)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    entries = measure(args.rows, args.survey)
    args.output.write_text(
        '// Side parking strip extent and colour from Auckland surveys. ODbL 1.0.\n'
        '// ID, previous crossing stamp, page, tone. See scripts/auckland/side-paving.md.\n'
        'export default new Map([\n'
        + ',\n'.join('  '+json.dumps(r, separators=(',', ':')) for r in entries)
        + '\n])\n'
    )
