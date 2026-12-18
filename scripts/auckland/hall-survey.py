"""Recover missing retail hall roles and tenancy frontage on mixed-level sites.

Uses OSM New Zealand features and the LINZ LiDAR DTM and DSM tiles read by
terrain-spans.py. Run after regional sheet generation; coordinates are local
metres in the NZTM grid, positive z south.
"""

from pathlib import Path
import argparse
import base64
import gzip
import json
import math
import runpy
import struct

import numpy as np
import shapely as shp

from common import E, N, SPAN

repo = Path(__file__).resolve().parents[2]
sample = runpy.run_path(str(repo / "scripts/auckland/terrain-spans.py"))["sample_top"]
sites = {
    3824531: (-4, -12, 70845462),
    3860165: (-4, -13, 71298552),
    4679330: (-3, -12, 70845821),
    4097344: (11, 7, 61645723),
    4678993: (8, 12, 337358008),
    3674354: (-9, 2, 330200879),
}


def footprint(fid):
    i, j, _ = sites[fid]
    path = repo / "Auckland-data/sheets" / ("%d_%d.js" % (i, j))
    data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    (size,) = struct.unpack_from("<I", data, 16)
    r = next(q for q in json.loads(data[-size:])["b"] if q[0] == fid)

    def ring(p):
        return [(round(i * SPAN + 0.1 * u, 2), round(j * SPAN + 0.1 * v, 2)) for u, v in zip(p[::2], p[1::2])]

    path = ring(r[1])
    if shp.Polygon(path).exterior.is_ccw:
        path.reverse()
    return path, r[2:10], [(height, ring(p)) for height, p in (r[10] if len(r) > 10 and r[10] else [])]


def businesses(root):
    locators = {fid: shp.Polygon(footprint(fid)[0]).buffer(88) for fid in sites}
    result = {fid: [] for fid in sites}
    index = shp.STRtree(list(locators.values()))
    keys = list(sites)
    for kind in ("nodes", "ways"):
        with gzip.open(root / (kind + ".gz"), "rb") as file:
            for line in file:
                if not any(
                    q in line
                    for q in (
                        b'"shop"',
                        b'"amenity"',
                        b'"entrance"',
                        b'"building:part"',
                        b'"service"',
                        b'"covered"',
                    )
                ):
                    continue
                rec = json.loads(line)
                tags = rec[-1]
                if not (
                    "shop" in tags
                    or "entrance" in tags
                    or "building:part" in tags
                    or tags.get("covered") == "yes"
                    or tags.get("amenity")
                    in ("cafe", "bank", "pharmacy", "fast_food", "restaurant", "parking")
                    or tags.get("service") in ("parking_aisle", "driveway")
                ):
                    continue
                coords = [(rec[1], rec[2])] if kind == "nodes" else rec[1]
                if not coords:
                    continue
                pt = shp.Point(coords[0][0] - E, N - coords[0][1])
                for k in index.query(pt, predicate="intersects"):
                    result[keys[k]].append(
                        [int(rec[0]), [(round(u - E, 2), round(N - v, 2)) for u, v in coords], tags]
                    )
    for fid in sites:
        assert any(rec[0] == sites[fid][2] for rec in result[fid]), fid
    return result


def wall(p, i):
    a = np.array(p[i])
    b = np.array(p[(i + 1) % len(p)])
    dx, dz = b - a
    w = math.hypot(dx, dz)
    return a, np.array([-dz / w, dx / w]), np.array([dx / w, dz / w]), w


# Edge index after corners() winding correction. Distances measured along the
# wall increase from the first vertex. Negative depths denote an open street
# projection with no recess. Positive depths include the covered footpath.
# Ground photographs were used for canopy and panel type only.
# https://haydnrollett.co.nz/projects/albany-mega-centre
# https://haydnrollett.co.nz/projects/jd-sports-farmers
# https://albanymegacentre.co.nz/stores/
# https://www.bayleys.co.nz/listings/commercial/auckland/north-shore/r009-260-oteha-valley-road-albany-1506239
# https://www.bayleys.co.nz/listings/commercial/auckland/north-shore/21-100-don-mckinnon-drive-albany-1502507
# https://www.bedpost.co.nz/stores/detail/botany-at-the-hub
# https://www.bedpost.co.nz/stores/detail/manukau
# https://commons.wikimedia.org/wiki/File:Westfield_WestCity_20231221_112508.jpg
#
# Physical bay ends for the Albany redevelopment. The deep OSM business
# polygons terminate at the shared wall of the next lease. Following the
# *front* edges, rather than the nearest polygon centroid, avoids putting
# nearly half these stores on the service lane at the rear.
albany = {
    0: (-1.32, [(30.9, "Crackerjack"), (63.3, "The Outlet"), (None, "Spotlight")]),
    3: (2.27, [(11.3, ""), (None, "North Beach")]),
    11: (
        -3.49,
        [
            (10.3, "North Beach"),
            (38.1, "Home by Farmers"),
            (52.7, "JD"),
            (63.6, "Farmers"),
            (71.5, "Animates"),
            (None, "Briscoes"),
        ],
    ),
    12: (-2.42, [(None, "Rebel Sport")]),
    14: (
        2.31,
        [(12.8, "Kathmandu"), (31.4, "Warehouse Stationery"), (68.8, "Noel Leeming"), (None, "Cotton On")],
    ),
    23: (1.42, [(None, "Chemist Warehouse")]),
    25: (1.52, [(11.2, "Lighting Direct"), (23.9, "The Baby Factory"), (None, "")]),
    27: (
        1.47,
        [(12.9, "Mountain Warehouse"), (24.5, "Bivouac Outdoor"), (36.3, "Hallensteins"), (None, "Macpac")],
    ),
    30: (2.89, [(18.3, ""), (26.8, "No. 11 Cafe Eatery"), (None, "The Warehouse")]),
    32: (-0.86, [(None, "Look Sharp Store")]),
    66: (2.23, [(30.9, "Repco"), (43.3, "Toyworld"), (None, "")]),
}

# Point-mapped shop assignments use the common frontage bisector of the
# adjacent anchors where no party-wall way is available. Entrances at the
# ends of a terrace sometimes pin to a short side wall; remap those to the
# continuous public face. Keep non-retail service sides untouched.
names = {
    "ballentynes": "Ballentynes",
    "Godfrey's - Vacuum cleaners": "",
    "KBB music - NZ Rockshop": "KBB Music",
    "Northshore Baby on the move": "Baby On The Move",
    "The Gender": "",
    "Yimai Grocery Outlet Store": "Yimai Grocery",
    "Harvey Norman Appliance Outlet": "Harvey Norman",
    "Da Hua Super Market": "Da Hua",
}
points = {
    4679330: {0: -1.73, 2: -1.72, 4: -2.32, 5: -2.02, 7: -2.31, 9: -1.66},
    4097344: {10: 2.23, 11: 2.52, 12: 2.01, 15: 2.10},
    4678993: {10: -1.36, 17: -0.54},
}


def observed(fid, p, items):
    from collections import defaultdict

    hits = defaultdict(list)
    for _, coords, tags in items:
        if len(coords) != 1 or not ("shop" in tags or "amenity" in tags):
            continue
        name = tags.get("name", "")
        if not name or shp.Polygon(p).distance(shp.Point(coords[0])) > 1.8:
            continue
        guesses = []
        for i in points[fid]:
            a, n, t, w = wall(p, i)
            along, across = (np.dot(axis, coords[0] - a) for axis in (t, n))
            overrun = max(-along, along - w, 0)
            guesses.append((math.hypot(across, overrun * 1.74), i, float(np.clip(along, 1.9, w - 1.9))))
        cost, edge, u = min(guesses)
        if cost < 15.6:
            hits[edge].append((u, names.get(name, name)))
    fronts = {}
    for i, rows in hits.items():
        rows.sort()
        assignments = [(round(0.5 * (a[0] + b[0]), 1), a[1]) for a, b in zip(rows, rows[1:])]
        assignments.append((None, rows[-1][1]))
        fronts[i] = (points[fid][i], assignments)
    return fronts


def tenancies(fid, p, items):
    if fid == 3824531:
        return albany
    if fid == 3860165:
        # Two office wings linked by lower shops above the northern car park.
        # The lower shops and the main hardware hall share an OSM way.
        return {
            4: (-2.49, [(None, "")]),
            5: (-1.89, [(None, "")]),
            7: (2.43, [(31.1, ""), (49.8, "La-Z-Boy"), (None, "")]),
            8: (-2.61, [(None, "baby bunting")]),
            13: (-2.11, [(None, "")]),
        }
    if fid == 3674354:
        return {}  # Enclosed mall. Its public shop is upstairs.
    result = observed(fid, p, items)
    if fid == 4678993:
        result[15] = (-0.62, [(None, "Spotlight")])
    return result


def roof_repairs(fid, root, p, levels, low):
    """A building extends ~146 m into the adjoining sheet. The old 80 m
    overlap stopped two roof contours at a straight line mid-lease. Reconnect
    those edges on the neighbouring survey, preserving every other tier."""
    shell = shp.Polygon(p)
    i, j, _ = sites[fid]

    def export(h, poly):
        pts = [
            (int(round(10 * (x - i * SPAN))), int(round(10 * (z - j * SPAN))))
            for x, z in list(poly.exterior.coords)[:-1]
        ]
        assert shp.Polygon(pts).is_valid
        return [h, [d for pt in pts for d in pt]]

    if fid == 3824531:
        missing = shell.intersection(shp.box(-3521.8, -14018, -3400, -13731))
        x, z = missing.representative_point().coords[0]
        _, height = sample(root, np.array([x]), np.array([z]))
        assert height[0] > low + 13
        replacement = {}
        # The first intermediate slab crosses the ground-floor windows.
        # End it behind the two covered public walks on this uphill wing.
        core = shell.buffer(-0.32, join_style=2)
        for index in (3, 66):
            a, n, t, w = wall(p, index)
            curb = shp.LineString((a - t * 0.25, a + t * (w + 0.25)))
            core = core.difference(curb.buffer(albany[index][0] + 0.47, cap_style=2))
        for k, (rise, ring) in enumerate(levels):
            q = shp.Polygon(ring)
            if q.area < 1000 or q.bounds[2] < -3521.5:
                continue
            q = (
                shp.make_valid(q)
                .union(missing)
                .intersection(core)
                .simplify(0.15)
            )
            parts = sorted((s for s in shp.get_parts(q) if s.area > 17), key=lambda v: -v.area)
            for part, s in enumerate(parts):
                replacement[k if part == 0 else len(levels) + part - 1] = export(
                    rise, shp.set_precision(s, 0.1)
                )
        assert {0, 6} <= set(replacement)
        return replacement
    if fid == 4679330:
        # The block steps 7 m up its long axis. A single gabled roof
        # intersected the ground at the northern end and was several metres
        # above the southern eaves. Recover the three low-pitched ridges.
        ax, az, bx, bz = shell.bounds
        x, z = np.meshgrid(np.arange(ax, bx), np.arange(az, bz))
        mask = shp.contains_xy(shell.buffer(-2.25), x, z)
        x, z = x[mask], z[mask]
        _, height = sample(root, x, z)
        result = {}
        for k, (threshold, rise) in enumerate([(68.52, 49), (70.16, 67), (71.84, 89)]):
            roof = height > threshold
            end = np.quantile(z[roof], 0.966)
            section = shell.intersection(shp.box(ax - 2, az - 2, bx + 2, end))
            result[k] = export(rise, section)
        return result
    return {}


def row(root, fid, items):
    p, data, levels = footprint(fid)
    role = next(tags["name"] for oid, _, tags in items if oid == sites[fid][2])
    fronts = tenancies(fid, p, items)
    widths = []
    pts = []
    spans = []
    active = {}
    for i in range(len(p)):
        a, n, t, w = wall(p, i)
        depths, shops = fronts.get(i, (0, [(None, "")]))
        l = 0.0
        for stop, name in shops:
            r = stop or w
            assert r > l
            count = max(3, int(round((r - l) / 2.65)))
            # Fit the roof through each occupied bay, ignoring awning
            # shelves, loading canopies and the first parapet return.
            cells = len(pts)
            for u in np.linspace(l + 0.19 * (r - l), r - 0.19 * (r - l), count):
                pts.extend([a + t * u + n * d for d in (-9.7, -6.6, -4.1, 0.91)])
            spans.append((i, cells, len(pts), l, r, w, name))
            l = r
        if depths:
            active[i] = depths
        widths.append(round(w, 2))
    positions = np.asarray(pts)
    base, surface = sample(root, positions[:, 0], positions[:, 1])
    panels = []
    tops = [0.0] * len(p)
    for i, l, r, start, stop, width, name in spans:
        top = float(np.nanmedian(surface[l:r].reshape(-1, 4)[:, :3]))
        ground = float(np.nanmedian(base[l + 3 : r : 4]))
        z = round(
            max(ground + 3.51, min(top, (data[0] + max([data[2]] + [h for h, q in levels])) * 0.1 + 1.74)), 1
        )
        tops[i] = max(z, tops[i])
        if i in active:
            assert stop - start > 3.34
            panels.append([i, round(stop / width, 5), z, name])
    insets = {i: d for i, d in active.items() if d > 0}
    if fid == 4097344:
        insets[18] = 2.1
    # A clear service deck inside the surveyed mall walls. Parking, not a
    # second row of shops, is visible beneath the southern and western faces.
    if fid == 3674354:
        insets = {1: 5.02, 2: 4.91, 3: 5.06}
    levels = roof_repairs(fid, root, p, levels, data[0] * 0.1)
    data = dict(
        title=role,
        fronts=panels,
        projection={i: abs(d) for i, d in active.items()},
        inset=insets or None,
        tops=tops,
    )
    if levels:
        data["patch"] = levels
    return data


def generate(root, path):
    osm = businesses(root)
    lines = [
        "// Generated by scripts/auckland/hall-survey.py from OSM and LINZ surveys.",
        "// [wall, cumulative lease end fraction, measured roof NZVD, fascia name]",
        "export const hallSites={",
    ]
    for fid in sites:
        data = row(root, fid, osm[fid])
        lines.append(f"  {fid}:{{")
        for key, value in data.items():
            text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
            if key == "fronts":
                text = text.replace("],[", "],\n      [")
            lines.append(f"    {key}:{text},")
        lines.append("  },")
        print(fid, data["title"], len(data["fronts"]), "shop bays")
    lines.extend(["}", ""])
    path.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="regional survey directory")
    parser.add_argument("--output", type=Path, default=repo / "src/auckland/architecture-hall-data.js")
    args = parser.parse_args()
    generate(args.root, args.output)
