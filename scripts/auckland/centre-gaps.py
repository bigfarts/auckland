"""Mask inferred centre dashes on visible stretches of bare asphalt.

python3 scripts/auckland/centre-gaps.py CACHE --fetch --check

Use NumPy, Pillow (WebP), SciPy, tifffile and requests. Without --fetch
all inputs must already be present locally. Omit --check to refresh
streetscape-centre-gap-data.js.

Uses the public Auckland 0.075 m Urban Aerial Photos (2024–25) available
from LINZ under CC BY 4.0. The 60 cm survey packed in Auckland-data finds
candidates. Check those against the same imagery's 15 cm COG overviews.
Retain a default marking in shade, at bright ridges or on ambiguous ways.
The result records distances, with no image data or changes to lane counts.
"""

import base64
import gzip
import io
import json
import struct
from argparse import ArgumentParser
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
import requests
from scipy.ndimage import map_coordinates
import tifffile

project = Path(__file__).resolve().parents[2]
data = project / "Auckland-data"
dest = project / "src/auckland/streetscape-centre-gap-data.js"
base = "https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/"


def read(path):
    return base64.b64decode(path.read_bytes().split(b'"')[3])


def roads(kinds=(5,), visit=None):
    raw = defaultdict(list)
    for i, page in enumerate(sorted((data / "sheets").glob("*.js"))):
        x, z = [int(a) * 1200 for a in page.stem.split("_")]
        b = gzip.decompress(read(page))
        count = struct.unpack_from("<I", b, 16)[0]
        objects = json.loads(b[-count:])
        if visit is not None:
            visit(x, z, objects)
        for r in objects["r"]:
            if r[1] in kinds:
                raw[r[0]].append([x, z, r])
        if i % 500 == 0:
            print("sheets", i, len(raw), flush=True)
    return raw


def eligible(r, kinds=(5,)):
    fid, k, w, lanes, flags, speed, name, path = r
    return (
        k in kinds
        and fid > 0
        and lanes == 2
        and 560 <= w <= 1430
        and flags & 128
        and not flags & 95
        and speed <= 60
        and bool(name)
        and len(path) >= 4
    )


def merge(clips, kinds=(5,)):
    # Overlapping clips must form one directed chain with exact shared
    # vertices. Skip ambiguous crossings and incomplete sequences.
    if not all(eligible(r, kinds) for x, z, r in clips):
        return
    links = {}
    prev = {}
    for x, z, r in clips:
        p = r[-1]
        xy = list(zip([x * 20 + a for a in p[::2]], [z * 20 + b for b in p[1::2]]))
        if len(set(xy)) < len(xy):
            return
        for a, b in zip(xy, xy[1:]):
            if links.get(a, b) != b or prev.get(b, a) != a:
                return
            links[a] = b
            prev[b] = a
    ends = set(links) - set(prev)
    if len(ends) != 1:
        return
    path = [ends.pop()]
    while path[-1] in links:
        path.append(links[path[-1]])
    if len(path) != len(links) + 1:
        return
    return np.asarray(path) * 0.05


def frame(path, step=0.5):
    v = np.diff(path, axis=0)
    length = np.linalg.norm(v, axis=1)
    dist = np.r_[0.0, np.cumsum(length)]
    where = np.arange(0.25, dist[-1], step)
    i = np.searchsorted(dist, where, side="right") - 1
    u = v[i] / length[i, None]
    return path[i] + u * (where - dist[i])[:, None], u[:, ::-1] * [1.0, -1.0], dist


def extract(raw):
    rays = {}
    atlas = defaultdict(list)
    for fid, clips in raw.items():
        path = merge(clips)
        if path is None:
            continue
        mid, side, dist = frame(path)
        if len(mid) < 76:
            continue
        rays[fid] = np.zeros((len(mid), 29, 3), np.uint8)
        keys = (mid // 1200).astype(int)
        groups = keys[:, 0] + keys[:, 1] * 1000
        for k in np.unique(groups):
            sel = np.flatnonzero(groups == k)
            i, j = keys[sel[0]]
            atlas[(i, j)].append((fid, sel, mid[sel], side[sel]))
    print("sampling", len(rays), len(atlas), sum(len(r) * 0.5 for r in rays.values()) / 1000, flush=True)
    for ii, ((i, j), items) in enumerate(sorted(atlas.items())):
        tile = data / "detail" / f"{i}_{j}.js"
        if not tile.exists():
            continue
        im = np.asarray(Image.open(io.BytesIO(read(tile))).convert("RGB"))
        if im.shape != (2002, 2002, 3):
            continue
        for fid, sel, mid, side in items:
            xy = mid[:, None, :] + side[:, None, :] * np.arange(-14, 15)[None, :, None] * 0.3
            pos = ((xy - [i * 1200, j * 1200]) / 0.6 + 0.5)[..., ::-1].transpose(2, 0, 1)
            for c in range(3):
                rays[fid][sel, :, c] = map_coordinates(im[:, :, c], pos, order=1)
        if ii % 100 == 0:
            print(ii, flush=True)
    return rays


def score(rgb):
    data = rgb.astype("f4")
    g = data @ [0.23, 0.67, 0.1]
    center = g[:, 8:-8]
    full = g[:, 5:-5]
    col = data[:, 7:-7, :]
    bright = np.mean((full > 58) & (full < 177), axis=1)
    neutral = np.mean(np.ptp(col, axis=2) < 20, axis=1)
    texture = np.std(center, axis=1)
    pin = (g[:, 3:-13] + g[:, 4:-12] + g[:, 5:-11] + g[:, 11:-5] + g[:, 12:-4] + g[:, 13:-3]) / 6
    sharp = np.minimum(center - pin, 1.3 * (center - (g[:, 6:-10] + g[:, 10:-6]) * 0.5))
    high = sharp.max(axis=1)
    brightness = center.mean(1)
    return np.stack(
        (
            brightness,
            texture,
            high,
            bright,
            neutral,
            full.max(1) - full.min(1),
            center.max(1) - center.min(1),
        ),
        axis=1,
    )


def runs(m):
    return np.flatnonzero(np.diff(np.r_[False, m, False])).reshape(-1, 2)


def rolling(q, n):
    s = np.r_[0.0, np.cumsum(q)]
    return s[n:] - s[:-n]


def blank(rgb):
    # Windows sample in half-metre increments along the road. The
    # strongest narrow highlight across the whole corridor is relevant
    # even if a stripe has shifted from the mapped centre.
    light, texture, ridge, bright, neutral, span, core = score(rgb).T
    visible = (
        (light > 65)
        & (light < 161)
        & (bright > 0.90)
        & (neutral > 0.9)
        & (texture < 5.7)
        & (span < 27)
        & (ridge < 8.7)
    )
    hot = (ridge > 12) | (core > 32) | (span > 49) | (light > 166)
    w = 72
    strong = (
        (rolling(visible, w) >= 48)
        & (rolling(hot, w) <= 5)
        & (rolling(ridge > 8, w) <= 16)
        & (rolling(ridge, w) < 4.73 * w)
    )
    use = np.zeros(len(ridge), bool)
    for a, b in runs(strong):
        use[a : b - 1 + w] = True
    # Protect junction approaches and short bursts of bright paint.
    for a, b in runs(rolling(hot, 6) >= 4):
        use[max(0, a - 2) : b + 7] = False
    use[:12] = False
    use[-12:] = False
    result = []
    for a, b in runs(use):
        if b - a < 55:
            continue
        pts = np.flatnonzero(visible[a:b])
        if len(pts) < 43:
            continue
        lo = a + int(pts[0])
        hi = a + int(pts[-1]) + 1
        if hi - lo >= 55:
            result.append([lo * 0.5, hi * 0.5])
    return result


def key_at(l, t):
    row, sz = divmod(t + 26400, 36000)
    col, sx = divmod(l, 24000)
    return f"{('AY','AZ','BA','BB','BC')[row+2]}{32+col}_1000_{1+sz//720:02}{1+sx//480:02}"


def filename(key, a):
    return cache / (key + "-" + str(a) + ".bin")


def grab(item):
    key, a, n = item
    with requests.get(
        base + key + ".tiff", headers={"Range": f"bytes={a}-{a+n-1}"}, stream=True, timeout=24
    ) as res:
        expected = f"bytes {a}-{a+n-1}/"
        if res.status_code != 206 or not res.headers.get("Content-Range", "").startswith(expected):
            raise ValueError("Unexpected COG response for " + key)
        part = res.raw.read(n)
        if len(part) != n:
            raise ValueError("Truncated COG block for " + key)
    dst = filename(key, a)
    temp = dst.with_suffix(".part")
    temp.write_bytes(part)
    temp.replace(dst)


def ensure(items, fetch):
    missing = []
    for key, a, n in items:
        file = filename(key, a)
        if not file.exists() or file.stat().st_size != n:
            missing.append((key, a, n))
    if not missing:
        return
    if not fetch:
        raise FileNotFoundError(f"{len(missing)} COG blocks missing. Add --fetch to read them from LINZ.")
    if sum(t[2] for t in missing) > 110_000_000 or any(n <= 0 or n > 500_000 for _, _, n in missing):
        raise ValueError("Unexpected survey volume")
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(grab, missing))


def catalogue(fetch):
    file = cache / "collection.json"
    if not file.exists() and fetch:
        r = requests.get(base + "collection.json", timeout=24)
        r.raise_for_status()
        file.write_bytes(r.content)
    index = json.loads(file.read_text())
    assert index["license"] == "CC-BY-4.0"
    return {item["href"][2:-5] for item in index["links"] if item["rel"] == "item"}


@lru_cache(maxsize=24)
def strips(key):
    head = filename(key, 0)
    with tifffile.TiffFile(head) as f:
        part = f.pages[1]
        assert part.shape == (4800, 3200, 4) and (part.tilelength, part.tilewidth) == (512, 512)
        return list(zip(part.dataoffsets, part.databytecounts))


def survey(way, gaps, margin=16.5, step=0.15, half=22):
    mid, side, dist = frame(way, step)
    axis = np.arange(len(mid)) * step + 0.25
    include = np.zeros(len(mid), bool)
    for a, b in gaps:
        include |= (axis >= a - margin) & (axis <= b + margin)
    sel = np.flatnonzero(include)
    xy = mid[sel, None, :] + side[sel, None, :] * np.arange(-half, half + 1)[None, :, None] * 0.15
    x, z = xy[:, :, 0], xy[:, :, 1]
    sheets = (x // 480 + 1000 * ((z + 26400) // 720)).astype(int)
    for num in np.unique(sheets):
        q = np.nonzero(sheets == num)
        l = (num + 500) % 1000 - 500
        t = (num - l) // 1000
        l = int(l * 480)
        t = int(t * 720 - 26400)
        key = key_at(l, t)
        if key not in native:
            continue
        u, v = (x[q] - l) / 0.15 - 0.5, (z[q] - t) / 0.15 - 0.5
        ix = np.clip((u // 512).astype(int), 0, 6)
        iz = np.clip((v // 512).astype(int), 0, 9)
        for k in np.unique(ix + 7 * iz):
            sub = ix + 7 * iz == k
            row = sel[q[0][sub]]
            col = q[1][sub]
            pos = np.vstack((v[sub] - int(k // 7) * 512, u[sub] - int(k % 7) * 512))
            yield key, k, row, col, pos


@lru_cache(maxsize=28)
def image(key, a):
    return np.asarray(Image.open(filename(key, a)).convert("L"))


def high(way, gaps):
    mid, side, dist = frame(way, 0.15)
    ribbon = np.zeros((len(mid), 45), np.uint8)
    for key, k, row, col, pos in survey(way, gaps):
        index = strips(key)
        offset, size = index[k]
        ribbon[row, col] = map_coordinates(image(key, offset), pos, order=1, mode="nearest")
    return ribbon


def intervals(scan):
    # Protect even faint strokes near the mapped centre. At 15 cm a
    # nominal 10 cm line still makes a strong thin local maximum.
    g = scan.astype("f4")
    axis = g[:, 7:-7]
    peak = np.max(axis, axis=1)
    mid = np.median(axis, axis=1)
    light = (mid > 55) & (mid < 174) & (np.min(g, axis=1) > 18)
    narrow = axis - np.maximum(g[:, 4:-10], g[:, 10:-4])
    stripe = (np.max(narrow, axis=1) > 14) | (peak > mid + 29) | (peak > 175)
    clean = light & (peak < mid + 23) & (np.std(axis[:, 5:-5], axis=1) < 9.6)
    missing = np.min(g, axis=1) == 0
    bad = np.zeros(len(g), bool)
    for mask, count, width, pad in ((stripe, 5, 10, 6), (missing, 3, 5, 2), (~clean, 42, 53, 0)):
        for a, b in runs(rolling(mask, width) >= count):
            bad[max(0, a - pad) : b - 1 + width + pad] = True
    keep = []
    for a, b in runs(~bad):
        s = a + np.flatnonzero(clean[a:b])
        if len(s) < 130:
            continue
        l = s[0]
        r = s[-1] + 1
        if r - l < 155 or len(s) < (r - l) * 0.74:
            continue
        keep.append([round((0.25 + 0.15 * l) * 10), round((0.1 + 0.15 * r) * 10)])
    return keep


def pack(report, raw):
    # Property bits above the low byte can change with tagged walks,
    # independently of the road alignment. Match laneStamp on that byte.
    def stamp(r):
        h = 2166136261
        for v in [r[1], r[2], r[4] & 255, len(r[7]), *r[7]]:
            h = ((h ^ (v & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
        return h

    text = []
    for key in sorted(report, key=int):
        clips = raw[key]
        path = merge(clips)
        dist = frame(path)[2]
        parts = []
        for x, z, r in clips:
            start = [x * 20 + r[7][0], z * 20 + r[7][1]]
            at = np.flatnonzero((np.rint(path * 20) == start).all(axis=1))
            assert len(at) == 1
            parts.append([x, z, stamp(r), round(float(dist[at[0]]), 6)])
        text.append(json.dumps([int(key), [sum(report[key], []), parts]], separators=(",", ":")))
    return (
        "// Open centres from centre-gaps.py, shown in decimetres along each complete way.\n"
        "// Every clipped polyline has a sheet origin, lane stamp and starting station in metres.\n"
        "export default new Map([\n" + ",\n".join(text) + "\n])\n"
    )


def main(fetch, check):
    raw = roads()
    rays = extract(raw)
    gaps = {k: found for k, q in rays.items() if (found := blank(q))}
    del rays
    need = set()
    for key, rows in gaps.items():
        way = merge(raw[key])
        for tile, k, *_ in survey(way, rows):
            need.add((tile, k))
    keys = sorted({k for k, i in need})
    ensure([(k, 0, 16384) for k in keys], fetch)
    ensure([(k, *strips(k)[i]) for k, i in sorted(need)], fetch)

    report = {}
    for fid, rows in gaps.items():
        way = merge(raw[fid])
        runs = intervals(high(way, rows))
        if runs:
            report[fid] = runs
    print(
        len(report),
        "ways",
        sum(map(len, report.values())),
        "intervals",
        sum(b - a for runs in report.values() for a, b in runs) / 10,
        "m",
    )
    text = pack(report, raw)
    if check:
        if text != dest.read_text():
            raise SystemExit("Centre gaps are stale")
        print("Centre gaps match.")
    else:
        dest.write_text(text)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    cache = args.cache
    if args.fetch:
        cache.mkdir(exist_ok=True, parents=True)
    native = catalogue(args.fetch)
    main(args.fetch, args.check)
