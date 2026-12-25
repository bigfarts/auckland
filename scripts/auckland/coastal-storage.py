"""Recheck three low archival roofs against boat-storage tags, aerial and laser returns."""
import json
import sys
from importlib import import_module
from pathlib import Path

import numpy as np
import osmium as osm
import shapely as sh
from pyproj import Transformer

from replacement_sites import tiles

aerial = import_module("architecture-courses")
raster = import_module("roof-party").raster

# LINZ plan, archived signature, OSM amenity control, contiguous roof
# sheets between the two returns. Corners follow the NZTM wall order.
sites = {
    3832049: (133885032, 339848956, [[0, 1, 4, 5], [1, 2, 3, 4], [0, 5, 6, 7]]),
    3832053: (3962975282, 339848709, [[0, 1, 2, 3]]),
    3900859: (4182785755, 610567313, [[0, 1, 2, 3]]),
}


def check_tags(path):
    def items(kind, ids):
        return osm.FileProcessor(path, kind).with_filter(osm.filter.IdFilter(list(ids)))

    refs = {}
    for way in items(osm.osm.WAY, [s[1] for s in sites.values()]):
        assert way.tags.get("building") in ("boathouse", "yes")
        assert way.tags.get("amenity") == "boat_storage" and way.is_closed()
        refs[way.id] = [n.ref for n in way.nodes]
    assert len(refs) == len(sites)
    xy = {}
    project = Transformer.from_crs(4326, 2193, always_xy=True)
    for n in items(osm.osm.NODE, set(sum(refs.values(), []))):
        x, z = project.transform(n.location.lon, n.location.lat)
        xy[n.id] = x - 1756000, 5919600 - z
    return {k: sh.Polygon([xy[n] for n in v]) for k, v in refs.items()}


def sample(source, x, z):
    key, left, top = aerial.survey.tile(x.flat[0], z.flat[0])
    u = np.floor((x - left) / .075).astype(int)
    v = np.floor((z - top) / .075).astype(int)
    assert u.min() >= 0 and v.min() >= 0 and u.max() < 6400 and v.max() < 9600
    rgb = np.empty((len(u), 3), float)
    block = u // 512 + v // 512 * 13
    for k in sorted(set(block)):
        chip = source.chip(key, int(k % 13), int(k // 13))
        q = block == k
        rgb[q] = chip[v[q] % 512, u[q] % 512]
    return rgb


def measure(key, r, survey, grid, source, ways):
    fid, stamp, kind, base, wall, peak, _, named, points, holes = r
    digest, way, faces = sites[fid]
    assert stamp == digest and not named and not holes
    assert (kind, wall, peak) == (1, 32, 50) or kind == 9 and peak <= 23
    origin = 1200 * np.array(key.split("_"), int)
    ring = np.array(points).reshape(-1, 2) * .1 + origin
    poly = sh.Polygon(ring)
    overlap = poly.intersection(ways[way]).area / poly.union(ways[way]).area
    assert overlap > .82 and poly.is_valid and not poly.exterior.is_ccw
    regions = [sh.Polygon(ring[f]) for f in faces]
    assert all(g.convex_hull.equals(g) and not g.exterior.is_ccw for g in regions)
    assert sh.union_all(regions).equals(poly)
    assert abs(sum(q.area for q in regions) - poly.area) < 1e-5

    left, top, right, bottom = np.rint(poly.bounds).astype(int)
    z, x = np.mgrid[top:bottom, left:right] + .5
    keep = sh.contains_xy(poly.buffer(-.68), x, z)
    y, g = [raster(survey / d / grid[key], poly.bounds)[keep] - base * .1 for d in ["dsm", "dem"]]
    assert abs(np.median(g)) < .2 and np.max(abs(g)) < .62
    x, z = x[keep], z[keep]
    rgb = sample(source, x, z)
    # Isolated crown returns in the northern block. Never fit a dwelling
    # with a substantial second population, or bridge a poorly observed bay.
    roof = y <= 3
    assert roof.mean() > .85 and np.min(y) > 1.23 and np.max(y[roof]) < 2.35
    lit = roof & (rgb.min(axis=1) > 80)
    assert lit.mean() > .70 and np.median(np.ptp(rgb[lit], axis=1)) < 32
    colour = np.rint(np.median(rgb[lit], axis=0)).astype(int).tolist()

    # Constrain the four vertices of each sheet to a plane. A height
    # shared between two adjacent sheets is solved only once.
    reserve = (3 * np.floor(x) + np.floor(z)) % 4 == 0
    basis = np.c_[ring - ring[0], np.ones(len(ring))]
    design = np.zeros((len(y), len(ring)))
    constraint = []
    regions_masks = []
    for f, region in zip(faces, regions):
        m = basis[f]
        q = sh.contains_xy(region, x, z)
        regions_masks.append(q)
        assert np.sum(q & roof & reserve) >= 8 and np.sum(q & roof & ~reserve) >= 22
        local = np.c_[x[q] - ring[0, 0], z[q] - ring[0, 1], np.ones(q.sum())]
        design[np.ix_(q, f)] = local @ np.linalg.pinv(m)
        constraint.append(np.linalg.svd(m.T)[2][-1] @ np.eye(len(ring))[f])
    sub = np.linalg.svd(constraint)[2][len(faces):].T
    train = roof & ~reserve
    h = sub @ np.linalg.lstsq(design[train] @ sub, y[train], rcond=None)[0]
    mm = np.rint(h * 1000).astype(int)
    error = np.abs(design @ mm * .001 - y)
    for f, q in zip(faces, regions_masks):
        pitch = np.linalg.norm((np.linalg.pinv(basis[f]) @ h[f])[:2])
        print(fid, f, "pitch", round(pitch, 3), "height", mm[f], file=sys.stderr)
        assert .01 < pitch < .12 and np.ptp(h[f]) > .08
        for part in [train, roof & reserve]:
            e = error[q & part]
            print("error", len(e), np.mean(e).round(3), np.quantile(e, [.5, .9, 1]).round(3), file=sys.stderr)
            assert e.mean() < .085 and np.quantile(e, .90) < .15
    assert 1350 <= mm.min() and mm.max() <= 2170
    held = [[int(a - origin[0]), int(b - origin[1]), round(t + base * .1, 3)]
            for a, b, t, ok in zip(x, z, y, roof & reserve) if ok]
    print(fid, "OSM", round(overlap, 3), "rgb", colour, "returns", roof.sum(), len(y),
          "held", len(held), "error", error[roof & reserve].mean().round(3), file=sys.stderr)
    return [key, fid, base, points, mm.tolist(), faces, colour, held]


if __name__ == "__main__":
    atlas, root, pbf, *cache = map(Path, sys.argv[1:])
    grid, source = tiles(root), aerial.Source(cache)
    osm_shapes = check_tags(pbf)
    rows = [(key, r) for key, page in map(json.loads, (atlas / "pages.jsonl").open())
            for r in page if r[0] in sites]
    assert len(rows) == len(sites)
    for key, r in sorted(rows):
        print(json.dumps(measure(key, r, root, grid, source, osm_shapes), separators=(",", ":")))
