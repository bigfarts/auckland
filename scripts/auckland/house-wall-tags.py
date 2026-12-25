"""Register whole-building wall evidence on current walking and distant plans.

Run python3 scripts/auckland/house-wall-tags.py CACHE/ways.gz to regenerate
src/auckland/architecture-house-wall-data.js, or add --check for a dry run.
See house-wall-tags.md for source, matching limits and exclusions.
"""
from collections import Counter, defaultdict
from pathlib import Path
from runpy import run_path
import argparse
import gzip
import json
import subprocess

import shapely as sh

ROOT = Path(__file__).resolve().parents[2]
appearance = run_path(str(Path(__file__).with_name("architecture-appearance.py")))
residential = {"house", "residential", "terrace", "detached", "semidetached_house"}
surfaces = {"brick": "archBrick", "wood": "siding", "block": "archBlock"}
legacy = {"timber": "wood", "wood": "wood", "brick": "brick", "concrete block": "block"}


def relevant(path):
    for line in gzip.open(path, "rb"):
        if b'"building"' not in line or b'"building:part"' in line:
            continue
        if not any(k in line for k in (b'"material"', b'"building:material"', b'"building:colour"')):
            continue
        w, points, tags = json.loads(line)
        use = tags.get("building")
        if use in ("roof", "no", "gazebo", None) or len(points) < 4 or points[0] != points[-1]:
            continue
        tone = appearance["paint"](tags.get("building:colour"))
        material = appearance["SURFACE"].get(tags.get("building:material"))
        # A bare material on a water tank, shrine or monument is ambiguous.
        # A residential outline with no specific wall tag is less ambiguous.
        if "building:material" not in tags and use in residential:
            material = legacy.get(tags.get("material"))
        if tone is None and material not in surfaces:
            continue
        shape = appearance["osm_shape"](points)
        if shape.is_valid and 24 <= shape.area <= 1200:
            yield w, (shape, tone, material, use, tags.get("building:levels"))


def load_sites(sources, *, all_shells=False):
    boxes = [[w, *p.bounds] for w, (p, *_) in sources.items()]
    command = ["node", "--single-threaded", "--v8-pool-size=1",
               str(Path(__file__).with_name("house-wall-rows.mjs"))]
    if all_shells:
        command.append('--all-shells')
    raw = subprocess.check_output(command, input=json.dumps(boxes).encode())
    by_way = defaultdict(list)
    for line in raw.splitlines():
        keys, x, z, ring, holes, data = json.loads(line)

        def points(path):
            return [(x+a*.1, z+b*.1) for a, b in zip(path[::2], path[1::2])]

        q = sh.Polygon(points(ring), [points(h) for h in holes or []])
        for w in keys:
            by_way[w].append((q, ring, data))
    return by_way


def match(p, sites):
    candidates = []
    for q, ring, info in sites:
        if not q.is_valid or q.area <= 0:
            return
        area = p.intersection(q).area
        # A second substantial overlap rules out merged/split plans and
        # partially overlapping buildings on either side of a sheet edge.
        if area > .18*min(p.area, q.area):
            candidates.append((q, ring, info, area))
    if len(candidates) != 1:
        return
    q, ring, info, area = candidates[0]
    if info and area > .78*max(p.area, q.area) and area > .72*(q.area+p.area-area):
        return info, ring


def pairs(sources, sites):
    # Two surveyed halves can be a single current shell. Require the
    # same residential role, storeys and wall attributes on both sides.
    halves = defaultdict(list)
    owners = Counter()
    for way, (p, tone, material, use, levels) in sources.items():
        hits = [(q, ring, info) for q, ring, info in sites[way]
                if q.is_valid and p.intersection(q).area > .18*min(p.area, q.area)]
        owners.update(info[0] for _, _, info in hits if info)
        if (use not in residential or material not in surfaces or levels not in {"1", "2", "3"}
                or len(hits) != 1 or any(not q.is_valid or q.area <= 0 for q, *_ in sites[way])):
            continue
        q, ring, info = hits[0]
        if (not info or info[9] == "shed" or str(info[3]) != levels
                or info[4] is not None or info[5] or not .30*q.area < p.area < .70*q.area):
            continue
        halves[info[0]].append((way, p, (tone, material, use, levels), q, ring, info))
    for fid, group in halves.items():
        if len(group) != 2 or owners[fid] != 2:
            continue
        (a, p, tags, q, ring, info), (b, t, other, shape, _, _) = group
        if tags != other or q != shape or not p.touches(t) or p.intersection(t).length < 3:
            continue
        merged = p.union(t)
        if merged.geom_type != "Polygon" or merged.interiors:
            continue
        if merged.intersection(q).area > .92*merged.union(q).area:
            yield sorted([a, b]), (info, ring), tags


def registered(sources, sites):
    collected = []
    matches = [(w, match(p, sites[w]), tags) for w, (p, *tags) in sources.items()]
    matches.extend(pairs(sources, sites))
    for w, candidate, (tone, material, use, levels) in matches:
        if not candidate:
            continue
        (fid, stamp, kind, n, paint, finish, i, j, salt, period), ring = candidate
        if period == "shed":
            continue
        # Bind existing whole-building observations to both representations.
        # New readings need compatible residential and storey evidence.
        compatible = levels is None or str(n) == levels
        if paint != tone and (paint is not None or not compatible or
                              not (use in residential or use == "yes" and levels)):
            tone = None
        if finish != material and (finish or not compatible or use not in residential):
            material = None
        surface = surfaces.get(material)
        if not surface and tone is None:
            continue
        form = 11 if period == "villa" else 15 if material == "brick" else 13 if period == "bungalow" else 12
        collected.append([fid, w, stamp, kind, surface, tone, i, j, salt, form if surface else None, ring])
    counts = Counter(q[0] for q in collected)
    return sorted(q for q in collected if counts[q[0]] == 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ways", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    sources = dict(relevant(args.ways))
    rows = registered(sources, load_sites(sources))
    output = ROOT / "src/auckland/architecture-house-wall-data.js"
    content = [
        "// scripts/auckland/house-wall-tags.py. NZ Building Outlines © LINZ, CC BY 4.0.",
        "// Wall evidence © OpenStreetMap contributors, ODbL 1.0. See house-wall-tags.md.",
        "// ID, way or pair, stamp, use, cladding, colour, owner cell, tenant, form, ring in dm.",
        "export const houseWalls=[",
        *("  "+json.dumps(row, separators=(",", ":"))+"," for row in rows),
        "]", ""]
    text = "\n".join(content)
    if args.check:
        if output.read_text() != text:
            raise SystemExit("Wall tags differ from the registered survey.")
    else:
        output.write_text(text)
    print(len(rows), "structures", Counter(r[4] for r in rows), sum(r[5] is not None for r in rows), "colours")


if __name__ == "__main__":
    main()
