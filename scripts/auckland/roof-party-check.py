"""Optional independent OSM comparison on registered terrace units."""
from pathlib import Path
from collections import Counter
import gzip
import json
import sys

import numpy as np
import shapely as sh


def units(linked=False):
    data = "architecture-link-roof-data.js" if linked else "architecture-party-data.js"
    source = Path(__file__).resolve().parents[2] / "src/auckland" / data
    for line in source.read_text().splitlines():
        if line.startswith('  "'):
            origin = np.array(list(map(int, line.split('"')[1].split('_'))))*1200
        if not line.startswith("    ["):
            continue
        fid, _, _, _, ring, zones, *extra = json.loads(line.rstrip(","))
        points = origin+np.array(ring).reshape(-1, 2)*.1
        if extra and extra[0]:
            back = extra[0][0][0]
            edge = points[(back+1) % len(points)]-points[back]
            inserted = [points[back]+edge*station/65535 for _, station in extra[0]]
            points = np.insert(points, back+1, inserted, axis=0)
        n = len(points)
        for a, b, c, d, _, _, u, v, _, *floors in zones:
            front = [i % n for i in range(a, a+(b-a) % n+1)]
            rear = [i % n for i in range(c, c+(d-c) % n+1)]
            yield fid, sh.Polygon(points[front+rear]), floors[0] if linked else np.array([u, -v], dtype=float)


def check(path):
    # Isolated audit. No observation from this file enters the fit.
    records = list(units())
    tree = sh.STRtree([p for _, p, _ in records])
    matches = [[] for _ in records]
    for row in gzip.open(path, "rb"):
        if b'"roof:orientation"' not in row:
            continue
        way, pts, t = json.loads(row)
        if (t.get("building") not in {"house", "terrace", "residential", "detached"}
                or "building:part" in t or t.get("building:levels") != "2"
                or t.get("roof:orientation") != "across" or t.get("roof:shape") != "gabled"):
            continue
        p = sh.Polygon([(x-1756000, 5919600-y) for x, y in pts])
        if not p.is_valid:
            continue
        for j in tree.query(p):
            _, q, axis = records[j]
            overlap = p.intersection(q).area/p.union(q).area
            if overlap < .67:
                continue
            spans = np.diff(np.array(p.minimum_rotated_rectangle.exterior.coords), axis=0)
            long = spans[np.argmax(np.linalg.norm(spans, axis=1))]
            angle = abs(axis @ long)/(np.linalg.norm(axis)*np.linalg.norm(long))
            matches[j].append((way, overlap, np.degrees(np.arccos(min(1., angle)))))
    direct = [items[0] for items in matches if len(items) == 1]
    count = Counter(q[0] for q in direct)
    valid = [q for q in direct if count[q[0]] == 1]
    print("Units", len(records), "unique gable tags", len(valid))
    if valid:
        print("Minimum IoU", min(q[1] for q in valid), "maximum angle", max(q[2] for q in valid))


def links(path):
    # In one linked row, several mapped parts can share one roof.
    records = list(units(True))
    tree = sh.STRtree([p for _, p, _ in records])
    matches = [[] for _ in records]
    for row in gzip.open(path, "rb"):
        if b'"building:part"' not in row:
            continue
        _, pts, tags = json.loads(row)
        if tags.get("building:levels") not in ("1", "2"):
            continue
        shape = sh.Polygon([(x-1756000, 5919600-y) for x, y in pts])
        if not shape.is_valid:
            continue
        for j in tree.query(shape):
            if shape.intersection(records[j][1]).area >= .6*shape.area:
                matches[j].append((shape, int(tags["building:levels"]), tags.get("roof:shape")))
    counts = Counter()
    overlaps = []
    for (fid, zone, storeys), parts in zip(records, matches):
        if not parts:
            continue
        union = sh.union_all([p for p, _, _ in parts])
        overlap = zone.intersection(union).area/zone.union(union).area
        if overlap < .6:
            continue
        overlaps.append(overlap)
        counts.update((storeys, levels, form) for _, levels, form in parts)
    print("Matched sections", len(overlaps), "of", len(records))
    if overlaps:
        print("Minimum IoU", min(overlaps), "model levels, mapped levels, mapped shape", counts)


def straight(path):
    source = Path(__file__).resolve().parents[2] / "src/auckland/architecture-straight-roof-data.js"
    records = []
    for line in source.read_text().splitlines():
        if line.startswith('  "'):
            origin = np.array(list(map(int, line.split('"')[1].split('_'))))*1200
        if not line.startswith("    ["):
            continue
        _, _, _, _, ring, _, cuts = json.loads(line.rstrip(","))
        points = origin+np.array(ring).reshape(-1, 2)*.1
        side = cuts[0][0]
        u = points[side+1]-points[side]
        stations = [q/65535*np.linalg.norm(u) for k, q in cuts if k == side]
        records.append((sh.Polygon(points), points[side], u/np.linalg.norm(u), stations))
    tree = sh.STRtree([p for p, *_ in records])
    matches = [[] for _ in records]
    for row in gzip.open(path, "rb"):
        if b'"roof:orientation"' not in row:
            continue
        _, pts, t = json.loads(row)
        if (t.get("building") not in {"house", "terrace", "residential", "detached"}
                or "building:part" in t or t.get("building:levels") != "2"
                or t.get("roof:orientation") != "across" or t.get("roof:shape") != "gabled"):
            continue
        house = sh.Polygon([(x-1756000, 5919600-y) for x, y in pts])
        if not house.is_valid:
            continue
        for j in tree.query(house):
            if house.intersection(records[j][0]).area >= .7*house.area:
                matches[j].append(house)
    for (plan, corner, axis, cuts), houses in zip(records, matches):
        if len(houses) < 2:
            continue
        union = sh.union_all(houses)
        overlap = union.intersection(plan).area/union.union(plan).area
        if overlap < .8:
            continue
        x = [(np.array(p.exterior.coords)-corner) @ axis for p in houses]
        intervals = sorted((min(a), max(a)) for a in x)
        boundaries = np.array([(a[1]+b[0])*.5 for a, b in zip(intervals, intervals[1:])])
        print("Mapped homes", len(houses), "IoU", overlap, "steps", len(cuts),
              "greatest offset", max(np.min(abs(t-boundaries)) for t in cuts))


if __name__ == "__main__":
    check(sys.argv[1])
    links(sys.argv[1])
    straight(sys.argv[1])
