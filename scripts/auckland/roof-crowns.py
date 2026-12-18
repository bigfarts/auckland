"""Recover compact vertical projections on prominent roofs from NZ airborne LiDAR.

Usage from the viewer source root
    python -B roof-crowns.py --cloud mini.npy --out /tmp/profiles.json
    python -B roof-crowns.py --laz-list local-tiles.txt --out /tmp/profiles.json

Input is projection NZTM2000, elevations NZVD2016. The optional pre-extracted
Numpy cloud has columns x,z,height,class,intensity,return_number,
number_of_returns,source,angle where x=easting-1756000 and z=5919600-northing.
Only building returns are used. No image or per-building rules are included.
"""

import os

for name in ("RAYON_NUM_THREADS", "OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS"):
    os.environ[name] = "1"
import argparse
from base64 import b64decode
from collections import Counter
from functools import lru_cache
from gzip import decompress
import json
from math import cos, floor, pi, sin, sqrt
from pathlib import Path
from struct import unpack_from
import sys
from time import monotonic
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import ConvexHull, QhullError
import shapely as sh

# Data use x east, z south in metres with (1756000,5919600) as origin.
X0 = 1756000
Y0 = 5919600
TILE = 1200
MIN_AREA = 80.0
CELL = 0.39
Q = np.quantile
F = lambda x: round(float(x), 3)
fail = Counter()


@lru_cache(maxsize=12)
def sheet(path):
    if not path.exists():
        return []
    data = decompress(b64decode(path.read_bytes().split(b'"')[3]))
    n = unpack_from("<I", data, 16)[0]
    return json.loads(data[-n:])["b"]


def footprint(k, r):
    def shape(points):
        return np.asarray(points, dtype=float).reshape(-1, 2) * 0.1 + np.asarray(k) * TILE

    holes = (r[11] or []) if len(r) >= 12 else []
    return sh.Polygon(shape(r[1]), [shape(h) for h in holes if len(h) >= 6])


def roofs(folder, rect, edits):
    x, z, X, Z = rect
    # A footprint belongs to the cell containing its assigned centre.
    for i in range(floor((x - 420) / TILE), floor((X + 420) / TILE) + 1):
        for j in range(floor((z - 420) / TILE), floor((Z + 420) / TILE) + 1):
            for r in sheet(folder / "sheets" / f"{i}_{j}.js"):
                if r[0] in edits:
                    if not edits[r[0]]:
                        continue
                    r = r.copy()
                    r[1] = edits[r[0]]
                a = r[1]
                if len(a) < 6:
                    continue
                if max(a[::2]) * 0.1 + TILE * i < x or min(a[::2]) * 0.1 + TILE * i > X:
                    continue
                if max(a[1::2]) * 0.1 + TILE * j < z or min(a[1::2]) * 0.1 + TILE * j > Z:
                    continue
                p = footprint((i, j), r)
                if p.area < MIN_AREA or not p.is_valid:
                    continue
                yield (i, j), r, p


def axis(polygon):
    # Fourth angular moment, so both orthogonal families of walls contribute.
    v = np.diff(np.asarray(polygon.exterior.coords), axis=0)
    a = np.arctan2(v[:, 1], v[:, 0])
    w = np.linalg.norm(v, axis=1) ** 1.55
    t = np.angle(np.exp(4j * a) @ w) * 0.25
    # Match the robust dominant frame used in independent roof-plane fits.
    u = 4 * (a - t)
    return float(t + np.angle(np.exp(1j * u) @ (w * np.exp(-0.45 * (np.sin(u) / 0.115) ** 2))) * 0.25)


def basis(angle):
    return np.array([[cos(angle), -sin(angle)], [sin(angle), cos(angle)]])


def cloud_rows(data):
    # x, z, NZVD, last return, flight line, single return
    r, n = data[:, 5], data[:, 6]
    return np.column_stack((data[:, 0:3], r == n, data[:, 7], n == 1)).astype("f4")


def from_laz(path):
    import laspy

    select = (
        laspy.DecompressionSelection.base()
        .decompress_z()
        .decompress_classification()
        .decompress_point_source_id()
    )
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=select) as src:
        for pts in src.chunk_iterator(200000):
            m = np.asarray(pts.classification) == 6
            if not np.any(m):
                continue
            x, z, y = src.header.scales
            a, b, c = src.header.offsets
            r = np.asarray(pts.return_number)[m]
            n = np.asarray(pts.number_of_returns)[m]
            yield np.column_stack(
                (
                    pts.X[m] * x + (a - X0),
                    Y0 - b - pts.Y[m] * z,
                    c + pts.Z[m] * y,
                    r == n,
                    pts.point_source_id[m],
                    n == 1,
                )
            ).astype("f4")


def catalogue(args):
    if args.cloud:
        cloud = np.load(args.cloud, mmap_mode="r")
        xy = cloud[:, :2]
        yield tuple([*xy.min(0), *xy.max(0)]), args.cloud
    else:
        import laspy

        seen = set()
        for line in args.laz_list.read_text().splitlines():
            if not line.strip():
                continue
            path = Path(line.strip())
            if not path.exists():
                print("Missing LAZ", path, file=sys.stderr)
                continue
            with laspy.open(path) as las:
                lo, hi = las.header.mins, las.header.maxs
                rect = tuple(round(float(v), 2) for v in (lo[0] - X0, Y0 - hi[1], hi[0] - X0, Y0 - lo[1]))
                if rect in seen:
                    continue
                seen.add(rect)
                yield rect, path


class Index:
    """A transient bucket sort of a single tile. Adjacent clips share a polygon."""

    def __init__(self, rect, path):
        self.x, self.z, X, Z = rect
        self.n = floor((X - self.x) / 12) + 2
        if path.suffix == ".npy":
            a = np.load(path, mmap_mode="r")
            rows = cloud_rows(a[a[:, 3] == 6])
        else:
            chunks = list(from_laz(path))
            rows = np.concatenate(chunks) if chunks else np.empty((0, 6), "f4")
            del chunks
        codes = self.key(rows[:, 0], rows[:, 1])
        ndx = np.argsort(codes, kind="stable")
        self.samples = rows[ndx]
        self.starts = np.searchsorted(codes[ndx], np.arange((floor((Z - self.z) / 12) + 3) * self.n))

    def key(self, x, z):
        c = np.maximum(0, np.floor((x - self.x) / 12).astype("int32"))
        r = np.maximum(0, np.floor((z - self.z) / 12).astype("int32"))
        return np.minimum(c, self.n - 2) + r * self.n

    def select(self, p, rect):
        x, z, X, Z = p.bounds
        lo, hi = self.key(
            np.array([max(x, rect[0]), min(X, rect[2])]), np.array([max(z, rect[1]), min(Z, rect[3])])
        )
        sections = []
        width = hi % self.n - lo % self.n + 1
        for k in range(lo, hi + 1, self.n):
            a, b = self.starts[k], self.starts[k + width]
            if a != b:
                sections.append(self.samples[a:b])
        if not sections:
            return np.empty((0, 6), "f4")
        v = np.concatenate(sections)
        u, w = v[:, 0], v[:, 1]
        v = v[(u >= x) & (u <= X) & (w >= z) & (w <= Z)]
        if not len(v):
            return v
        return v[sh.contains_xy(p, v[:, 0], v[:, 1])]


def hull(xy):
    try:
        return sh.Polygon(xy[ConvexHull(xy).vertices])
    except QhullError:
        return None


def radius(xy, c):
    return np.hypot(xy[:, 0] - c[0], xy[:, 1] - c[1])


def component_cuts(points):
    # Lower the height through the upper roof. A large, coherent raised cap
    # survives several cuts. Blades and whisker-like poles do not establish
    # a crest on their own; define the upper limit using last returns.
    h = points[:, 2]
    last = points[points[:, 3] > 0]
    if len(last) < 140:
        return
    floor0 = Q(last[:, 2], 0.72) + 0.67
    top = np.partition(last[:, 2], -5)[-5]
    if top - floor0 < 1.72:
        return
    v = points[h > floor0]
    if len(v) < 48:
        return
    bins = np.floor((v[:, :2] - v[:, :2].min(0)) / CELL).astype("i")
    width, height = bins.max(0) + 1
    if width * height > 3_200_000:
        return
    index = bins[:, 0] + width * bins[:, 1]
    crest = np.full(height * width, -np.inf, "f4")
    np.maximum.at(crest, index, v[:, 2])
    crest = crest.reshape(height, width)
    levels = np.arange(top - 1.4, floor0, -0.45)
    if len(levels) > 36:
        levels = np.unique(np.r_[levels[:12], np.linspace(levels[12], levels[-1], 24)])[::-1]
    for cut in levels:
        label, n = ndi.label(crest >= cut, np.ones((3, 3), dtype="u1"))
        cloud = label.ravel()[index]
        population = np.bincount(label.ravel())
        for item in np.flatnonzero((population >= 20) & (population <= 1160)):
            if item == 0:
                continue
            band = v[(cloud == item) & (v[:, 2] >= cut)]
            if len(band) < 48:
                continue
            span = np.ptp(band[:, :2], axis=0)
            if span.min() < 1.95 or span.max() > 17 or span.max() > 2.3 * span.min():
                continue
            yield float(cut), band


def cleartop(packet):
    # Require at least two last returns within 24 cm of each other to
    # eliminate single high echoes from a pole or object above the cap.
    h = np.sort(packet[packet[:, 3] > 0, 2])
    if len(h) < 23:
        return None
    enough = np.flatnonzero(h[1:] - h[:-1] < 0.24)
    if not len(enough):
        return None
    top = h[enough[-1] + 1]
    return float(top)


def peakband(values, minimum=5, step=0.09):
    if len(values) < minimum:
        return None
    u = np.sort(values)
    d = np.searchsorted(u, u + step * 2, side="right") - np.arange(len(u))
    best = np.argmax(d)
    if d[best] < minimum:
        return None
    return float(np.median(u[best : best + d[best]]))


def identify(points, poly, angle, cut, packet, verbose=False):
    def reject(reason):
        fail[reason] += 1
        if verbose:
            print("cut", F(cut), len(packet), reason)
        return None

    tip = cleartop(packet)
    if tip is None or tip < cut + 1.34:
        return reject("top")
    p = packet[packet[:, 2] <= tip + 0.08]
    if len(p) < 46:
        return reject("n")
    xy = p[:, :2]
    h = p[:, 2]
    outline = hull(xy)
    if outline is None or not 3.4 <= outline.area <= 141 or outline.area > 0.21 * poly.area:
        return reject("area")
    area = outline.area
    o = np.array(outline.centroid.coords[0])
    r0 = sqrt(area / pi)
    if np.mean(p[:, 3]) < 0.48 or np.mean(p[:, 5]) < 0.3:
        return reject("multiple")
    if len(p) < 4.9 * area:
        return reject("density")
    frame = (xy - o) @ basis(angle)
    spans = np.ptp(frame, axis=0)
    if min(spans) < 2.08 or max(spans) / min(spans) > 1.79:
        return reject("ratio")
    fill = area / (spans[0] * spans[1])
    if fill < 0.49:
        return reject("fill")
    d = radius(xy, o)
    # A tight, well populated taper must be centered over an enclosing
    # shoulder. This removes flat chimneys, fans, aerials and lift boxes.
    outer = d > r0 * 0.715
    core = d < r0 * 0.426
    if outer.sum() < 18 or core.sum() < 6:
        return reject("support")
    shoulder = float(np.median(h[outer]))
    hi = float(np.median(h[core]))
    rise = hi - shoulder
    if rise < 0.98 or tip - shoulder < 1.52 or rise < r0 * 0.304:
        return reject("rise")
    # No isolated mast may dictate the upper profile.
    if tip - hi > max(1.34, rise * 1.12):
        return reject("spire")
    upper = h > shoulder + 0.55 * rise
    highR = Q(d[upper], 0.8) / r0
    if not 0.17 < highR < 0.855:
        return reject("center")
    shift = np.linalg.norm(np.mean(xy[upper] - o, axis=0)) / r0
    if shift > 0.215:
        return reject("offset")
    bins = np.floor((np.arctan2(xy[:, 1] - o[1], xy[:, 0] - o[0]) + pi) * 8 / pi).astype("i") % 16
    angular = np.bincount(bins[outer], minlength=16)
    if np.count_nonzero(angular) < 13:
        return reject("gaps")
    rho = float(-np.corrcoef(d, np.clip(h, shoulder - 0.04, hi + 0.3))[0, 1])
    if not rho > 0.695:
        return reject("taper")
    # Robust across pitch changes. Near-equal radii should give similar
    # heights in different directions. Reject ragged crown-like returns.
    samples = []
    mad = []
    for l, u in [
        (0, 0.18),
        (0.18, 0.34),
        (0.34, 0.49),
        (0.49, 0.61),
        (0.61, 0.74),
        (0.74, 0.87),
        (0.87, 1.06),
    ]:
        v = (d > l * r0) & (d <= u * r0)
        if np.count_nonzero(v) < 3:
            continue
        y = float(np.median(h[v]))
        samples.append([F(y), F(np.median(d[v]))])
        mad.append(float(np.median(np.abs(h[v] - y))))
    if len(samples) < 5 or np.median(mad) > max(0.165, rise * 0.107):
        return reject("rough")
    # The surrounding roof must lie materially below the shoulder. A
    # smooth high hip, even a symmetrical one, is not a raised projection.
    r = radius(points[:, :2], o)
    ring = (r >= 1.15 * r0) & (r <= 1.52 * r0 + 0.85)
    if ring.sum() < 22:
        return reject("ring")
    h2 = points[ring, 2]
    h90 = float(Q(h2, 0.9))
    jump = shoulder - h90
    if jump < 0.78:
        return reject("gap")
    # Find the next lower coherent ledge close to this boundary.
    edge = (
        (r > r0 * 0.62)
        & (r < r0 * 1.39)
        & (points[:, 2] < shoulder - 0.62)
        & (points[:, 2] > shoulder - 7.5)
    )
    ledge = peakband(points[edge, 2][points[edge, 2] > h90 - 0.44], minimum=7, step=0.095)
    # Use the measured adjacent upper roof if the return distribution
    # does not support fitting an additional level.
    if ledge is None:
        ledge = h90
    if ledge > shoulder - 0.63:
        return reject("flat")
    # A tower contour is persistent over a height interval. Sloping
    # ceilings spread into a larger component just below a narrow cut.
    overlap = (r < r0 * 1.50) & (points[:, 2] > shoulder - 0.61) & (points[:, 2] <= tip + 0.08)
    wider = radius(points[overlap, :2], o)
    if Q(wider, 0.947) > r0 * 1.188:
        return reject("flare")
    # Locate an independently supported, narrow return trace over the
    # verified tip. Its physical use is not determined by laser scans.
    marker = (r < min(1.25, r0 * 0.64)) & (points[:, 2] > tip + 0.56) & (points[:, 2] < tip + 13.0)
    mast = points[marker]
    trace = None
    if len(mast) >= 7 and np.ptp(mast[:, 2]) >= 1.86:
        top = np.max(mast[:, 2])
        cap = mast[mast[:, 2] > top - 0.4]
        if len(cap) >= 3 and len(np.unique(np.floor(mast[:, 2] * 1.35))) >= 4:
            c = np.median(cap[:, :2], axis=0)
            if np.linalg.norm(c - o) < min(0.64, r0 * 0.27) and Q(radius(mast[:, :2], c), 0.65) < 0.56:
                trace = [F(c[0]), F(c[1]), F(top)]
    profile = sorted(samples, key=lambda pair: -pair[1])
    score = (
        rho * 2.0
        + min(1, area / 10)
        + min(1, jump / 2)
        + min(1, rise / 2)
        - 0.52 * shift
        - 0.27 * abs(shoulder - cut - 0.89)
        - 0.2 * np.median(mad)
    )
    if verbose:
        print("cup", F(cut), F(area), F(shoulder), F(tip), F(rho), F(rise), F(jump), F(score))
    return dict(
        o=o,
        width=spans[0],
        depth=spans[1],
        angle=angle,
        area=area,
        density=len(p) / area,
        ledge=ledge,
        jump=jump,
        shoulder=shoulder,
        tip=tip,
        rise=rise,
        rho=rho,
        shift=shift,
        profile=profile,
        mast=trace,
        n=len(p),
        sources=len(np.unique(p[:, 4])),
        score=score,
        cut=cut,
        fill=fill,
        mad=np.median(mad),
        last=np.mean(p[:, 3]),
        single=np.mean(p[:, 5]),
    )


def ledge_bands(points, record):
    # Look for circular / rectangular rims with substantial horizontal
    # returns. Do not extend lower bands to an underlying gable or slab.
    o = record["o"]
    h = record["shoulder"]
    half = np.array([record["width"], record["depth"]]) * 0.5
    uv = (points[:, :2] - o) @ basis(record["angle"])
    rd = np.max(np.abs(uv) / half, axis=1)
    choose = (rd > 0.44) & (rd < 1.56) & (points[:, 2] > h - 7.7) & (points[:, 2] < h + 0.3)
    y = points[choose, 2].astype(float)
    uv = uv[choose]
    rd = rd[choose]
    if len(y) < 24:
        return []
    edges = np.arange(h - 7.8, h + 0.41, 0.04)
    counts, bins = np.histogram(y, edges)
    smooth = ndi.gaussian_filter1d(counts.astype(float), 1.55)
    peaks = np.where((ndi.maximum_filter1d(smooth, 23) == smooth) & (smooth > 1.7))[0]
    out = []
    for k in peaks[::-1]:
        level = peakband(y[np.abs(y - (bins[k] + 0.02)) < 0.23], minimum=10, step=0.093)
        if level is None or level > h + 0.18 or (out and out[-1][0] - level < 0.69):
            continue
        nearby = np.abs(y - level) < 0.184
        if np.count_nonzero(nearby) < max(26, 0.139 * record["n"]):
            continue
        if np.mean(np.abs(y[nearby] - level) < 0.102) < 0.598:
            continue
        r = rd[nearby]
        if not 0.67 < np.median(r) < 1.326 or Q(r, 0.96) > 1.47:
            continue
        p = uv[nearby]
        sect = np.floor((np.arctan2(p[:, 1], p[:, 0]) + pi) * (8 / pi)).astype("i") % 16
        hist = np.bincount(sect, minlength=16)
        if (hist >= 1).sum() < 13 or (hist >= 3).sum() < 7:
            continue
        # Require radial shape evidence on multiple sides; reject false
        # "ledges" on a nearby continuous flat deck.
        sides = np.bincount(sect // 4, minlength=4)
        if min(sides) < 0.072 * len(p):
            continue
        diagonal = np.column_stack([p[:, 0] + p[:, 1], p[:, 1] - p[:, 0]]) / sqrt(2)
        lo, hi = Q(np.column_stack((p, diagonal)), [0.005, 0.995], axis=0)
        if np.max(np.abs(hi[:2] + lo[:2]) / half) > 0.36:
            continue
        whd = hi - lo
        if np.min(whd[:2] / (2 * half)) < 0.7 or np.max(whd[:2] / (2 * half)) > 1.433:
            continue
        if np.max(np.abs(whd[2:] - np.mean(whd[2:]))) > 0.112 * np.mean(whd[2:]):
            continue
        if out and (level < out[-1][0] - 4.3 or np.min(whd[:2] / out[-1][1:3]) < 0.855):
            break
        out.append([F(np.median(y[nearby])), *map(F, whd[:2]), F(np.mean(whd[2:]))])
    return list(reversed(out))


def persistence(group, f):
    # Compare contours over height. A hip or a continuous pitched roof
    # keeps spreading horizontally. A raised drum or vertical stage is
    # approximately constant in width. Use a common angular frame.
    levels = [
        g["cut"]
        for g in group
        if abs(f["shoulder"] - g["shoulder"]) < 0.275
        and abs(f["tip"] - g["tip"]) < 0.39
        and abs(np.log(f["area"] / g["area"])) < 0.117
        and np.linalg.norm(g["o"] - f["o"]) < 0.075 * sqrt(f["area"])
    ]
    return max(levels) - min(levels)


def detect(points, poly, verbose=False):
    if len(points) < 180:
        return []
    angle = axis(poly)
    groups = []
    for cut, packet in component_cuts(points):
        result = identify(points, poly, angle, cut, packet, verbose)
        if result is None:
            continue
        group = next(
            (g for g in groups if np.linalg.norm(result["o"] - g[0]["o"]) <= 0.36 * sqrt(result["area"])),
            None,
        )
        if group is None:
            groups.append([result])
        else:
            group.append(result)
    found = []
    for group in groups:
        for f in group:
            f["plateau"] = persistence(group, f)
        best = max(group, key=lambda f: f["score"] + 0.47 * min(1, f["plateau"] / 0.82))
        bands = ledge_bands(points, best)
        best["bands"] = bands
        if bands:
            lower = [item for item in bands if item[0] < best["shoulder"] - 0.61]
            if lower:
                best["ledge"] = lower[-1][0]
        best["persistence"] = len(group)
        found.append(best)
    for a in found:
        siblings = [
            b
            for b in found
            if b is not a
            and abs(b["shoulder"] - a["shoulder"]) < 0.64
            and abs(b["tip"] - a["tip"]) < 0.76
            and abs(np.log(a["area"] / b["area"])) < 0.36
        ]
        a["siblings"] = len(siblings)
    return sorted(found, key=lambda r: (F(r["o"][0]), F(r["o"][1])))


def publish(a):
    sustained = a["plateau"] >= 0.78 or (
        a["plateau"] >= 0.40 and len(a["bands"]) >= 2 and a["jump"] > 1.6 and a["n"] > 90
    )
    return bool(
        sustained
        and (
            a["siblings"]
            or (
                a["tip"] - min([a["ledge"]] + [x[0] for x in a["bands"]]) > 4.28
                and a["rise"] > 1.48
                and a["rho"] > 0.794
                and a["shift"] < 0.154
                and a["area"] > 5.6
                and a["fill"] > 0.558
            )
        )
    )


def compact(t):
    return [
        *map(F, t["o"]),
        round(t["angle"], 5),
        F(t["width"]),
        F(t["depth"]),
        F(t["ledge"]),
        F(t["shoulder"]),
        F(t["tip"]),
        t["profile"],
        t["mast"],
        t["bands"],
    ]


def structure_stamp(r):
    # Match structureStamp(r) across compact and expanded viewers. Uses
    # the source geometry and base datum, independent of inferred labels.
    h = 2166136261

    def add(v):
        nonlocal h
        h = ((h ^ (int(v) & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF

    add(r[2])
    for ring in [r[1], *((r[11] or []) if len(r) > 11 else [])]:
        add(len(ring))
        for v in ring:
            add(v)
    return h


def corroborate(points, poly, found):
    # A check only. Sparse or partial flight lines may not reconstruct the
    # entire building independently, so these never modify production data.
    for t in found:
        t["checks"] = []
    flights = np.unique(points[:, 4])
    for source in flights:
        subset = points[points[:, 4] == source]
        if len(subset) < 180:
            continue
        if len(flights) == 1:
            continue
        candidates = detect(subset, poly)
        for t in found:
            nearby = [g for g in candidates if np.linalg.norm(t["o"] - g["o"]) < 0.42 * sqrt(t["area"])]
            if not nearby:
                continue
            g = min(nearby, key=lambda a: np.linalg.norm(a["o"] - t["o"]))
            t["checks"].append(
                [
                    int(source),
                    g["n"],
                    publish(g),
                    F(np.linalg.norm(g["o"] - t["o"])),
                    F(g["shoulder"] - t["shoulder"]),
                    F(g["tip"] - t["tip"]),
                    len(g["bands"]),
                ]
            )


def pages(args):
    edits = (
        {int(k): v for k, v in json.loads(args.replacements.read_text()).items()}
        if args.replacements
        else {}
    )
    tiles = list(catalogue(args))
    if args.take:
        tiles = tiles[: args.take]
    union = sh.union_all([sh.box(*rect).buffer(0.03, join_style="mitre") for rect, _ in tiles])
    sh.prepare(union)
    pending = {}
    seen = set()
    count = 0
    tic = monotonic()
    for i, (rect, path) in enumerate(tiles):
        accepted = []
        for key, r, poly in roofs(args.data, rect, edits):
            if args.ids and r[0] not in args.ids:
                continue
            ident = (key, r[0])
            if ident in seen or not sh.covers(union, poly):
                continue
            match = [j for j, (bounds, _) in enumerate(tiles) if sh.intersects(poly, sh.box(*bounds))]
            if not match or i not in match:
                continue
            accepted.append((key, r, poly, max(match)))
        if not accepted:
            continue
        spatial = Index(rect, path)
        for key, r, poly, last in accepted:
            ident = key, r[0]
            p = spatial.select(poly, rect)
            if i != last:
                pending.setdefault(ident, []).append(p)
                continue
            seen.add(ident)
            if ident in pending:
                p = np.concatenate([*pending.pop(ident), p])
            if len(p) < 180:
                continue
            count += 1
            found = detect(p, poly, args.verbose)
            if found:
                if args.validate:
                    saved = fail.copy()
                    corroborate(p, poly, found)
                    fail.clear()
                    fail.update(saved)
                yield key, r, poly, found
        del spatial
        print(
            i + 1,
            "/",
            len(tiles),
            path.name,
            count,
            "buildings",
            round(monotonic() - tic, 2),
            "s",
            flush=True,
            file=sys.stderr,
        )
    print("tested", count, "rejects", fail, file=sys.stderr)


def exclusion(t):
    # Exclude a short perimeter around the supported high-level outline,
    # allowing a small margin for footprint precision and flight alignment.
    R = basis(t[2])
    half = np.max([t[3:5]] + [b[1:3] for b in t[10]], axis=0) * 0.5 + 0.20
    signs = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]])
    return np.round(np.asarray(t[:2]) + signs * half @ R.T, 3).tolist()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--cloud", type=Path)
    mode.add_argument("--laz-list", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--data", type=Path, default=Path("Auckland-data"))
    parser.add_argument("--ids", type=int, nargs="+")
    parser.add_argument("--take", type=int)
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument("--audit", type=Path)
    parser.add_argument("--skip", type=Path)
    parser.add_argument("--stamps", type=Path)
    parser.add_argument(
        "--validate", action="store_true", help="test flight lines separately and report in audit"
    )
    parser.add_argument("--replacements", type=Path)
    parser.add_argument("--fids", type=Path)
    args = parser.parse_args()
    results = {}
    fids = {}
    stamps = {}
    audit = []
    for key, r, poly, found in pages(args):
        packets = [compact(f) for f in found if publish(f)]
        if packets:
            results[str(r[0])] = packets
            stamps[str(r[0])] = structure_stamp(r)
            fids.setdefault("_".join(map(str, key)), []).append(r[0])
            print("Detected", r[0], r[9] if len(r) > 9 else "", len(packets), flush=True)
        for f in found:
            audit.append(
                dict(
                    fid=r[0],
                    tile="_".join(map(str, key)),
                    name=r[9] if len(r) > 9 else "",
                    kind=r[6],
                    roof=F(poly.area),
                    record=compact(f),
                    promoted=publish(f),
                    checks=f.get("checks", []),
                    **{
                        k: F(v)
                        for k, v in f.items()
                        if k not in ("o", "profile", "mast", "bands", "checks")
                    },
                )
            )
    args.out.write_text(json.dumps(results, separators=(",", ":"), sort_keys=True) + "\n")
    if args.audit:
        args.audit.write_text(json.dumps(audit, separators=(",", ":")) + "\n")
    if args.stamps:
        args.stamps.write_text(json.dumps(stamps, separators=(",", ":"), sort_keys=True) + "\n")
    if args.skip:
        args.skip.write_text(
            json.dumps(
                {k: [exclusion(t) for t in v] for k, v in results.items()},
                separators=(",", ":"),
                sort_keys=True,
            )
            + "\n"
        )
    if args.fids:
        args.fids.write_text(
            json.dumps({k: sorted(v) for k, v in fids.items()}, separators=(",", ":"), sort_keys=True)
            + "\n"
        )
    print("promoted", len(results), sum(map(len, results.values())), "from", len(audit))


if __name__ == "__main__":
    main()
