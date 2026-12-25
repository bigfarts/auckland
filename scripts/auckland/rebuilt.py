"""Verify the mapped replacement sites and fit their roofs. See rebuilt.md."""
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path
import sys
import numpy as np
import rasterio as rio
import shapely as sh

from replacement_sites import TYPES, photo, polygon, tiles

roof = import_module("inferred-groups")


def source_ways(path, sites):
    wanted = {way for site in sites for way, _ in site["ways"]}
    assert len(wanted) == sum(len(s["ways"]) for s in sites)
    out = {}
    with gzip.open(path) as stream:
        for line in stream:
            if int(line.split(b",", 1)[0].strip(b" [")) not in wanted:
                continue
            way, ring, tags = json.loads(line)
            assert way not in out and ring[0] == ring[-1]
            assert tags["building"] in TYPES and "building:part" not in tags
            assert not any(tags.get(k) for k in ("name", "construction", "amenity"))
            assert tags.get("building:levels", "2") in ("", "2")
            out[way] = [(round((x - 1756000) * 10), round((5919600 - z) * 10))
                        for x, z in ring[:-1]]
    assert set(out) == wanted
    return out


def alignment(current, h, x, z, learn):
    # One rigid translation per redevelopment. Keep all measured gaps and
    # shared walls. The reporting group cannot move the proposed outlines.
    sh.prepare(current)

    def score(dx, dz):
        inside = sh.contains_xy(current, x - dx, z - dz)
        return int(np.sum((inside != h) & learn)) + .75 * np.hypot(dx, dz), dx, dz

    _, dx, dz = min(score(i * .5, j * .5) for i in range(-4, 5) for j in range(-4, 5))
    _, dx, dz = min(score(dx + i * .1, dz + j * .1) for i in range(-4, 5) for j in range(-4, 5))
    return [round(dx * 10), round(dz * 10)]


def height_controls(surface, x, z, previous, active, after, check):
    # An unsupported strip can be a fence or the return of a lower roof.
    # Recheck the outer plan at two additional height thresholds on the
    # held cells. At 4.45 m a two-storey outline must also beat the same
    # development shifted two metres along each cardinal direction.
    for name, limit in (("lower", 1.60), ("upper", 4.45)):
        high = surface >= limit
        changed = (previous != active) & check
        old = int(np.sum(changed & (previous != high)))
        new = int(np.sum(changed & (active != high)))
        assert old > new
        yield name, (old, new)
    high = surface >= 4.45
    score = int(np.sum(check & (active != high)))
    for dx, dz in ((-2, 0), (2, 0), (0, -2), (0, 2)):
        moved = sh.contains_xy(after, x-dx, z-dz)
        wrong = int(np.sum(check & (moved != high)))
        assert score < wrong
        yield "displaced", (wrong, score)


def coverage(key, before, unshifted, after, shift, survey, index, block):
    # Read the same window from the surface and terrain, in local metres.
    i, j = map(int, key.split("_"))
    a, b, c, d = np.rint(sh.total_bounds([before, unshifted])).astype(int)
    assert min(a, b, 1200 - c, 1200 - d) > 10
    layers = []
    for kind in ("dem", "dsm"):
        with rio.open(survey / kind / index[key]) as src:
            u = 1756000 + i * 1200 + a - 5 - round(src.bounds.left)
            v = round(src.bounds.top) - 5919600 + j * 1200 + b - 5
            cells = src.read(1, window=rio.windows.Window(u, v, c-a+10, d-b+10), masked=True)
            assert not np.any(cells.mask) and np.min(cells) > -50
            layers.append(cells.data)
    z, x = np.mgrid[b-5:d+5, a-5:c+5]
    learn = (x + 3 * z) % 5 < 4
    x, z = x + .5, z + .5
    tall = layers[1] - layers[0] >= 2.21
    assert alignment(unshifted, tall, x, z, learn) == shift

    def mask(p, inset=0):
        return sh.contains_xy(p.buffer(-inset) if inset else p, x, z)

    previous, active = mask(before), mask(after)
    assert np.mean(tall[active]) >= .94
    assert np.mean(tall[mask(after, .65)]) >= .975
    gain = mask(after, .65) & ~mask(before, -.32)
    lost = mask(before, .65) & ~mask(after, -.32)
    assert gain.sum() >= 8 and np.mean(tall[gain]) >= .92
    assert lost.sum() >= 10 and np.mean(~tall[lost]) >= .60
    for label, sample, ratio in (("fit", learn, 2), ("check", ~learn, 1.6)):
        changed = sample & (previous != active)
        old = int(np.sum(changed & (previous != tall)))
        new = int(np.sum(changed & (active != tall)))
        assert old > ratio * new
        yield label, (old, new)
    if block:
        yield from height_controls(layers[1] - layers[0], x, z, previous, active, after, ~learn)


def bearing(p):
    edges = np.diff(np.asarray(p.exterior.coords), axis=0)
    theta = np.angle(edges[:, 0] + 1j * edges[:, 1])
    angle = np.angle(np.sum(np.exp(4j * theta) * np.linalg.norm(edges, axis=1)**2)) * .25
    return round(np.degrees(angle) * 4) * .25


def appearance(key, outline, group, xy, local, lean):
    image = photo(key)

    def rgb(q):
        x, z = np.floor(q / .6).astype(int).T + 1
        return image[z, x].astype(float)

    pixels = rgb(xy + np.clip(local[:, None], 0, 11) * lean)
    r, g, b = pixels.T
    assert np.mean((g > r * 1.06) & (g > b * 1.062) & (g - r > 7)) <= .05
    # Only exposed eaves contribute optical evidence. A neighbouring
    # mapped unit on the same ridge does not supply an outside sample.
    ring = np.asarray(sh.orient_polygons(outline).exterior.coords)
    hits = total = 0
    shift = np.median(local) * np.asarray(lean)
    for a, b in zip(ring, ring[1:]):
        length = np.linalg.norm(b - a)
        if length < 1:
            continue
        normal = (b-a)[::-1] * [1, -1] / length
        axis = np.linspace(a, b, int(np.ceil(length / .66)) + 2)[1:-1]
        inside, outside = axis - .97 * normal, axis + 1.11 * normal
        ok = sh.contains_xy(outline, *inside.T) & ~sh.contains_xy(group, *outside.T)
        if ok.any():
            delta = np.mean(abs(rgb(inside[ok] + shift) - rgb(outside[ok] + shift)), axis=1)
            hits += int(np.sum(delta > 17))
            total += len(delta)
    assert total >= 7 and hits >= .43 * total
    r, g, b = np.rint(np.median(pixels, axis=0)).astype(int)
    return int(r * 65536 + g * 256 + b), hits, total


def rebuild(site, ways, survey, index, checks, report):
    key = site["sheet"]
    i, j = map(int, key.split("_"))
    delta = site["shift"]
    old = [polygon(r) for r in site["old"]]
    original = [np.asarray(ways[k]) - [i * 12000, j * 12000] for k, _ in site["ways"]]
    before = sh.union_all(old)
    unshifted = sh.union_all([sh.Polygon(q * .1) for q in original])
    plans = [sh.Polygon((q + delta) * .1) for q in original]
    after = sh.union_all(plans)
    block = bool(site.get("block"))
    assert len(plans) >= len(old) >= (1 if block else 2)
    assert any(row[0] > 0 for row in site["old"])
    assert all(count >= 1 for _, count in site["ways"])
    assert all(p.is_valid and p.area >= 37 for p in plans)
    assert abs(after.area - sum(q.area for q in plans)) < 1e-5
    for k, q in enumerate(plans):
        for p in plans[:k]:
            assert p.distance(q) >= .85 or p.intersection(q).length >= 3.2
    for name, (a, b) in coverage(key, before, unshifted, after, delta, survey, index, block):
        report[name + "_before"] += a
        report[name + "_after"] += b
    rows = []
    changed = total = 0
    for p, (way, addresses) in zip(plans, site["ways"]):
        params = dict(site, angle=bearing(p))
        xy, dem, h, bucket = roof.readings(params, p, survey, index)
        inside = sh.contains_xy(p.buffer(-.65), *xy.T)
        learn, held = inside & (bucket < 4), inside & (bucket == 4)
        local = h - dem
        assert learn.sum() >= 15 and held.sum() >= 4 and np.ptp(dem[inside]) <= 2.02
        assert np.mean(local >= 2.08) >= .936 and np.mean(local[inside] >= 2.08) >= .963
        assert 5 <= np.median(local[learn]) <= 8.5
        _, base, wall, peak, form, pitch, errors = roof.fit(params, p, 2, xy, dem, h, learn)
        assert 46 <= wall <= 76
        assert errors[learn].mean() < .32 and errors[held].mean() < .40
        tone, a, b = appearance(key, p, after, xy[inside], local[inside], site["lean"])
        total += b
        changed += a
        checks[-way] = np.column_stack([xy[held], h[held]]).round(4).tolist()
        ring = np.rint(np.array(p.exterior.coords[:-1]) * 10).astype(int).ravel().tolist()
        attached = addresses > 1 or any(p != q and p.distance(q) < .01 for q in plans)
        record = [-way, ring, base, wall, peak, tone, 2 if attached else 1, 2, form]
        if pitch:
            record += ["", [], [], pitch]
        rows.append(record)
    assert changed > .65 * total
    print(site["street"], len(old), len(rows), site["count"], sum(n for _, n in site["ways"]))
    report.update(old=len(old), homes=len(rows), edge=changed, attempts=total)
    return rows


def verify_history(sites, atlas):
    # Check against the pre-change active inventory and independent LINZ
    # join. No positive source ID or date transfers to a new OSM shape.
    expected = {r[0]: (s["sheet"], r[1]) for s in sites for r in s["original"][0]}
    additions = {-way for s in sites for way, _ in s["ways"]}
    counts = Counter()
    with (atlas / "pages.jsonl").open() as rows:
        for key, page in map(json.loads, rows):
            for fid, stamp, *_ in page:
                assert fid not in additions
                if fid in expected:
                    assert (key, stamp) == expected[fid]
                    counts[fid] += 1
    assert counts == Counter(expected.keys())
    sources = set()
    with (atlas / "matched.jsonl").open() as data:
        for fid, stamp, _, year, *fields in map(json.loads, data):
            if fid in expected:
                assert stamp == expected[fid][1] and year == 2017
                assert fields[-1] >= 9800 and fid not in sources
                sources.add(fid)
    assert sources == {k for k in expected if k > 0}


def main(source, survey, target, validation, atlas=None):
    sites = json.loads(Path(__file__).with_name("rebuilt.json").read_text())
    if atlas is not None:
        verify_history(sites, atlas)
    ways = source_ways(source, sites)
    index = tiles(survey)
    checks = {}
    report = Counter()
    groups = [rebuild(s, ways, survey, index, checks, report) for s in sites]
    target.write_text(json.dumps(groups))
    validation.write_text(json.dumps(checks))
    print(report)


if __name__ == "__main__":
    main(*map(Path, sys.argv[1:]))
