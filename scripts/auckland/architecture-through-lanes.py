"""Validate former footprints on unroofed through lanes.

Run from the root with the existing local DEM, nDSM and ortho cache:
 python scripts/auckland/architecture-through-lanes.py CITY_CACHE WORK [--scan]
 node scripts/auckland/architecture-registration.mjs --baseline=ORIGINAL --changes=WORK/lanes.json --lanes=1 --output=WORK

Rows in the companion file are sheet i/j, LINZ building ID, OSM way ID,
last modified date and CRC32 of the reviewed building and road. The dated
LINZ building outlines were checked visually against the 2024-25 aerials
and inspected at both ends for a continuous route. The wider diagnostic
scan only writes candidates for review. Neither an overlap with an OSM
way nor missing laser returns proves demolition.
"""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import json
import zlib

import cv2
import numpy as np
import shapely as sh

from tree_recovery import fields, keyed

access = import_module("architecture-access")
clearance = import_module("architecture-clearance")
plans = access.plans


def crossings(key, protected):
    rows = plans.records(key)
    roads = [r for r in rows["r"] if r[1] in (8, 9, 21) and not r[4] & 6 and len(r[7]) >= 4]
    if not roads:
        return
    lines = [access.lane(key, r) for r in roads]
    index = sh.STRtree(lines)
    for row in rows["b"]:
        # Only the two bare defaults, with no additional attributes.
        if row[0] <= 0 or row[0] in protected or row[3:] not in ([32, 50, 0, 1, 1, 1], [30, 30, 0, 9, 1, 0]):
            continue
        poly = plans.polygon(key, row)
        if not poly.is_valid or not 8 < poly.area < 600:
            continue
        for i in index.query(poly, predicate="intersects"):
            line, r = lines[i], roads[i]
            # The same segment must enter and leave. A stub ending at
            # a real garage or a lane skimming the wall cannot qualify.
            if (
                poly.distance(sh.Point(line.coords[0])) < 1.8
                or poly.distance(sh.Point(line.coords[-1])) < 1.8
            ):
                continue
            cuts = sh.get_parts(line.intersection(poly))
            if not len(cuts):
                continue
            cut = max(cuts, key=lambda s: s.length)
            if cut.length < max(4.5, 0.33 * np.sqrt(poly.area)):
                continue
            if line.intersection(poly.buffer(-0.51)).length < 3:
                continue
            if poly.intersection(line.buffer(r[2] * 0.005)).area < 0.12 * poly.area:
                continue
            a, b = sorted(line.project(sh.Point(p)) for p in (cut.coords[0], cut.coords[-1]))
            reach = min(a, line.length - b, 3.2)
            if (
                min(poly.distance(line.interpolate(a - reach)), poly.distance(line.interpolate(b + reach)))
                < 1.45
            ):
                continue
            yield row, r, a, b, reach


def evidence(data, road, a, b, reach):
    path, lo, ground, height, image = data
    poly = sh.Polygon(path)
    inner = poly.buffer(-0.51)
    line = sh.LineString(np.array(road[7]).reshape(-1, 2) * 0.05 - lo)
    band = line.buffer(min(1.35, road[2] * 0.005 * 0.79))
    z, x = np.indices(height.shape) + 0.5
    outline = sh.contains_xy(poly, x, z)
    inside = sh.contains_xy(inner, x, z)
    lane = inside & sh.contains_xy(band, x, z)
    halo = sh.contains_xy(poly.buffer(9), x, z) & ~sh.contains_xy(poly.buffer(2.5), x, z)
    # Minimum data support including tall returns in the surroundings.
    # An empty or very low laser page must not pass as open pavement.
    if (
        inside.sum() < 10
        or lane.sum() < 3
        or (ground[outline] < -15).any()
        or (height[halo] > 2.23).sum() < 14
    ):
        return
    top = height[inside].max()
    bare = (height[outline] < 0.32).mean()
    if top > 1.65 or bare < 0.70 or (height[lane] < 0.33).mean() < 0.85:
        return
    if (height[outline] > 1.96).mean() > 0.03 or height[outline].max() > 5:
        return

    # Independent ortho check on both the remaining plot and the route.
    z, x = (np.indices(image.shape[:2]) + 0.5) * 0.6
    plot = sh.contains_xy(inner, x, z)
    track = sh.contains_xy(band, x, z) & plot
    if track.sum() < 6 or not image[plot].min():
        return
    light = image.mean(2)
    neutral = (np.ptp(image, axis=2) < 23) & (light > 75) & (light < 222)
    blue, green, red = image.astype("f").transpose(2, 0, 1)
    foliage = (green > red * 1.035) & (green > blue * 1.09) & (green - blue > 7)
    if neutral[plot].mean() < 0.80 or neutral[track].mean() < 0.90 or foliage[plot].mean() > 0.08:
        return

    # Cross-sections ~40 cm apart inside and six per approach. Require
    # agreement with each approach separately, including ground slope.
    stations = np.r_[
        np.linspace(a - reach, a - 0.66, 6),
        np.linspace(a + 0.35, b - 0.35, max(10, int((b - a) / 0.4))),
        np.linspace(b + 0.66, b + reach, 6),
    ]
    xz = sh.get_coordinates(sh.line_interpolate_point(line, stations))
    normal = np.gradient(xz, axis=0)[:, ::-1] * [1, -1]
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 0.01)
    width = min(1.03, road[2] * 0.003)
    offsets = xz[:, None, :] + np.linspace(-width, width, 5)[None, :, None] * normal[:, None, :]
    u, v = offsets.transpose(2, 0, 1)
    rgb = cv2.remap(image, (u / 0.6 - 0.5).astype("f"), (v / 0.6 - 0.5).astype("f"), cv2.INTER_LINEAR)
    if not rgb.min():
        return
    hits = height[v.astype(int), u.astype(int)]
    grade = ground[v.astype(int), u.astype(int)]
    if hits.max() > 1.65 or (hits >= 0.70).mean() > 0.08 or abs(np.diff(grade.mean(1))).max() > 0.2:
        return
    centre = np.median(rgb[6:-6], axis=(0, 1))
    for end in (rgb[:6], rgb[-6:]):
        if (
            np.linalg.norm(centre - np.median(end, axis=(0, 1))) > 22 * np.sqrt(3)
            or (np.ptp(end, axis=2) > 26).mean() > 0.1
        ):
            return
    tone = rgb.mean(2)
    if not 85 < np.median(tone) < 215 or abs(np.median(light[plot]) - np.median(tone)) > 22:
        return
    if tone[6:-6].std() > 20 or np.abs(np.diff(np.median(tone, axis=1))).max() > 40:
        return
    return {
        k: round(float(v), 3)
        for k, v in dict(
            length=b - a, peak=top, bare=bare, paved=neutral[plot].mean(), lane=neutral[track].mean()
        ).items()
    }


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument(
        "--scan", action="store_true", help="Also report other raw candidates, including earlier corrections"
    )
    args = parser.parse_args()
    book = json.loads(Path(__file__).with_suffix(".json").read_text())
    # Original source metadata from LINZ_NZ_Building_Outlines on ArcGIS.
    assert book["capture_source_name"] == "Auckland 0.075m Urban Aerial Photos (2017)"
    assert book["capture_source_to"] == "2017-05-06"
    reviewed = {}
    for i, j, fid, way, modified, crc in book["rows"]:
        assert book["capture_source_to"] <= modified < "2025" and (i, j, fid, way) not in reviewed
        reviewed[i, j, fid, way] = crc
    structures = json.loads(Path("src/auckland/structures.json").read_text())
    protected = set(structures["omit"] + structures["shelters"]) | clearance.KEEP
    changes = defaultdict(list)
    reports = []
    keys = keyed() if args.scan else sorted({k[:2] for k in reviewed})
    remaining = set(reviewed)
    for i, j in keys:
        for row, r, a, b, reach in crossings((i, j), protected):
            key = (i, j, row[0], r[0])
            if not args.scan and key not in reviewed:
                continue
            result = evidence(fields(args.city, (i, j), row), r, a, b, reach)
            if not result:
                continue
            link = [r[0], r[1], r[2], r[4], r[7]]
            crc = zlib.crc32(json.dumps([row, link], separators=(",", ":")).encode())
            reports.append([*key, crc, result])
            if reviewed.get(key) != crc:
                continue
            remaining.remove(key)
            changes[f"{i}_{j}"].append([row[0], row[1], None, "crossing", link])
    if remaining:
        raise ValueError(f"Reviewed sources changed: {sorted(remaining)}")
    args.work.mkdir(parents=True, exist_ok=True)
    for edits in changes.values():
        edits.sort()
    (args.work / "lanes.json").write_text(json.dumps(changes, separators=(",", ":")))
    (args.work / "lane-evidence.json").write_text(json.dumps(reports, indent=1))
    print(f"{len(reports)} measured, {len(reviewed)} registered on {len(changes)} sheets")


if __name__ == "__main__":
    main()
