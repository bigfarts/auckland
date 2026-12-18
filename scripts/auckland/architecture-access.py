"""Review stale house and shed outlines across mapped residential lanes.

  python scripts/auckland/architecture-access.py CACHE WORK
  node scripts/auckland/architecture-registration.mjs --baseline=APP \
       --changes=WORK/roads.json --access=1 --output=WORK --report=WORK/report.json

APP is a read-only checkout of 989fffb8 with the same sheet archive.
Review the evidence and skipped geometry before copying architecture-access-data.js
into src/auckland. The public table carries only plan hashes and AKV2 spans.
"""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import json

import numpy as np
import shapely as sh

plans = import_module("architecture-reconcile")


def lane(key, r):
    return sh.LineString(np.array(r[7]).reshape(-1, 2) * .05 + np.array(key) * 1200)


def conflicts(key, protected):
    rows = plans.records(key)
    roads = [r for r in rows["r"]
             if r[1] in (8, 9, 21) and not r[4] & 6 and len(r[7]) >= 4]
    if not roads:
        return
    lines = [lane(key, r) for r in roads]
    index = sh.STRtree(lines)
    neighbours = [r for r in rows["b"]
                  if -100_000_000_000 < r[0] < 0 and r[6] in (1, 2, 3) and r[0] not in protected]
    shells = [plans.polygon(key, r) for r in neighbours]
    nearby = sh.STRtree(shells)
    for r in rows["b"]:
        # No titled buildings, OSM plans, mapped roof colours, tiers, holes
        # or special structures. A lane edge grazing a wall is insufficient.
        if r[0] <= 0 or r[0] in protected or r[6] not in (1, 9) or r[5] or any(r[9:]):
            continue
        poly = plans.polygon(key, r)
        if not poly.is_valid or not 7 <= poly.area <= 520:
            continue
        hits = []
        for i in index.query(poly, predicate="dwithin", distance=6):
            line, road = lines[i], roads[i]
            radius = road[2] * .005
            if poly.distance(line) > radius + .3:
                continue
            length = poly.intersection(line).length
            cover = poly.intersection(line.buffer(radius)).area / poly.area
            if length > 1.49 or cover > .125:
                hits.append((road, line, length, cover))
        if not hits:
            continue
        hosts = [(neighbours[i], shells[i].distance(poly)) for i in
                 nearby.query(poly, predicate="dwithin", distance=22) if shells[i].area > 65]
        if hosts or any(hit[0][6] and hit[2] > 3 for hit in hits):
            hits.sort(key=lambda h: (-h[2] - 3 * h[3], h[0][0]))
            yield r, poly, hits, hosts


def evidence(survey, poly, hits):
    # Compare the footprint interior to its surroundings. A missing
    # height tile is not evidence for a clear lane. Require both nearby
    # roof / tree returns and measured low points in the neighbourhood.
    points = survey.sample(poly, .62)
    if len(points) < 4:
        points = survey.sample(poly, .26)
    if len(points) < 5:
        return
    nearby = survey.sample(poly.buffer(27) - poly.buffer(3))
    if min((nearby[:, 2] > 2.4).sum(), (nearby[:, 2] < .45).sum()) < 58:
        return
    route = sh.union_all([line.buffer(r[2] * .005) for r, line, _, _ in hits])
    inside = sh.contains_xy(route, points[:, 0], points[:, 1])
    if inside.sum() < 5:
        return
    z = points[:, 2]
    grey = points[:, 4:].mean(axis=1)
    neutral = (np.ptp(points[:, 4:], axis=1) < 23) & (grey > 88) & (grey < 220)
    return dict(cells=len(points), ground=(z < .32).mean(), low=(z < 1.7).mean(),
                tall=(z > 2.04).mean(), paving=neutral.mean(), green=plans.foliage(points).mean(),
                light=np.median(grey), overlap=inside.mean(), open_road=(z[inside] < 1.64).mean())


def disposition(road, length, cover, hosts, cells, ground, low, tall, paving, green, light,
                overlap, open_road):
    newer = [(r[6], d) for r, d in hosts if r[5]]
    estate = sum(kind == 2 for kind, _ in newer) >= 2
    if not road[6] and not any(kind in (2, 3) and d < 13 for kind, d in newer):
        return
    # An occasional car or canopy may occupy part of a named lane
    # running wholly across the old plan between new attached homes.
    between = (estate and road[6] and cover > .72 and overlap > .68 and tall < .22
               and open_road > .75 and paving > .45 and green < .12 and ground >= .18
               and cells >= 10)
    if green > .13 or light < 80 or paving < .34 or tall > .11 or low < .83:
        if not between:
            return
    if (length > 3.8 and (cover > .32 or length > 8) and overlap > .12 and open_road > .76
            and (paving > .4 or ground > .74) and (ground > .44 or estate)):
        return "crossing"
    if (estate and cover > .18 and low > .98 and ground > .66 and paving > .74
            and overlap > .18 and open_road > .95):
        return "pad"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("work", type=Path)
    args = parser.parse_args()
    plans.cache = args.cache
    args.work.mkdir(exist_ok=True, parents=True)
    exclusions = json.loads(Path("src/auckland/structures.json").read_text())
    protected = set(exclusions["omit"] + exclusions["shelters"])
    protected.update(import_module("architecture-clearance").KEEP)
    changes, review = defaultdict(list), []
    for f in sorted(Path("Auckland-data/sheets").glob("*.js")):
        key = tuple(map(int, f.stem.split("_")))
        tests = list(conflicts(key, protected))
        if not tests:
            continue
        survey = plans.Survey(key)
        for r, poly, hits, hosts in tests:
            obs = evidence(survey, poly, hits)
            if not obs:
                continue
            road, _, length, cover = hits[0]
            how = disposition(road, length, cover, hosts, **obs)
            review.append(dict(key=f.stem, id=r[0], road=road[0], length=length,
                               cover=cover, action=how, **obs))
            if how:
                source = [road[i] for i in (0, 1, 2, 4, 7)]
                changes[f.stem].append([r[0], r[1], None, how, source])
    (args.work / "review.json").write_text(json.dumps(review) + "\n")
    (args.work / "roads.json").write_text(json.dumps(changes) + "\n")
    print(len(review), "reviewed", sum(map(len, changes.values())), "candidates")


if __name__ == "__main__":
    main()
