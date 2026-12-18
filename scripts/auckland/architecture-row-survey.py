"""Check for redundant residential outlines that cross a replacement eave.

Run after architecture-overlap.py on the same source archive. MASTER is
its retire.json file. APP is the checkout used to register those same
envelopes (ab037d44). Validate every added span against the packed archive.

  python scripts/auckland/architecture-row-survey.py CACHE MASTER WORK
  node scripts/auckland/architecture-registration.mjs --baseline=APP \
       --changes=WORK/retire.json --output=WORK --retirements=1

Keep the original survey intact. Review the new pairs against the urban
aerial imagery, then use only architecture-overlap-data.js in the viewer.
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from importlib import import_module
from pathlib import Path
import json

import numpy as np
import shapely as sh

overlap = import_module("architecture-overlap")
plans = overlap.plans
ROW = {"terrace", "residential", "apartments", "houses"}
HOMES = ROW.union({"detached", "house", "semidetached_house", "yes"})


def pairs(key, protected):
    # Ignore any source with a name, upper levels or interior rings, as
    # well as shelters and footprints already reserved for other uses.
    rows = plans.records(key)["b"]
    mapped = [r for r in rows if -100_000_000_000 < r[0] < 0 and r[6] in (1, 2, 3)
              and r[0] not in protected and not any(r[10:])]
    if not mapped:
        return
    older = [r for r in rows if r[0] > 0 and r[6] in (1, 2, 9)
             and r[0] not in protected and not any(r[9:])]
    if not older:
        return
    bounds = np.array([overlap.bounds(key, r) for r in older])
    for host in mapped:
        a, b, c, d = overlap.bounds(key, host)
        near = np.flatnonzero((bounds[:, 0] < c-10) & (bounds[:, 1] < d-10)
                              & (bounds[:, 2] > a+10) & (bounds[:, 3] > b+10))
        if not len(near):
            continue
        main = plans.polygon(key, host)
        if not main.is_valid or not 64 <= main.area <= 6600:
            continue
        for i in near:
            r = older[i]
            old = plans.polygon(key, r)
            if not old.is_valid or not 9 < old.area < .75 * main.area:
                continue
            common = old.intersection(main).area
            if common >= max(6, .19 * old.area):
                yield key, r, key, host


def interior(survey, shape):
    points = survey.sample(shape, .34)
    if len(points) < 4:
        return
    green = plans.foliage(points)
    raised = (points[:, 2] > 2) & ~green
    if raised.sum() < 4:
        return
    hit = points[raised]
    z = np.quantile(hit[:, 3], [.12, .5, .88])
    return raised.mean(), z[1], z[2]-z[0], np.median(hit[:, 4:], axis=0), green.mean()


def continuous_row(survey, main, old):
    """Compare the cross-section to other bays along a straight row.

    A shared pitched roof extends across the recorded outline. Compare
    returns on the outside to matching lateral offsets at both ends of
    the row. A surviving wing or isolated outbuilding breaks that pattern.
    """
    rect = main.oriented_envelope
    edges = np.diff(np.array(rect.exterior.coords), axis=0)
    lengths = np.linalg.norm(edges, axis=1)
    height, width = lengths.max() * .5, lengths.min() * .5
    if height <= width * 1.67 or main.area < rect.area * .89:
        return False
    long = edges[lengths.argmax()] / lengths.max()
    origin = np.asarray(rect.centroid.coords[0])
    axis = np.column_stack((long, [-long[1], long[0]]))
    corners = (np.asarray(old.exterior.coords)-origin) @ axis
    extent = np.max(abs(corners), axis=0)
    if extent[0] > height-.9 or extent[1] > width+4.5:
        return False
    points = survey.sample(rect.buffer(5, join_style="mitre"))
    x, t = ((points[:, :2]-origin) @ axis).T
    other = (x > corners[:, 0].max()+.62) | (x < corners[:, 0].min()-.62)
    other &= abs(x) < height-.6
    inside = sh.contains_xy(old.buffer(-.17), points[:, 0], points[:, 1])
    outside = inside & ~sh.contains_xy(main, points[:, 0], points[:, 1])
    matches = []
    for distance, cell in zip(t[outside], points[outside]):
        reference = points[other & (abs(t-distance) < .55)]
        if len(reference) < 7:
            continue
        level = np.median(reference[:, 3])
        colour = np.median(reference[:, 4:], axis=0)
        matches.append([abs(level-cell[3]), np.linalg.norm(colour-cell[4:]),
                        cell[2] < 1.7 and np.median(reference[:, 2]) < 1.7])
    if len(matches) < max(5, .84 * outside.sum()):
        return False
    dh, dc, bare = np.array(matches).T
    shared = ((dh < 1.5) & (dc < 52)) | (bare > 0)
    return (np.median(dh) < .38 and np.quantile(dh, .8) < .77
            and np.median(dc) < 39 and shared.mean() > .75)


def classify(survey, key, r, host, kind):
    if kind not in HOMES or len(r[1]) > 24 or host[4]+9 < r[4]:
        return
    main, old = plans.polygon(key, host), plans.polygon(key, r)
    contact = main.intersection(old)
    if not .035*main.area < old.area < .7*main.area or contact.area < max(8, .34*old.area):
        return
    joint = interior(survey, contact)
    rest = interior(survey, main-old)
    shared = overlap.continuity(survey, main, old)
    if not joint or not rest or not shared:
        return
    cover, slope, delta, steep, same = shared
    if cover < .85 or slope > .46 or delta > 29 or same < .62:
        return
    if (joint[0] < .76 or rest[0] < .63 or joint[2] > 2.25 or joint[4] > .09
            or rest[4] > .06 or joint[3].mean() < 53):
        return
    difference = abs(joint[1]-rest[1])
    if difference > 1.17 or np.linalg.norm(joint[3]-rest[3]) > 44:
        return
    if (kind in ROW and difference < .83 and same > .63 and rest[0] > .75
            and continuous_row(survey, main, old)):
        return "row"
    if steep > 1.34 or rest[0] < .77 or difference > .93:
        return

    # A very small overrun at an otherwise matching eave is distinct
    # from a substantial surviving wing. For larger disagreements insist
    # on low, unplanted ground, progressively farther from the main wall.
    def remainder(distance):
        return survey.sample(old-main.buffer(distance, join_style="mitre"), .28)

    edge = remainder(0)
    outer = remainder(1.08)
    if (contact.area > .7*old.area and old.area-contact.area < .065*main.area
            and len(outer) < 3 and (len(edge) <= 6 or (edge[:, 2] > 2.08).mean() < .29)):
        return "edge"
    if (contact.area <= .38*old.area or len(edge) < 6 or (edge[:, 2] < 1.73).mean() <= .57
            or (edge[:, 2] > 2.08).mean() >= .32 or plans.foliage(edge).mean() >= .06):
        return
    if len(outer) > 3 and ((outer[:, 2] < 1.73).mean() <= .8 or (outer[:, 2] > 2.08).mean() >= .16):
        return
    clear = remainder(2.1)
    if not len(clear) or (clear[:, 2] < 1.73).mean() >= .8:
        return "court"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("master", type=Path)
    parser.add_argument("work", type=Path)
    args = parser.parse_args()
    args.work.mkdir(exist_ok=True, parents=True)
    plans.cache = args.cache
    edits = json.loads(args.master.read_text())
    fixed = json.loads(Path("src/auckland/structures.json").read_text())
    keep = set(fixed["omit"] + fixed["shelters"])
    keep.update(import_module("architecture-clearance").KEEP)
    keep.update(r[0] for rows in edits.values() for r in rows)
    candidates = [pair for page in sorted(overlap.sheets.glob("*.js"))
                  for pair in pairs(tuple(map(int, page.stem.split("_"))), keep)]
    counts = Counter(r[0] for _, r, _, _ in candidates)
    kinds, _ = overlap.tags(plans.cache, candidates, {})
    by_key = defaultdict(list)
    for key, r, _, host in candidates:
        if counts[r[0]] == 1 and kinds.get(-host[0]) in HOMES:
            by_key[key].append((r, host))
    added = Counter()
    for key in sorted(by_key):
        survey = plans.Survey(key)
        for r, host in by_key[key]:
            reason = classify(survey, key, r, host, kinds[-host[0]])
            if reason:
                change = [r[0], r[1], None, reason, [key, host[0], host[1]]]
                edits.setdefault("%d_%d" % key, []).append(change)
                added[reason] += 1
    out = {name: sorted(rows) for name, rows in sorted(edits.items())}
    (args.work/"retire.json").write_text(json.dumps(out, separators=(",", ":"))+"\n")
    print(added)


if __name__ == "__main__":
    main()
