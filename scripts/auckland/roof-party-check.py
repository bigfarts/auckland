"""Optional independent OSM comparison on registered terrace units."""
from pathlib import Path
from collections import Counter
import gzip
import json
import sys

import numpy as np
import shapely as sh


def units():
    source = Path(__file__).resolve().parents[2] / "src/auckland/architecture-party-data.js"
    for line in source.read_text().splitlines():
        if line.startswith('  "'):
            origin = np.array(list(map(int, line.split('"')[1].split('_'))))*1200
        if not line.startswith("    ["):
            continue
        fid, _, _, _, ring, zones = json.loads(line.rstrip(","))
        n = len(ring)//2
        points = origin+np.array(ring).reshape(-1, 2)*.1
        for a, b, c, d, _, _, u, v, _ in zones:
            front = [i % n for i in range(a, a+(b-a) % n+1)]
            rear = [i % n for i in range(c, c+(d-c) % n+1)]
            yield fid, sh.Polygon(points[front+rear]), np.array([u, -v], dtype=float)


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


if __name__ == "__main__":
    check(sys.argv[1])
