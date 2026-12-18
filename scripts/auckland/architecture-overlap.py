"""Check for smaller, stale plans entirely enclosed by replacement buildings.

Run from the project root with the Auckland terrain / OSM cache and a
temporary directory. No source sheet is edited.

  python scripts/auckland/architecture-overlap.py CACHE WORK
  node scripts/auckland/architecture-registration.mjs --baseline=APP \
       --changes=WORK/retire.json --output=WORK --retirements=1

APP is a checkout with the present AKV2 registration, before this correction.
Copy only WORK/architecture-overlap-data.js to src/auckland after validating
the skipped ranges. The street and distant meshes share the same decisions.
"""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import gzip
import json

import numpy as np
import shapely as sh

plans = import_module('architecture-reconcile')
sheets = Path('Auckland-data/sheets')


def bounds(key, row):
    """Global decimetres, including outlines straddling a sheet seam."""
    x, z = (n * 12000 for n in key)
    u, v = row[1][::2], row[1][1::2]
    return x + min(u), z + min(v), x + max(u), z + max(v)


def owners(keys):
    mapped = defaultdict(list)
    for key in keys:
        for r in plans.records(key)['b']:
            if not -100_000_000_000 < r[0] < 0 or len(r[1]) < 6 or r[6] in (11, 12, 13):
                continue
            box = bounds(key, r)
            x, z, u, v = box
            if min(u - x, v - z) < 30 or (u - x) * (v - z) < 2800:
                continue
            for i in range(x // 12000, u // 12000 + 1):
                for j in range(z // 12000, v // 12000 + 1):
                    mapped[i, j].append((key, r, box))
    return mapped


def candidates(keys, mapped):
    """A nested plan is a candidate only. Avoid campus, tier and named splits."""
    pairs = {}
    for key in keys:
        x, z = key
        local = {}
        for i in range(x - 1, x + 2):
            for j in range(z - 1, z + 2):
                for owner, r, box in mapped.get((i, j), ()):
                    a, b, c, d = box
                    if c < x * 12000 - 960 or d < z * 12000 - 960:
                        continue
                    if a <= (x + 1) * 12000 + 960 and b <= (z + 1) * 12000 + 960:
                        local[r[0]] = owner, r, box
        if not local:
            continue
        for row in plans.records(key)['b']:
            if row[0] <= 0 or len(row[1]) < 6 or row[6] >= 8 and row[6] != 9 or any(row[9:]):
                continue
            a, b, c, d = bounds(key, row)
            if min(c - a, d - b) < 15:
                continue
            for owner, r, (l, t, u, v) in local.values():
                # Allow minor cartographic rounding, never a surviving wing.
                if a < l - 38 or b < t - 38 or c > u + 38 or d > v + 38:
                    continue
                old = plans.polygon(key, row)
                body = plans.polygon(owner, r)
                if not (old.is_valid and body.is_valid) or old.area < 7:
                    continue
                if body.area > 18000 or body.area < 2.8 * old.area:
                    continue
                if old.difference(body).area > min(1.3, .011 * old.area):
                    continue
                pairs[row[0], r[0]] = (key, row, owner, r)
    return list(pairs.values())


def tags(cache, pairs, mapped):
    """Read only the tags of likely owners and explicit building=no polygons."""
    needed = {-r[0] for _, _, _, r in pairs}
    records = {r[0]: (key, r) for page in mapped.values() for key, r, _ in page}
    tags, negative = {}, []
    with gzip.open(cache / 'ways.gz') as ways:
        for line in ways:
            fid = int(line[1:line.index(b',')])
            if fid not in needed and b'"building":"no"' not in line:
                continue
            _, points, info = json.loads(line)
            kind = info.get('building', '')
            if fid in needed:
                tags[fid] = kind
            if kind != 'no' or -fid not in records or points[0] != points[-1]:
                continue
            key, row = records[-fid]
            src = sh.Polygon([(x - 1756000, 5919600 - z) for x, z in points])
            plan = plans.polygon(key, row)
            if src.is_valid and plan.is_valid and sh.hausdorff_distance(src, plan) < .32:
                negative.append((key, row))
    return tags, negative


def roof(samples):
    raised = samples[:, 2] > 2.11
    top = samples[raised]
    if not len(top):
        return
    height = np.median(top[:, 3])
    return (raised.mean(), height, np.median(abs(top[:, 3] - height)),
            np.median(top[:, 4:], axis=0), np.ptp(np.quantile(top[:, 3], [.06, .94])))


def continuity(survey, body, old):
    """Compare the closest metre cells either side of the obsolete wall.

    A distinct ridge block, parapet, courtyard or change in roof colour can
    survive inside a broader mapped polygon. Test the actual join as well
    as the two interiors so a similar median alone cannot erase it.
    """
    p = survey.sample(body, .36)
    if not len(p):
        return
    p = p[sh.distance(old.boundary, sh.points(p[:, :2])) <= 1.75]
    inside = sh.contains_xy(old, p[:, 0], p[:, 1])
    a, b = p[inside], p[~inside]
    if len(a) < 6 or not len(b):
        return
    idx = sh.STRtree(sh.points(b[:, :2]))
    near = b[idx.nearest(sh.points(a[:, :2]))]
    span = np.linalg.norm(a[:, :2] - near[:, :2], axis=1)
    use = span <= 1.42
    if use.sum() < 6:
        return
    share = np.minimum(a[use, 2], near[use, 2]) > 2
    slope = abs(a[use, 3] - near[use, 3]) / span[use]
    delta = np.linalg.norm(a[use, 4:] - near[use, 4:], axis=1)
    return (share.mean(), np.median(slope), np.median(delta),
            np.quantile(slope, .9), np.mean((slope < .98) & (delta < 48)))


def classify(survey, key, source, owner, row, kind):
    if kind in ('', 'no', 'roof', 'ruins', 'demolished', 'proposed', 'greenhouse'):
        return
    if len(row) > 11 and row[11]:
        return
    old, body = plans.polygon(key, source), plans.polygon(owner, row)
    inner = survey.sample(old & body, .28)
    rest = survey.sample(body - old, .4)
    if len(inner) < 4 or len(rest) < 23:
        return
    a, b = roof(inner), roof(rest)
    if not a or not b:
        return
    edge = continuity(survey, body, old)
    if not edge:
        return
    raised, slope, colour, high, shared = edge
    dh = abs(a[1] - b[1])
    dc = np.linalg.norm(a[3] - b[3])
    cover = min(a[0], b[0])
    if (cover > .91 and raised > .85 and dh < 1.05 and dc < 37 and high < 1.22
            and slope < .55 and (shared > .54 or colour < 15) and a[2] < 1.1 and b[2] < 1.65):
        return 'continuous roof'
    # A much taller replacement may have entered the survey while being built.
    # Compare in NZVD metres, not height above a potentially changed ground surface.
    prior = (source[2] + source[4]) * .1
    if (kind in ('apartments', 'terrace', 'residential', 'construction') and cover > .72
            and raised > .71 and slope < .27 and shared > .45 and a[1] > prior + 2.5
            and b[1] > prior + 1.9 and row[4] >= source[4] + 13 and dh < 1):
        return 'taller replacement'
    # A row under construction may be incomplete down one side. Accept it
    # only when both sides of the join carry the same, narrowly pitched roof.
    if (kind in ('terrace', 'residential') and source[6] in (1, 2) and cover > .54
            and abs(a[0] - b[0]) < .1 and raised > .51 and high < .94 and shared > .66
            and dh < .53 and dc < 17 and max(a[4], b[4]) <= 2.6 and slope < .55):
        return 'shared terrace'


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('work', type=Path)
    args = parser.parse_args()
    plans.cache = args.cache
    args.work.mkdir(parents=True, exist_ok=True)
    keys = sorted(tuple(map(int, f.stem.split('_'))) for f in sheets.glob('*.js'))
    mapped = owners(keys)
    pairs = candidates(keys, mapped)
    kinds, negative = tags(args.cache, pairs, mapped)
    grouped = defaultdict(list)
    counts = Counter(a[0] for _, a, _, _ in pairs)
    for k, a, owner, b in pairs:
        if counts[a[0]] == 1:
            grouped[owner].append((k, a, b))
    edits = defaultdict(list)
    for k, r in negative:
        edits[k].append([r[0], r[1], None, 'no', r[10] if len(r) > 10 else []])
    for owner in sorted(grouped):
        survey = plans.Survey(owner)
        for key, a, b in grouped[owner]:
            reason = classify(survey, key, a, owner, b, kinds.get(-b[0], ''))
            if reason:
                edits[key].append([a[0], a[1], None, reason, [owner, b[0], b[1]]])
    output = {'%d_%d' % key: sorted(rows) for key, rows in sorted(edits.items())}
    (args.work / 'retire.json').write_text(json.dumps(output, separators=(',', ':')) + '\n')
    print(Counter(row[3] for rows in output.values() for row in rows))


if __name__ == '__main__':
    main()
