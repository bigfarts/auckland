"""Offline low planting and crown evidence from Auckland 2024 LiDAR and RGB.

Run with a list of local, classified LAZ tiles, educational footprint matches,
the Auckland-data directory and a local ortho60 cache. Optional native
7.5 cm RGB detail comes from georeferenced .npy and local COG chip bytes.
Rebuild from the project root, staging the measurements first. INPUT
denotes --city CITY --sheets Auckland-data/sheets --matches MATCHES.json
--tiles LAZ.txt [--outlines REPAIRED.json] [--detail CROP.npy] [--chips DIR].

    python3 scripts/auckland/site_greens.py INPUT --select --out manifest.json
    node scripts/auckland/site-peaks.mjs manifest.json peaks.json
    python3 scripts/auckland/site_greens.py INPUT --peaks peaks.json --out evidence.json --index STAGING

Install the two small landing and palm tables in src/auckland before
running site-gardens.mjs. That last pass filters against the corrected
paths, public thresholds and resolved tree placements. Review its output
and check test/vegetation-school.mjs before accepting the bed records.

The inputs match school_grounds.py. LAZ.txt lists local 2024 classified
clouds. MATCHES.json has [sheet key, FID, role, ...] from the institution
assignment. REPAIRED.json maps FIDs to revised decimetre footprints.
The optional 7.5 cm detail raster uses uint8 RGB and a sidecar JSON
with x0,z0,step at the NW pixel corner. DIR can hold cached TIFF header
and JPEG tile bytes named KEY-offset-length.bin from the same native ortho.
No network or raw image data is needed by the viewer.

Source coordinates are local NZTM (easting - 1756000, 5919600 - northing),
with NZVD2016 orthometric heights. The Auckland 2024 LiDAR and urban RGB
imagery are from LINZ. Footways and school assignments use OpenStreetMap.
An elevated narrow shaft and broad, isolated crown suggest a feather palm.
Ground cover is a fitted envelope, not a census or species determination.
"""

import argparse
import base64
import gzip
import io
import json
import math
import struct
import time
from pathlib import Path
from collections import defaultdict
import cv2 as cv
import laspy
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from shapely.geometry import Polygon, box
from shapely.strtree import STRtree

cv.setNumThreads(1)


def catalog(lazlist):
    seen = set()
    for path in sorted(map(Path, lazlist.read_text().splitlines())):
        if not path.is_file():
            continue
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
            h = src.header
            x, z = h.mins[:2]
            y, w = h.maxs[:2]
            p = tuple(map(round, (x - 1756000, 5919600 - w, y - 1756000, 5919600 - z)))
            if p in seen:
                continue
            seen.add(p)
            yield path, p, h.point_count


def objects(path):
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    count = struct.unpack_from("<I", raw, 16)[0]
    return json.loads(raw[-count:])


def institution_index(sheets, matches, outlines, active):
    selected = defaultdict(dict)
    for key, fid, role, *other in json.loads(matches.read_text()):
        if role == "school" and key in active:
            selected[key][int(fid)] = str(other[-1]) if other else ""
    edits = json.loads(outlines.read_text()) if outlines else {}
    buildings = []
    for key, fids in sorted(selected.items()):
        i, j = map(int, key.split("_"))
        path = sheets / (key + ".js")
        if not path.is_file():
            continue
        for fid, p, *rest in objects(path)["b"]:
            fid = int(fid)
            if fid not in fids:
                continue
            if str(fid) in edits:
                p = edits[str(fid)]
            if not p or len(p) < 6:
                continue
            g = Polygon(np.array(p).reshape(-1, 2) * 0.1 + [i * 1200, j * 1200])
            if not g.is_valid:
                g = g.buffer(0)
            if g.area < 10:
                continue
            buildings.append((fids[fid], key, fid, g))
    return buildings, STRtree([g[-1] for g in buildings])


def select(args):
    paths = list(catalog(args.tiles))
    active = set()
    for _, (x, z, e, s), _ in paths:
        for i in range((x - 105) // 1200, (e + 105) // 1200 + 1):
            for j in range((z - 105) // 1200, (s + 105) // 1200 + 1):
                active.add(f"{i}_{j}")
    buildings, region = institution_index(args.sheets, args.matches, args.outlines, active)
    for path, bounds, n in paths:
        inds = region.query(box(*bounds).buffer(12))
        if len(inds):
            yield path, bounds, [buildings[k] for k in sorted(inds)]


def key_for(x, z):
    u = x // 24000
    v = (z + 26400) // 36000
    a = (z + 26400 - v * 36000) // 720 + 1
    b = (x - u * 24000) // 480 + 1
    return f'{["AX","AY","AZ","BA","BB","BC"][3+v]}{32+u}_1000_{a:02d}{b:02d}'


class Aerial:
    def __init__(self, bounds, args):
        self.x, self.z, self.e, self.s = bounds
        key = key_for(self.x, self.z)
        path = args.city / "ortho60" / (key + ".webp")
        arr = cv.imread(str(path)) if path.exists() else None
        if arr is None:
            raise FileNotFoundError(path)
        self.rgb = arr[:, :, ::-1]
        self.key = key
        self.windows = []
        # More detailed local caches supersede the 60 cm survey only
        # inside their recorded footprint. Never substitute absent data.
        if args.chips:
            header = args.chips / (key + "-0-65536.bin")
            if header.exists():
                import tifffile

                with tifffile.TiffFile(io.BytesIO(header.read_bytes())) as tif:
                    page = tif.pages[0]
                    if page.tilewidth != 512 or page.tilelength != 512:
                        raise ValueError(key)
                    stride = (page.imagewidth + 511) // 512
                    for i, (offset, count) in enumerate(zip(page.dataoffsets, page.databytecounts)):
                        src = args.chips / f"{key}-{offset}-{count}.bin"
                        if not src.is_file():
                            continue
                        img = cv.imdecode(np.frombuffer(src.read_bytes(), np.uint8), cv.IMREAD_COLOR)
                        if img is None or img.shape != (512, 512, 3):
                            continue
                        row, col = divmod(i, stride)
                        self.windows.append(
                            (self.x + col * 38.4, self.z + row * 38.4, 0.075, img[:, :, ::-1])
                        )
        for path in args.detail:
            tag = json.loads(path.with_suffix(".json").read_text())
            x, z, step = [tag[k] for k in ("x0", "z0", "step")]
            img = np.load(path, mmap_mode="r")
            if (
                x > self.e
                or z > self.s
                or x + step * img.shape[1] < self.x
                or z + step * img.shape[0] < self.z
            ):
                continue
            self.windows.append((x, z, step, img))

    def sample(self, p):
        x, z = p[:, :2].T
        u = (
            ((x - self.x) * self.rgb.shape[1] / (self.e - self.x))
            .astype("i")
            .clip(0, self.rgb.shape[1] - 1)
        )
        v = (
            ((z - self.z) * self.rgb.shape[0] / (self.s - self.z))
            .astype("i")
            .clip(0, self.rgb.shape[0] - 1)
        )
        pix = self.rgb[v, u]
        native = np.zeros(len(pix), bool)
        for x0, z0, step, arr in self.windows:
            u = np.floor((x - x0) / step).astype("i")
            v = np.floor((z - z0) / step).astype("i")
            ok = (u >= 0) & (v >= 0) & (u < arr.shape[1]) & (v < arr.shape[0])
            pix[ok] = arr[v[ok], u[ok]]
            native[ok] = True
        return pix, native


def buffers(bounds, buildings):
    x, z, e, s = bounds
    solid = np.zeros((s - z, e - x), "u1")
    for _, _, _, poly in buildings:
        for p in getattr(poly, "geoms", [poly]):
            xy = np.round(np.asarray(p.exterior.coords) - [x + 0.5, z + 0.5]).astype("i")
            cv.fillPoly(solid, [xy], 1)
    return cv.distanceTransform(1 - solid, cv.DIST_L2, 5)


def restricted(path, bounds, dist):
    # A metre lattice is used only to limit read time. All measurements
    # below use original return coordinates in the NZTM frame.
    x, z, e, s = bounds
    parts = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        for p in src.chunk_iterator(160000):
            a = np.asarray(p.x) - 1756000
            b = 5919600 - np.asarray(p.y)
            u = (a - x).astype("i").clip(0, e - x - 1)
            v = (b - z).astype("i").clip(0, s - z - 1)
            C = np.asarray(p.classification)
            keep = (dist[v, u] < 32) & (C > 0) & (C < 7)
            if np.any(keep):
                parts.append(
                    np.column_stack(
                        [
                            a[keep],
                            b[keep],
                            np.asarray(p.z)[keep],
                            C[keep],
                            np.asarray(p.intensity)[keep],
                            np.asarray(p.number_of_returns)[keep],
                        ]
                    ).astype("f4")
                )
    return np.vstack(parts) if parts else np.empty((0, 6), "f4")


class Terrain:
    def __init__(self, p):
        ground = p[p[:, 3] == 2]
        self.index = cKDTree(ground[:, :2])
        self.alt = ground[:, 2]

    def at(self, xy):
        d, j = self.index.query(xy, k=9, workers=1)
        return np.median(self.alt[j], axis=1), d[:, 4]


def colour(rgb):
    r, g, b = rgb.astype("f4").T
    green = (2 * g - r - b > np.maximum(11, 0.125 * g)) & (g > r * 0.973) & (g > b * 1.085)
    bronze = (g > 0.835 * r) & (g > 1.23 * b) & (r - b > 18)
    return green, bronze


def shaft(a, cx, cz, r, h):
    """Find a narrow upright return cluster in a mostly clear trunk zone."""
    x, z, v = a[:, :3].T
    use = (v > 1.24) & (v < h * 0.575) & (np.hypot(x - cx, z - cz) < min(2.91, 0.68 * r))
    candidates = a[use]
    if not 4 <= len(candidates) <= 152:
        return
    k = cKDTree(candidates[:, :2])
    options = []
    for ids in k.query_ball_tree(k, 0.52):
        if len(ids) < 4:
            continue
        t = candidates[ids]
        origin = np.median(t[:, :2], axis=0)
        centre = t[np.linalg.norm(t[:, :2] - origin, axis=1) < 0.42]
        if len(centre) < 4:
            continue
        samples = len(np.unique(np.floor(centre[:, 2] / 0.70)))
        d = np.ptp(centre[:, 2])
        if d < 1.95 or samples < 3:
            continue
        score = samples + min(len(centre), 12) * 0.18 + 0.5 * d
        options.append((score, centre))
    if not options:
        return
    t = max(options, key=lambda v: v[0])[1]
    origin = np.median(t[:, :2], axis=0)
    return (
        origin,
        len(t),
        np.ptp(t[:, 2]),
        float(np.percentile(np.linalg.norm(t[:, :2] - origin, axis=1), 85)),
    )


def canopy(p, world, terrain, aerial, dist):
    x0, z0 = aerial.x, aerial.z
    tree = cKDTree(p[:, :2])
    for raw in world:
        x, z, h0, rx, rz, k, dx, dz, light, key = raw
        r0 = (rx * rz) ** 0.5
        if dist[int(z - z0), int(x - x0)] > 23 or r0 < 1.56 or not 7.7 <= h0 <= 38:
            continue
        floor, d = terrain.at([[x, z]])
        if d[0] > 2.2:
            continue
        a = p[tree.query_ball_point([x, z], min(9.5, 1.41 * r0 + 0.85))]
        a = a[(a[:, 3] != 2) & (a[:, 3] != 6)]
        if len(a) < 128:
            continue
        a[:, 2] -= floor[0]
        rad = np.hypot(a[:, 0] - x - dx, a[:, 1] - z - dz)
        main = a[(rad < r0 * 1.05) & (a[:, 2] > 0.70 * h0) & (a[:, 2] < 1.23 * h0) & (a[:, 3] == 5)]
        if len(main) < 112:
            continue
        h = float(np.quantile(main[:, 2], 0.994))
        if not 0.89 < h / h0 < 1.15:
            continue
        cx, cz = np.median(main[:, :2], axis=0)
        lo = np.linalg.norm(main[:, :2] - [cx, cz], axis=1)
        r = float(np.quantile(lo, 0.91))
        if not 1.46 < r < 7.85 or r / h > 0.57:
            continue
        rad = np.hypot(a[:, 0] - cx, a[:, 1] - cz)
        inner = a[(rad < r * 1.05) & (a[:, 2] > 0.1 * h) & (a[:, 2] < 1.024 * h)]
        fronds = inner[inner[:, 2] > 0.65 * h]
        if len(fronds) < 100:
            continue
        color, native = aerial.sample(fronds)
        green, bronze = colour(color)
        if (green | bronze).mean() < 0.38:
            continue
        fr = np.hypot(fronds[:, 0] - cx, fronds[:, 1] - cz)
        theta = (np.arctan2(fronds[:, 1] - cz, fronds[:, 0] - cx) + np.pi) * 6 / np.pi
        sectors = np.bincount(np.minimum(theta[fr > r * 0.57].astype("i"), 11), minlength=12)
        balance = float(sectors.std() / (sectors.mean() + 0.1))
        widths = []
        counts = []
        for low, high in ((0.30, 0.48), (0.48, 0.64), (0.64, 0.78), (0.78, 0.91), (0.91, 1.02)):
            inside = inner[(inner[:, 2] >= h * low) & (inner[:, 2] < h * high)]
            counts.append(len(inside))
            d = np.hypot(inside[:, 0] - cx, inside[:, 1] - cz)
            widths.append(float(np.percentile(d, 80) / r) if len(d) >= 10 else 0.0)
        stem = shaft(a, cx, cz, r, h)
        if stem:
            (sx, sz), sn, span, sw = stem
        else:
            sx, sz, sn, span, sw = cx, cz, 0, 0, 0.0
        off = np.hypot(inner[:, 0] - sx, inner[:, 1] - sz)
        lower = (inner[:, 2] > 0.235 * h) & (inner[:, 2] < 0.615 * h) & (off > 0.64)
        skirt = (inner[:, 2] > 0.575 * h) & (inner[:, 2] < 0.747 * h) & (off > 0.7)
        openness = float(np.count_nonzero(lower) / len(fronds))
        underside = float(np.count_nonzero(skirt) / len(fronds))
        delta = float(np.hypot(sx - cx, sz - cz))
        scalar = lambda val: round(float(val), 3)
        # Evidence for review. An upright shaft alone is not enough, nor
        # a narrow DSM peak on a curving conifer apex.
        yield dict(
            x=x,
            z=z,
            preset=k,
            baseH=h0,
            key=key,
            light=light,
            h=scalar(h),
            r=scalar(r),
            cx=scalar(cx),
            cz=scalar(cz),
            sx=scalar(sx),
            sz=scalar(sz),
            sn=int(sn),
            span=scalar(span),
            shaftR=scalar(sw),
            offset=scalar(delta),
            balance=scalar(balance),
            green=scalar(green.mean()),
            native=scalar(native.mean()),
            gap=scalar(openness),
            skirt=scalar(underside),
            echo=scalar((fronds[:, 5] > 1).mean()),
            bands=counts,
            widths=list(map(scalar, widths)),
            medIntensity=scalar(np.median(fronds[:, 4])),
        )


def islands(p, terrain, aerial, dist):
    x0, z0 = aerial.x, aerial.z
    use = (p[:, 3] >= 3) & (p[:, 3] <= 5)
    samples = p[use]
    if len(samples) < 12:
        return
    x, z = samples[:, :2].T
    eligible = (
        dist[
            (z - z0).astype("i").clip(0, dist.shape[0] - 1), (x - x0).astype("i").clip(0, dist.shape[1] - 1)
        ]
        <= 15
    )
    samples = samples[eligible]
    if len(samples) < 12:
        return
    ground, d = terrain.at(samples[:, :2])
    h = samples[:, 2] - ground
    pick = (h > 0.172) & (h < 3.44) & (d < 2.12)
    high = samples[(h > 3.58) & (d < 2.85)]
    samples = samples[pick]
    h = h[pick]
    if len(samples) < 12:
        return
    rgb, native = aerial.sample(samples)
    g, bronze = colour(rgb)
    # Reject beds where all optical evidence is contaminated by a crown
    # in a higher stratum. Holes in an overhead canopy can still qualify.
    upper = (
        cKDTree(high[:, :2]).query(samples[:, :2], distance_upper_bound=0.33)[0]
        if len(high)
        else np.full(len(samples), np.inf)
    )
    visible = np.isinf(upper)
    okay = (g | (native & bronze)) & (samples[:, 4] > 353)
    direct = visible & okay
    if not np.any(direct):
        return
    # Add measured contour points around the core, never blank pixels.
    near = cKDTree(samples[direct, :2]).query(samples[:, :2], distance_upper_bound=0.408)[0]
    loose = np.isfinite(near) & visible
    samples = samples[loose]
    h = h[loose]
    g = g[loose]
    bronze = bronze[loose]
    direct = direct[loose]
    native = native[loose]
    lattice = 0.235
    pos = np.floor((samples[:, :2] - [x0, z0]) / lattice).astype(int)
    origin = pos.min(0)
    pos -= origin
    pos += 3
    shape = tuple((pos.max(0) + 5)[::-1])
    cols, rows = pos.T
    count = np.zeros(shape, "f4")
    np.add.at(count, (rows, cols), direct)
    dense = cv.boxFilter(count, -1, (5, 5), normalize=False, borderType=cv.BORDER_CONSTANT)
    bits = (count > 0) & (dense >= 4)
    mask = cv.dilate(bits.astype("u1"), cv.getStructuringElement(cv.MORPH_ELLIPSE, (3, 3)))
    # Only components with at least one metre of supported extent
    # are useful at the scale of a surveyed school ground.
    _, label, boxes, _ = cv.connectedComponentsWithStats(mask, 8)
    keys = label[rows, cols]
    order = np.argsort(keys)
    split = np.searchsorted(keys[order], np.arange(1, len(boxes) + 1))
    for i in range(1, len(boxes)):
        idx = order[split[i - 1] : split[i]]
        if len(idx) < 14 or boxes[i, 4] < 22:
            continue
        a = samples[idx]
        axy = a[:, :2]
        length = max(np.ptp(axy, axis=0))
        if not 1.02 <= length <= 33:
            continue
        height = np.quantile(h[idx], 0.8)
        lush = g[idx].mean()
        gold = (bronze[idx] & native[idx]).mean()
        hard = direct[idx].mean()
        multi = (a[:, 5] > 1).mean()
        # Require dense leaf-coloured, above-ground returns. A mixed yellow
        # border needs native colour and support across multiple returns.
        if not 0.29 <= height < 3.03 or hard < 0.49:
            continue
        if lush < 0.55 and not (gold > 0.454 and hard > 0.59 and length > 1.65 and multi > 0.1):
            continue
        if multi < 0.058 and lush < 0.81:
            continue
        if np.median(a[:, 4]) < 751:
            continue
        # Avoid overhead trees masquerading as shrubs and highly fragmented
        # patches. The colour source need not identify a botanical species.
        if height > 1.9 and (hard < 0.61 or multi < 0.17):
            continue
        if len(idx) > 1900 or boxes[i, 4] > 1590:
            continue
        usable = direct[idx]
        row = aligned(axy, h[idx], a[:, 2], usable)
        growth = row or stools(axy, h[idx], a[:, 2], usable, g[idx], bronze[idx], native[idx])
        if len(growth) < 2:
            continue
        yield dict(
            n=int(len(a)),
            bounds=np.round(np.r_[axy.min(0), axy.max(0)].astype(float), 2).tolist(),
            height=round(float(height), 2),
            green=round(float(lush), 2),
            gold=round(float(gold), 2),
            cover=round(float(hard), 2),
            multi=round(float(multi), 2),
            native=round(float(native[idx].mean()), 2),
            stems=growth,
            row=bool(row),
        )


def stools(xy, h, alt, use, g, bronze, native):
    # Fit compact elliptical foliage to peaks of measured point support.
    # The samples are cover envelopes, not estimates of plant count.
    kd = cKDTree(xy)
    count = kd.query_ball_point(xy, 0.488, return_length=True)
    score = count * (0.85 + 0.25 * use)
    out = []
    blocked = ~use
    for k in np.argsort(-score, kind="stable"):
        if blocked[k] or count[k] < 5:
            continue
        inner = kd.query_ball_point(xy[k], 0.655)
        ii = kd.query_ball_point(xy[k], 1.112)
        if len(ii) < 10:
            continue
        p = xy[ii]
        cov = np.cov(p.T)
        val, vec = np.linalg.eigh(cov)
        if val[0] < 0.0125:
            continue
        major = vec[:, 1]
        minor = vec[:, 0]
        spread = np.sqrt(val[0])
        if spread < 0.149 or np.std(h[inner]) > 0.8:
            continue
        center = 0.55 * xy[k] + 0.45 * np.mean(xy[inner], 0)
        # Centre the transverse axis on the densest part of a hedge.
        if val[1] > 2 * val[0]:
            edge = np.median((p - center) @ minor)
            center = center + np.clip(edge, -0.215, 0.215) * minor
        close = kd.query_ball_point(center, 0.562)
        if len(close) < 5 or use[close].mean() < 0.46:
            continue
        H = float(np.quantile(h[close], 0.84))
        top = float(np.quantile(alt[close], 0.84))
        if not 0.26 <= H <= 3.18:
            continue
        yellow = float((native[close] & bronze[close] & ~g[close]).mean())
        if g[close].mean() < 0.33 and yellow < 0.45:
            continue
        # Reject fragmented high-edge artefacts and green pixels hanging
        # above bare pavement with no nearby supporting foliage.
        if H > 1.6 and np.quantile(h[close], 0.25) < 0.32 * H:
            continue
        # Limit total density, preserving clear gaps between patches.
        rz = float(np.clip(spread * 1.72, 0.294, min(0.86, 0.42 * H + 0.257)))
        rx = float(np.clip(rz * np.power(val[1] / val[0], 0.182), rz, 1.147 * rz + 0.191))
        px, pz = map(float, center)
        yaw = math.atan2(major[1], major[0]) % math.pi
        dense = float(np.std(alt[close])) < 0.19 and rx > rz * 1.23
        style = 2 if yellow > 0.375 and H < 1.12 else 1 if dense else 0
        # Centimetre positions and decimetre heights are relative to
        # the archived horizontal survey, retaining the measured top.
        out.append(
            [
                round(px, 2),
                round(pz, 2),
                round(H, 2),
                round(top, 2),
                round(rx, 2),
                round(rz, 2),
                round(yaw, 3),
                style,
            ]
        )
        blocked |= np.linalg.norm(xy - center, axis=1) < max(0.65, 1.35 * rx)
    return out


def mapped(args, bounds):
    x, z, e, s = bounds
    routes = {}
    for i in range(x // 1200, e // 1200 + 1):
        for j in range(z // 1200, s // 1200 + 1):
            path = args.sheets / f"{i}_{j}.js"
            if not path.exists():
                continue
            for ident, k, width, lanes, flags, speed, name, vertices, *rest in objects(path)["r"]:
                if k != 12 or not 106 <= width <= 211 or flags & 6:
                    continue
                pts = np.asarray(vertices).reshape(-1, 2) * 0.05 + [1200 * i, 1200 * j]
                if not np.any((pts[:, 0] >= x) & (pts[:, 0] < e) & (pts[:, 1] >= z) & (pts[:, 1] < s)):
                    continue
                routes[ident] = (width, pts)
    return routes


def probe(route, start, end, g, a, vg):
    d = end - start
    n = np.linalg.norm(d)
    if not 7.84 < n < 42:
        return
    axis = d / n
    side = np.array([-axis[1], axis[0]])
    half = route * 0.005
    step = 0.125
    along = np.linspace(0.50, n - 0.50, max(20, int(n / 0.34)))
    offsets = np.arange(-4.5, 4.51, step)
    # Each row is a transverse ground profile in metres.
    xy = (
        start
        + np.repeat(along, len(offsets))[:, None] * axis
        + np.tile(offsets, len(along))[:, None] * side
    )
    pix, native = a.sample(xy)
    if native.mean() < 0.97:
        return
    shape = (len(along), len(offsets))
    green, bronze = colour(pix)
    r, q, b = pix.astype("f4").T
    lum = 0.21 * r + 0.71 * q + 0.08 * b
    neutral = (lum > 145) & (np.ptp(pix, axis=1) < 12 + 0.073 * lum) & (~green) & (~bronze)
    dg = g.query(xy, distance_upper_bound=0.38)[0]
    ds = vg.query(xy, distance_upper_bound=0.45)[0]
    hard = (neutral & np.isfinite(dg)).reshape(shape)
    leaf = (green & np.isfinite(ds)).reshape(shape)
    street = abs(offsets) < half
    side1 = street & (offsets < 0)
    side2 = street & (offsets > 0)
    shares = [leaf[:, m].mean() for m in (side1, side2)]
    if max(shares) < 0.065:
        return
    direction = 1 if shares[0] > shares[1] else -1
    active = leaf[:, side1 if direction > 0 else side2].mean(axis=1) >= 0.22
    return along, offsets, direction, active, hard, leaf, start, axis, side, n, shares


def interior_width(r, center):
    inds = np.flatnonzero(r)
    if not len(inds):
        return
    k = np.argmin(abs(inds - center))
    if abs(inds[k] - center) > 2:
        return
    a = b = inds[k]
    while k > 0 and a - inds[k - 1] <= 2:
        k -= 1
        a = inds[k]
    while k < len(inds) - 1 and inds[k + 1] - b <= 2:
        k += 1
        b = inds[k]
    return a, b


def solve(route, item):
    along, offs, direction, active, hard, leaf, start, axis, side, n, shares = item
    if not min(shares) < 0.112 or max(shares) < 0.166 or np.count_nonzero(active) < 10:
        return
    # Rows around mapped intersections are not eligible for shifts.
    mask = (along > 1.15) & (along < n - 1.15) & active
    if mask.mean() < 0.22:
        return
    centers = []
    widths = []
    c = np.argmin(abs(offs - direction * 1.49))
    for idx in np.flatnonzero(mask):
        span = interior_width(hard[idx] & ~leaf[idx], c)
        if span:
            a, b = span
            w = offs[b] - offs[a]
            if w > route * 0.01 + 0.48:
                widths.append(w)
                centers.append(0.5 * (offs[b] + offs[a]))
    if len(centers) < 0.66 * mask.sum():
        return
    middle = float(np.median(centers))
    deviation = np.quantile(abs(np.array(centers) - middle), 0.8)
    if deviation > 0.53 or not 1.24 < direction * middle < 2.89:
        return
    step = np.clip(abs(middle) * 1.47, 2.34, n * 0.24)
    bump = np.minimum(1, np.minimum(along, n - along) / step)

    def support(shift):
        span = abs(offs[None, :] - bump[:, None] * shift) < 0.005 * route + 0.10
        solid = (hard & span).sum(1) / span.sum(1)
        obstruct = (leaf & span).sum(1) / span.sum(1)
        return solid.mean(), solid[mask].mean(), obstruct.mean(), obstruct.max(), np.mean(solid > 0.76)

    before = support(0)
    after = support(middle)
    if (
        after[0] < 0.886
        or after[1] < 0.922
        or after[4] < 0.85
        or after[2] > 0.004
        or after[3] > 0.112
        or before[0] > after[0] - 0.118
    ):
        return
    two = start + np.array([step, n - step])[:, None] * axis + middle * side
    return dict(
        offset=round(middle, 2),
        width=round(float(np.median(widths)), 2),
        evidence=np.round([*before, *after], 3).tolist(),
        knots=np.round(two * 20).astype(int).ravel().tolist(),
    )


def aisles(args, bounds, p, terrain, a):
    if not a.windows:
        return
    veg = p[(p[:, 3] >= 3) & (p[:, 3] <= 5)]
    if len(veg) < 16:
        return
    h, d = terrain.at(veg[:, :2])
    low = veg[(veg[:, 2] - h > 0.185) & (veg[:, 2] - h < 3.15) & (d < 1.65)]
    if len(low) < 16:
        return
    g = terrain.index
    vg = cKDTree(low[:, :2])
    x, z, e, s = bounds
    for way, (width, pts) in mapped(args, bounds).items():
        for start, end in zip(pts, pts[1:]):
            if np.any(np.minimum(start, end) < [x + 5, z + 5]) or np.any(
                np.maximum(start, end) > [e - 5, s - 5]
            ):
                continue
            if np.isinf(
                vg.query((start + end) * 0.5, distance_upper_bound=1 + np.linalg.norm(end - start) * 0.5)[0]
            ):
                continue
            item = probe(width, start, end, g, a, vg)
            if not item:
                continue
            correction = solve(width, item)
            if correction:
                yield dict(
                    way=int(way),
                    w=int(width),
                    ends=np.rint(np.r_[start, end] * 20).astype(int).tolist(),
                    **correction,
                )


def aligned(xy, h, alt, use):
    # A continuous row with a level shear line is better represented as
    # adjacent, tangential hedge spans than as a string of intersecting
    # round shrubs. Discard bins without direct supporting returns.
    if len(xy) < 38 or use.mean() < 0.74:
        return
    core = xy[use].astype(float)
    median = float(np.median(alt[use]))
    if np.mean(abs(alt[use] - median) < 0.16) < 0.63:
        return
    origin = core.mean(0)
    val, vec = np.linalg.eigh(np.cov(core.T))
    if val[1] < 6.3 * val[0] or np.sqrt(val[0]) < 0.121:
        return
    tangent = vec[:, 1]
    normal = vec[:, 0]
    u = (core - origin) @ tangent
    v = (core - origin) @ normal
    a, b = np.quantile(u, [0.01, 0.99])
    extent = b - a
    if extent < 3.48 or extent > 27:
        return
    n = math.ceil(extent / 1.18)
    step = extent / n
    angle = math.atan2(tangent[1], tangent[0]) % math.pi
    row = []
    for i in range(n):
        center = a + (i + 0.5) * step
        ix = abs(u - center) < step * 0.632
        if ix.sum() < 5:
            continue
        lo, hi = np.quantile(v[ix], [0.047, 0.953])
        if not 0.355 < hi - lo < 2.63:
            continue
        height = float(np.quantile(h[use][ix], 0.817))
        top = float(np.quantile(alt[use][ix], 0.813))
        if not 0.454 < height < 2.773 or abs(top - median) > 0.328:
            continue
        x, z = origin + tangent * center + normal * (lo + hi) * 0.5
        row.append(
            [
                round(x, 2),
                round(z, 2),
                round(height, 2),
                round(top, 2),
                round(step * 0.523, 2),
                round(min(0.96, (hi - lo) * 0.522), 2),
                round(angle, 3),
                1,
            ]
        )
    if len(row) >= 0.795 * n and len(row) >= 3:
        return row


def ribbons(p, aerial, dist):
    if not aerial.windows:
        return
    x, z, e, s = aerial.x, aerial.z, aerial.e, aerial.s
    pts = p[p[:, 3] == 2]
    u = (pts[:, 0] - x).astype("i").clip(0, dist.shape[1] - 1)
    v = (pts[:, 1] - z).astype("i").clip(0, dist.shape[0] - 1)
    pts = pts[dist[v, u] < 24.0]
    rgb, native = aerial.sample(pts)
    red, g, b = rgb.astype("f4").T
    # A low, repeated yellow-green border can be classified ground.
    # Require both saturated chromatic evidence and a coincident
    # raised NIR return. Concrete and tactile paving are frequent here.
    gold = (
        native
        & (red > 88)
        & (red < 203)
        & (g > 82)
        & (g < 197)
        & (g > 0.858 * red)
        & (g < 1.057 * red)
        & (g > 1.174 * b)
        & (red - b > 21)
        & (b > 39)
    )
    hot = gold & (pts[:, 4] > 1700)
    neutral = native & (g > 150) & (np.ptp(rgb, axis=1) < 21)
    if not neutral.any() or hot.sum() < 12:
        return
    floor = cKDTree(pts[neutral, :2])
    garden = pts[hot]
    xy = garden[:, :2]
    val = rgb[hot]
    brightdist = floor.query(xy, k=4, distance_upper_bound=2.52)[0][:, -1]
    use = np.isfinite(brightdist)
    if use.sum() < 12:
        return
    garden = garden[use]
    xy = xy[use]
    val = val[use]
    # Spatial components of adjacent classified returns.
    pairs = cKDTree(xy).query_pairs(0.555, output_type="ndarray")
    mat = csr_matrix((np.ones(len(pairs)), pairs.T), shape=(len(xy), len(xy)))
    n, labels = connected_components(mat, directed=False)
    counts = np.bincount(labels)
    canopy = p[(p[:, 3] >= 3) & (p[:, 3] <= 5)]
    border_kd = cKDTree(canopy[:, :2])
    ground_kd = cKDTree(pts[:, :2])
    for j in np.flatnonzero(counts >= 10):
        take = np.flatnonzero(labels == j)
        group = garden[take]
        axy = group[:, :2]
        median = float(np.median(group[:, 4]))
        cov = np.cov(axy.T)
        minor, major = np.sqrt(np.linalg.eigvalsh(cov))
        if minor < 0.084 or len(take) > 310 or major > 6.5:
            continue
        d = border_kd.query(axy, distance_upper_bound=1.47)[0]
        near = float(np.isfinite(d).mean())
        mix = ground_kd.query_ball_point(axy, 0.379)
        adj = np.unique([u for l in mix for u in l])
        support = float(gold[adj].mean())
        colour_var = float(np.std(val[take, 1]))

        if (
            len(take) < 15
            or median < 1860
            or near < 0.534
            or support < 0.397
            or colour_var < 16.25
            or major < 0.49
            or minor > 1.43
        ):
            continue
        if len(take) < 21 and minor > 0.328:
            continue
        # Infer only the low habit. These returns follow the terrain
        # surface so they do not resolve individual flowers or heights.
        kd = cKDTree(axy)
        density = kd.query_ball_point(axy, 0.464, return_length=True)
        order = np.argsort(-density, kind="stable")
        blocked = np.zeros(len(take), bool)
        stems = []
        for k in order:
            if blocked[k] or density[k] < 3:
                continue
            inner = kd.query_ball_point(axy[k], 0.51)
            outer = kd.query_ball_point(axy[k], 0.786)
            if len(outer) < 4:
                continue
            point = 0.515 * axy[k] + 0.485 * np.mean(axy[inner], 0)
            val_, vec = np.linalg.eigh(np.cov(axy[outer].T))
            tangent = vec[:, 1]
            angle = math.atan2(tangent[1], tangent[0]) % math.pi
            width = np.sqrt(val_[0])
            length = np.sqrt(val_[1])
            if width < 0.049 or length < 0.127:
                continue
            rx = float(np.clip(length * 1.021, 0.298, 0.416))
            rz = float(np.clip(width * 1.871, 0.158, min(0.38, rx)))
            h = 0.15 + 0.096 * np.clip(width / 0.20, 0, 1)
            stems.append(
                [
                    *map(lambda a: round(float(a), 2), point),
                    round(float(h), 2),
                    0,
                    round(rx, 2),
                    round(rz, 2),
                    round(angle, 3),
                    2,
                ]
            )
            blocked |= np.linalg.norm(axy - point, axis=1) < max(0.47, rx * 1.21)
        if len(stems) < 3:
            continue
        yield dict(
            n=len(axy),
            bounds=np.round(np.r_[axy.min(0), axy.max(0)].astype(float), 2).tolist(),
            height=0.0,
            green=0.0,
            gold=round(support, 2),
            cover=round(near, 2),
            multi=0.0,
            native=1.0,
            stems=stems,
            row=False,
            intensity=int(median),
            texture=round(colour_var, 2),
            bed=True,
        )


def write_landings(result, output):
    rows = []
    for tile in result.values():
        for t in tile["walks"]:
            rows.append([t["way"], t["w"], *t["ends"], *t["knots"]])
    rows.sort()
    dest = output / "vegetation-landings.js"
    dest.write_text(
        "// Generated by site_greens.py from the 2024 Auckland cloud and 2024–25 ortho.\n"
        "// OSM way, width (cm), two endpoints and two measured knots (5 cm units).\n"
        + "export const landings=[\n"
        + ",\n".join("  " + json.dumps(row, separators=(",", ":")) for row in rows)
        + "\n]\n"
    )


def palms(result, output):
    sites = []
    peaks = []
    for tile in result.values():
        for t in tile["heads"]:
            h = t["h"]
            r = t["r"]
            widths = t["widths"]
            if t["sn"] < 6 or t["span"] < 3.0 or t["shaftR"] > 0.40 or t["offset"] > 0.32 * r:
                continue
            if r < 2.8 or r > 5.5 or h < 11 or not 0.155 < r / h < 0.35:
                continue
            if t["gap"] > 0.035 or t["skirt"] > 0.25 or t["echo"] < 0.46:
                continue
            if t["green"] < 0.50 or t["balance"] > 0.27:
                continue
            if widths[1] > 0.41 or widths[2] < 0.80 or widths[4] < 0.46:
                continue
            if t["x"] % 1 != 0.5 or t["z"] % 1 != 0.5:
                continue
            peaks.append([math.floor(t["x"]), math.floor(t["z"]), round(t["baseH"] * 5)])
            # The feather palm geometry reaches 1.17 times the supplied
            # radius. Use the measured 91st percentile radius directly.
            sites.append(
                [
                    round(100 * t["sx"]),
                    round(100 * t["sz"]),
                    round(10 * h),
                    round(100 * r),
                    round(100 * (t["cx"] - t["sx"])),
                    round(100 * (t["cz"] - t["sz"])),
                    1,
                    3,
                    t["light"],
                ]
            )
    path = output / "vegetation-site-palms.js"
    path.write_text(
        "// Generated by site_greens.py. Same units as vegetation-palm-survey.\n"
        "// Each peak is identified by grid cell and recorded height.\n"
        + "export const sitePeaks="
        + json.dumps(peaks, separators=(",", ":"))
        + "\n"
        + "export const sitePalms="
        + json.dumps(sites, separators=(",", ":"))
        + "\n"
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--city", required=True, type=Path)
    ap.add_argument("--sheets", required=True, type=Path)
    ap.add_argument("--matches", required=True, type=Path)
    ap.add_argument("--outlines", type=Path)
    ap.add_argument("--tiles", required=True, type=Path)
    ap.add_argument("--detail", action="append", default=[], type=Path)
    ap.add_argument("--chips", type=Path)
    ap.add_argument("--peaks", type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--index", type=Path, help="write inferred palm and landing modules here")
    ap.add_argument(
        "--select", action="store_true", help="only list intersecting strips for survey-peaks.mjs"
    )
    args = ap.parse_args()
    selected = list(select(args))
    if args.select:
        args.out.write_text(
            json.dumps([dict(path=str(path), bounds=bounds) for path, bounds, _ in selected])
        )
        return
    if not args.peaks:
        ap.error("--peaks is required unless --select is used")
    sources = json.loads(args.peaks.read_text())
    result = {}
    for path, bounds, buildings in selected:
        start = time.monotonic()
        aerial = Aerial(bounds, args)
        dist = buffers(bounds, buildings)
        pts = restricted(path, bounds, dist)
        if len(pts) < 15 or np.count_nonzero(pts[:, 3] == 2) < 15:
            continue
        terrain = Terrain(pts)
        candidates = list(canopy(pts, sources[path.name], terrain, aerial, dist))
        groups = list(islands(pts, terrain, aerial, dist))
        groups += ribbons(pts, aerial, dist)
        walks = list(aisles(args, bounds, pts, terrain, aerial))
        print(
            aerial.key,
            path.name,
            len(pts),
            len(candidates),
            len(groups),
            sum(len(g["stems"]) for g in groups),
            round(time.monotonic() - start, 1),
            flush=True,
        )
        result[aerial.key] = dict(
            name=path.name,
            labels=sorted(set(v[0] or "" for v in buildings)),
            buildings=sorted(v[2] for v in buildings),
            count=len(pts),
            heads=candidates,
            groups=groups,
            walks=walks,
        )
        del pts, terrain, dist
    args.out.write_text(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")
    if args.index:
        args.index.mkdir(exist_ok=True, parents=True)
        write_landings(result, args.index)
        palms(result, args.index)


if __name__ == "__main__":
    main()
