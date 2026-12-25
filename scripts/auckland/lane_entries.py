"""Locate plausible hard ground between the side of each house and a named street's drive.

Use the 60 cm urban orthophoto and 2024 DSM minus DEM. The alternative
door is inferred. Laser and image tests are for its surroundings only.
"""

from pathlib import Path
from itertools import groupby
import json, sys, collections
import numpy as np
from loading_surfaces import heights, photo, grid


def samples(o, p, u, r0, r1, w, res, phase=0):
    x, z, nx, nz, *_ = p
    a = x - o[0] + u * nz
    b = z - o[1] - u * nx
    margin = max(abs(r0), abs(r1)) + w + 1
    k = np.arange(int((a - margin) / res), int((a + margin) / res))
    j = np.arange(int((b - margin) / res), int((b + margin) / res))
    i, j = np.meshgrid(k, j)
    dx = (i + 0.5) * res - a
    dz = (j + 0.5) * res - b
    dist = dx * nx + dz * nz
    across = dx * nz - dz * nx
    keep = (dist >= r0) & (dist < r1) & (np.abs(across) < w)
    if phase:
        # Reserve one in five centres on each grid independently of
        # the chosen wall or offset. Do not score those samples.
        held = (i + 3 * j) % 5 == 4
        keep &= held if phase == 2 else ~held
    return j[keep], i[keep], across[keep], dist[keep]


def signal(image, i, j):
    b, g, r = image[i, j].astype("i4").T
    light = 0.32 * r + 0.48 * g + 0.2 * b
    green = (2 * g - r - b > 22) | ((g - r > 4) & (g - b > 13)) | (g - b > 23)
    clean = (
        (np.maximum.reduce([r, g, b]) - np.minimum.reduce([r, g, b]) < 33) & (light > 62) & ~green
    )
    return light, green, clean


def status(cell):
    n = len(cell)
    return [
        n,
        int(sum(cell > 0.65)),
        int(sum(cell > 1.43)),
        int(sum(cell > 2.27)),
        round(float(np.max(cell)), 2) if n else None,
    ]


def tone(q):
    light, green, clean = q
    return [
        len(green),
        int(sum(green)),
        int(sum(clean)),
        round(float(np.mean(light)), 1) if len(light) else 0,
    ]


def test(item, page):
    origin, photo, ground, height = page
    p = item["d"]
    size = min(item["blocker"])

    def yard(p, d, side=0.89):
        d = min(5, max(2.45, d + 1.44))
        z, x, _, _ = samples(origin, p, 0, 0.79, d, side, 0.6)
        rgb = tone(signal(photo, z, x))
        z, x, _, _ = samples(origin, p, 0, 0.76, d, side, 1)
        if np.isfinite(height[z, x]).all():
            return [status(height[z, x]), rgb]

    # The old guess needs contrary evidence in addition to the obstruction.
    prior = yard(p, size, 1.34)
    garage = yard(item["g"], min(item["garage"]), 1.52) if item["g"] else None
    if prior is None or (item["g"] and garage is None):
        return
    for lane in item["seen"]:
        if not lane.get("prior") or min(lane["next"]) < lane["gap"]:
            continue
        p = lane["point"]
        gap = lane["gap"]
        d = gap - lane["half"]
        if d < 1.26 or d > 5.75:
            continue
        # Prefer the centre. Move laterally in 45 cm increments so the
        # doorway can follow the middle of a visible paved strip.
        for u in [0, -0.45, 0.45, -0.9, 0.9, -1.35, 1.35, -1.8, 1.8, -2.25, 2.25]:
            if lane.get("aligned") and u:
                continue
            if abs(u) + 1.03 > p[4] * 0.5:
                continue
            z, x, _, _ = samples(origin, p, u, 0.84, gap + 0.34, 0.84, 1, 1)
            h = height[z, x]
            n = len(h)
            if (
                n < 3
                or not np.isfinite(h).all()
                or np.min(h) < -0.25
                or np.mean(h > 0.55) > 0.18
                or np.max(h) > 1.2
                or np.ptp(ground[z, x]) > 0.83
            ):
                continue
            z, x, _, t = samples(origin, p, u, 0.64, gap + 0.27, 0.82, 0.6, 1)
            lum, green, clean = signal(photo, z, x)
            if len(lum) < 6 or np.mean(green) > 0.08 or np.mean(clean) < 0.77 or np.mean(lum) < 92:
                continue
            if not np.any(t < 1.7) or np.mean(clean[t < 1.7]) < 0.6:
                continue
            # Require a full height return directly behind this edge.
            z, x, _, _ = samples(origin, p, u, -2.36, 0, 1.1, 1, 1)
            h0 = height[z, x]
            if len(x) < 3 or not np.isfinite(h0).all() or np.mean(h0 > 2.15) < 0.7:
                continue
            # Record the held samples separately from the score.
            z, x, _, _ = samples(origin, p, u, 0.84, gap + 0.34, 0.84, 1, 2)
            if not np.isfinite(height[z, x]).all():
                continue
            heldh = status(height[z, x])
            z, x, _, _ = samples(origin, p, u, 0.64, gap + 0.27, 0.82, 0.6, 2)
            heldp = tone(signal(photo, z, x))
            rating = (
                clean.mean()
                - 0.12 * abs(u)
                - 0.24 * (h > 0.48).mean()
                - 0.29 * green.mean()
                - 0.14 * abs(d - 2.95)
            )
            yield dict(
                face=lane["index"],
                way=lane["id"],
                t=u,
                chord=lane["prior"][0],
                rating=round(float(rating), 4),
                depth=round(d, 2),
                prior=prior,
                garage=garage,
                height=status(h),
                foot=tone((lum, green, clean)),
                heldh=heldh,
                heldp=heldp,
            )


def shoulder(page, q, sign, lo, hi):
    """Test a side band only between the wall and the actual oblique drive edge."""
    origin, image, dem, h = page
    fit = q["test"]
    wall = next(j["point"] for j in q["seen"] if j["index"] == fit["face"])
    mid = sign * (lo + hi) * 0.5
    half = (hi - lo) * 0.5
    end = q["depth"] - mid * q["tilt"] + 0.09

    def take(res, phase):
        z, x, u, d = samples(
            origin,
            wall,
            fit["t"] + mid,
            0.67 if res < 1 else 0.76,
            end + half * abs(q["tilt"]),
            half,
            res,
            phase,
        )
        keep = d + u * q["tilt"] <= end
        return z[keep], x[keep], d[keep]

    z, x, d = take(0.6, 1)
    lum, green, clean = signal(image, z, x)
    if (
        len(lum) < 3
        or np.any(green)
        or clean.mean() < 0.84
        or lum.mean() < 95
        or not np.any(clean[d < 1.84])
        or abs(np.mean(lum) - fit["foot"][3]) > 43
    ):
        return
    zz, xx, _ = take(1, 1)
    H = h[zz, xx]
    if (
        not len(H)
        or not np.isfinite(H).all()
        or H.min() < -0.25
        or H.max() > 0.47
        or np.ptp(dem[zz, xx]) > 0.68
    ):
        return
    z2, x2, _ = take(0.6, 2)
    z3, x3, _ = take(1, 2)
    if not np.isfinite(h[z3, x3]).all():
        return
    return dict(
        h=status(H),
        p=tone((lum, green, clean)),
        heldh=status(h[z3, x3]),
        heldp=tone(signal(image, z2, x2)),
    )


def widths(page, q):
    # Grow outwards in overlapping strips, leaving about 15 cm before
    # the outermost supported edge. Never extrapolate through a failure.
    output = []
    for sign, limit in zip((-1, 1), q["limits"]):
        cm = 0
        for lo, hi, extent in [
            (0.48, 1.28, 113),
            (1.15, 2.0, 184),
            (1.88, 2.72, 256),
            (2.60, 3.45, 329),
            (3.33, 4.19, 402),
        ]:
            if extent * 0.01 > limit:
                break
            band = shoulder(page, q, sign, lo, hi)
            if not band:
                break
            # Use reserved edge cells as a safety veto. Parking,
            # planting or roof overhang may hide the outer shoulder.
            if band["heldh"][1] or band["heldp"][1]:
                break
            q.setdefault("bands", []).append(band)
            cm = extent
        output.append(cm)
    if any(output):
        q["widths"] = output


def main(name, survey, expand=False):
    rows = [json.loads(s) for s in Path(name).read_text().splitlines()]
    stats = collections.Counter()
    for key, items in groupby(rows, lambda q: q["key"]):
        if not all(
            (survey / folder / f"{grid(key)[0]}.tiff").exists() for folder in ("dsm", "dem")
        ):
            continue
        origin = np.array(key.split("_")).astype(int) * 1200
        image = photo(key)
        dem, h = heights(key, survey)
        # Missing in both sparse rasters otherwise looks like level ground.
        h[(dem < -9000) | (dem + h < -9000)] = np.nan
        for q in items:
            if expand:
                widths((origin, image, dem, h), q)
                stats["widths" if "widths" in q else "nominal"] += 1
                print(json.dumps(q, separators=(",", ":")))
                continue
            blocked = min(q["blocker"]) < 4.5
            stats["rows"] += 1
            if blocked:
                stats["blocked"] += 1
            ranked = sorted(test(q, (origin, image, dem, h)), key=lambda row: -row["rating"])
            if ranked:
                q["test"] = ranked[0]
                if (q["test"]["prior"][0][2] > 1 or q["test"]["prior"][1][1] > 2) and blocked:
                    stats["likely"] += 1
                if blocked:
                    stats["both"] += 1
                stats["hard"] += 1
                print(json.dumps(q, separators=(",", ":")))
    print(stats, file=sys.stderr)


if __name__ == "__main__":
    main(sys.argv[1], Path(sys.argv[2]), "--widths" in sys.argv)
