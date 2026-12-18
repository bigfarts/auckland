"""Recover missing evidence for fence and wall *ways*, separate from
inferred lot boundaries. Run from the project root with an Auckland cache.

    python scripts/auckland/fence_profiles.py CITY_CACHE [--check]

A complete decimetre path is the key, including its layer and direction.
Only add measurements to already mapped lines. Keep all gate cuts, source
heights and building exclusions. Never guess a fence from an open field.
"""
import argparse
import base64
from dataclasses import dataclass
import gzip
import json
from pathlib import Path
from textwrap import wrap

import numpy as np
import shapely as shp

from common import E, N, SPAN, localize, metric
from frontage_profiles import sample
from sample import catalog, photo
from vectors import group, lines_by_key, qpath, shorten, what

OUTPUT = Path("src/auckland/streetscape-fence-data.js")
MATERIAL = {"dry_stone": 1, "stone": 1, "rock": 1, "brick": 2, "concrete_block": 3, "net": 5, "glass": 6, "palisade": 7}
PASTURE = 4
COLOUR = {"red": 1, "brown": 2, "gray": 3, "grey": 3, "blue": 4, "white": 5, "black": 6}


@dataclass
class Line:
    osm: int
    signature: int
    k: int
    points: np.ndarray
    length: float
    spec: str
    height: float
    material: int
    colour: int
    sample: bool
    field: bool
    verified: bool


def stamp(k, path):
    n = k
    for v in path:
        n = ((n ^ v) * 16777619) & 0xFFFFFFFF
    return n


def sensitive(tags):
    return (tags.get("landuse") in ("farmyard", "commercial", "residential", "industrial",
                                    "construction", "brownfield", "greenfield", "retail", "military")
            or tags.get("amenity") in ("hospital", "school", "college", "kindergarten",
                                       "university", "social_facility", "parking")
            or tags.get("leisure") in ("park", "pitch", "track", "playground", "stadium",
                                       "sports_centre", "golf_course"))


def lines(cache):
    # Documentary evidence supplements incomplete tags. Require the
    # original way and the complete geometry stamp. No live location
    # checks or matching by street or object name.
    source = Path(__file__).with_name("fence_sources.json")
    references = {(r["way"], r["signature"]): MATERIAL[r["construction"]]
                  for r in json.loads(source.read_text())}
    out, fields, exclude, identities = [], [], [], {}
    for raw in gzip.open(cache / "ways.gz", "rb"):
        if (b'"barrier"' not in raw and b'"landuse"' not in raw and b'"amenity"' not in raw
                and b'"leisure"' not in raw and b'"motorway' not in raw and b'"trunk' not in raw
                and b'"railway"' not in raw):
            continue
        fid, path, tags = json.loads(raw)
        closed = len(path) > 3 and path[0] == path[-1]
        if closed and tags.get("landuse") in ("meadow", "farmland"):
            shape = shp.Polygon(path)
            if shape.is_valid and shape.area > 12000:
                fields.append(shape)
        elif closed and sensitive(tags):
            shape = shp.Polygon(path)
            if shape.is_valid and shape.area > 100:
                exclude.append(shape)
        elif len(path) >= 2 and (tags.get("highway") in ("motorway", "trunk", "motorway_link", "trunk_link")
                                 or tags.get("railway") == "rail"):
            exclude.append(shp.buffer(shp.LineString(path), 15, quad_segs=2))
        k = what(tags, lines_by_key)
        if k not in (4, 5, 6) or len(path) < 2 or tags.get("tunnel") or tags.get("bridge"):
            continue
        if closed and ("building" in tags or
                       (group(tags) and ("highway" not in tags or tags.get("area") == "yes"))):
            continue
        # Match split.py and vectors.py exactly. Oversized ways are
        # clipped per page and cannot safely inherit a single profile.
        x, y = zip(*path)
        if len(path) >= 100 and max(max(x) - min(x), max(y) - min(y)) >= 1100:
            continue
        coord = qpath(localize(path, E, N))
        if len(coord) < 4:
            continue
        mark = stamp(k, coord)
        if mark in identities:
            raise ValueError(f"Ambiguous path fingerprint on {fid} and {identities[mark]}")
        identities[mark] = fid
        points = np.reshape(coord, (-1, 2)) * .1
        length = np.linalg.norm(np.diff(points, axis=0), axis=1).sum()
        spec = shorten(tags.get("fence_type") or tags.get("material") or
                       tags.get("species") or tags.get("name"), 40)
        extra = tags.get("wall:material") or tags.get("wall")
        material = 0
        if not tags.get("material") and k > 4:
            material = MATERIAL.get(extra, 0)
        elif extra == "concrete_block" and spec == "concrete":
            material = MATERIAL[extra]
        elif k == 4 and tags.get("material") == "glass" and spec == "railing":
            material = MATERIAL["glass"]
        verified = ((fid, mark) in references and not material and not tags.get("material")
                    and not tags.get("fence_type"))
        if verified:
            material = references[fid, mark]
        colour = COLOUR.get(tags.get("colour"), 0)
        height = metric(tags.get("height"), 0)
        # A crest above the lower side of a retaining wall need not be
        # the height of any wall at all. Keep these and all tagged heights.
        measure = (length >= 8 and k != 6 and not tags.get("height") and
                   not any(key in tags for key in ("shop", "layer", "building:part", "amenity")))
        field = (measure and k == 4 and length >= 33 and not spec and not colour and
                 not any(key in tags for key in ("power", "sport", "wall", "leisure", "access")))
        if measure or material or colour:
            out.append(Line(fid, mark, k, points, length, spec, height, material, colour, measure, field, verified))
    return out, shp.STRtree(fields), shp.STRtree(exclude)


def stations(line, step):
    vec = np.diff(line.points, axis=0)
    length = np.linalg.norm(vec, axis=1)
    end = np.cumsum(length)
    n = int(np.ceil(line.length / step))
    dist = (np.arange(n) + .5) * (line.length / n)
    ix = np.searchsorted(end, dist)
    direction = vec[ix] / length[ix, None]
    xy = line.points[ix+1] - direction * (end[ix] - dist)[:, None]
    return xy, direction[:, ::-1] * [-1, 1]

def blocks(coords):
    keys = np.floor(coords / SPAN).astype("i4")
    key = keys[:, 0] * 65536 + keys[:, 1]
    order = np.argsort(key, kind="stable")
    for ids in np.split(order, np.flatnonzero(np.diff(key[order])) + 1):
        yield tuple(keys[ids[0]]), ids


def green(cache, points):
    # Use only raw, valid 2 m photography. The app's replacement fill
    # colour for missing rural images must never count as real grass.
    flat = points.reshape(-1, 2)
    colour = np.zeros((len(flat), 3), dtype="u1")
    for key, ids in blocks(flat):
        u, v = flat[ids].T
        for src, name, x, z, w, h in sorted(catalog(cache)[key]):
            if src not in ("urban", "rural"):
                continue
            ix = np.flatnonzero((u >= x) & (v >= z) & (u < x+w) & (v < z+h))
            if not len(ix):
                continue
            data = photo(cache / src / (name + ".webp"))
            if data is None:
                continue
            px = data[((v[ix]-z)/2).astype("i4"), ((u[ix]-x)/2).astype("i4")]
            valid = px[:, 3] > 70
            colour[ids[ix[valid]]] = px[valid, :3]
    photo.cache_clear()
    b, g, r = colour.astype("i2").T
    return ((g > 49) & (g > r+3) & (g > b+13) & (2*g > r+b+30)).reshape(points.shape[:-1])


def surface(cache, centre, probes):
    out = np.zeros(probes.shape[:-1], dtype="f4")
    for key, ids in blocks(centre):
        out[ids] = sample(cache, key, probes[ids] - np.multiply(key, SPAN))
    return out


def grazed(cache, fields, exclude, rows):
    # One and the same flank must have mapped agricultural land and
    # aerial evidence of a large grassy opening. Probe well beyond
    # narrow berms. The opposite side may be a road or a watercourse.
    if not rows:
        return set()
    paths = np.array([shp.LineString(x.points * [1, -1] + [E, N]) for x in rows])
    # Reject the whole path if there is a conflict anywhere on it.
    conflicts = set(exclude.query(paths, predicate="dwithin", distance=3.5)[0])
    rows = [x for i, x in enumerate(rows) if i not in conflicts]
    if not rows:
        return set()
    xy, unit = map(np.concatenate, zip(*(stations(x, 9.5) for x in rows)))
    offsets = np.array([-15, -6, 6, 15])
    probes = xy[:, None] + unit[:, None] * offsets[None, :, None]
    pts = shp.points((probes * [1, -1] + [E, N]).reshape(-1, 2))
    inside = np.zeros(len(pts), bool)
    inside[fields.query(pts, predicate="within")[0]] = True
    side = inside.reshape(-1, 2, 2).all(axis=2)
    n = np.ceil([x.length / 9.5 for x in rows]).astype("i4")
    owner = np.repeat(np.arange(len(n)), n)
    keyed = np.stack([np.bincount(owner, a) / n for a in side.T], axis=1) >= .87
    use = keyed.any(axis=1)[owner]
    if not use.any():
        return set()
    low = surface(cache, xy[use], probes[use]) < .48
    grass = green(cache, probes[use])
    obs = (low & grass).reshape(-1, 2, 2)
    good = (obs & side[use, :, None]).mean(axis=2)
    visible = np.stack([np.bincount(owner[use], a, minlength=len(n)) / n for a in good.T], axis=1)
    return {x.signature for x, ok in zip(rows, (keyed & (visible > .69)).any(axis=1)) if ok}


def profiles(cache, rows):
    # Test observations spaced further apart than one raster cell. A
    # boundary crest must recur with contrast on *both* sides. Every
    # third station is reserved to confirm the estimated height.
    step = 1.13
    xy, unit = map(np.concatenate, zip(*(stations(x, step) for x in rows)))
    n = np.ceil([x.length / step for x in rows]).astype("i4")
    owner = np.repeat(np.arange(len(n)), n)
    offsets = np.array([-1.94, -.69, -.33, 0, .33, .69, 1.94])
    h = surface(cache, xy, xy[:, None] + unit[:, None] * offsets[None, :, None])
    top = h[:, 1:-1].max(axis=1)
    near = h[:, 2:-2].max(axis=1)
    flank = np.maximum(h[:, 0], h[:, -1])
    sharp = (top-flank > .34) & (near >= top-.19)
    ridge = sharp & (top >= .55) & (top <= 2.61)
    bin_id = np.rint(np.sqrt(top*128)).astype("i4").clip(0, 19)
    seq = np.arange(len(owner)) - (np.cumsum(n)-n)[owner]
    test = seq % 3 == 1
    hist = np.bincount(owner*20+bin_id, ridge & ~test, minlength=len(n)*20).reshape(-1, 20)
    # The surface cache is square-root quantized. At head height the
    # immediate neighbour of a bin is approximately 22 cm away.
    score = hist.copy()
    score[:, 1:] += hist[:, :-1] * .68
    score[:, :-1] += hist[:, 1:] * .68
    core = ridge & (np.abs(bin_id-score.argmax(axis=1)[owner]) <= 1)
    train = core & ~test

    def sums(x):
        return np.bincount(owner, x)

    count = np.maximum(1, sums(train))
    height = sums(top*train) / count
    err = np.abs(top-height[owner])
    held = core & test
    supported = (count >= 4) & (count >= (n-sums(test))*.39)
    stable = ((sums(train*err) / count < .152) & (sums(core) > .70*sums(ridge)) &
              (height >= .62) & (height <= 2.48))
    confirmed = (sums(held & (err < .265)) >= np.maximum(2, .32*sums(test)))
    # A typical open wire line will barely register between posts. Never
    # classify a narrow observed screen or high boundary as open pasture.
    light = ((sums(top < .39) > .73*n) & (sums(top > 1.43) < .105*n) &
             (sums(sharp & (near > .69)) < .16*n))
    # Never extend measurements on a short panel around a long way.
    # Every consecutive section up to ~100 m must also agree.
    divisions = np.ceil(n/88).astype("i4")
    section = ((np.cumsum(divisions) - divisions)[owner] + seq*divisions[owner]//n[owner])
    restrict = np.repeat(np.arange(len(n)), divisions)
    has_crest = np.bincount(section, core) >= .20*np.bincount(section)
    open_top = np.bincount(section, top < .39) >= .56*np.bincount(section)
    supported[restrict[~has_crest]] = False
    light[restrict[~open_top]] = False
    light &= sums(h.max(axis=1) > 0) > .1*n
    for j, row in enumerate(rows):
        ok = supported[j] and stable[j] and confirmed[j]
        dm = round(height[j]*10) if ok else 0
        if not ok and row.verified and stable[j] and confirmed[j]:
            # Even on a documented continuous barrier, require a
            # consistent typical top in every section. Allow partial
            # occlusion near a gate, vehicle or overhanging canopy.
            keep = (owner == j) & ridge
            crest = top[keep]
            mid = np.median(crest)
            parts = [crest[section[keep] == s] for s in np.flatnonzero(restrict == j)]
            if len(crest) >= .42*n[j] and all(len(p) >= 8 and abs(np.median(p)-mid) < .25 for p in parts):
                dm = round(float(mid)*10)
        yield row, dm, light[j]

def extract(cache):
    rows, fields, exclude = lines(cache)
    farms = grazed(cache, fields, exclude, [x for x in rows if x.field])
    result = {x.signature: (x.colour << 8) | (x.material << 5) for x in rows if x.material or x.colour}
    # Group rows by the source tile for a bounded working set. Probe
    # points crossing its edge still use the proper neighbouring sheets.
    by_tile = {}
    for row in rows:
        if row.sample:
            x, z = row.points.mean(axis=0)
            by_tile.setdefault((int(x//4800), int((z+26400)//7200)), []).append(row)
    for key in sorted(by_tile):
        for row, dm, low in profiles(cache, by_tile[key]):
            entry = result.get(row.signature, 0)
            if dm and dm != (13 if row.k == 4 else 11):
                entry |= dm
            elif low and not dm and row.signature in farms:
                entry |= PASTURE << 5
            if entry:
                result[row.signature] = entry
    return rows, result

def packed(records):
    # The key takes four bytes, height + construction + tint two.
    data = bytearray()
    for mark, value in sorted(records.items()):
        data.extend(mark.to_bytes(4, "little"))
        data.extend(value.to_bytes(2, "little"))
    payload = "'+\n  '".join(wrap(base64.b64encode(data).decode("ascii"), 108))
    return ("// OSM barriers and LINZ survey evidence. Rebuild with fence_profiles.py.\n"
            f"export default '{payload}'\n")


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("cache", type=Path)
    args.add_argument("--check", action="store_true")
    args.add_argument("--output", type=Path, default=OUTPUT)
    options = args.parse_args()
    rows, records = extract(options.cache)
    print(len(records), "mapped ways")
    for name, flag in [
        ("tagged construction", lambda q: q >> 5 & 7 not in (0, PASTURE)),
        ("tagged colour", lambda q: q >> 8),
        ("repeating crest", lambda q: q & 31),
        ("likely stock fence", lambda q: q >> 5 & 7 == PASTURE),
    ]:
        selected = [r for r in rows if flag(records.get(r.signature, 0))]
        print(name, len(selected), round(sum(x.length for x in selected) / 1000, 2), "km")
    text = packed(records)
    if options.check:
        if options.output.read_text() != text:
            raise SystemExit("Mismatch with " + str(options.output))
    else:
        options.output.write_text(text)


if __name__ == "__main__":
    main()
