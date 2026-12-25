"""Replay the terrace court measurements against survey and active obstacle layers."""

import argparse
import json
from pathlib import Path
import subprocess
from collections import Counter

import numpy as np
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union
from house_court_fit import cells
from loading_surfaces import heights, photo

here = Path(__file__).resolve().parent


def exclusions(s):
    def strip(p, extra):
        a, b, c, d, r = p[:5]
        return LineString([(a, b), (c, d)]).buffer(r + extra)

    reserved = []
    for _, ring in s["walls"]:
        reserved.append(Polygon(np.asarray(ring).reshape(-1, 2)).buffer(0.1))
    for ring in s["margins"]:
        reserved.append(Polygon(np.asarray(ring).reshape(-1, 2)).buffer(0.06))
    for x, z, r, _ in s["trees"]:
        reserved.append(Point(x, z).buffer(r))
    reserved.extend(strip(p, 0.02) for p in s["lots"])
    reserved.extend(strip(p, 0.03) for p in s["obstacles"])
    reserved.extend(strip(p, 0.12) for p in s["lanes"] if p[5] <= 8)
    # Other paths and drives already win the final paint. Limit overlap and
    # count only additional pavement after their full width has been removed.
    routes = unary_union([strip(p, 0) for p in s["paths"] + s["lanes"]])
    return reserved, routes


def inspect(s, row, survey):
    label = row["street"] + " " + str(s["ids"][0])
    assert row["sheet"] == s["key"] and row["owners"] == s["ids"], label
    assert not any(observed for _, _, _, observed, _ in s["entries"]), label
    image = photo(s["key"])
    dem, height = heights(s["key"], survey)
    reserved, routes = exclusions(s)
    cells60 = set()
    cells100 = set()
    polygons = []
    for j, p in enumerate(row["paving"]):
        note = f"{label} #{j}"
        assert len(p) == 8 and all(type(v) == int and 80 < v < 11920 for v in p), note
        ring = np.asarray(p).reshape(4, 2) * 0.1
        shape = Polygon(ring)
        assert shape.is_valid and shape.exterior.is_ccw and shape.equals(shape.convex_hull), note
        assert shape.area > 3 and not any(shape.intersects(q) for q in reserved), note
        assert all(
            shape.intersection(q).area < 0.18 * min(shape.area, q.area) for q in polygons
        ), note
        polygons.append(shape)
        x, z = cells(ring, 0.6)
        assert len(x) >= 14, note
        b, g, r = image[z, x].astype("i4").T
        light = 0.3 * r + 0.52 * g + 0.18 * b
        green = (2 * g - r - b > 23) | ((g - r > 6) & (g - b > 14)) | (g - b > 24)
        spread = np.maximum.reduce([r, g, b]) - np.minimum.reduce([r, g, b])
        neutral = (spread < 34) & (light > 52)
        assert not green.any() and neutral.mean() >= 0.9 and light.mean() >= 130, note
        assert np.percentile(light, 90) > 155, note
        cells60.update(zip(x, z))

        x, z = cells(ring, 1)
        ground = dem[z, x]
        above = height[z, x]
        assert len(x) >= 6 and ground.min() > 0.36 and above.min() > -0.28, note
        # A 1 m cell can straddle the pavement and an adjacent porch. Allow
        # limited mixed returns only at the very edge of a long strip.
        raised = above > 0.42
        assert above.max() <= 0.75 and raised.mean() <= 0.04, note
        for a, b in zip(x[raised], z[raised]):
            assert shape.boundary.distance(Point(a + 0.5, b + 0.5)) <= 0.30, note
        # Cross-slope and local grade are checked again in the live terrain.
        for dx, dz in [(0, 1), (1, 0)]:
            mask = np.isin(x + dx + (z + dz) * 1200, x + z * 1200)
            assert np.all(abs(ground - dem[z + dz, x + dx])[mask] < 0.30), note
        cells100.update(zip(x, z))
    surface = unary_union(polygons)
    new = surface.difference(routes)
    assert new.area > 0.6 * surface.area, label
    toes = [Point(e[:2]) for _, e, *_ in s["entries"] if e]
    return dict(
        sites=1,
        buildings=len(s["ids"]),
        parts=len(polygons),
        area=surface.area,
        new=new.area,
        colour=len(cells60),
        laser=len(cells100),
        elevated=sum(int(height[z, x] > 0.42) for x, z in cells100),
        toes=sum(surface.covers(t) for t in toes),
    )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("survey", type=Path)
    cli.add_argument("cache", type=Path)
    cli.add_argument("--reuse", action="store_true")
    cli.add_argument("--check", action="store_true")
    args = cli.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    packet = args.cache / "ground.jsonl"
    node = ["node", "--v8-pool-size=1", "--max-old-space-size=660"]
    if not args.reuse:
        with packet.open("wb") as out:
            subprocess.run(node + [here / "scan-rebuilt-ground.mjs"], check=True, stdout=out)
    sites = {}
    for line in packet.read_text().splitlines():
        s = json.loads(line)
        first = s["ids"][0]
        assert first not in sites, first
        sites[first] = s
    selected = here / "rebuilt-courts.json"
    stats = Counter()
    with (args.cache / "measurements.jsonl").open("w") as report:
        for row in json.loads(selected.read_text()):
            first = row["owners"][0]
            result = inspect(sites.pop(first), row, args.survey)
            stats.update(result)
            print(json.dumps({"id": first, **result}), file=report)
    print(dict(stats))
    subprocess.run(
        node
        + [here / "register-rebuilt-courts.mjs", selected]
        + (["--check"] if args.check else []),
        check=True,
    )


if __name__ == "__main__":
    main()
