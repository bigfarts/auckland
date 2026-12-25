"""Offline fit of industrial hardstand strips to the 2024 survey.
Run from the checkout root. See loading-yards.md for data and caveats.
"""

import argparse, base64, gzip, json, struct, subprocess
from pathlib import Path

import cv2
import numpy as np
import rasterio

cv2.setNumThreads(1)
here = Path(__file__).resolve().parent


def land(key):
    raw = gzip.decompress(
        base64.b64decode(Path("Auckland-data/sheets", key + ".js").read_bytes().split(b'"')[3])
    )
    p = 20 + 301 * 301 * 2
    assert struct.unpack_from("<ii", raw, 4) == tuple(map(int, key.split("_")))
    return np.frombuffer(raw, "u1", 90000, p).reshape(300, 300)


def grid(key):
    i, j = map(int, key.split("_"))
    col, x = divmod(1200 * i, 24000)
    row, z = divmod(j * 1200 + 26400, 36000)
    name = (
        ("AY", "AZ", "BA", "BB", "BC")[row + 2]
        + str(32 + col)
        + f"_10000_{z // 7200 + 1:02}{x // 4800 + 1:02}"
    )
    return name, x % 4800, z % 7200


def heights(name, survey):
    n, x, z = grid(name)
    layers = []
    for side in ["dem", "dsm"]:
        with rasterio.open(survey / side / (n + ".tiff")) as ds:
            i, j = map(int, name.split("_"))
            assert ds.xy(z, x, offset="ul") == (1756000 + i * 1200, 5919600 - j * 1200)
            layers.append(ds.read(1, window=rasterio.windows.Window(x, z, 1200, 1200)))
    return layers[0], layers[1] - layers[0]


def photo(name):
    b = Path("Auckland-data/detail/" + name + ".js").read_bytes().split(b'"')[3]
    img = cv2.imdecode(np.frombuffer(base64.b64decode(b), "u1"), 1)
    assert img.shape[:2] == (2002, 2002)
    return img[1:-1, 1:-1]


def classify(img):
    b, g, r = img.transpose(2, 0, 1).astype("i2")
    lum = (2 * b + 11 * g + 3 * r) // 16
    green = ((g - b > 15) & (g - r > 3)) | ((g - b > 24) & (g - r >= -3)) | (2 * g - r - b > 26)
    spread = np.maximum(np.maximum(abs(b - r), abs(g - b)), abs(g - r))
    mineral = (g - b < 15) & (2 * g - r - b < 19) & (lum >= 51) & (lum < 225) & (spread < 31)
    return lum, mineral, green


def ellipse(n):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1, 2 * n + 1))


def inputs(d, circles):
    reserved, known, street, roof, road, old = (np.zeros((1200, 1200), "u1") for i in range(6))
    anchor = np.zeros((1200, 1200), "i4")

    def quant(p, mul=10):
        return np.floor(np.array(p).reshape((-1, 2)) / mul).astype("i4")

    for j, (id, k, height, p, stamp) in enumerate(d["buildings"]):
        q = quant(p)
        cv2.fillPoly(roof, [q], 1)
        if k == 6 and height >= 30 and cv2.contourArea(q) > 222:
            cv2.fillPoly(anchor, [q], j + 1)
        else:
            cv2.fillPoly(reserved, [q], 1)
    for id, k, w, flags, p in d["streets"]:
        q = quant(p, 20)
        if k in [3, 4, 5, 6, 7, 8] and w > 450 and not flags & 6:
            cv2.polylines(road, [q], False, 1, max(1, round(w * 0.01 - 2.7)))
        # Do not paint behind a gravel or grass access, even where
        # the distant mask intentionally leaves an aerial window.
        if k in [9, 21] and not flags & 6 and (flags >> 10 & 3) != 2:
            cv2.polylines(known, [q], False, 1, max(2, round(w * 0.01)))
        else:
            cv2.polylines(street, [q], False, 1, max(2, round(w * 0.01 + (5.8 if k <= 8 else 1.2))))
    for rings in d["kerbs"]:
        cv2.fillPoly(street, [quant(p, 50) for p in rings], 1)
    for load, p in d["pads"]:
        cv2.fillPoly(old if load else reserved, [quant(p)], 1)
    for ax, az, bx, bz, h in d["plants"]:
        cv2.polylines(reserved, [quant([ax, az, bx, bz])], False, 1, max(2, round(2 * h + 1)))
    for x, v, r in circles:
        cv2.circle(reserved, (x, v), r, 1, -1)
    blocked = cv2.dilate(reserved, ellipse(1)) | street
    return blocked, known, roof, road, old, anchor


def fronts(d, usable, delta, anchor):
    # Anchor only to positive industrial outline IDs with substantial recent roof support.
    for j, (id, k, height, p, stamp) in enumerate(d["buildings"]):
        if id <= 0 or k != 6 or height < 30:
            continue
        q = np.array(p).reshape(-1, 2) * 0.1
        area = cv2.contourArea(q.astype("f4"), oriented=True)
        if abs(area) < 222 or (q < 4).any() or (q > 1196).any():
            continue
        cx, cz = np.round(q.mean(axis=0)).astype(int)
        if not usable[cz, cx]:
            continue
        # Require recent tall returns inside the footprint.
        low = np.floor(q.min(axis=0)).astype(int)
        high = np.ceil(q.max(axis=0)).astype(int)
        rx, rv = low
        w, h = high - low
        box = np.s_[rv : rv + h, rx : rx + w]
        inside = anchor[box] == j + 1
        if (
            inside.sum() < 160
            or np.count_nonzero(inside & usable[box] & (delta[box] > 2.3)) < inside.sum() * 0.7
        ):
            continue
        for a, b in zip(q, np.roll(q, -1, axis=0)):
            length = np.linalg.norm(b - a)
            if length < 8.75:
                continue
            t = (b - a) / length
            out = np.array([t[1], -t[0]]) * np.sign(area)
            yield id, stamp, a, t, out, length


def strips(walls, far, barrier, reach, confirmed):
    # Sweep outward by one metre at a time. Allow a short return at each
    # end but require at least six metres directly against the facade.
    staged = []
    dmax = 56
    depths = np.arange(0.5, dmax + 0.5)
    for id, stamp, a, t, out, length in walls:
        margin = 8
        nx = round(length)
        u = (np.arange(-margin, nx + margin) + 0.5) * length / nx
        x, z = (
            a[:, None, None] + t[:, None, None] * u + out[:, None, None] * depths[:, None]
        ).astype(int)
        x = np.clip(x, 0, 1199)
        z = np.clip(z, 0, 1199)
        if not confirmed[z[2:6], x[2:6]].any():
            continue
        fail = far[z, x].copy()
        fail[:2] = barrier[z[:2], x[:2]] | (reach[z[:2], x[:2]] > 5.15)
        extent = np.where(fail.any(axis=0), fail.argmax(axis=0), dmax)
        if (extent >= 6).sum() < 9:
            continue
        cover = np.zeros(len(u))
        for depth in [50, 42, 34, 28, 22, 18, 15, 12, 10, 8, 6]:
            runs = np.flatnonzero(np.diff(np.r_[0, extent >= depth, 0])).reshape(-1, 2)
            for lo, hi in runs:
                if (
                    hi - lo < 9
                    or (hi - lo) * depth < 118
                    or min(nx + margin, hi) - max(margin, lo) < 6
                ):
                    continue
                end = min(float(extent[lo:hi].min()), depth + 6)
                length2 = length / nx * (hi - lo)
                if ((end - cover[lo:hi]).clip(min=0)).sum() < 85:
                    continue
                start = a + t * ((lo - margin) * length / nx) - out * 0.54
                final = start + t * length2
                q = np.array([start, final, final + out * (end + 0.54), start + out * (end + 0.54)])
                if q.max() > 1197 or q.min() < 3:
                    continue
                staged.append((end * length2, id, stamp, q))
                np.maximum(cover[lo:hi], end, out=cover[lo:hi])
    return sorted(staged, key=lambda r: -r[0])


def outline(dm):
    # Test centre points against the actual rounded quadrilateral.
    l, t = dm.min(axis=0) // 10 - 1
    w, h = dm.max(axis=0) // 10 - [l, t] + 2
    x = np.arange(w) * 10 + 10 * l + 5
    z = np.arange(h)[:, None] * 10 + 10 * t + 5
    face = np.ones((h, w), bool)
    sign = np.sign(cv2.contourArea(dm, oriented=True))
    for (a, b), (u, v) in zip(dm, np.roll(dm, -1, axis=0)):
        face &= sign * ((u - a) * (z - b) - (v - b) * (x - a)) >= 0
    return np.s_[t : t + h, l : l + w], face


def controls(img, sub, added):
    # Check additional colour samples of ground in the same flight,
    # excluding all pixels used to define candidate areas.
    if not added.any():
        return [0, 0, 0]
    ix = (np.arange(2000) * 6 + 3) // 10
    sel = added[ix[:, None], ix]
    sel[sub[:, None], sub] = False
    _, mineral, green = classify(img[sel][:, None])
    return [int(sel.sum()), int(mineral.sum()), int(green.sum())]


def run(name, circles, survey, cache):
    with gzip.open(cache / (name + ".json.gz")) as f:
        d = json.load(f)
    dem, delta = heights(name, survey)
    img = photo(name)
    sub = (np.arange(1200) * 10 + 5) // 6
    samples = img[sub[:, None], sub]
    lum, mineral, green = classify(samples)
    warmth = samples[:, :, 2].astype("i2") - samples[:, :, 0]
    zone = cv2.resize(land(name), (1200, 1200), interpolation=cv2.INTER_NEAREST)
    valid = (dem > 1.7) & (dem < 390) & (delta > -0.21) & (delta < 110)
    usable = valid & (zone == 2)
    blocked, known, roof, road, old, anchor = inputs(d, circles)
    # Exposure varies across the city. Calibrate the two materials
    # relative to the local median of flat, neutral roadway pixels.
    black = lum[(road != 0) & mineral & valid & (delta < 0.35)]
    if black.size < 140:
        return [], [0] * 3
    base = float(np.median(black))
    if not 65 <= base <= 165:
        return [], [0] * 3
    slope = cv2.morphologyEx(dem, cv2.MORPH_GRADIENT, ellipse(1))
    unclaimed = ((blocked | roof | known | old) == 0) & usable
    bare = usable & (roof == 0) & (blocked == 0) & (~green) & (slope < 0.315)
    evidence = mineral & (delta < 0.42) & (slope < 0.251)
    core = (bare & evidence).astype("u1")
    core = cv2.morphologyEx(core, cv2.MORPH_OPEN, ellipse(1))
    reach = cv2.distanceTransform(1 - core, cv2.DIST_L2, 3)
    leaf = cv2.dilate(cv2.morphologyEx(green.astype("u1"), cv2.MORPH_OPEN, ellipse(1)), ellipse(1))
    barrier = (~usable) | (blocked != 0) | (leaf != 0) | (slope > 0.324)
    obstacle = cv2.erode(roof, ellipse(1)) != 0
    hard = barrier | (reach > 5.09) | obstacle
    vis = (delta > 3.62) & (cv2.dilate(roof, ellipse(2)) == 0)
    far = hard | (cv2.morphologyEx(vis.astype("u1"), cv2.MORPH_OPEN, ellipse(2)) != 0)
    support = ((known | old) > 0) & (roof == 0)
    # Restrict candidates to paved ground connected to established service roads.
    labels, bins = cv2.connectedComponents(((~far) & ((delta < 2.9) | (roof != 0))).astype("u1"))
    link = np.bincount(bins[support], minlength=labels) > 24
    link[0] = False
    confirmed = link[bins]
    # Paint the broadest contiguous strips first. Audit new exposed area
    # only, excluding existing paved roads, loading pads, roofs and earlier fits.
    candidates = strips(fronts(d, usable, delta, anchor), far, barrier, reach, confirmed)
    rows = []
    done = np.zeros_like(roof)
    for _, id, stamp, q in candidates:
        q = np.rint(q * 10).astype("i4")
        loc, face = outline(q)
        if (face & ((blocked[loc] != 0) | ~usable[loc])).any():
            continue
        visible = face & unclaimed[loc] & (done[loc] == 0)
        total = visible.sum()
        if total < 135 or total < face.sum() * 0.237:
            continue
        if np.count_nonzero(visible & confirmed[loc]) < 0.91 * total:
            continue
        if np.count_nonzero(visible & (delta[loc] > 2.9)) > total * 0.044:
            continue
        fraction = np.count_nonzero(visible & evidence[loc]) / total
        veg = np.count_nonzero(visible & green[loc])
        if veg > total * 0.008 or fraction < 0.715:
            continue
        # Bare grading and aggregate can be neutral under a bright sky.
        # Skip warm earth, coarse relief and steep or rough access strips.
        readings = visible & evidence[loc]
        mid_red, high_red = np.percentile(warmth[loc][readings], [50, 75])
        if mid_red > 10 or high_red > 13:
            continue
        if np.percentile(delta[loc][readings], 85) >= 0.034:
            continue
        if np.percentile(slope[loc][readings], 85) >= 0.209:
            continue
        sample = lum[loc][readings]
        lo, mid, hi = np.percentile(sample, [24, 54, 75])
        if (hi - lo) / base > 0.51:
            continue
        shade = (
            -1
            if mid / base >= 1.25 and lo / base > 1.087
            else 1 if mid / base < 1.19 and hi / base < 1.30 and lo / base > 0.62 else 0
        )
        if not shade:
            continue
        if np.count_nonzero(face & (done[loc] > 0) & (done[loc] != shade + 2)) > max(
            total * 0.12, 12
        ):
            continue
        done[loc][face] = shade + 2
        rows.append(
            dict(
                id=id,
                stamp=stamp,
                mat=shade,
                dm=q.ravel().tolist(),
                area=int(total),
                aid=int((face & ((known[loc] | old[loc]) != 0)).sum()),
                neutral=int(round(total * fraction)),
                green=int(veg),
            )
        )
    return rows, controls(img, sub, unclaimed & (done > 0))


def publish(pages, check):
    path = Path("src/auckland/streetscape-loading-data.js")
    lines = [
        "// Generated by scripts/auckland/loading_surfaces.py. See loading-yards.md.",
        "export default {",
    ]
    for key, rows in sorted(pages.items()):
        data = b"".join(struct.pack("<iIb8h", r["id"], r["stamp"], r["mat"], *r["dm"]) for r in rows)
        lines.append("  '" + key + "':'" + base64.b64encode(data).decode("ascii") + "',")
    result = "\n".join(lines + ["}", ""])
    if check:
        assert result == path.read_text(), "loading survey differs"
    else:
        path.write_text(result)


def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("survey", type=Path)
    options.add_argument("cache", type=Path)
    options.add_argument("--check", action="store_true")
    options.add_argument(
        "--reuse", action="store_true", help="Reuse extracted masks only for an unchanged checkout"
    )
    args = options.parse_args()
    manifest = json.loads((here / "loading-pages.json").read_text())
    if not args.reuse:
        subprocess.run(
            ["node", "--max-old-space-size=590", here / "loading-survey.mjs", args.cache],
            input=json.dumps(list(manifest)),
            text=True,
            check=True,
        )
    pages = {}
    control = np.zeros(3, dtype=int)
    with (args.cache / "loading.jsonl").open("w") as out:
        for key, circles in manifest.items():
            rows, checks = run(key, circles, args.survey, args.cache)
            control += checks
            if rows:
                pages[key] = rows
            for r in rows:
                print(json.dumps({"key": key, **r}, separators=(",", ":")), file=out)
            out.flush()
    publish(pages, args.check)
    rows = [r for batch in pages.values() for r in batch]
    print(
        len(pages),
        "pages,",
        len(rows),
        "strips,",
        len(set(r["id"] for r in rows)),
        "buildings,",
        sum(r["mat"] < 0 for r in rows),
        "light",
    )
    print({k: sum(r[k] for r in rows) for k in ["area", "neutral", "green"]})
    print("held out (valid, neutral, green)", control.tolist())


if __name__ == "__main__":
    main()
