"""Reject infill if it competes with a surveyed feature or another proposed shell.

    python scripts/auckland/infill_clearance.py WORK
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
import base64
import gzip
import json
from pathlib import Path
import struct

import numpy as np
import shapely as sh

from frontage_profiles import parcel
from infill_fit import ROOT, page


def origin(name):
    return np.array(tuple(map(int, name.split("_")))) * 1200


def packet(path):
    d = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    trees, size = struct.unpack_from("<II", d, 12)
    obj = json.loads(d[-size:])
    stems = np.frombuffer(d, "u1", trees, len(d)-size-trees).reshape(-1, 9)
    return obj, stems[:, (0, 2)] + 256. * stems[:, (1, 3)] + .5


def bounds(rows, index, step, offset):
    paths = [r[index] for r in rows]
    boxes = np.array([[min(p[::2]), min(p[1::2]), max(p[::2]), max(p[1::2])] for p in paths])
    return sh.box(*(boxes*step + np.tile(offset, 2)).T)


def audit(work):
    data = json.loads((work/"proposals.json").read_text())
    groups = [(name, r) for name, rows in data.items() for r in rows]
    edits = [sh.Polygon(np.reshape(r[2], (-1, 2))*.1 + origin(name)) for name, r in groups]
    tree = sh.STRtree(edits)
    blocked = defaultdict(set)
    # Do not choose either of a pair of touching proposals. Keep both
    # existing returns until a shared wall can be verified independently.
    for i, j in tree.query(edits, predicate="dwithin", distance=.62).T:
        if i != j:
            blocked[j].add("pair")

    def points(label, xy, radius):
        if len(xy):
            ids = tree.query(sh.points(xy), predicate="dwithin", distance=radius)[1]
            for k in np.unique(ids):
                blocked[k].add(label)

    # Include adjacent pages: a long surveyed hall, a path crossing the
    # page boundary or a partially clipped guide may be owned next door.
    for path in sorted((ROOT/"sheets").glob("*.js")):
        name = path.stem
        zero = origin(name)
        if not len(tree.query(sh.box(*(zero-240), *(zero+1440)))):
            continue
        obj, stems = packet(path)
        houses = obj["b"]
        if houses:
            for i, j in tree.query(bounds(houses, 1, .1, zero), predicate="dwithin", distance=.62).T:
                r = houses[i]
                if r[0] == groups[j][1][0]:
                    continue
                outline = sh.Polygon(np.reshape(r[1], (-1, 2))*.1+zero)
                if not outline.is_valid or outline.distance(edits[j]) <= .62:
                    blocked[j].add("building")

        roads = [r for r in obj["r"] if not (r[4] & 6)]
        if roads:
            radii = [r[2]*.005+(.56 if r[1] <= 9 else .09) for r in roads]
            for i, j in tree.query(bounds(roads, 7, .05, zero), predicate="dwithin", distance=radii).T:
                edge = sh.LineString(np.reshape(roads[i][7], (-1, 2))*.05+zero)
                if edits[j].distance(edge) <= radii[i]:
                    blocked[j].add("access" if roads[i][1] == 21 else "road")

        lines = [r for r in obj["l"] if r[0] not in (14, 15)]
        if lines:
            for i, j in tree.query(bounds(lines, 3, .1, zero), predicate="dwithin", distance=.29).T:
                edge = sh.LineString(np.reshape(lines[i][3], (-1, 2))*.1+zero)
                if edits[j].distance(edge) <= .29:
                    blocked[j].add("linear")

        if name not in data:
            continue
        points("trunk", stems + zero, .29)
        fixed = [p[1:3] for p in obj["p"] if p[0] <= 26 or p[0] in (39, 40, 45, 53, 54, 55)]
        if fixed:
            points("point", np.asarray(fixed)*.1 + zero, .27)

        key = tuple(map(int, name.split("_")))
        if page("parcels", key).exists():
            guides = parcel(key)
            if len(guides):
                walls = sh.linestrings(guides["points"]*.05+zero)
                ids = tree.query(walls, predicate="dwithin", distance=.10)[1]
                for j in np.unique(ids):
                    blocked[j].add("parcel")

    ok, rejects = defaultdict(list), Counter()
    for i, (key, edit) in enumerate(groups):
        if i in blocked:
            rejects.update(blocked[i])
        else:
            ok[key].append(edit)
    safe = [r[0] for rows in ok.values() for r in rows]
    print(len(groups), "proposed", len(ok), "pages", len(safe), "clear", rejects)
    (work/"clear.json").write_text(json.dumps(ok, separators=(",", ":"))+"\n")
    (work/"ids.json").write_text(json.dumps(safe, separators=(",", ":"))+"\n")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    audit(parser.parse_args().work)
