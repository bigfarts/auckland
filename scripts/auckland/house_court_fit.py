"""Low, paved surfaces at existing front walks. See house-courts.md."""

import argparse
import subprocess
from pathlib import Path
import json
import gzip

import cv2
import numpy as np
from loading_surfaces import grid, heights, photo, land

cv2.setNumThreads(1)


def arrays(data):
    # Half-metre screen for existing features and lot limits. Only the
    # anchor roof itself may touch the start of a fitted surface.
    mask = np.zeros((2400, 2400), "u1")
    roof = np.zeros_like(mask, "i4")

    def shape(p, divisor=5):
        return np.floor(np.asarray(p).reshape(-1, 2) / divisor).astype("i4")

    for i, (ident, p) in enumerate(data["houses"]):
        cv2.fillPoly(roof, [shape(p)], i + 1)
    for p in data["blocks"]:
        cv2.fillPoly(mask, [shape(p)], 1)
    for rings in data["kerbs"]:
        cv2.fillPoly(mask, [shape(p, 25) for p in rings], 1)
    for k, width, flags, p in data["streets"]:
        if flags & 6:
            continue
        cv2.polylines(
            mask, [shape(p, 10)], False, 1, max(2, round(width * 0.02) + (6 if k <= 8 else 1))
        )
    for ax, az, bx, bz, k in data["lines"]:
        cv2.line(mask, (ax // 5, az // 5), (bx // 5, bz // 5), 1, 2 if k == 2 else 1)
    return mask, roof


def pigment(p):
    blue, green, red = p.astype("i2").transpose(2, 0, 1)
    light = (2 * blue + 11 * green + 3 * red) // 16
    warm = red - blue
    leaf = (green - blue > 16) | (green - red > 12) | (2 * green - red - blue > 25)
    clear = (
        ~leaf
        & (green - blue < 13)
        & (2 * green - red - blue < 18)
        & (warm < 21)
        & (warm > -24)
        & (light > 56)
        & (light < 236)
    )
    day = (
        clear
        & (green - blue < 10)
        & (2 * green - red - blue < 14)
        & (warm < 15)
        & (warm > -14)
        & (light > 106)
    )
    return clear, day, leaf, light


# Survey the approach in coordinates along and outward from the active
# wall. Reserve one colour pixel in five for a later independent count.
def fit(row, key, photo, dem, above, zone, blocked, roof, owner):
    ident, stamp, way, digest, x, z, nx, nz, w, door, gx, gz, depth, rim = row[:14]
    ax, az, bx, bz, half, lot, left, right, tx, tz, garage = row[14:]
    gap = depth - rim
    if zone[int(z / 4), int(x / 4)] != 16 or gap < 4:
        return
    # Confirm that the house is still present immediately behind the wall.
    u = np.linspace(-0.42 * w, 0.42 * w, 13)
    d = np.array([0.89, 1.62, 2.37])[:, None]
    i, j = (x + nz * u - nx * d).astype(int), (z - nx * u - nz * d).astype(int)
    if ((above[j, i] > 2.12) & (above[j, i] < 35) & (dem[j, i] > 1.5)).mean() < 0.7:
        return
    pitch = 0.48
    width = min(14.4, w * 0.5 + (1.74 if lot else 0.66))
    us = np.arange(-width + pitch * 0.5, width, pitch)
    ds = np.arange(pitch * 0.5, min(16.1, gap + width * 0.45), pitch)
    u, d = us[None, :], ds[:, None]
    X, Z = x + nz * u + nx * d, z - nx * u + nz * d
    off = (X - x) * tx + (Z - z) * tz
    inside = gap + (X - x) * gx + (Z - z) * gz
    allowed = inside > 0.64
    if lot:
        allowed &= (off > left + 0.5) & (off < right - 0.5)
    i, j = (X / 0.6).astype(int), (Z / 0.6).astype(int)
    withheld = (i + 2 * j) % 5 == 1
    hard, day, leaf, _ = pigment(photo[j, i])
    body = d > 0.82
    observe = body & ~withheld
    if (observe & day & allowed).sum() < 22:
        return
    i, j = (X * 2).astype(int), (Z * 2).astype(int)
    neighbour = roof[j, i]
    allowed &= (blocked[j, i] == 0) & ((neighbour == 0) | ((neighbour == owner) & (d < 0.81)))
    i, j = X.astype(int), Z.astype(int)
    dh, floor = above[j, i], dem[j, i]
    low = (dh > -0.22) & (dh < 0.39)
    allowed &= (floor > 1.5) & (floor < 220) & (dh > -0.33)
    allowed &= (zone[j // 4, i // 4] == 16) & ((dh < 2.46) | (d < 1.47))

    # Seek broad contiguous strips starting at the wall. Price out
    # weak or occluded columns. Exact checks follow on original pixels.
    def sums(m):
        return np.cumsum(m, axis=0)

    count = sums(observe)
    ok = (sums(~allowed) == 0) & (sums(observe & leaf) <= count * 0.116)
    ok &= (sums(observe & hard) >= count * 0.62) & (sums(observe & day) >= count * 0.172)
    ok &= sums(body & low) >= sums(body) * 0.62
    ok[:7] = False
    cut = np.diff(np.pad(ok.astype("i1"), ((0, 0), (1, 1))), axis=1)
    index, lo = np.where(cut == 1)
    hi = np.where(cut == -1)[1]
    broad = (hi - lo >= 6) & ((hi - lo) * (index + 1) >= 68)
    if not broad.any():
        return
    best = None
    if garage:
        centre = (garage[0] - x) * nz - (garage[1] - z) * nx
        half_drive = garage[4]
    for p in np.flatnonzero(broad):
        a, c, n = lo[p], hi[p], index[p] + 1
        l, r = us[a] - pitch * 0.5, us[c - 1] + pitch * 0.5
        # A detached side pour must have a measured frontage and strong
        # support. A garage return must adjoin the drive itself.
        distance = max(0, l - door, door - r)
        if distance > 0.56 and not (garage or (lot and distance <= 4.5)):
            continue
        if garage and (l > centre + half_drive - 0.18 or r < centre - half_drive + 0.18):
            continue
        sel = np.s_[:n, a:c]
        active = observe[sel]
        daylight = day[sel][active].mean()
        if daylight < 0.414 or hard[sel][active].mean() < 0.79 or leaf[sel][active].mean() > 0.014:
            continue
        if low[sel][2:].mean() < 0.811:
            continue
        if distance > 0.56 and not garage and (daylight < 0.66 or low[sel][2:].mean() < 0.92):
            continue
        cost = n * (c - a) * (0.75 + daylight * 0.25) / (1 + 0.33 * distance)
        if best and best[0] >= cost:
            continue
        best = cost, l, r, n * pitch
    if not best:
        return
    _, l, r, length = best
    # Decimetric vertices, independent of point-cloud and image grids.
    vertices = np.array(
        [
            (x + nz * u + nx * d, z - nx * u + nz * d)
            for u, d in ((l, -0.15), (r, -0.15), (r, length), (l, length))
        ]
    )
    q = np.round(vertices * 10).astype("i4")
    return [
        key,
        ident,
        stamp,
        way,
        digest,
        q.flatten().tolist(),
        round(l, 3),
        round(r, 3),
        round(length, 3),
    ]


def cells(corners, resolution):
    lo = np.floor(corners.min(axis=0) / resolution).astype(int)
    hi = np.ceil(corners.max(axis=0) / resolution).astype(int)
    i, j = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    x, z = (i + 0.5) * resolution, (j + 0.5) * resolution
    inside = np.ones(i.shape, bool)
    for (a, b), (c, d) in zip(corners, np.roll(corners, -1, axis=0)):
        inside &= (c - a) * (z - b) - (d - b) * (x - a) >= 0
    return i[inside], j[inside]


def describe(site, row, rgb, dem, above, mask, roof, owner):
    q = np.array(site[5]).reshape(4, 2) * 0.1
    x, z, nx, nz = row[4:8]
    drive = row[24]
    ax, az, bx, bz, half = row[14:19]

    def pixels(res):
        i, j = cells(q, res)
        dx, dz = (i + 0.5) * res - x, (j + 0.5) * res - z
        u = dx * nz - dz * nx
        v = dx * nx + dz * nz
        gap = abs((dx + x - ax) * (bz - az) - (dz + z - az) * (bx - ax)) / np.hypot(
            bx - ax, bz - az
        )
        clear = gap > half + 0.09
        if drive:
            px, pz, qx, qz, wide = drive
            offset = abs((dx + x - px) * (qz - pz) - (dz + z - pz) * (qx - px)) / np.hypot(
                qx - px, qz - pz
            )
            clear &= offset > wide + 0.13
        return i, j, u, v, clear

    i, j, u, v, clear = pixels(0.5)
    if mask[j, i].any() or ((roof[j, i] > 0) & (roof[j, i] != owner)).any():
        return
    i, j, u, v, clear = pixels(1)
    main = v > 0.82
    if main.sum() < 9:
        return
    floor = dem[j, i]
    delta = above[j, i]
    low = (delta > -0.26) & (delta < 0.42)
    a, b, c = np.linalg.lstsq(np.column_stack([u, v, np.ones_like(u)]), floor, rcond=None)[0]
    error = np.abs(floor - (u * a + v * b + c))
    i, j, u, v, open_surface = pixels(0.6)
    new = open_surface & (v > 0.28)
    if new.sum() < 29:
        return
    observed = (i + 2 * j) % 5 != 1
    test = observed & (v > 0.66)
    extra = test & new
    if extra.sum() < 15:
        return
    p = rgb[j, i]
    hard, day, green, lum = [y[:, 0] for y in pigment(p[:, None])]
    blue, g, r = p[test].T.astype("i2")
    l, m, h = np.percentile(lum[test], [12, 50, 88])
    side = u < (site[6] + site[7]) * 0.5
    lowday = day[extra].mean()
    thirds = []
    for q in [test & side, test & ~side, test & (v > site[8] * 0.65), test & (v < site[8] * 0.35)]:
        if not q.any():
            return
        thirds.append([hard[q].mean(), day[q].mean(), green[q].mean()])
    check = new & ~observed
    return dict(
        area=round(float(new.sum() * 0.36), 2),
        new=int(new.sum()),
        lot=row[19],
        car=bool(drive),
        floor=round(float(np.hypot(a, b)), 3),
        error=round(float(error.max()), 3),
        low=round(float(low[main].mean()), 3),
        max=round(float(delta[main].max()), 2),
        c=np.round(
            [
                hard[extra].mean(),
                lowday,
                green[extra].mean(),
                green[test].mean(),
                min(x[0] for x in thirds),
                min(x[1] for x in thirds),
            ],
            3,
        ).tolist(),
        rgb=[
            round(float(z), 1)
            for z in (
                l,
                m,
                h,
                np.median(g - blue),
                np.median(g - r),
                np.median(r - blue),
                np.median(abs(g - blue)),
                np.median(abs(r - blue)),
            )
        ],
        hold=[int(x.sum()) for x in (check, check & hard, check & green, check & day)],
        across=round(max(0, site[6] - row[9], row[9] - site[7]), 2),
        depth=round(row[12] - row[13], 2),
        cov=[
            int(x.sum())
            for x in (test & new, test & new & hard, test & new & green, main, main & low)
        ],
    )


def screen(key, survey, cache):
    with gzip.open(cache / (key + ".json.gz")) as f:
        d = json.load(f)
    if not d["rows"]:
        return []
    zone, rgb = land(key), photo(key)
    dem, above = heights(key, survey)
    mask, roof = arrays(d)
    owners = {r[0]: i + 1 for i, r in enumerate(d["houses"])}
    accepted = []
    for q in d["rows"]:
        proposal = fit(q, key, rgb, dem, above, zone, mask, roof, owners[q[0]])
        if proposal:
            stats = describe(proposal, q, rgb, dem, above, mask, roof, owners[q[0]])
            if stats:
                accepted.append(proposal + [stats])
    return accepted


def select(p):
    # Check the newly covered area, then both sides and both ends of
    # the fit. Allow a shaded porch only on very flat, open ground.
    m = p[9]
    hard, day, green, whole_green, thin, min_day = m["c"]
    lo, light, hi, gb, gr, _, _, median_chroma = m["rgb"]
    solid = (
        hard >= 0.842
        and day >= 0.49
        and green <= 0.023
        and whole_green <= 0.022
        and thin >= 0.61
        and min_day > 0.14
    )
    neutral = (
        140 <= light <= 228
        and hi <= 239
        and hi - lo < 118
        and (gb <= 8.5 or gb <= 10 and light > 156)
        and -6.5 <= gr <= 5
        and median_chroma <= 13
    )
    shade = (
        day > 0.444
        and hard >= 0.782
        and m["low"] > 0.94
        and m["floor"] <= 0.048
        and thin >= 0.61
        and min_day > 0.15
        and green == 0
        and light >= 149
        and hi < 214
    )
    if shade and light >= 150:
        neutral = gb <= 9 and -5 <= gr <= 4 and median_chroma <= 12
    # A detached side hardstand needs a supported title interval,
    # strong daylight and a near-continuous run toward the street.
    side = (
        m["lot"]
        and m["low"] >= 0.92
        and hard >= 0.93
        and day >= 0.69
        and green == 0
        and thin >= 0.8
        and light >= 152
        and m["depth"] - p[8] < 3.67
        and p[8] > 4.22
    )
    return (
        (solid or shade)
        and neutral
        and m["area"] >= 11.5
        and m["error"] < 0.184
        and m["low"] >= 0.849
        and m["floor"] <= 0.122
        and (m["across"] <= 0.56 or m["car"] or side)
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path, help="directory with dem/ and dsm/ NZTM survey tiles")
    parser.add_argument("cache", type=Path, help="scratch directory outside sources")
    parser.add_argument(
        "--reuse", action="store_true", help="reuse initial wall and path extraction"
    )
    parser.add_argument(
        "--check", action="store_true", help="compare instead of replacing deployed table"
    )
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(exist_ok=True, parents=True)

    def available(key):
        f = grid(key)[0] + ".tiff"
        return (
            all((args.survey / side / f).is_file() for side in ("dem", "dsm"))
            and Path("Auckland-data/sheets", key + ".js").is_file()
        )

    pages = sorted(p.stem for p in Path("Auckland-data/detail").glob("*.js") if available(p.stem))
    if not pages:
        raise ValueError("No matching orthophoto, plan and elevation sheets")
    (cache / "pages.json").write_text(json.dumps(pages))
    print(len(pages), "source sheets", flush=True)
    node = ["node", "--v8-pool-size=1"]
    if not args.reuse:
        subprocess.run(
            node + ["scripts/auckland/house-court-scan.mjs", str(cache)],
            input=json.dumps(pages),
            text=True,
            check=True,
        )
    screened = cache / "screened.jsonl"
    sites = chosen = 0
    with screened.open("w") as out:
        for key in pages:
            for row in screen(key, args.survey, cache):
                sites += 1
                if select(row):
                    print(json.dumps(row), file=out)
                    chosen += 1
    print(sites, "fitted,", chosen, "candidates", flush=True)
    registered = cache / "registered.jsonl"
    table = cache / "courts.js"
    subprocess.run(
        node
        + [
            "scripts/auckland/register-house-courts.mjs",
            str(screened),
            str(registered),
            str(table),
        ],
        check=True,
    )
    rows = [json.loads(ln)[9] for ln in registered.read_text().splitlines()]
    if not rows:
        raise ValueError("No registered surfaces")
    print("estimated additional m²", round(sum(m["area"] for m in rows)))
    print("garages", sum(m["car"] for m in rows))
    for count in ("hold", "cov"):
        print(count, [sum(v) for v in zip(*(m[count] for m in rows))])
    target = Path("src/auckland/streetscape-house-court-data.js")
    if args.check:
        if table.read_bytes() != target.read_bytes():
            raise ValueError("Deployed table differs")
    else:
        target.write_bytes(table.read_bytes())


if __name__ == "__main__":
    main()
