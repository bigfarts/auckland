"""Replay the terrace court measurements against survey and active obstacle layers."""

import argparse
import json
from hashlib import sha256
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


def grid_stamp(row, dem, height):
    digest = sha256()
    for ring in np.asarray(row["paving"]).reshape(-1, 4, 2) * 0.1:
        u, v = cells(ring, 1)
        data = np.column_stack((u, v, dem[v, u], height[v, u]))
        digest.update(data.astype("<f8").tobytes())
    return digest.hexdigest()


def pulse_stamp(row, source, grid, checks):
    values = [row["sheet"], row["owners"], row["paving"], source, grid, checks]
    return sha256(json.dumps(values, separators=(",", ":")).encode()).hexdigest()


def ground_check(row, path, dem, height):
    """Recompute registered ground support from classified returns, even under eaves."""
    import laspy
    from shapely import contains_xy

    i, j = map(int, row["sheet"].split("_"))
    rings = np.asarray(row["paving"]).reshape(-1, 4, 2) * 0.1
    a, b = rings.min(axis=(0, 1)) - 1
    c, d = rings.max(axis=(0, 1)) + 1
    raw = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for p in cloud.chunk_iterator(250000):
            x = np.asarray(p.x) - (1756000 + 1200 * i)
            z = (5919600 - 1200 * j) - np.asarray(p.y)
            keep = (p.classification == 2) & (x >= a) & (x <= c) & (z >= b) & (z <= d)
            if keep.any():
                raw.append(np.column_stack([x[keep], z[keep], np.asarray(p.z)[keep]]))
    assert raw, "No local ground returns"
    x, z, y = np.concatenate(raw).T
    checks = []
    for ring in rings:
        u, v = cells(ring, 1)
        first = third = error = 0
        for m, n in zip(u, v):
            distance = np.hypot(x - m - 0.5, z - n - 0.5)
            near = np.argsort(distance, kind="stable")[:3]
            first = max(first, distance[near[0]])
            third = max(third, distance[near[2]])
            error = max(error, abs(np.median(y[near]) - dem[n, m]))
        hits = int(contains_xy(Polygon(ring), x, z).sum())
        limits = [int(np.ceil(t * 100)) for t in [first, third, error]]
        checks.append([len(u), int((height[v, u] > 0.42).sum()), hits, *limits])
    digest = sha256()
    with path.open("rb") as f:
        for part in iter(lambda: f.read(1048576), b""):
            digest.update(part)
    source = digest.hexdigest()
    grid = grid_stamp(row, dem, height)
    return dict(source=source, grid=grid, checks=checks, stamp=pulse_stamp(row, source, grid, checks))


def pulse_checks(row, dem, height, path):
    # A stored check only applies to the same ground cells and owners.
    # Supplying the LAZ independently verifies the original observations.
    if "pulses" not in row:
        return
    registered = row["pulses"]
    checks = registered["checks"]
    assert len(checks) == len(row["paving"])
    assert len(bytes.fromhex(registered["source"])) == 32
    assert registered["grid"] == grid_stamp(row, dem, height)
    assert registered["stamp"] == pulse_stamp(row, registered["source"], registered["grid"], checks)
    if path:
        assert registered == ground_check(row, path, dem, height), row["street"]
    return checks


def inspect(s, row, survey, laz=None):
    label = row["street"] + " " + str(s["ids"][0])
    assert row["sheet"] == s["key"] and row["owners"] == s["ids"], label
    assert not any(observed for _, _, _, observed, _ in s["entries"]), label
    image = photo(s["key"])
    dem, height = heights(s["key"], survey)
    pulses = pulse_checks(row, dem, height, laz)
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
        if pulses is None:
            assert above.max() <= 0.75 and raised.mean() <= 0.04, note
            for a, b in zip(x[raised], z[raised]):
                assert shape.boundary.distance(Point(a + 0.5, b + 0.5)) <= 0.30, note
        else:
            count, high, hits, first, third, error = pulses[j]
            assert count == len(x) and high == raised.sum(), note
            assert hits >= 3 * shape.area, note
            assert 0 < first <= 80 and first <= third <= 100 and 0 <= error <= 15, note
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
    cli.add_argument("--laz", type=Path, help="Recheck raw ground returns in BB32_1427")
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
            result = inspect(sites.pop(first), row, args.survey, args.laz)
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
