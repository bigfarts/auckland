"""Build an optional appearance table for Auckland roof and wall rendering.

Read packed outlines, ways.gz, ortho60, and heights from the existing
surveys. The candidate list is the JSON from institution-buildings.py.
Run with --fetch only when populating the native RGB source cache. The
cache is not required by the viewer.

Auckland 2024–25 imagery (LINZ 121752) and NZ Building Outlines, LINZ
and Auckland Council CC BY 4.0. Building tags © OpenStreetMap contributors,
ODbL. Coordinates use (E - 1756000, 5919600 - N) in NZTM metres.
"""

from pathlib import Path
from functools import lru_cache
import math, json, struct, base64, gzip
import numpy as np
import shapely as sh
from shapely import Polygon
import cv2, io, requests, tifffile
from collections import defaultdict, Counter
import argparse, re

cv2.setNumThreads(1)

STEP = 1200
ALPHABET = ("AY", "AZ", "BA", "BB", "BC")


def tile(x, z, group=1):
    i = math.floor(x / (480 * group))
    j = math.floor((z + 26400) / (720 * group))
    l = 50 // group
    code = ALPHABET[j // l + 2] + str(32 + i // l)
    name = f"{code}_{1000*group}_{1+j%l:02d}{1+i%l:02d}"
    return name, i * 480 * group, j * 720 * group - 26400


def corner(key, col=0, row=0):
    code, scale, rc = key.split("_")
    left = (int(code[2:]) - 32) * 24000 + (int(rc[2:]) - 1) * 0.48 * int(scale)
    top = (ALPHABET.index(code[:2]) - 2) * 36000 - 26400 + (int(rc[:2]) - 1) * 0.72 * int(scale)
    return left + 38.4 * col, top + 38.4 * row


@lru_cache(maxsize=4)
def rows(directory, key):
    src = (directory / f"{key}.js").read_bytes()
    raw = gzip.decompress(base64.b64decode(src.split(b'"')[3]))
    n = struct.unpack_from("<I", raw, 16)[0]
    return {r[0]: r for r in json.loads(raw[-n:])["b"]}


def shape(key, r):
    origin = 1200 * np.array([int(v) for v in key.split("_")])

    def ring(q):
        return np.asarray(q, dtype=float).reshape(-1, 2) * 0.1 + origin

    return Polygon(ring(r[1]), [ring(h) for h in (r[11] if len(r) > 11 else [])])


def osm_shape(pts):
    return Polygon([(x - 1756000, 5919600 - z) for x, z in pts])


SURFACE = {
    "brick": "brick",
    "wood": "wood",
    "timber": "wood",
    "glass": "glass",
    "metal": "metal",
    "stone": "stone",
    "cement_block": "block",
    "concrete": "concrete",
    "metal_plates": "metal",
    "plaster": "plaster",
}
COVER = {"roof_tiles": "tile", "metal": "iron", "metal_sheet": "iron"}
# Named tags describe a family of finishes, not exact RGB measurements.
PAINT = {
    "white": 0xE9E7DF,
    "cream": 0xE2D8BB,
    "silver": 0xB9BBBC,
    "grey": 0x909397,
    "gray": 0x909397,
    "black": 0x35373C,
    "red": 0xB04239,
    "green": 0x54705D,
    "blue": 0x547499,
    "yellow": 0xE2BF5B,
    "beige": 0xC6B99C,
    "brown": 0x835F50,
    "lightgrey": 0xC2C2BE,
    "tan": 0xC5AB83,
    "orange": 0xC27035,
}


def paint(s):
    if not s:
        return
    if re.fullmatch(r"#[0-9a-fA-F]{6}", s):
        return int(s[1:], 16)
    return PAINT.get(s.lower())


def sources(root):
    for ln in gzip.open(root / "ways.gz", "rb"):
        if b'"building"' not in ln or not any(
            a in ln for a in [b"building:material", b"building:colour", b"roof:material"]
        ):
            continue
        w, coords, t = json.loads(ln)
        if len(coords) < 4 or coords[0] != coords[-1] or t.get("building") in ("roof", "no", None):
            continue
        p = osm_shape(coords)
        if p.area < 24 or not p.is_valid:
            continue
        v = {}
        for key, val in [
            ("cover", COVER.get(t.get("roof:material"))),
            ("wall", paint(t.get("building:colour"))),
            ("finish", SURFACE.get(t.get("building:material"))),
        ]:
            if val is not None:
                v[key] = val
        if v:
            yield p, v, w


def mapped(root):
    # Exact, single-structure polygons only. A campus, partly matching
    # wing, POI or same-name match isn't sufficient evidence for paint.
    index = defaultdict(list)
    for p, v, w in sources(root):
        x, z = p.centroid.coords[0]
        index[(math.floor(x / STEP), math.floor(z / STEP))].append((p, v, w))
    return index


def match(wanted, sites, info):
    if not wanted:
        return
    ids = list(sites)
    if not ids:
        return
    tree = sh.STRtree([sites[i] for i in ids])
    for p, v, w in wanted:
        peers = []
        for ix in tree.query(p):
            q = sites[ids[ix]]
            if min(q.area, p.area) < 0.68 * max(p.area, q.area):
                continue
            area = q.intersection(p).area
            if area > 0.78 * p.area and area > 0.78 * q.area and area / (q.area + p.area - area) > 0.72:
                peers.append(ids[ix])
        if len(peers) == 1:
            info[peers[0]].append((w, v))


@lru_cache(maxsize=4)
def colour_image(path):
    if not path.exists():
        return
    return cv2.imread(str(path), cv2.IMREAD_COLOR)


def photo(root, bounds):
    x0, z0, x1, z1 = bounds
    x0 = math.floor(x0 / 0.6) - 3
    z0 = math.floor(z0 / 0.6) - 3
    x1 = math.ceil(x1 / 0.6) + 3
    z1 = math.ceil(z1 / 0.6) + 3
    image = np.zeros((z1 - z0, x1 - x0, 3), np.uint8)
    for i in range(x0 // 800, (x1 - 1) // 800 + 1):
        for j in range((z0 + 44000) // 1200, (z1 - 1 + 44000) // 1200 + 1):
            left = i * 800
            top = j * 1200 - 44000
            k, _, _ = tile(left * 0.6 + 1, top * 0.6 + 1)
            a = colour_image(root / "ortho60" / (k + ".webp"))
            if a is None or a.shape != (1200, 800, 3):
                continue
            x = max(left, x0)
            z = max(top, z0)
            u = min(x1, left + 800)
            v = min(z1, top + 1200)
            image[z - z0 : v - z0, x - x0 : u - x0, :] = a[z - top : v - top, x - left : u - left, ::-1]
    return image, x0 * 0.6, z0 * 0.6


def roof_sample(root, p):
    if p.area < 65 or p.area > 45000 or not p.is_valid:
        return
    image, x, z = photo(root, p.bounds)
    mask = np.zeros(image.shape[:2], np.uint8)
    for i, g in enumerate((p.exterior, *p.interiors)):
        uv = (np.array(g.coords) - [x, z]) / 0.6 - 0.5
        cv2.fillPoly(mask, [np.rint(uv * 16).astype("i4")], 0 if i else 1, shift=4)
    # Keep an interior away from projecting balconies, eaves, trees
    # and road paint. The coverage checks discard narrow strips.
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5) * 0.6
    inside = dist >= 2.04
    n = inside.sum()
    if n < 95 or n < 0.25 * mask.sum():
        return
    pixels = image[inside].astype("f")
    R, G, B = pixels.T
    L = 0.25 * R + 0.55 * G + 0.20 * B
    valid = (L > 37) & (L < 248) & ~((G > 1.105 * R) & (G > 1.135 * B))
    if valid.sum() < max(85, n * 0.68):
        return
    p0 = pixels[valid]
    # Hue is far more stable than brightness between opposite slopes.
    # Estimate the dominant lobe, then calculate colour using only pixels
    # of this hue. Refuse sites with more than one substantial palette.
    r, g, b = p0.T
    chroma = np.column_stack((r - g, g - b)) / (L[valid, None] + 12)
    centre = np.median(chroma, axis=0)
    hit = np.linalg.norm(chroma - centre, axis=1) < 0.098
    if hit.sum() < max(75, n * 0.65):
        return
    tone = p0[hit]
    levels = L[valid][hit]
    low, mid, high = np.percentile(levels, [12, 50, 88])
    if high - low > min(88, mid * 0.62):
        return
    pix = np.rint(np.median(tone, axis=0)).astype(int)
    # Repeat at the core, away from all roof boundaries. A large change
    # indicates likely misregistration, roofline vegetation, or a wing.
    d = dist[inside][valid][hit]
    deep = d >= max(np.quantile(d, 0.6), 2.92)
    if deep.sum() < 32:
        return
    test = np.median(tone[deep], axis=0)
    if np.max(abs(pix - test)) > 10:
        return
    return tuple(map(int, pix)), float(hit.sum() / n), int(high - low), int(n)


def core_agrees(root, p, rgb):
    """Check raw 60 cm pixel centres well inside the registered roof."""
    core = p.buffer(-2.8)
    if core.is_empty:
        return False
    image, x, z = photo(root, p.bounds)
    xs = x + (np.arange(image.shape[1]) + 0.5) * 0.6
    zs = z + (np.arange(image.shape[0]) + 0.5) * 0.6
    inside = sh.contains_xy(core, xs[None, :], zs[:, None])
    pixels = image[inside]
    # Only remove the no-data sentinel. Keep both slopes and their shadows.
    pixels = pixels[np.any(pixels != 0, axis=1)]
    if len(pixels) < 32:
        return False
    return bool(np.max(np.abs(np.median(pixels, axis=0) - rgb)) <= 10)


def split(n):
    return (n >> 16 & 255, n >> 8 & 255, n & 255)


def pack(a):
    return (int(a[0]) << 16) | (int(a[1]) << 8) | int(a[2])


def skim(root, directory, public):
    wanted = mapped(root)
    target = defaultdict(set)
    for k, i, *_ in public:
        target[tuple(map(int, k.split("_")))].add(i)
    found = defaultdict(list)
    obs = {}
    for i, j in sorted(set(target) | set(wanted)):
        key = f"{i}_{j}"
        if not (directory / f"{key}.js").exists():
            continue
        page = rows(directory, key)
        plan = {}
        for id, r in page.items():
            if len(r[1]) < 6 or r[6] in (11, 12, 13):
                continue
            if (i, j) not in wanted and id not in target[i, j]:
                continue
            p = shape(key, r)
            if not p.is_valid:
                continue
            plan[id] = p
        match(wanted.get((i, j)), plan, found)
        samples = target[i, j] | (set(found) & set(plan))

        def image_order(id):
            return *tile(*plan[id].centroid.coords[0]), id

        for id in sorted(samples & plan.keys(), key=image_order):
            p = plan[id]
            r = page[id]
            q = roof_sample(root, p) if r[5] else None
            obs[id] = [key, r[5], q]
    return obs, found


# Native photo coverage, as (LINZ map sheet, 512 px column, 512 px row).
# Limited to sampled areas with measured roof planes, varied institutional
# roof colours and OSM-tagged roof materials. All covered outlines are
# classified with the same filters, including unlabelled neighbours.
NATIVE_BLOCKS = [
    ["BA31_1000_1948", 10, 9],
    ["BA31_1000_1842", 4, 10],
    ["BA31_1000_2544", 11, 15],
    ["BA31_1000_4040", 11, 6],
    ["BA31_1000_4040", 12, 5],
    ["BA31_1000_4040", 12, 6],
    ["BA31_1000_4040", 10, 7],
    ["BA31_1000_4040", 12, 9],
    ["BA31_1000_4041", 2, 9],
    ["BA31_1000_4041", 3, 9],
    ["BA31_1000_4041", 0, 10],
    ["BA31_1000_4041", 0, 9],
    ["BA31_1000_4041", 2, 11],
    ["BA31_1000_4944", 10, 9],
    ["BA31_1000_4844", 0, 7],
    ["BA31_1000_4844", 1, 8],
    ["BA31_1000_4741", 1, 11],
    ["BA31_1000_4644", 9, 12],
    ["BA31_1000_4647", 2, 10],
    ["BA32_1000_3604", 3, 17],
    ["BA32_1000_3603", 12, 15],
    ["BA32_1000_3904", 3, 12],
    ["BA32_1000_3904", 4, 14],
    ["BA32_1000_3904", 5, 12],
    ["BA32_1000_3904", 5, 13],
    ["BA32_1000_3904", 6, 12],
    ["BA32_1000_3904", 4, 13],
    ["BA32_1000_3904", 3, 13],
    ["BA32_1000_3904", 5, 11],
    ["BA32_1000_3909", 11, 6],
    ["BA32_1000_4603", 11, 2],
    ["BA32_1000_4222", 1, 3],
    ["BA32_1000_4247", 1, 10],
    ["BB32_1000_1026", 2, 9],
]


SOURCE_URL = "https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/"


class Native:
    def __init__(self, path, download=0):
        self.path = Path(path)
        self.path.mkdir(exist_ok=True, parents=True)
        self.connection = requests.Session()
        self.connection.headers.update({"User-Agent": "AucklandWalk/1.0 geodata-preprocessing"})
        self.remaining = download
        self.used = 0

    def read(self, key, i, n):
        if not re.fullmatch("[A-Z]{2}[0-9]{2}_1000_[0-9]{4}", key):
            raise ValueError(key)
        if not 0 < n < 1_240_000:
            raise ValueError("Unexpected TIFF block")
        filepath = self.path / f"{key}-{i}-{n}.bin"
        if not filepath.exists():
            if n > self.remaining:
                raise FileNotFoundError(filepath)
            with self.connection.get(
                SOURCE_URL + key + ".tiff",
                headers={"Range": f"bytes={i}-{i+n-1}"},
                stream=True,
                timeout=(12, 20),
            ) as response:
                response.raise_for_status()
                if response.status_code != 206 or not response.headers.get("Content-Range", "").startswith(
                    f"bytes {i}-{i+n-1}/"
                ):
                    raise RuntimeError("Server did not honour byte range")
                if len(response.content) != n:
                    raise RuntimeError("Invalid byte range")
                self.remaining -= n
                self.used += n
                filepath.write_bytes(response.content)
        return filepath.read_bytes()

    @lru_cache(maxsize=8)
    def layout(self, key):
        with tifffile.TiffFile(io.BytesIO(self.read(key, 0, 65536))) as tile:
            page = tile.pages[0]
            if (
                page.shape[:2] != (9600, 6400)
                or page.tilewidth != 512
                or page.tilelength != 512
                or page.compression != 50001
            ):
                raise ValueError("LINZ native tile layout changed")
            return list(zip(page.dataoffsets, page.databytecounts))

    @lru_cache(maxsize=10)
    def chip(self, key, col, row):
        i, n = self.layout(key)[row * 13 + col]
        src = self.read(key, i, n)
        img = cv2.imdecode(np.frombuffer(src, np.uint8), cv2.IMREAD_COLOR)
        if img is None or img.shape != (512, 512, 3):
            raise ValueError((key, col, row))
        return img[:, :, ::-1].copy()


@lru_cache(1)
def heights(path):
    with np.load(path) as d:
        return d["terrain"], d["surface"]


def slope_field(root, x, z):
    _, left, top = tile(x + 19, z + 19, 10)
    i = round(x - left) - 6
    j = round(z - top) - 6
    ox = left + i
    oz = top + j
    # The source DSM contains quantized height above the 2 m DEM.
    # Sample at pixel centres, joining neighbouring survey tiles.
    surface = np.zeros((52, 52), "f")
    sources = {tile(ox + x1, oz + z1, 10) for x1 in [0, 51] for z1 in [0, 51]}
    for name, l, t in sorted(sources):
        u = np.arange(52, dtype="f") + (ox - l)
        v = np.arange(52, dtype="f") + (oz - t)
        xx, zz = np.meshgrid(u * 0.5 - 0.25, v * 0.5 - 0.25)
        valid = (u >= 0) & (u < 4800) & (v[:, None] >= 0) & (v[:, None] < 7200)
        for path in sorted((root / "heights").glob(f"{name}-*.npz")):
            dem, dsm = heights(path)
            base = (
                cv2.remap(dem, xx, zz, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype("f") * 0.02
            )
            rel = (
                dsm[np.clip(v.astype(int), 0, 7199)[:, None], np.clip(u.astype(int), 0, 4799)].astype("f")
                ** 2
                / 128
            )
            good = valid & (base > -20) & (rel > 1.8) & (rel < 480)
            surface[good] = base[good] + rel[good]
    return surface, ox, oz


def normal(data, x, z):
    field, a, b = data
    ix = math.floor(x - a)
    iz = math.floor(z - b)
    patch = field[iz - 2 : iz + 3, ix - 2 : ix + 3]
    if patch.shape != (5, 5):
        return
    relx = ix + a + 0.5 - x
    relz = iz + b + 0.5 - z
    r = np.arange(-2, 3)
    dx = np.tile(r + relx, 5)
    dz = np.repeat(r + relz, 5)
    keep = (dx * dx + dz * dz < 4.225) & (patch.ravel() > 0)
    if keep.sum() < 10:
        return
    # Fit a local roof plane, trimming isolated height outliers.
    terms = np.column_stack((dx[keep], dz[keep], np.ones(keep.sum())))
    y = patch.ravel()[keep]
    coef = np.linalg.lstsq(terms, y, rcond=None)[0]
    error = terms @ coef - y
    if abs(error).max() > 0.65:
        w = abs(error) < 0.32
        if w.sum() < 9:
            return
        coef = np.linalg.lstsq(terms[w], y[w], rcond=None)[0]
        error = terms[w] @ coef - y[w]
    return (*coef, np.sqrt(np.mean(error**2)))


def spectral():
    n = 96
    fx, fz = np.meshgrid(np.fft.rfftfreq(n), np.fft.fftfreq(n))
    mag = np.hypot(fx, fz)
    take = (mag > 0.135) & (mag < 0.472)
    win = np.hanning(64).astype("f")
    win = win[:, None] * win[None, :]
    return fx[take], fz[take], mag[take], take, win


fx, fz, mag, take, win = spectral()


def texture(root, source, k, step=26, min_inband=0, field=None):
    img = source.chip(*k)
    x, z = corner(*k)
    data = slope_field(root, x, z) if field is None else field
    g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype("f")
    hp = g - cv2.GaussianBlur(g, (0, 0), 1.15)
    for v in range(32, 481, step):
        for u in range(32, 481, step):
            if k[1] * 512 + u + 32 > 6400 or k[2] * 512 + v + 32 > 9600:
                continue
            X = x + 0.075 * u
            Z = z + 0.075 * v
            n = normal(data, X, Z)
            if n is None:
                continue
            dx, dz, h, fit = n
            m = np.hypot(dx, dz)
            if fit > 0.235 or m > 0.925:
                continue
            crop = hp[v - 32 : v + 32, u - 32 : u + 32]
            spectrum = np.fft.rfft2(crop * win, (96, 96), axes=(-2, -1))
            power = abs(spectrum[take]) ** 2
            # Optional for secondary surveys. Avoid magnifying leakage
            # from an excluded fundamental when normalising the passband.
            if min_inband and power.sum() < min_inband * (abs(spectrum) ** 2).sum():
                power.fill(0)
            power = power / np.maximum(power.sum(), 1)
            dot = abs(fx * dx + fz * dz) / np.maximum(mag * m, 1.0e-5)
            across = dot < 0.21
            along = dot > 0.977
            t = np.argmax(power)
            px = img[v - 10 : v + 10, u - 10 : u + 10].reshape(-1, 3)
            RGB = np.median(px, axis=0).astype(int).tolist()

            # frequency centred on plane gradient (course lines) or perpendicular (ribs)
            def peak(mask):
                if not mask.any():
                    return (0, 0, 0)
                index = power[mask].argmax()
                return power[mask].sum(), mag[mask][index], power[mask][index]

            tiled = peak(along)
            rib = peak(across)
            yield np.array(
                [
                    X,
                    Z,
                    h,
                    dx,
                    dz,
                    m,
                    fit,
                    *RGB,
                    np.sqrt((crop * win).var()),
                    mag[t],
                    power[t],
                    dot[t],
                    *tiled,
                    *rib,
                    fx[t],
                    fz[t],
                ]
            )


def evidence(a):
    # 7.5 cm samples. A tile course crosses the downhill axis. A
    # long-run rib runs with the fall. Exclude frequencies close to
    # Nyquist, and reject isolated skylight, ridge and shadow edges.
    x, z, h, dx, dz, slope, fit, r, g, b, s, f, power, dot, along, fa, pa, across, fb, pb, fx, fz = a.T
    repeat = 0.075 * np.sqrt(1 + slope * slope) / np.maximum(fa, 0.001)
    tile = (
        (slope > 0.15)
        & (along > 0.36)
        & (along > across + 0.16)
        & (pa > 0.028)
        & (abs(f - fa) < 0.02)
        & (repeat > 0.26)
        & (repeat < 0.41)
    )
    ribs = (across > 0.32) & (across > along + 0.16) & (pb > 0.025) & (abs(f - fb) < 0.02)
    # Flat surfaces give no reliable downhill direction. Demand a
    # stronger narrowband signal there, still at sheet-rib spacing.
    iron = (f > 0.31) & (f < 0.426) & (power > 0.025) & (ribs | ((slope < 0.13) & (power > 0.038)))
    return tile, iron


def coherent(a, hits):
    # Find the repeating orientation/frequency in separate windows.
    # The sign of an FFT axis has no meaning. A right-angle bend may
    # put the same roof material on a perpendicular wing.
    match = a[hits]
    if len(match) < 5:
        return None
    angle = np.arctan2(match[:, 21], match[:, 20])
    strongest = None
    for f, theta in zip(match[:, 11], angle):
        same = (abs(match[:, 11] - f) < 0.022) & (np.cos((angle - theta) * 4) > 0.87)
        q = match[same]
        if len(q) < 5 or len(q) < 0.05 * len(a) or np.linalg.norm(np.ptp(q[:, :2], axis=0)) < 5:
            continue
        if strongest is None or len(q) > len(strongest):
            strongest = q
    return strongest


def qualifying(a):
    if len(a) < 5:
        return {}
    tile, iron = evidence(a)
    result = {}
    for name, hits in [("tile", tile), ("iron", iron)]:
        good = coherent(a, hits)
        if good is not None:
            result[name] = good
    return result


def native_rows(directory, centres):
    # Test every outline touched by native samples, including neighbours.
    grouped = defaultdict(list)
    for i, (x, z, *_) in enumerate(centres):
        grouped[f"{math.floor(x/STEP)}_{math.floor(z/STEP)}"].append(i)
    for key, ix in sorted(grouped.items()):
        a = centres[ix]
        extent = sh.box(*a[:, :2].min(axis=0), *a[:, :2].max(axis=0))
        if not (directory / f"{key}.js").exists():
            continue
        for r in rows(directory, key).values():
            if not r[5] or r[6] in (11, 12, 13) or len(r[1]) < 6:
                continue
            p = shape(key, r)
            if p.area < 65 or not p.is_valid:
                continue
            if not extent.intersects(p):
                continue
            points = a[sh.contains_xy(p.buffer(-0.97), a[:, 0], a[:, 1])]
            if len(points) < 5:
                continue
            yield key, r, p, points, qualifying(points)


def native_choice(points, hits):
    # Select distinct roof coverings only where they can be separated by a
    # measured pitch gap. In a mixed building there is no common cover.
    if not hits:
        return

    def spacing(name):
        # Plane distance along a tile slope, transverse distance between
        # sheet ribs. No spacing is assumed from a material tag alone.
        a = hits[name]
        repeat = 0.075 / a[:, 11]
        if name == "tile":
            repeat *= np.hypot(1, a[:, 5])
        lo, mid, hi = np.percentile(repeat, [10, 50, 90])
        if hi - lo > 0.17 * mid:
            return
        return round(float(mid), 3)

    def band(name, a):
        # Representative colour of the repeating material. Keep the RGB
        # level in the same survey space as the packed roof colour.
        rgb = pack(np.rint(np.median(a[:, 7:10], axis=0)))
        return name, rgb

    if len(hits) == 1:
        name, a = next(iter(hits.items()))
        if len(a) < max(6, len(points) * 0.09):
            return
        kind, c = band(name, points)
        result = {"cover": kind, "roof": c}
        s = spacing(kind)
        if s is not None:
            result["spacing"] = s
        return result
    tile, iron = hits["tile"], hits["iron"]
    lo = np.percentile(iron[:, 5], 90)
    hi = np.percentile(tile[:, 5], 10)
    if lo + 0.12 >= hi or min(len(tile), len(iron)) < 10:
        return
    split = round(float((lo + hi) / 2), 3)
    return {
        "pitch": split,
        "flat": band("iron", iron),
        "steep": band("tile", tile),
        "intervals": (spacing("iron"), spacing("tile")),
    }


def sheet_axis(samples):
    # On a nearly level roof, a small error in height can rotate the
    # projected gradient by 90 degrees. Measure the physical axis across
    # the ribs directly, independently of steeper wings. Angles modulo pi.
    low = samples[samples[:, 5] < 0.13]
    if len(low) < 8:
        return
    a = np.arctan2(low[:, 21], low[:, 20])
    mean = np.mean(np.exp(2j * a))
    angle = np.angle(mean) * 0.5
    if abs(mean) < 0.99 or np.quantile(abs(np.sin(a - angle)), 0.90) > 0.052:
        return
    return round(float(angle), 4)


def build(obs, tags, native):
    output = {}
    for id, records in tags.items():
        if len(records) != 1 or id not in obs or not obs[id][1]:
            continue
        output[id] = records[0][1].copy()
    stable = {}
    for id, (key, old, sample) in obs.items():
        if not old or not sample:
            continue
        rgb, fraction, spread, n = sample
        change = max(abs(u - v) for u, v in zip(rgb, split(old)))
        # Suppress unchanged colours, and reject the exceptional large
        # disagreements that indicate stale footprints or shadow.
        if change <= 42 and fraction >= 0.73 and spread < 68:
            stable[id] = pack(rgb)
            if change >= 12:
                output.setdefault(id, {})["roof"] = stable[id]
    for key, r, p, points, hits in native:
        if not hits:
            continue
        fit = native_choice(points, hits)
        if not fit:
            continue
        entry = output.setdefault(r[0], {})
        if "cover" in entry and fit.get("cover") != entry["cover"]:
            continue
        # Repetitive shadows can make one slope dominate the spectral
        # detections. On a single cover prefer a stable whole-roof tone.
        if fit.get("cover") and r[0] in stable:
            fit["roof"] = stable[r[0]]
        if "iron" in hits:
            orientation = sheet_axis(hits["iron"])
            if orientation is not None:
                fit["across"] = orientation
        entry.update(fit)
    return output


def write(out, destination):
    with destination.open("w") as f:
        f.write("// Generated from LINZ Auckland 2024–25 RGB and 2024 heights, CC BY 4.0.\n")
        f.write("// Explicit wall and roof tags © OpenStreetMap contributors, ODbL.\n")
        f.write("// [roof RGB, wall RGB, optional roof cover, optional cladding, optional spacing (m)].\n")
        f.write("export const paints={\n")
        for i, row in sorted(out.items()):
            a = [row.get(k) for k in ("roof", "wall", "cover", "finish", "spacing")]
            while a and a[-1] is None:
                a.pop()
            if not a:
                continue
            f.write('  "' + str(i) + '":' + json.dumps(a, separators=(",", ":")) + ",\n")
        f.write(
            "}\n\n// [rise/run threshold, low cover, low RGB, high cover, high RGB, low spacing (m), high spacing (m)].\n"
        )
        f.write("export const mixed={\n")
        for i, r in sorted(out.items()):
            if "pitch" not in r:
                continue
            f.write(
                '  "'
                + str(i)
                + '":'
                + json.dumps([r["pitch"], *r["flat"], *r["steep"], *r["intervals"]], separators=(",", ":"))
                + ",\n"
            )
        f.write("}\n")
        f.write("\n// Across visible ribs on nearly level roofs, +x towards +z in radians.\n")
        f.write("export const ribs={\n")
        for i, row in sorted(out.items()):
            if "across" in row:
                f.write('  "' + str(i) + '":' + str(row["across"]) + ",\n")
        f.write("}\n")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("cache", type=Path, help="Auckland source archive")
    cli.add_argument("institutions", type=Path, help="matched outlines from institution-buildings.py")
    cli.add_argument("--sheets", type=Path, default=Path("Auckland-data/sheets"))
    cli.add_argument("--native", type=Path, help="native COG block cache (default CACHE/appearance)")
    cli.add_argument("--fetch", action="store_true", help="download missing LINZ blocks, capped at 15 MiB")
    cli.add_argument("--out", type=Path, default=Path("src/auckland/architecture-appearance-data.js"))
    cli.add_argument("--audit", type=Path, help="write per-building measures to a separate JSON")
    args = cli.parse_args()
    source = Native(args.native or args.cache / "appearance", 15 * 1024 * 1024 if args.fetch else 0)
    for key, col, row in NATIVE_BLOCKS:
        source.chip(key, col, row)
    native = np.array([a for k in NATIVE_BLOCKS for a in texture(args.cache, source, k)])
    if len(native) < 5:
        raise RuntimeError("No native DSM overlap. Check the heights archive.")
    surveyed = list(native_rows(args.sheets, native))
    observations, tags = skim(args.cache, args.sheets, json.loads(args.institutions.read_text()))
    result = build(observations, tags, surveyed)
    if args.audit:
        evidence = {
            r[0]: {"key": key, "windows": len(a), "coherent": {m: len(t) for m, t in h.items()}}
            for key, r, p, a, h in surveyed
        }
        args.audit.write_text(
            json.dumps(
                dict(rgb=observations, osm=tags, native=evidence, result=result), separators=(",", ":")
            )
            + "\n"
        )
    write(result, args.out)
    print(len(native), "plane samples over", len(surveyed), "roofs")
    print(len(result), "appearances", dict(Counter(k for v in result.values() for k in v)))


if __name__ == "__main__":
    main()
