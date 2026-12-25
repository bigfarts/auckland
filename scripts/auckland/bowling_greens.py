"""Rebuild bowling greens from a local PBF, the viewer ortho and a DEM/DSM pair."""

import argparse
import base64
from collections import Counter, defaultdict
from functools import lru_cache
from importlib import import_module
import json
import math
import os
from pathlib import Path
import struct
import subprocess

os.environ.setdefault("OSMIUM_POOL_THREADS", "1")
import cv2
import numpy as np
import osmium
from pyproj import Transformer
import rasterio
from shapely import Polygon

from replacement_sites import tiles


read_page = import_module("roof-interior").read_page
cv2.setNumThreads(1)


def pitches(source):
    """Keep pitch ways and only their nodes, including sites across a page edge."""
    refs = set()
    ways = []
    processor = osmium.FileProcessor(source, osmium.osm.WAY)
    for way in processor.with_filter(osmium.filter.TagFilter(("leisure", "pitch"))):
        if way.tags.get("sport") not in {"bowls", "croquet"}:
            continue
        if not way.is_closed() or not 4 <= len(way.nodes) <= 160:
            continue
        indices = [n.ref for n in way.nodes][:-1]
        refs.update(indices)
        ways.append((way.id, indices, dict(way.tags)))

    processor = osmium.FileProcessor(source, osmium.osm.NODE)
    nodes = {n.id: (n.lon, n.lat) for n in processor.with_filter(osmium.filter.IdFilter(list(refs)))}
    transform = Transformer.from_crs(4326, 2193, always_xy=True)
    for fid, indices, tags in ways:
        if not all(i in nodes for i in indices):
            continue
        east, north = transform.transform(*zip(*(nodes[j] for j in indices)))
        outline = np.c_[np.asarray(east) - 1756000, 5919600 - np.asarray(north)]
        x, z = np.floor(outline.mean(axis=0) / 1200).astype(int)
        if Path("Auckland-data/sheets", f"{x}_{z}.js").is_file():
            yield fid, outline.round(3), tags


def frame(outline):
    poly = Polygon(outline)
    if not poly.is_valid or poly.area < 10:
        return
    rect = poly.minimum_rotated_rectangle
    a, b, c = list(rect.exterior.coords)[:3]
    u, v = np.subtract(b, a), np.subtract(c, b)
    if np.linalg.norm(u) < np.linalg.norm(v):
        u, v = v, u
    length, width = np.linalg.norm(u), np.linalg.norm(v)
    angle = math.atan2(u[1], u[0]) % math.pi
    return (*rect.centroid.coords[0], length, width, angle, poly.area / rect.area)


def basis(angle):
    co, si = np.cos(angle), np.sin(angle)
    return np.array([[co, si], [-si, co]])


def world(f, u, v):
    return np.stack(np.broadcast_arrays(u, v), axis=-1) @ basis(f[4]) + f[:2]


@lru_cache(2)
def photo(key):
    if Path("Auckland-data/detail", key + ".js").exists():
        rgb = read_page(key, 1)
        if len(rgb) == 2002:
            return rgb


def sample(points):
    """Bilinear sample at survey pixel centres, allowing for the image gutter."""
    rgb = np.full(points.shape[:-1] + (3,), np.nan)
    origin = np.floor(points / 1200)
    for j, k in np.unique(origin.reshape(-1, 2), axis=0):
        image = photo(f"{int(j)}_{int(k)}")
        if image is None:
            continue
        mask = (origin[..., 0] == j) & (origin[..., 1] == k)
        xy = ((points[mask] - np.array([j, k]) * 1200) / .6 + .5).astype("f")
        bgr = cv2.remap(image, xy[:, 0], xy[:, 1], cv2.INTER_LINEAR)
        rgb[mask] = bgr.reshape(-1, 3)[:, ::-1]
    return rgb


@lru_cache(2)
def pair(root, name):
    dem = rasterio.open(root / "dem" / name)
    dsm = rasterio.open(root / "dsm" / name)
    assert dsm.transform == dem.transform and dem.res == (1, 1)
    return dem, dsm


def elevations(f, root, files):
    x, z, length, width, angle, _ = f
    key = f"{math.floor(x / 1200)}_{math.floor(z / 1200)}"
    if key not in files:
        return
    dem, dsm = pair(root, files[key])
    row, col = dem.index(1756000 + x, 5919600 - z)
    r = round(np.hypot(length, width) * .5) + 2
    if row < r or col < r or row + r >= dem.height or col + r >= dem.width:
        return
    window = rasterio.windows.Window(col - r, row - r, 2*r + 1, 2*r + 1)
    ground = dem.read(1, window=window)
    top = dsm.read(1, window=window)
    dz, dx = np.mgrid[-r:r+1, -r:r+1]
    east, north = dem.xy(row, col)
    local = np.stack([dx, dz], axis=-1) + [east - 1756000 - x, 5919600 - north - z]
    uv = local @ basis(angle).T
    inside = ((np.abs(uv[:, :, 0]) < length * .5 - 1.3)
              & (np.abs(uv[:, :, 1]) < width * .5 - 1.3))
    valid = (ground > -8) & (top > -8) & np.isfinite(ground + top)
    if not inside.any() or np.mean(valid[inside]) < .985:
        return
    mask = valid & inside
    grade = round(np.ptp(np.percentile(ground[mask], [5, 95])), 3)
    tall = round(float(np.mean((top - ground)[mask] > 1.5)), 4)
    return grade, tall, round(float(np.median(ground[mask])), 2)


def distance(a):
    return np.sqrt(np.sum(a*a, axis=-1))


def edges(f, rgb, dispersion):
    # 26 transects on each of +u, +v, -u, -v. Fit only on even stations.
    _, _, length, width, angle, _ = f
    steps = np.arange(-4.5, 4.51, .15)
    t = np.linspace(-.416, .416, 26)[:, None]
    u, v = length * .5 + steps + t*0, width * .5 + steps + t*0
    a, b = length * t + steps*0, width * t + steps*0
    colours = sample(world(f, np.stack([u, a, -u, a]), np.stack([b, v, b, -v])))
    if not np.isfinite(colours).all():
        return
    # The inner crop should still look like the centre, with a colour
    # transition over the next 90 cm. Penalise departures from OSM.
    inside, outside = colours[:, :, 3:-9], colours[:, :, 9:-3]
    delta = distance(inside - outside)
    near = np.minimum(distance(inside - rgb), distance(colours[:, :, :-12] - rgb))
    far = distance(outside - rgb)
    sigma = max(14, dispersion * 1.3)
    support = (delta > 17) & (near < sigma) & (far > sigma)
    score = np.minimum(54, delta) * np.exp(-np.square(near / (2*sigma)))
    score *= np.minimum(far / sigma, 1)
    score[~support] *= .37
    steps = steps[6:-6]
    signal = np.median(score[:, ::2], axis=1) * np.exp(-np.square(steps / 2.7))
    indices = np.arange(4), signal.argmax(axis=1)
    offsets = steps[indices[1]].round(3)
    fraction = support[:, ::2].mean(axis=1)[indices].round(2)
    contrast = np.median(delta[:, ::2], axis=1)[indices].round(1)
    swatch = np.median(outside[:, ::2], axis=1)[indices].round().astype(int)
    return offsets, fraction, contrast, swatch, np.median(delta[:, 1::2], axis=1)


def bank(swatches, fraction, contrast):
    tones = []
    for (r, g, b), count, strength in zip(swatches, fraction, contrast):
        if count < .54 or strength < 24:
            tones.append(0)
        elif b > r + 13 and b > g - 6:
            tones.append(3)
        elif g > 172 and min(r, b) > 140:
            tones.append(2)
        else:
            tones.append(1)
    return tones


def measure(row, root, files, candidates):
    fid, outline, tags = row
    if (tags.get("covered", "no") != "no" or tags.get("layer", "0") != "0"
            or tags.get("surface") not in (None, "grass", "artificial_turf")):
        return "other"
    f = frame(outline)
    if f is None:
        return "frame"
    x, z, length, width, angle, fill = f
    if not (23 <= length <= 43 and 10 <= width <= 42 and fill >= .954):
        return "frame"
    laser = elevations(f, root, files)
    if not laser:
        return "height"
    grade, tall, datum = laser
    if grade > .24 or tall > .009:
        return "level"

    u, v = np.mgrid[-.41:.41:21j, -.39:.39:19j]
    centre = sample(world(f, u * length, v * width))
    if not np.isfinite(centre).all():
        return "image"
    rgb = np.median(centre, axis=(0, 1))
    r, g, b = rgb
    d50, d80, d95 = np.percentile(distance(centre - rgb), [50, 80, 95]).round(2)
    if not (57 < g < 211 and g >= r-2 and g >= b+8 and 2*g >= r+b+17
            and d50 < 17 and d80 < 25 and d95 < 72):
        return "surface"
    data = edges(f, rgb, d80)
    if not data:
        return "image"
    shift, fraction, contrast, swatch, hold = data
    if (fraction >= .46).sum() < 3 and fraction.min() < .38:
        return "support"
    if contrast.min() < 17 or np.max(abs(shift)) > 2.55 or (abs(shift[fraction < .31]) > .9).any():
        return "limits"
    # Never expand the court towards a weak edge. Maintain the original bearing.
    adjust = np.where(fraction < .46, np.minimum(shift, 0), shift) - .09
    du, dv = (adjust[:2] - adjust[2:]) * .5
    long, short = adjust[:2] + adjust[2:] + [length, width]
    inside = np.prod([length, width] + np.minimum(adjust[:2], 0) + np.minimum(adjust[2:], 0))
    overlap = inside / (length*width + long*short - inside)
    if min(short, long) < 10 or math.hypot(short, long) > 62 or overlap < .834:
        return "coverage"
    if tags.get("sport") != "bowls":
        return "other sport"
    site = dict(id=fid, x=x + du*math.cos(angle) - dv*math.sin(angle),
                z=z + du*math.sin(angle) + dv*math.cos(angle), l=long, w=short, a=angle,
                tone=bank(swatch, fraction, contrast), rgb=rgb.tolist(), height=datum,
                mottled=int(d80 > 7), ratio=round(overlap, 3), grade=grade, tall=tall)
    candidates.append((site, adjust, hold))
    return "test"


def registered_frames(records):
    # The original inner trace supports the open-site check and colour.
    # A cross-checked laser step may move the walls and their adjoining
    # apron. Travel is in centimetres along each outward normal.
    for site in records:
        for row in site["greens"]:
            fid, x, z, length, width, angle, *materials = row
            shift = site.get("laserBanks", {}).get(str(fid))
            if shift:
                pos, front, neg, back = np.array(shift)*.01
                x, z = world(row[1:], (pos-neg)*.5, (front-back)*.5)
                length += pos+neg
                width += front+back
            yield [fid, round(x, 5), round(z, 5), round(length, 5), round(width, 5), angle, *materials]


def traced(row, outline, tags, root, files):
    # Some legacy plans conflate a pair of open greens with the small
    # shelters between them. Recheck the native image trace against this
    # PBF and raster set. Keep the ordinary acceptance limits unchanged.
    fid, x, z, length, width, angle, colour, tone, mottled = row
    f = x, z, length, width, angle, 1
    shape = green_ring(f)
    polygon = Polygon(outline)
    overlap = shape.intersection(polygon).area / shape.union(polygon).area
    if (tags.get("sport") != "bowls" or tags.get("covered", "no") != "no"
            or tags.get("layer", "0") != "0" or overlap < .834):
        raise ValueError(("Green mapping changed", fid))
    levels = elevations(f, root, files)
    if not levels or levels[0] > .24 or levels[1] > .009:
        raise ValueError(("Review clearance", fid))
    centre = sample(core(f))
    median = np.median(centre, axis=(0, 1))
    if (not np.isfinite(centre).all() or distance(median - colour) > 5
            or np.percentile(distance(centre - median), 80) > 12):
        raise ValueError(("Green surface changed", fid))
    # Preserve the photographed channel differences within the available
    # pigment codes, including pale or slightly bluish artificial turf.
    r, g, b = colour
    rgb = [min(g, 210) + c - g for c in (r, g, min(b, g-8))]
    return dict(id=fid, x=x, z=z, l=length, w=width, a=angle, tone=tone, rgb=rgb,
                height=levels[2], mottled=mottled, ratio=round(overlap, 3),
                grade=levels[0], tall=levels[1], native=colour)


def green_ring(f):
    u, v = f[2]*.5, f[3]*.5
    return Polygon(world(f, [-u, -u, u, u], [v, -v, -v, v]))


def core(f):
    u, v = np.mgrid[-.425:.425:30j, -.411:.411:30j]
    return world(f, u*f[2], v*f[3])


def registrations(candidates):
    # Ask the same world used by the worker about obstructions and its
    # interpolated local terrain. No generated bowls surface is a control.
    process = subprocess.run(
        ["node", str(Path(__file__).with_name("green-check.mjs"))],
        input=json.dumps([q for q, _, _ in candidates]), text=True, check=True, capture_output=True,
    )
    for (q, adjust, hold), check in zip(candidates, json.loads(process.stdout), strict=True):
        assert q["id"] == check["id"]
        if check["conflict"] or check["grade"] > .195 or abs(check["datum"] - q["height"]) > .17:
            continue
        inset = np.array(check["trim"])
        if hold is None:
            if inset.any():
                raise ValueError(("Moved obstacle at a traced green", q["id"]))
            yield dict(q, inset=inset.tolist(), viewerGrade=check["grade"])
            continue
        final = adjust - inset
        dx, dz = ((inset[2:] - inset[:2]) * .5) @ basis(q["a"])
        length, width = [q["l"], q["w"]] - inset[:2] - inset[2:]
        # Report evidence from the nearest sampled offset after a clearance
        # trim, without using it for selection or further fitting.
        ix = 24 + np.rint(final / .15).astype(int)
        yield dict(q, x=q["x"]+dx, z=q["z"]+dz, l=length, w=width, inset=inset.tolist(),
                   offsets=final.round(3).tolist(), viewerGrade=check["grade"],
                   before=hold[:, 24].round(2).tolist(), after=hold[np.arange(4), ix].round(2).tolist())


def encode(sites, cap_levels):
    pages = defaultdict(bytearray)
    caps = {}
    for q in sorted(sites, key=lambda entry: entry["id"]):
        x, z = q["x"], q["z"]
        i, j = int(x//1200), int(z//1200)
        r, g, b = q["rgb"]
        red, light, blue = round(g-r+2), round((g-100)/5.25), round((g-b-8)/4.6)
        assert 0 <= red <= 33 and 0 <= light <= 21 and 0 <= blue <= 10
        tone = sum(k << (n*2) for n, k in enumerate(q["tone"]))
        pigment = red | (light << 6) | (blue << 11) | (q["mottled"] << 15)
        shape = [round(q["l"]*100), round(q["w"]*100), round(q["a"]*65536/math.tau) % 65536]
        pages[i, j].extend(struct.pack(
            "<I5H2BH", q["id"], round((x-i*1200)*40), round((z-j*1200)*40),
            *shape, 64, tone, pigment,
        ))
        if q["id"] in cap_levels:
            caps[q["id"]] = [round(x*40), round(z*40), *shape, cap_levels[q["id"]]]
    assert caps.keys() == cap_levels.keys()
    body = {str(i*32768+j): base64.b64encode(v).decode() for (i, j), v in sorted(pages.items())}
    return """// Generated by scripts/auckland/bowling_greens.py. © OpenStreetMap
// contributors (ODbL) and Toitū Te Whenua LINZ (CC BY 4.0).
export const greenCaps=""" + json.dumps(caps, separators=(",", ":")) + \
        "\nexport default " + json.dumps(body, indent=2) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("survey", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--audit", type=Path)
    args = parser.parse_args()
    files = tiles(args.survey)
    rows = sorted(pitches(args.pbf), key=lambda q: tuple(np.floor(q[1][0]).astype(int) // 1200))
    candidates = []
    source = json.loads(Path(__file__).with_name("open-pitches.json").read_text())
    native = {r[0]: r for r in registered_frames(source)}
    counts = Counter()
    for fid, outline, tags in rows:
        if fid in native:
            site = traced(native[fid], outline, tags, args.survey, files)
            candidates.append((site, None, None))
            counts["traced"] += 1
        else:
            counts[measure((fid, outline, tags), args.survey, files, candidates)] += 1
    print("sources", Counter(t["sport"] for _, _, t in rows), "screening", counts, flush=True)
    sites = list(registrations(candidates))
    if not native.keys() <= {q["id"] for q in sites}:
        raise ValueError("A traced pitch is missing or blocked. Verify the active buildings and street layout.")
    if not sites:
        raise ValueError("No measured sites. Check local rasters and input projection.")
    caps = {int(k): v for row in source for k, v in row.get("capCm", {}).items()}
    args.output.write_text(encode(sites, caps))
    if args.audit:
        args.audit.write_text(json.dumps(sites, indent=2) + "\n")
    before, after = np.array([[q["before"], q["after"]] for q in sites if "before" in q]).transpose(1, 0, 2)
    print("sites", len(sites), "area", round(sum(q["l"]*q["w"] for q in sites)),
          "strips", sum(bool(t) for q in sites for t in q["tone"]),
          "mottled", sum(q["mottled"] for q in sites))
    print("median edge contrast", np.median(before), "->", np.median(after),
          "higher", (after > before).sum(), "unchanged", (after == before).sum(),
          "lower", (after < before).sum())


if __name__ == "__main__":
    main()
