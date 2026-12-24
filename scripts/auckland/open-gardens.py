"""Use public surface and colour evidence to remove unsupported dense screens."""
from argparse import ArgumentParser
import base64
from collections import Counter, defaultdict
import json
from pathlib import Path
import struct
import time

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window

from frontage_profiles import parcel, ROOT
from sample import extents

DISTRICT = Path("src/auckland")
TARGET = DISTRICT / "streetscape-open-data.js"


def read_rows(path):
    rows = defaultdict(list)
    with path.open() as stream:
        for line in stream:
            i, j, stamp, fid, n, x, z, a, b = json.loads(line)
            if not 1 <= n <= 19:
                raise ValueError(f"Invalid plant count at {fid}")
            rows[i, j].append((stamp, n, x - i*1200, z - j*1200, a - i*1200, b - j*1200))
    return rows


def landscapes(cache):
    for path in sorted((cache / "dsm").glob("*.tiff")):
        x, z, w, h = extents(path.stem)
        with rasterio.open(path) as dsm, rasterio.open(cache / "dem" / path.name) as dem:
            for grid in [dsm, dem]:
                if (grid.crs.to_epsg() != 2193 or grid.res != (1, 1) or grid.nodata != -9999
                        or grid.width != w or grid.height != h
                        or grid.bounds.left != 1756000 + x or grid.bounds.top != 5919600 - z):
                    raise ValueError(f"Unexpected grid {grid.name}")
            for j in range(z // 1200, (z + h) // 1200):
                for i in range(x // 1200, (x + w) // 1200):
                    key = i, j
                    name = "%d_%d.js" % key
                    aerial = ROOT.parent / "detail" / name
                    if not (ROOT / name).exists() or not aerial.exists():
                        continue
                    frame = Window(i * 1200 - x, j * 1200 - z, 1200, 1200)
                    surface = dsm.read(1, window=frame)
                    if not np.any(surface > -9998):
                        continue
                    ground = dem.read(1, window=frame)
                    pixels = base64.b64decode(aerial.read_bytes().split(b'"')[3])
                    photo = cv2.imdecode(np.frombuffer(pixels, "u1"), cv2.IMREAD_COLOR)
                    if photo.shape != (2002, 2002, 3):
                        raise ValueError(f"Expected the 60 cm image of {key}")
                    yield key, (surface, ground, photo)


def probes(lines, n, grids):
    """Sample cells as measured, never blend a tall return with bare ground."""
    surface, ground, photo = grids
    axis = lines[:, 1] - lines[:, 0]
    unit = axis / np.linalg.norm(axis, axis=1)[:, None]
    normal = unit[:, ::-1] * [-1, 1]
    start = n.cumsum() - n
    row = np.repeat(np.arange(len(lines)), n)
    t = (np.arange(len(row)) - start[row] + .5) / n[row]
    point = lines[row, 0] + axis[row] * t[:, None]
    offset = np.array([-.95, -.62, -.32, 0, .32, .62, .95])
    coords = point[:, None] + normal[row, None] * offset[:, None]
    u, v = np.floor(coords).astype("i4").clip(0, 1199).transpose(2, 0, 1)
    high, base = surface[v, u], ground[v, u]
    valid = ((high > -9998) & (base > -9998)).all(axis=1)
    valid &= ((point >= 1.8) & (point < 1198.2)).all(axis=1)
    height = np.rint((high - base) * 100).clip(-100, 1000).astype("i2")
    near = height[:, 1:6].max(axis=1)
    outer = height[:, [0, 6]]
    level = np.ptp(base[:, 1:6], axis=1)
    offsets = np.array([-1.44, -1, -.62, -.31, 0, .31, .62, 1, 1.44])
    uv = point[:, None] + normal[row, None] * offsets[:, None]
    x, z = np.floor(uv / .6 + 1).astype("i4").clip(0, 2001).transpose(2, 0, 1)
    strip = photo[z, x].astype("i2")
    blue, g, r = strip.transpose(2, 0, 1)
    brightness = (g*6 + r*3 + blue) // 10
    strong = (g >= 30) & (g > r+3) & (g > blue+6) & (2*g-r-blue >= 16)
    valid &= (brightness > 8).all(axis=1)
    return start, valid, near, outer, level, brightness, strong


def spans(yes, n, min_length):
    # Runs of adjacent low returns within one source segment only.
    cuts = np.flatnonzero(yes[1:] != yes[:-1])+1
    end = np.unique(np.r_[cuts, n.cumsum()])
    begin = np.r_[0, end[:-1]]
    long = yes[begin] & (end-begin >= min_length)
    return begin[long], end[long]


def eligible(rec, key, known):
    if known is None:
        return (rec["kind"] == 2) & (rec["flags"] == 0)
    # The two join bits are the only allowed flags. Surveyed heights,
    # measured barriers, planting strips and the previous profiles win.
    valid = (rec["kind"] == 1) & (rec["flags"] > 0) & (rec["flags"] < 4)
    length = np.linalg.norm((rec["points"][:, 1] - rec["points"][:, 0])*.05, axis=1)
    valid &= length <= 31.75
    valid[list(known[key])] = False
    return valid


def dividers(rec, grids, mask):
    ids = np.flatnonzero(mask)
    if not len(ids):
        return
    lines = rec["points"][ids] * .05
    length = np.linalg.norm(lines[:, 1] - lines[:, 0], axis=1)
    n = np.ceil(length / .4).astype("i4")
    start, valid, high, outer, level, light, _ = probes(lines, n, grids)
    flat = valid & (high <= 25) & (level < .23) & (outer.max(axis=1) < 41)
    mid = light[:, 2:7]
    # A continuous dark shadow or light coping is evidence against a
    # clear gap even on segments where the metre grid misses a thin rail.
    pale = mid.max(axis=1) - np.maximum(light[:, 1], light[:, 7])
    dark = np.minimum(light[:, 1], light[:, 7]) - mid.min(axis=1)
    seam = (pale >= 21) | (dark >= 18)
    plain = (~seam) & (mid.min(axis=1) > 47) & (np.ptp(light[:, 1:8], axis=1) < 42)
    a, b = spans(flat, n, 9)
    bad = np.r_[0, seam.cumsum()]
    good = np.r_[0, plain.cumsum()]
    ok = ((bad[b] - bad[a] <= .13*(b-a)) & (good[b] - good[a] >= .72*(b-a)))
    row = np.searchsorted(start, a[ok], side="right")-1
    for i, u, v in zip(row, a[ok], b[ok]):
        u, v = u - start[i], v - start[i]
        step = length[i] / n[i]
        # Pull the cut inside its supported interval. Drop very short
        # middle holes, which would leave isolated splinters on each side.
        left = int(np.ceil((u+.5)*step*4)) if u else 0
        right = int(np.floor((v-.5)*step*4)) if v < n[i] else 127
        end = min(right/4, length[i])
        if end-left/4 < (4.25 if left and right < 127 else 3.1):
            continue
        if left and left < 5 or right < 127 and length[i]-end < 1.25:
            continue
        yield int(ids[i]), left, right


def hedges(axes, grids):
    if not axes:
        return
    lines = np.array([a[2:] for a in axes]).reshape((-1, 2, 2))
    n = np.array([a[1] for a in axes])
    # Sample each inferred plant and its immediate neighbours in the row.
    start, valid, high, outer, level, light, green = probes(lines, n*3, grids)
    mid = light[:, 2:7]
    dark_green = green[:, 2:7] & (mid < 68)
    flat = valid & (high <= 26) & (outer.min(axis=1) <= 31) & (level < .28)
    flat &= (mid.min(axis=1) > 39) & ~dark_green.any(axis=1)
    a, b = spans(flat.reshape(-1, 3).all(axis=1), n, 4)
    for i, u, v in zip(np.searchsorted(start, a*3, side="right")-1, a, b):
        first, end = int(u-start[i]//3), int(v-start[i]//3)
        yield axes[i][0], first, end


def calculate(cache, rows, known):
    sides, beds = {}, {}
    counts = Counter()
    clock = time.monotonic()
    for i, (key, grids) in enumerate(landscapes(cache)):
        rec = parcel(key)
        mask = eligible(rec, key, known)
        counts["candidates"] += int(mask.sum())
        counts["rows"] += len(rows.get(key, ()))
        divs = list(dividers(rec, grids, mask))
        clips = list(hedges(rows.get(key), grids))
        if divs:
            sides[key] = divs
            counts["divisions"] += len(divs)
            for k, a, b in divs:
                whole = a == 0 and b == 127
                counts["all" if whole else "middle" if a and b < 127 else "end"] += 1
                start, end = rec["points"][k]
                stop = float(np.linalg.norm(end - start))*.05 if b == 127 else b*.25
                counts["removed"] += stop - a*.25
        if clips:
            beds[key] = clips
            counts["beds"] += len(clips)
            counts["plants"] += sum(b-a for _,a,b in clips)
        if i % 100 == 0:
            print(i, counts, int(time.monotonic()-clock), flush=True)
    print(counts, len(sides), len(beds), int(time.monotonic()-clock))
    return sides, beds


def side_packet(rec, cuts):
    stamp = 2166136261
    buf = bytearray()
    last = -1
    for k, a, b in sorted(cuts):
        if k != last:
            for u in rec[k].tobytes():
                stamp = ((stamp ^ u) * 16777619) & 0xffffffff
        delta = (k-last) << 2 | (2 if a else 0) | (b != 127)
        last = k
        while delta >= 128:
            buf.append((delta & 127) | 128)
            delta >>= 7
        buf.append(delta)
        if a:
            buf.append(a)
        if b != 127:
            buf.append(b)
    return struct.pack("<I", stamp) + buf if buf else b""


def plant_packet(clips):
    masks = defaultdict(int)
    for key, a, b in clips:
        masks[key] |= (1 << b) - (1 << a)
    return b"".join(struct.pack("<I", key) + mask.to_bytes(3, "little")
                    for key, mask in sorted(masks.items()))


def publish(sides, beds, target, check, curves):
    encode = lambda b: base64.b64encode(b).decode()
    lines = ["// Generated by scripts/auckland/open-gardens.py", "export default {"]
    for key in sorted(set(sides) | set(beds)):
        side = side_packet(parcel(key), sides.get(key, []))
        masks = plant_packet(beds.get(key, []))
        if curves:
            lines.append('  "%d_%d":"%s",' % (*key, encode(side)))
        else:
            lines.append('  "%d_%d":["%s","%s"],' % (*key, encode(side), encode(masks)))
    text = "\n".join([*lines, "}", ""])
    print(len(text), "bytes", len(lines)-2, "pages")
    if check:
        if text != target.read_text():
            raise ValueError(f"{target} does not match source")
    else:
        target.write_text(text)


def checks_in(bounds, rows, sides, beds, known):
    x, z = bounds
    for i in range(x // 1200, (x + 480) // 1200 + 1):
        for j in range(z // 1200, (z + 720) // 1200 + 1):
            key = i, j
            if key not in sides and key not in beds:
                continue
            shift = np.array([i*1200-x, j*1200-z])
            rec = parcel(key)
            groups = defaultdict(list)
            for k, a, b in sides.get(key, []):
                groups[k].append((a*.25, b*.25))
            for k in np.flatnonzero(eligible(rec, key, known)):
                line = rec["points"][k]*.05 + shift
                yield "division" if known is None else "front", line, groups.get(k)
            groups = defaultdict(list)
            for stamp, a, b in beds.get(key, []):
                groups[stamp].append((a,b))
            for stamp, n, *p in rows.get(key, []):
                line = np.array(p).reshape((2,2)) + shift
                spacing = np.linalg.norm(line[1]-line[0])/n
                cuts = [(a*spacing, b*spacing) for a,b in groups.get(stamp, [])]
                yield "clipped hedge", line, cuts


def controls(path, rows, sides, beds, known):
    """Compare the proposed removals with point occupancy at the same stations."""
    import laspy
    from scipy.spatial import cKDTree
    lines = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        h = src.header
        x, z = round(h.x_min - 1756000), round(5919600 - h.y_max)
        if (round(h.x_max-h.x_min), round(h.y_max-h.y_min)) != (480, 720):
            raise ValueError(f"Unexpected survey cloud {path}")
        mask = np.zeros((720, 480), "u1")
        for label, line, cuts in checks_in((x,z), rows, sides, beds, known):
            if (line < 3).any() or (line > [477, 717]).any():
                continue
            length = np.linalg.norm(line[1]-line[0])
            if length < 3:
                continue
            lines.append((label, line, length, cuts))
            cv2.line(mask, *np.rint(line).astype("i4"), 1, 6)
        if not lines:
            return
        points = []
        for part in src.chunk_iterator(250000):
            u = np.asarray(part.x) - (1756000+x)
            v = (5919600-z) - np.asarray(part.y)
            cls = np.asarray(part.classification)
            use = mask[v.astype("i4").clip(0,719), u.astype("i4").clip(0,479)] != 0
            use &= (cls >= 1) & (cls <= 6) & ~np.asarray(part.withheld, dtype=bool)
            if use.any():
                points.append(np.column_stack((u[use], v[use], np.asarray(part.z)[use], cls[use])))
    samples = np.vstack(points)
    del points
    tree = cKDTree(samples[:, :2])
    for label, line, length, cuts in lines:
        tx, tz = (line[1]-line[0])/length
        ids = tree.query_ball_point(line.mean(axis=0), length*.5+3.75)
        p = samples[ids]
        s, across = ((p[:, :2]-line[0]) @ np.array([[tx,-tz],[tz,tx]])).T
        near = (s >= 0) & (s < length) & (abs(across) <= .64)
        ground = p[p[:, 3] == 2]
        if len(ground) < 12 or near.sum() < 7:
            continue
        u, q = s[near], p[near]
        d, idx = cKDTree(ground[:, :2]).query(q[:, :2], 3)
        rise = q[:, 2]-np.median(ground[idx, 2], axis=1)
        valid = d[:, 1] < 1.5
        low = valid & (q[:, 3] == 2)
        raised = valid & (q[:, 3] != 2) & (rise > .45) & (rise < 3.25)
        for kind, intervals in (("source", [(0,length)]), ("removed", cuts or [])):
            for a, b in intervals:
                b = min(length, b)
                count = int(np.ceil(b-a))
                cell = np.floor((u-a)*count/(b-a)).astype("i4").clip(0,count-1)
                within = (u >= a) & (u < b)
                seen = np.unique(cell[within & raised]).size
                base = np.unique(cell[within & low]).size
                yield (label, kind), (count, seen, base, int(seen >= count*.4))


def report(paths, rows, sides, beds, known):
    outcomes = defaultdict(list)
    for path in paths:
        counts = Counter()
        for key, result in controls(path, rows, sides, beds, known):
            outcomes[key].append(result)
            counts[key] += 1
        print(path.stem, counts, flush=True)
    for key, results in sorted(outcomes.items()):
        n, seen, low, failed = np.array(results).sum(axis=0)
        print(key, len(results), "intervals", n, "bins", seen, "raised", low,
              "ground", failed, "occupied in at least 40% of bins")


def main():
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("cache", type=Path)
    cli.add_argument("gardens", type=Path, nargs="?")
    cli.add_argument("--curves", action="store_true")
    cli.add_argument("--check", action="store_true")
    cli.add_argument("--control", type=Path, nargs="+")
    cli.add_argument("--output", type=Path)
    opt = cli.parse_args()
    cv2.setNumThreads(1)
    if opt.curves:
        from frontage_edges import existing
        rows, known = {}, existing()
        target = DISTRICT / "streetscape-curve-data.js"
    else:
        if not opt.gardens:
            cli.error("Provide the garden candidate file or pass --curves")
        rows, known, target = read_rows(opt.gardens), None, TARGET
    sides, beds = calculate(opt.cache, rows, known)
    publish(sides, beds, opt.output or target, opt.check, opt.curves)
    if opt.control:
        report(opt.control, rows, sides, beds, known)


if __name__ == "__main__":
    main()
