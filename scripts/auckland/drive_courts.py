"""Measure low paved shoulders beside existing drives. See drive-courts.md."""

import argparse
import base64
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import struct
import subprocess

import numpy as np
import shapely
from shapely.geometry import Polygon, LineString
from house_court_fit import cells
from loading_surfaces import heights, photo
from rebuilt_courts import exclusions

here = Path(__file__).resolve().parent


def spans(key):
    """One straight segment per way, preferring denser same-street address groups."""
    file = Path("Auckland-data/sheets", key + ".js")
    raw = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
    zone = np.frombuffer(raw, "u1", 90000, 20 + 301 * 301 * 2).reshape(300, 300)
    rows = json.loads(raw[-struct.unpack_from("<I", raw, 16)[0] :])
    anchors = rows["d"]
    if len(anchors) < 2:
        return
    X, Z = np.array([r[:2] for r in anchors]).T
    for way, k, width, _, flags, speed, _, line, *_ in rows["r"]:
        if k != 21 or width != 287 or flags & 6 or flags >> 10 & 3 or speed > 60 or way <= 0:
            continue
        ranked = []
        for a, b, c, d in zip(line[::2], line[1::2], line[2::2], line[3::2]):
            length = math.hypot(c - a, d - b) * 0.05
            if not (18.5 < length < 91 and min(a, b, c, d) > 240 and max(a, b, c, d) < 23760):
                continue
            x, z, u, v = np.array([a, b, c, d]) * 0.05
            tx, tz = (u - x) / length, (v - z) / length
            if any(
                zone[int((z + (v - z) * j * 0.2) / 4), int((x + (u - x) * j * 0.2) / 4)] != 16
                for j in range(1, 5)
            ):
                continue
            forward = (X - x) * tx + (Z - z) * tz
            cross = (X - x) * tz - (Z - z) * tx
            side = defaultdict(list)
            for j in np.flatnonzero(
                (forward > -1.25)
                & (forward < length + 1.25)
                & (abs(cross) > 2.6)
                & (abs(cross) < 15.5)
            ):
                side[anchors[j][3]].append((forward[j], cross[j]))
            rank = 0
            for group in side.values():
                if max(group)[0] - min(group)[0] < 10:
                    continue
                n = max(Counter(w > 0 for _, w in group).values())
                rank = max(rank, min(3, n))
            if rank >= 2:
                ranked.append((rank, length, a, b, c, d))
        if ranked:
            rank, length, a, b, c, d = max(ranked)
            origin = np.array([a, b]) * 0.05
            axes = np.array([[c - a, d - b], [d - b, a - c]]) * 0.05 / length
            yield way, origin, axes, length, zone


def samples(origin, axes, length, pixel):
    """Return every original pixel centre, projected along and across the segment."""
    corners = np.array([[a, b] for a in (0, length) for b in (-5, 5)]) @ axes + origin
    lo = np.floor(corners.min(axis=0) / pixel).astype(int)
    hi = np.ceil(corners.max(axis=0) / pixel).astype(int)
    i, j = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    x, z = (i + 0.5) * pixel - origin[0], (j + 0.5) * pixel - origin[1]
    along = axes[0, 0] * x + axes[0, 1] * z
    across = axes[1, 0] * x + axes[1, 1] * z
    hit = (along >= 0) & (along <= length) & (abs(across) < 5)
    return i[hit], j[hit], along[hit], across[hit]


def graded(t, d, y):
    a = np.column_stack([t - np.mean(t), d, np.ones_like(t)])
    plane = np.linalg.lstsq(a, y, rcond=None)[0]
    delta = np.abs(y - a @ plane)
    return (
        np.linalg.norm(plane[:2]) <= 0.14
        and abs(plane[1]) < 0.073
        and np.percentile(delta, 95) < 0.12
        and max(delta) < 0.23
    )


def fit(span, image, dem, above):
    way, origin, axes, length, zone = span
    i, j, t, d = samples(origin, axes, length, 0.6)
    b, g, r = image[j, i].astype("i4").T
    light = (5 * g + 3 * r + 2 * b) * 0.1
    green = (2 * g - r - b > 19) | ((g - r > 5) & (g - b > 11)) | (g - b > 21)
    neutral = ~green & ((np.maximum.reduce([r, g, b]) - np.minimum.reduce([r, g, b])) < 31)
    ok = (light >= 115) & neutral
    bright = (light > 155) & neutral
    train = (i + 2 * j) % 5 != 1
    x, z, u, v = samples(origin, axes, length, 1)
    y, h = dem[z, x], above[z, x]
    low = (y > 0.35) & (h > -0.15) & (h < 0.219) & (zone[z // 4, x // 4] == 16)
    survey = (x + 3 * z) % 5 != 1

    for sign in (-1, 1):
        a, w = d * sign, v * sign
        # Split at the first failed centre in either pass. Maximise the
        # additional area of one continuous run on this side only.
        proposals = []
        for edge in (3.55, 3.3, 3.05, 2.8, 2.55, 2.3):
            optical = (a > -0.56) & (a < edge + 0.16) & train
            laser = (w > -0.56) & (w < edge + 0.15) & survey
            cut = np.sort(np.r_[t[optical & ~ok], u[laser & ~low], 3.0, length - 3])
            left, right = np.round(cut[:-1] + 0.52, 1), np.round(cut[1:] - 0.52, 1)
            for k in np.flatnonzero(right - left >= 9):
                first, last = left[k], right[k]
                sel = optical & (t > first) & (t < last)
                hit = laser & (u > first) & (u < last)
                outside, inside = sel & (a > 1.37), sel & (a < 1.37)
                if outside.sum() < 16 or inside.sum() < 20 or (hit & (w > 1.37)).sum() < 5:
                    continue
                if bright[outside].mean() < 0.875 or bright[inside].mean() < 0.875:
                    continue
                if (
                    light[outside].std() >= 19
                    or abs(light[outside].mean() - light[inside].mean()) > 16
                ):
                    continue
                if np.percentile(light[outside], 5) < 136 or np.percentile(light[inside], 5) < 136:
                    continue
                if graded(u[hit], v[hit], y[hit]):
                    proposals.append(((last - first) * (edge - 1.435), first, last, edge))
        if not proposals:
            continue
        _, first, last, edge = max(proposals)
        # Reject the chosen shape on a withheld-cell failure. Never
        # refit at another width or slide past an obstacle.
        p = (t > first - 0.09) & (t < last + 0.09) & (a > -0.35) & (a < edge + 0.09) & ~train
        s = (u > first - 0.09) & (u < last + 0.09) & (w > -0.35) & (w < edge + 0.09) & ~survey
        if (p & (a >= 1.16)).sum() < 5 or (s & (w > 1.16)).sum() < 1:
            continue
        if (
            not low[s].all()
            or not ok[p].all()
            or bright[p].mean() < 0.82
            or bright[p & (a >= 1.16)].mean() < 0.78
        ):
            continue
        hit = (u >= first) & (u <= last) & (w > -0.35) & (w < edge)
        if not graded(u[hit], v[hit], y[hit]):
            continue

        # Reject medians, tall dividers and mixed-use lanes, even on
        # the opposite half of the original driveway.
        centre = (abs(d) < 1.435) & (t > first) & (t < last)
        lane = (abs(v) < 1.435) & (u > first) & (u < last)
        if (
            bright[centre].mean() < 0.93
            or light[centre].min() < 120
            or (~neutral[centre]).sum() > 1
            or not low[lane].all()
        ):
            continue
        high, base = max(sign * 1.18, sign * edge), min(sign * 1.18, sign * edge)
        ring = np.rint(
            (np.array([[first, high], [last, high], [last, base], [first, base]]) @ axes + origin)
            * 10
        ).astype(int)

        # Some shoulders narrow visible distances beyond the broad
        # slab. Lengthen only the inner edge. Require fresh ground in
        # the wedge and corroborating boundary cells outside it.
        for direction, station in [(-1, first), (1, last)]:
            near_end = first if direction < 0 else length - last
            limit = min((edge - 1.18) * 3.44, near_end - 1.52)
            along = (t - station) * direction
            ahead = (u - station) * direction
            for reach in np.arange(5.5, 1.29, -0.2):
                if reach > limit:
                    continue
                lip = edge - (edge - 1.18) * along / reach + 0.15
                rim = edge - (edge - 1.18) * ahead / reach + 0.15
                recent = (along >= 0) & (along < reach + 0.2)
                grid = (ahead >= 0) & (ahead < reach + 0.2)
                optical = recent & (a > -0.35) & (a < lip)
                laser = grid & (w > -0.35) & (w < rim)
                fresh = optical & (a > 1.435)
                if (fresh & train).sum() < 2 or (laser & survey & (w > 1.435)).sum() < 1:
                    continue
                if not ok[optical & train].all() or not low[laser & survey].all():
                    continue
                if bright[optical & train].mean() < 0.85:
                    continue
                boundary = recent & (a >= lip) & (a < edge + 0.7)
                bank = grid & (w >= rim) & (w < edge + 0.7)
                evidence = (boundary & train & ~ok).sum() + (bank & survey & ~low).sum()
                if evidence < 2 or not (fresh & ~train).any():
                    break
                if not ok[optical | (recent & (abs(a) < 1.435))].all():
                    break
                if not low[laser | (grid & (abs(w) < 1.435))].all():
                    break
                # Right-hand shoulders place their inner edge first.
                corner = (3 if sign > 0 else 0) if direction < 0 else (2 if sign > 0 else 1)
                point = np.array([station + direction * reach, sign * 1.18]) @ axes + origin
                ring[corner] = np.rint(point * 10)
                break

        def inside_ring(X, Z, res):
            cols, rows = cells(ring * 0.1, res)
            mask = np.isin(X + 2000 * Z, cols + 2000 * rows)
            assert mask.sum() == len(cols)
            return mask

        pc = inside_ring(i, j, 0.6)
        sc = inside_ring(x, z, 1.0)
        p, s = pc & ~train, sc & ~survey
        if p.sum() < 5 or s.sum() < 1 or bright[p].mean() < 0.78:
            continue
        if not ok[pc].all() or not low[sc].all():
            continue
        stats = dict(
            photo=int(pc.sum()),
            laser=int(sc.sum()),
            held_photo=int(p.sum()),
            held_bright=int(bright[p].sum()),
            held_laser=int(s.sum()),
        )
        yield sign * way, ring.ravel().tolist(), stats


def roof(points, above):
    poly = Polygon(np.reshape(points, (-1, 2)))
    left, top, right, bottom = poly.bounds
    if not poly.is_valid or min(left, top) < 0 or max(right, bottom) > 1200:
        return False
    x, z = np.meshgrid(
        np.arange(math.floor(left), math.ceil(right)),
        np.arange(math.floor(top), math.ceil(bottom)),
    )
    hit = shapely.contains_xy(poly, x + 0.5, z + 0.5)
    height = above[z[hit], x[hit]]
    return len(height) >= 15 and np.all(np.abs(height) < 100) and (height > 1.97).mean() >= 0.8


def clear(site, ring, above):
    shape = Polygon(np.reshape(ring, (4, 2)) * 0.1)
    assert shape.is_valid and shape.equals(shape.convex_hull) and shape.exterior.is_ccw
    reserved, routes = exclusions(site)
    if any(shape.intersects(q) for q in reserved):
        return
    neighbours = [r for r in site["lanes"] if r[6] != site["way"]]
    neighbours.extend(p for p in site["paths"] if p[5] == "walk")
    for line in neighbours:
        if shape.distance(LineString(np.reshape(line[:4], (2, 2)))) <= line[4]:
            return
    fresh = shape.difference(routes).area
    if fresh < max(6, shape.area * 0.56):
        return
    # Bind every nearby home to its current outline and independent
    # roof observations. Defer to existing front garden registrations.
    rings = dict(site["walls"])
    owners = []
    for ident, _, _, surveyed, _, kind in site["entries"]:
        if shape.distance(Polygon(np.reshape(rings[ident], (-1, 2)))) >= 10:
            continue
        if surveyed:
            return
        if kind in (1, 2):
            if ident <= -100000000000 or not roof(rings[ident], above):
                return
            owners.append(ident)
    return owners, {"area": shape.area, "additional": fresh}


def paired(a, b):
    # A drive can have a residence on only one side. Register both
    # shoulders together if they face each other for at least 8 m.
    p = np.reshape(a, (4, 2)) * 0.1
    d = p[1] - p[0]
    axis = d / np.linalg.norm(d)
    left = p @ axis
    right = (np.reshape(b, (4, 2)) * 0.1) @ axis
    return (
        min(left[1], left[2], right[1], right[2]) - max(left[0], left[3], right[0], right[3]) >= 8
    )


def measure(args, selected):
    measured = {}
    scores = {}
    count = 0
    for key in sorted(selected):
        rows = [
            row
            for row in spans(key)
            if not selected[key] or row[0] in selected[key] or -row[0] in selected[key]
        ]
        if not rows:
            continue
        count += len(rows)
        image = photo(key)
        dem, above = heights(key, args.survey)
        for row in rows:
            for side, quad, stats in fit(row, image, dem, above):
                if selected[key] and side not in selected[key]:
                    continue
                scores[key, side] = stats
                measured.setdefault(key, {}).setdefault(abs(side), {})[side] = quad
    print(count, "straight drives sampled,", len(scores), "sides supported by aerial and laser")
    return measured, scores


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("cache", type=Path)
    replay = parser.add_mutually_exclusive_group()
    replay.add_argument("--check", action="store_true")
    replay.add_argument("--discover", action="store_true")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    selected = json.loads((here / "drive-courts.json").read_text())
    if args.discover:
        selected = {p.stem: [] for p in Path("Auckland-data/detail").glob("*.js")}
    measured, scores = measure(args, selected)
    probe = args.cache / "candidates.json"
    probe.write_text(
        json.dumps(
            {
                key: [[way, list(rows.values())] for way, rows in items.items()]
                for key, items in measured.items()
            }
        )
    )
    node = ["node", "--v8-pool-size=1", "--max-old-space-size=660"]
    packet = args.cache / "ground.jsonl"
    with packet.open("w") as out:
        subprocess.run(node + [here / "scan-rebuilt-ground.mjs", probe], stdout=out, check=True)
    sites = []
    included = defaultdict(list)
    tally = Counter()
    prior = None
    for site in map(json.loads, packet.open()):
        key, way = site["key"], site["way"]
        if prior != key:
            _, above = heights(key, args.survey)
            prior = key
        owners = set()
        paving = []
        shapes = measured[key][way]
        cleared = {side: clear(site, quad, above) for side, quad in shapes.items()}
        for side, result in cleared.items():
            if not result:
                continue
            ids, areas = result
            if not ids and not (
                cleared.get(-side) and cleared[-side][0] and paired(shapes[side], shapes[-side])
            ):
                continue
            tally.update(areas)
            tally.update(scores[key, side])
            owners.update(ids)
            paving.append(shapes[side])
            included[key].append(side)
        if paving:
            sites.append(
                dict(sheet=key, street=str(way), way=way, owners=sorted(owners), paving=paving)
            )
    print(
        dict(tally),
        len(sites),
        "drives",
        len(included),
        "sheets",
        len({i for s in sites for i in s["owners"]}),
        "plans",
    )
    manifest = args.cache / "sides.json"
    manifest.write_text(json.dumps(included))
    output = args.cache / "sites.json"
    output.write_text(json.dumps(sites))
    if args.discover:
        print("Review", manifest, "and", output, "before registration.")
        return
    assert {k: sorted(v) for k, v in included.items()} == {
        k: sorted(v) for k, v in selected.items()
    }, manifest
    subprocess.run(
        node
        + [
            here / "register-rebuilt-courts.mjs",
            output,
            "--check" if args.check else "--build",
            "drives",
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
