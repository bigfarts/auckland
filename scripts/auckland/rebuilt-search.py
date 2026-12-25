"""Find potential replacements in a pre-change outline audit. See rebuilt.md.

The resulting IDs are proposals for survey review. No viewer files are written.
A new way can cross an old parcel boundary or touch a row whose other members
lie entirely outside the old footprint. Discover the full group before fitting.
"""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path

import numpy as np
import shapely as sh

from replacement_sites import load, polygons

here = Path(__file__).parent


def pages(path):
    with path.open() as src:
        yield from map(json.loads, src)


def prospective(atlas):
    # A weak outer edge also includes trees and close neighbours.
    # It is a search hint, never authorization to remove the footprint.
    for key, samples in pages(atlas / "laser.jsonl"):
        ids = {fid for fid, _, total, valid, high, _, pairs, _, drops, *_ in samples
               if fid > 0 and valid >= max(35, total*.95)
               and (high < .91*valid or not pairs or drops < .48*pairs)}
        if ids:
            yield key, ids


def discover(page, low, ways, addresses, active, reviewed):
    if not page or not ways or not addresses:
        return
    old = polygons([(r[0], r[8]) for r in page])
    new = polygons(ways)
    a, b = sh.area(old), sh.area(new)
    mapped = sh.is_valid(old)
    valid = sh.is_valid(new)
    permitted = {i for i, r in enumerate(page) if mapped[i] and not r[7] and not r[9]
                 and r[6] != 2 and 15 <= a[i] <= 840 and r[2] in (1, 2, 9)
                 and (r[0] > 0 or -1e12 < r[0] < -1e11 and r[0] not in reviewed)}
    seed = {i for i in permitted if page[i][0] in low and 56 <= a[i] < 840}
    if not seed:
        return
    allowed = {i for i, row in enumerate(ways) if valid[i] and 30 < b[i] < 815
               and -row[0] not in active and row[3] in ("", "1", "2", "3")}
    plans, proposals = sh.STRtree(old), sh.STRtree(new)
    points = sh.STRtree(sh.points(addresses))
    _, close = proposals.query(old[sorted(seed)], predicate="intersects")
    pending = allowed.intersection(close)
    used = set()
    while pending:
        current = {pending.pop()}
        former = set()
        stack = list(current)
        # Alternate crossing the old and new outlines, including touching
        # party walls. A protected member rejects the entire group.
        while stack and len(current) <= 21 and former <= permitted and current <= allowed:
            j = stack.pop()
            more = set(proposals.query(new[j], predicate="dwithin", distance=.25))
            for i in plans.query(new[j], predicate="intersects"):
                if i in former or mapped[i] and new[j].intersection(old[i]).area < .14:
                    continue
                former.add(i)
                if i in permitted:
                    more.update(k for k in proposals.query(old[i], predicate="intersects")
                                if k not in current and
                                (not valid[k] or old[i].intersection(new[k]).area >= .14))
            stack.extend(more - current)
            current.update(more)
        pending -= current
        if (not former & seed or former & used or not former <= permitted or not current <= allowed
                or len(former) > len(current) or len(current) > 21):
            continue
        # These coarse, unaligned measurements are only for narrowing
        # discovery. The replay uses a surveyed translation for the group.
        before = sh.union_all(old[sorted(former)])
        incoming = new[sorted(current)]
        after = sh.union_all(incoming)
        overlap = before.intersection(after).area
        gain, loss = after.area - overlap, before.area - overlap
        if gain < 24 or loss < 20 or overlap < 12 or gain+loss < .45*overlap:
            continue
        if len(current) == 1 and gain+loss < 66 or sum(sh.area(incoming))-after.area > .03:
            continue
        x, z, u, v = before.bounds
        if min(x, z, 1200-u, 1200-v) <= 11:
            continue
        if any(not len(points.query(p, predicate="dwithin", distance=1.8)) for p in incoming):
            continue
        known = set(points.query(before, predicate="intersects"))
        covered = set(points.query(after, predicate="intersects"))
        if not covered or len(known - covered) > 1:
            continue
        if set(plans.query(after, predicate="dwithin", distance=.11999)) - former:
            continue
        if any(p.distance(q) < .85 and p.intersection(q).length < 3.2
               for j, p in enumerate(incoming) for q in incoming[:j]):
            continue
        used.update(former)
        # An isolated extra way must independently pass the same address,
        # clearance, height and optical tests. Never add a neighbour by ID.
        nearby = set()
        for j in proposals.query(after, predicate="dwithin", distance=11):
            if j in allowed and j not in current and len(points.query(new[j], predicate="intersects")):
                if not len(plans.query(new[j], predicate="intersects")):
                    nearby.add(j)
        yield ([page[i][0] for i in sorted(former)], [ways[i][0] for i in sorted(current)],
               [ways[i][0] for i in sorted(nearby)])


def run(atlas, cache, target, verify):
    low = dict(prospective(atlas))
    active = {r[0] for _, rows in pages(atlas / "pages.jsonl") for r in rows if r[0] < 0}
    reviewed = {r["id"] for r in json.loads((here / "inferred-groups.json").read_text())}
    expected = {(s["sheet"], frozenset(q[0] for q in s["old"])): set(q[0] for q in s["ways"])
                for s in json.loads((here / "rebuilt.json").read_text()) if s.get("block")}
    counts = Counter()
    with target.open("w") as dst:
        for key, page in pages(atlas / "pages.jsonl"):
            ways = cache / "ways" / (key + ".json.gz")
            source = cache / "sources" / (key + ".json.gz")
            if key not in low or not ways.exists() or not source.exists():
                continue
            records = discover(page, low[key], load(ways), load(source)["addresses"], active, reviewed)
            for old, new, adjacent in records:
                counts.update(groups=1, former=len(old), ways=len(new))
                dst.write(json.dumps([key, old, new, adjacent]) + "\n")
                candidate = expected.get((key, frozenset(old)))
                if candidate and set(new) <= candidate <= set(new + adjacent):
                    counts.update(confirmed=1)
                    del expected[key, frozenset(old)]
    print(counts)
    if verify:
        assert not expected, expected


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    for name in ("atlas", "cache", "target"):
        args.add_argument(name, type=Path)
    args.add_argument("--verify", action="store_true")
    run(**vars(args.parse_args()))
