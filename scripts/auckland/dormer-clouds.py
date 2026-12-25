"""Extract single class-6 roof returns. Short-lived cache stays outside the viewer."""

from collections import defaultdict
from pathlib import Path
from argparse import ArgumentParser
import json
import numpy as np
import shapely as sh


def survey(path):
    groups = defaultdict(list)
    for tile, page, stamp, drop, r in map(json.loads, path.open()):
        ring = np.reshape(r[1], (-1, 2)) * 0.1
        if max(np.ptp(ring, axis=0)) > 60:
            continue
        origin = np.array(page.split("_"), int) * 1200 + ring.min(0)
        flags = (tile, page, stamp, drop, r)
        groups[tile].append((origin, ring - ring.min(0), flags))
    return groups


def roof(ring, drop, r):
    # Match the clipped ridge envelopes and eave drop from architecture-ridges.js.
    data = r[12]
    angle = data[0] * np.pi / 720
    c, s = np.cos(angle), np.sin(angle)
    basis = np.array([[c, s], [-s, c]])
    pitches, directions = [], []
    for slope, peak, lo, hi, axis in np.reshape(data[1:], (-1, 5)):
        along, across = basis if slope > 0 else basis[::-1]
        grade = abs(slope) * 0.01
        crest = (r[3] + peak) * 0.1
        edge = ring @ along
        faces = []
        for side in (1, -1):
            normal = side * across
            at = side * axis * 0.1
            faces.append([*(normal * grade), crest - at * grade])
            if grade >= 0.45 and peak >= 16:
                directions.append((normal, at, grade, crest))
        if lo * 0.1 > edge.min() + 0.052:
            faces.append([*(along * grade), crest - lo * 0.1 * grade])
        if hi * 0.1 < edge.max() - 0.052:
            faces.append([*(-along * grade), crest + hi * 0.1 * grade])
        pitches.append(np.array(faces))

    def height(xz):
        y = np.full(len(xz), r[3] * 0.1 - drop)
        for p in pitches:
            y = np.maximum(y, (xz @ p[:, :2].T + p[:, 2]).min(axis=1))
        return y

    return height, directions


def groups(xz):
    # Keep all returns from the same square decimetre together.
    cell = np.floor(xz * 10).astype(int)
    return (cell[:, 0] + 3 * cell[:, 1]) % 5


def scan(tile, rows):
    import laspy as lp

    features = (
        lp.DecompressionSelection.base()
        .decompress_z()
        .decompress_classification()
        .decompress_point_source_id()
    )
    with lp.open(tile, laz_backend=lp.LazBackend.Lazrs, decompression_selection=features) as stream:
        x0, y0, _ = stream.header.mins
        x1, y1, _ = stream.header.maxs
        low = np.array([x0 - 1756000, 5919600 - y1])
        high = np.array([x1 - 1756000, 5919600 - y0])
        bounds = [(a, a + ring.max(0), record[4]) for a, ring, record in rows]
        if any((a < low - 0.1).any() or (b > high + 0.1).any() for a, b, _ in bounds):
            raise ValueError("Inconsistent survey tile " + str(tile))
        points = defaultdict(list)
        for part in stream.chunk_iterator(200000):
            keep = (part.number_of_returns == 1) & (part.classification == 6)
            if not keep.any():
                continue
            x = np.asarray(part.x)[keep] - 1756000
            z = 5919600 - np.asarray(part.y)[keep]
            y = np.asarray(part.z)[keep]
            strip = part.point_source_id[keep]
            for a, b, r in bounds:
                test = (x > a[0]) & (x < b[0]) & (z > a[1]) & (z < b[1])
                near = test & (y > 0.1 * r[2]) & (y < 0.1 * r[2] + 28)
                if near.any():
                    raw = np.column_stack([x[near] - a[0], z[near] - a[1], y[near] - 0.1 * r[2]])
                    mm = np.column_stack((np.rint(raw * 1000), strip[near])).astype(np.uint16)
                    points[r[0]].append(mm)
    for _, ring, (_, _, _, drop, r) in rows:
        if r[0] not in points:
            continue
        cloud = np.vstack(points[r[0]])
        xy = cloud[:, :2] * 0.001
        polygon = sh.Polygon(ring)
        if not polygon.is_valid:
            continue
        inside = sh.contains_xy(polygon.buffer(-0.11), *xy.T)
        cloud = cloud[inside]
        train = groups(xy[inside]) < 3
        if train.sum() < 130:
            continue
        height, _ = roof(ring, drop, r)
        error = cloud[train, 2] * 0.001 - height(cloud[train, :2] * 0.001)
        if (error > 0.5).sum() >= 16 and (error > 0.94).sum() >= 6:
            yield str(r[0]), cloud


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("sites", type=Path)
    parser.add_argument("las", type=Path)
    parser.add_argument("cache", type=Path)
    parser.add_argument("tiles", nargs="*")
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True)
    for key, rows in sorted(survey(args.sites).items()):
        if args.tiles and key not in args.tiles:
            continue
        target = args.cache / (key + ".npz")
        if not target.exists():
            arrays = dict(scan(args.las / (key + ".laz"), rows))
            np.savez_compressed(target, **arrays)
            print(key, len(rows), len(arrays), target.stat().st_size, flush=True)
