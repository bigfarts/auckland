"""Rebuild street and skyline proposals from classified 2024 roof returns."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
from pathlib import Path
import gzip
import json

import laspy
import numpy as np
import shapely as sh
from scipy.spatial import cKDTree

from roof_facet_fit import encode, predict, report, solve


def prepare(manifest, source, cache):
    cache.mkdir(exist_ok=True)
    tiles = []
    for key in manifest["tiles"]:
        file = source / (key + ".laz")
        out = cache / (key + ".npz")
        with laspy.open(file) as f:
            x, y, _ = f.header.mins
            u, v, _ = f.header.maxs
            tiles.append([key, x - 1756000, 5919600 - v, u - 1756000, 5919600 - y])
        if not out.is_file():
            building_points(file, out)
    return tiles


def building_points(source, out):
    with laspy.open(source, laz_backend=laspy.LazBackend.Lazrs) as stream:
        parts = []
        for block in stream.chunk_iterator(300000):
            mask = (np.asarray(block.classification) == 6) & (
                np.asarray(block.number_of_returns) == 1
            )
            if mask.any():
                parts.append(
                    np.column_stack(
                        [
                            (np.asarray(block.x)[mask] - 1756000),
                            (5919600 - np.asarray(block.y)[mask]),
                            np.asarray(block.z)[mask],
                        ]
                    )
                )
        xyz = np.vstack(parts) if parts else np.empty((0, 3))
        data = np.rint(xyz * 1000).astype(np.int32)
        # Store the survey precision. Don't round a return to the next 1 m cell.
        np.savez_compressed(out, xyz=data)
        return len(data)


def candidates(files, src):
    cells = defaultdict(list)
    for path, x, z, u, v in files:
        for i in range(int((x - 100) // 1200), int((u + 100) // 1200) + 1):
            for j in range(int((z - 100) // 1200), int((v + 100) // 1200) + 1):
                cells[f"{i}_{j}"].append((path, x, z, u, v))
    rows = defaultdict(list)
    for line in open(src):
        key = line.split('"', 2)[1]
        if key not in cells:
            continue
        off = np.array(key.split("_"), int) * 1200
        for id, stamp, k, base, wall, top, fit, named, ring, voids in json.loads(line)[
            1
        ]:
            if (
                id <= 0
                or not ring
                or named
                or fit == 2
                or voids
                or k not in (1, 2, 3, 4, 5, 6, 9)
            ):
                continue
            p = np.reshape(ring, (-1, 2)) * 0.1 + off
            a, b = p.min(0)
            c, d = p.max(0)
            for file, x, z, u, v in cells[key]:
                if a - 0.01 < x or b - 0.01 < z or c + 0.01 > u or d + 0.01 > v:
                    continue
                g = sh.Polygon(p)
                if g.is_valid and 38 < g.area < 1800:
                    rows[file].append([key, id, stamp, base, k, wall, top, fit, ring])
                break
    return rows


def samples(rows, inventory, cache):
    eligible = {item[1] for items in rows.values() for item in items}
    old = {}
    with gzip.open(inventory, "rt") as f:
        for line in f:
            key, raw = json.loads(line)
            for r in raw:
                if r[0] in eligible:
                    old[r[0]] = r
    for tile, objects in rows.items():
        path = cache / (tile + ".npz")
        src = np.load(path)["xyz"]
        points = src * 0.001
        tree = cKDTree(points[:, :2])
        for key, id, stamp, base, k, wall, top, fit, ring in objects:
            if id not in old:
                continue
            q = old[id]
            if q[1] != ring or q[2] != base or q[5] != k or q[3] != wall or q[4] != top:
                continue
            off = np.array(key.split("_"), int) * 1200
            P = np.reshape(ring, (-1, 2)) * 0.1
            p = P + off
            lo, hi = p.min(0), p.max(0)
            ids = tree.query_ball_point(
                (lo + hi) * 0.5, np.max(hi - lo) * 0.5 + 0.01, p=np.inf
            )
            if len(ids) < 250:
                continue
            cloud = src[ids]
            g = sh.Polygon(p).buffer(-0.58)
            sel = sh.contains_xy(g, cloud[:, 0] * 0.001, cloud[:, 1] * 0.001)
            cloud = cloud[sel]
            groups = (cloud[:, 0] // 1000 + 3 * (cloud[:, 1] // 1000)) % 5
            local = cloud - np.array([off[0] * 1000, off[1] * 1000, base * 100])
            if len(local) < 265 or len(local) < g.area * 3.9:
                continue
            yield tile, key, q, local, groups


def controls(manifest, cache):
    # Cross-sheet sites and atypical high returns. Match a complete archived
    # building record again in the packer before any model is installed.
    for key, fid, tiles, (base, wall, top), (k, n, style), ring, kind in manifest[
        "controls"
    ]:
        offset = np.array(key.split("_"), int) * 1200
        data = np.vstack([np.load(cache / (tile + ".npz"))["xyz"] for tile in tiles])
        p = sh.Polygon(np.reshape(ring, (-1, 2)) * 0.1 + offset)
        inside = sh.contains_xy(p.buffer(-0.58), data[:, 0] * 0.001, data[:, 1] * 0.001)
        cloud = data[inside]
        group = (cloud[:, 0] // 1000 + 3 * (cloud[:, 1] // 1000)) % 5
        X = (cloud - np.array([offset[0] * 1000, offset[1] * 1000, base * 100])) * 0.001
        q = [fid, ring, base, wall, top, k, n, style]
        m = solve(q, X[group < 3], True)
        if not m:
            raise ValueError(fid)
        m["kind"] = kind
        yield [key, fid, None, "survey", encode(q, m)], q, X, group


def export(options):
    meta = json.loads(Path(__file__).with_suffix(".json").read_text())
    work = options.output
    work.mkdir(exist_ok=True)
    cache = work / "returns"
    tiles = prepare(meta, options.tiles, cache)
    rows = candidates(tiles, options.pages)
    counts = Counter(eligible=sum(map(len, rows.values())))
    offers = []

    def save(entry, q, xyz, fold):
        for group, stream in [(3, guard), (4, test)]:
            pts = xyz[fold == group].copy()
            pts[:, 2] += q[2] * 0.1
            if not len(pts):
                raise ValueError(entry[1])
            print(
                json.dumps([q[0], np.round(pts, 3).tolist()], separators=(",", ":")),
                file=stream,
            )
        offers.append(entry[:5])

    with gzip.open(work / "guard.gz", "wt") as guard, gzip.open(
        work / "test.gz", "wt"
    ) as test:
        for tile, key, q, raw, fold in samples(rows, options.inventory, cache):
            counts["supported"] += 1
            X = raw * 0.001
            train = X[fold < 3]
            if len(train) < 160 or np.sum(fold == 3) < 25:
                continue
            d = abs(train[:, 2] - predict(q, train[:, :2]))
            if np.mean(np.minimum(d, 0.85)) < 0.156 or np.mean(d > 0.215) < 0.24:
                continue
            if np.mean(train[:, 2] < 2.12) > 0.058:
                continue
            counts["screened"] += 1
            fit = report(key, q, tile, X, fold)
            if fit:
                counts["passed"] += 1
                save(fit, q, X, fold)
        for job in controls(meta, cache):
            counts["additional"] += 1
            save(*job)
    assert len({e[1] for e in offers}) == len(offers)
    with (work / "all.jsonl").open("w") as dst:
        for entry in sorted(offers):
            print(json.dumps(entry, separators=(",", ":")), file=dst)
    print(counts)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument(
        "tiles", type=Path, help="2024 raw tile directory, for example BA32_3615.laz"
    )
    parser.add_argument(
        "pages", type=Path, help="Active footprint and grade inventory in pages.jsonl"
    )
    parser.add_argument(
        "inventory", type=Path, help="gzip stream from roof-wing-rows.mjs --facets"
    )
    parser.add_argument("output", type=Path)
    export(parser.parse_args())
