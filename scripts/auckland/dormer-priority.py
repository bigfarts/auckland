"""Rank unscanned laser tiles for future point-level survey. No acceptance or mesh edits."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
from collections import defaultdict
import numpy as np
import rasterio
from rasterio.windows import Window
import shapely as sh
import json

clouds = import_module("dormer-clouds")


def sheet(tile):
    code, rc = tile.split("_")
    a = (int(rc[:2]) - 1) // 10 + 1
    b = (int(rc[2:]) - 1) // 10 + 1
    return f"{code}_10000_{a:02}{b:02}.tiff"


def quality(row, src):
    # At 1 m a single elevation spike could be a vent, a tree or an
    # interpolation artefact. Look for groups above an otherwise stable
    # plane. Favour groups whose immediate neighbours return to that
    # plane and whose rise follows a small opposing pair of falls.
    origin, ring, (_, _, _, drop, r) = row
    poly = sh.Polygon(ring)
    if not poly.is_valid:
        return
    x, z = np.floor(origin).astype(int)
    w, h = np.ceil(origin + ring.max(axis=0)).astype(int) - [x, z]
    offx = int(round(x + 1756000 - src.bounds.left))
    offy = int(round(src.bounds.top - 5919600 + z))
    if offx < 0 or offy < 0 or offx + w > src.width or offy + h > src.height:
        return
    data = (
        src.read(1, window=Window(offx, offy, w, h), masked=True).astype(float).filled(np.nan)
        - r[2] * 0.1
    )
    xy = (np.mgrid[z : z + h, x : x + w].reshape(2, -1).T[:, ::-1] + 0.5) - origin
    valid = sh.contains_xy(poly.buffer(-0.22), *xy.T) & (data.ravel() > 1) & (data.ravel() < 27)
    if valid.sum() < 35:
        return
    xy = xy[valid]
    y = data.ravel()[valid]
    surface, frames = clouds.roof(ring, drop, r)
    parent = surface(xy)
    delta = y - parent
    best = 0
    for n, k, grade, crest in frames:
        if grade < 0.8 or crest < r[3] * 0.1 + 3:
            continue
        u, v = xy @ n - k, xy @ np.array([-n[1], n[0]])
        plane = (u < -0.26) & (np.abs(parent - (crest + u * grade)) < 0.04)
        if plane.sum() < 17:
            continue
        peak = plane & (delta > 0.71) & (delta < 3.12) & (y < crest + 0.35) & (y > crest - 2.6)
        if not peak.any():
            continue
        matched = plane & (np.abs(delta) < 0.39)
        consistency = matched.sum() / plane.sum()
        if consistency < 0.36:
            continue
        (ids,) = np.nonzero(peak)
        picks = []
        for i in ids:
            a = u - u[i]
            t = v - v[i]
            core = plane & (np.abs(t) < 1.35) & (a > -0.45) & (a < 2.3)
            high = core & (delta > 0.34) & (delta < 3.21)
            if high.sum() < 2:
                continue
            left = matched & (t < -1.3) & (t > -3.32) & (np.abs(a) < 1.6)
            right = matched & (t > 1.3) & (t < 3.32) & (np.abs(a) < 1.6)
            front = matched & (np.abs(t) < 1.31) & (a < -0.55) & (a > -2.25)
            rim = (min(3, left.sum()) + min(3, right.sum()) + min(2, front.sum())) / 8
            if min(left.sum(), right.sum()) < 1:
                continue
            lift = np.minimum(delta[high], 2.26).sum()
            # Compare with an approximate twin fall. This is solely
            # a ranking score. Every released slope is re-estimated
            # independently from the point cloud.
            elevation, offset = y[high], 0.85 * abs(t[high])
            crest_error = np.mean(abs(elevation - np.median(elevation + offset) + offset))
            support = np.exp(-crest_error * 2.84)
            score = lift**0.56 * min(1, 0.35 + 0.13 * high.sum()) * rim * support * consistency**0.72
            picks.append((score, u[i], v[i], y[i]))
        # Count a crest only once. Give extra priority to groups at
        # comparable depth and elevation on the same roof.
        used = []
        for q in sorted(picks, reverse=True):
            if any(abs(q[2] - p[2]) < 2.35 for p in used):
                continue
            used.append(q)
        for score, x, v0, y0 in used:
            paired = sum(
                p[0]
                for p in used
                if abs(p[2] - v0) > 2.3 and abs(p[1] - x) < 0.97 and abs(p[3] - y0) < 0.67
            )
            best = max(best, score + 0.85 * paired)
    return round(best, 4)


def rank(args):
    existing = json.loads(Path(__file__).with_name("dormer-tiles.json").read_text())
    lookup = defaultdict(list)
    for tile, rows in clouds.survey(args.sites).items():
        if tile not in existing:
            lookup[sheet(tile)].extend(rows)
    scores = defaultdict(list)
    candidates = 0
    for filename, rows in sorted(lookup.items()):
        path = args.dsm / filename
        if not path.exists():
            continue
        with rasterio.open(path) as src:
            if src.crs.to_epsg() != 2193 or src.res != (1, 1):
                raise ValueError("Unexpected grid " + filename)
            for record in rows:
                value = quality(record, src)
                if value is None:
                    continue
                candidates += 1
                if value > 0.47:
                    scores[record[-1][0]].append(value)
    # A tile with several plausible sites is a better use of the point
    # download than one highly unusual building. Cap each contribution.
    order = sorted(
        ((round(sum(min(1.4, v) for v in row), 2), tile) for tile, row in scores.items()), reverse=True
    )
    print("Scored", candidates, "plans")
    for score, tile in order[: args.limit]:
        print(tile, score, len(scores[tile]))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("sites", type=Path)
    parser.add_argument("dsm", type=Path)
    parser.add_argument("--limit", type=int, default=3)
    rank(parser.parse_args())
