"""Crossing geometry for detached homes on measured and provisional outlines.

Run from the repository root with the 2024 LINZ 1 m Auckland nDSM cache,
the viewer’s 2024–25 urban RGB pages (60 cm), the matched public parcels
and the existing detailed terrain. Store only checked geometry. A driveway
trace supports a garage estimate. Door positions and counts remain inferred.

    node scripts/auckland/frontage-courts.mjs TMP
    python scripts/auckland/frontage_courts.py CITY_CACHE TMP
    node scripts/auckland/frontage-court-check.mjs TMP src/auckland/architecture-court-data.js

For independent detached LINZ outlines, use a separate work directory.
Do not replace provisional records or any OSM or parcel archives.

    node scripts/auckland/frontage-courts.mjs TMP --detached
    python scripts/auckland/frontage_courts.py CITY_CACHE TMP
    node scripts/auckland/frontage-court-check.mjs TMP src/auckland/architecture-court-observations.js --detached
    node test/frontage-courts.mjs
"""

import math
from pathlib import Path
from frontage_profiles import sample
import numpy as np
import cv2
import base64

cv2.setNumThreads(1)


def photo(key):
    p = Path("Auckland-data/detail") / ("%d_%d.js" % key)
    return cv2.imdecode(np.frombuffer(base64.b64decode(p.read_bytes().split(b'"')[3]), "u1"), 1)


def values(cache, key, img, row):
    # Sheet-local metres. u runs parallel to the kerb. d points into the lot.
    l, r, rim = row["bounds"]
    x, z, tx, tz, nx, nz = row["frame"]
    maxD = max(w[2] for w in row["walls"])
    u = np.arange(l, r, 0.30)
    d = np.arange(0.48, maxD + 0.37, 0.525)
    spots = (
        np.array([x, z])
        + u[None, :, None] * np.array([tx, tz])
        + d[:, None, None] * np.array([nx, nz])
    )
    if (spots < 0.6).any() or (spots > 1199.4).any():
        return
    raw = cv2.remap(
        img,
        (spots[..., 0] / 0.6 + 0.5).astype("f4"),
        (spots[..., 1] / 0.6 + 0.5).astype("f4"),
        cv2.INTER_LINEAR,
    )
    h = sample(cache, key, spots)
    return u, d, h, raw.astype("f4")


def pages(cache, rows):
    for coords in sorted(
        (tuple(map(int, k.split("_"))) for k in rows), key=lambda c: (c[0] // 4, (c[1] + 22) // 6, *c)
    ):
        name = "%d_%d" % coords
        img = photo(coords)
        for r in rows[name]:
            data = values(cache, coords, img, r)
            if data and data[2].max() > 0.24:
                yield name, r, data


def runs(mask):
    changes = np.flatnonzero(np.diff(np.r_[False, mask, False]))
    return changes.reshape(-1, 2)


def crossings(u, d, h, c, rim):
    """Locate a cut through a grass berm or a pale splay in a darker footpath.

    Require contrast on *both* sides of the same block. This rejects parallel
    sidewalks, neighbouring drives spilling into a title and broad car parks.
    """
    b, g, r = c.transpose(2, 0, 1)
    grey = (c.max(2) - c.min(2) < 22) & (g - b < 12)
    kerb = []
    for k in np.flatnonzero(d < min(rim + 0.31, 5.45)):
        line = g[k]
        # Find the two edges at several contrast levels, keep just
        # the best-supported span on each cross-section.
        options = []
        for cut in (215, 196, 176):
            if line.max() < cut:
                continue
            for l, j in runs((line >= cut) & grey[k]):
                if l < 3 or j > len(u) - 3 or not 7 <= j - l <= 19:
                    continue
                mid = line[l:j].mean()
                a = line[max(l - 6, 0) : l - 1].mean()
                z = line[j + 1 : j + 6].mean()
                contrast = mid - max(a, z)
                if contrast < 26 or mid - (a + z) * 0.5 < 36:
                    continue
                section = h[k, l + 1 : j - 1]
                if (section < 0.36).mean() < 0.67 or section.max() > 1.7:
                    continue
                centre = (u[l] + u[j - 1]) * 0.5
                score = contrast + 0.09 * mid + min(11, j - l)
                options.append((score, centre, (j - l) * 0.15, k))
        centres = []
        for item in sorted(options, reverse=True):
            if any(abs(item[1] - v) < 1.9 for v in centres):
                continue
            centres.append(item[1])
            kerb.append(item)
    if not kerb:
        return
    groups = []
    for peak, centre, half, k in kerb:
        hits = [v for v in kerb if abs(v[1] - centre) < 0.76]
        station = sum(v[0] * v[1] for v in hits) / sum(v[0] for v in hits)
        hw = sum(v[0] * v[2] for v in hits) / sum(v[0] for v in hits)
        if len(hits) == 1 and (peak < 66 or half < 1.17):
            continue
        groups.append((sum(v[0] for v in hits), station, hw, len(hits), peak))
    if not groups:
        return
    best = max(groups)
    if any(abs(g[1] - best[1]) > 1.76 and g[0] > best[0] * 0.36 for g in groups):
        return
    return best


def mineral(c, h):
    b, g, r = c.transpose(2, 0, 1)
    return (c.max(2) - c.min(2) < 21) & (g - b < 11) & (g >= 103) & (h < 0.36)


def barrier(row, u, d, h, c):
    """A continuous hedge or wall across an inferred drive, plus
    an independently visible, pedestrian-width opening through it."""
    route = row["drive"]
    if not route or route[-1] or row.get("apron"):
        return
    l, r, rim = row["bounds"]
    a, x, b, z, hw, _ = route
    usable = (d > rim - 0.84) & (d < min(rim + 0.56, x - 1.38))
    if not usable.any():
        return
    verge = (d > 0.73) & (d < min(2.75, rim - 1.41))
    if not verge.any():
        return
    off = (c[verge, :, 1] > 183) & (h[verge] < 0.34)
    if any(q - p >= 7 for p, q in runs(off.mean(0) > 0.68)):
        return
    centre = a + (b - a) * (rim - x) / (z - x)
    at = np.abs(u - centre) < 1.12
    rise = h[usable].max(0)
    if at.sum() < 6 or (rise > 0.417).mean() < 0.53:
        return
    gate = (rise[at] > 0.51).mean()
    if gate < 0.82 or (rise[at] > 2.5).mean() > 0.3:
        return
    if ((c[verge][:, at, 1] > 186) & (h[verge][:, at] < 0.3)).mean() > 0.25:
        return
    wall = next((w for w in row["walls"] if w[0] == row["front"]), None)
    if not wall or abs(wall[4]) < 0.98 or r - l < wall[3] + 0.47:
        return
    gap = (rise < 0.245) & (c[usable, :, 1].max(0) > 179)
    for p, q in runs(gap):
        if not 2 <= q - p <= 6 or min(p, len(u) - q) < 3:
            continue
        if (rise[p - 3 : p] > 0.42).sum() < 2 or (rise[q : q + 3] > 0.42).sum() < 2:
            continue
        mid = (u[p] + u[q - 1]) * 0.5
        t = (mid - wall[1]) / wall[4]
        if abs(t) > wall[3] * 0.5 - 0.859 or abs(t - row["door"]) > 2.61:
            continue
        if c[usable, p:q, 1].mean() < 176:
            continue
        yield (mid, t)


def court(row, u, d, h, hard, wall):
    """Recover only a clear, nearly full-width private forecourt.
    A parked vehicle can occlude a small part of a wide slab."""
    e, v, z, w, dx, dz = wall
    if w < 5.79 or w > 10.82:
        return 0
    k = (u - v) / dx
    at = np.abs(k) < w * 0.5 - 0.56
    y = z + dz * k
    support = []
    for q in np.arange(1.58, min(z - row["bounds"][2] - 0.8, 8.8), 0.525):
        mask = ((y - q - 0.28 < d[:, None]) & (d[:, None] < y - q + 0.28)) & at
        if not mask.any():
            break
        flat = hard[mask].mean()
        if flat < 0.49 or (h[mask] > 2.2).mean() > 0.096:
            break
        support.append(flat)
    if len(support) < 5 or np.mean(support) < 0.765:
        return 0
    return 0.941 + 0.525 * len(support)


def lineFit(u, d, h, c, hard, row, wall, start, end, half):
    _, v, z, w, dx, dz = wall
    dep = z + dz * (end - v) / dx
    rim = row["bounds"][2]
    us = start + (end - start) * d[:, None] / dep
    at = np.abs(u - us) < min(half * 0.79, 1.21)
    valid = (d > max(0.45, rim - 1.31)) & (d < dep - 1.37)
    if valid.sum() < 5:
        return
    hold = h[valid[:, None] & at]
    clear = (hold < 0.36).mean()
    main = hard[valid[:, None] & at].mean()
    visible = (hard & at).sum(1)[valid] / at.sum(1)[valid]
    stripe = (np.abs(u - us) < 0.85) & valid[:, None]
    light = c[..., 1][stripe & hard]
    plausible = (
        clear > 0.857
        and main > 0.754
        and (visible < 0.4).mean() < 0.2
        and (hold > 1.9).mean() < 0.031
    )
    if plausible and len(light) > 8:
        # Shaded pixels can support the run but never determine its finish.
        level = light[light > 137]
        return main + clear, 1 if len(level) > 6 and np.median(level) > 196 else 2, False

    # A narrow return on an already garage-bearing house can be
    # in the long shadow of the upper storey. Require a visible white
    # strip matching that return, low shadowed objects, and direct
    # 3-D evidence for the wing on both sides of the opening.
    if w > 4.57 or row.get("garage") is None or wall[0] == row["front"] or abs(v - start) > 1.033:
        return
    if clear > 0.48 or hold.max() > 2.27 or dep - rim > 6.07:
        return
    shade = stripe & (d[:, None] > rim + 0.47)
    if shade.sum() < 12:
        return
    b, g, r = c[shade].T
    if (g < 118).mean() < 0.74 or (b > r).mean() < 0.812:
        return
    if (h[shade] > 0.94).mean() < 0.551:
        return
    mark = (d > rim - 1.16) & (d < rim + 0.03)
    if not mark.any() or c[..., 1][mark[:, None] & at].max() < 225:
        return
    return 0.66, 1, True


def propose(row, u, d, h, c):
    if row.get("apron"):
        return
    l, r, rim = row["bounds"]
    strip = crossings(u, d, h, c, rim)
    gaps = list(barrier(row, u, d, h, c))
    if len(gaps) == 1 and (not strip or strip[3] == 1 and abs(gaps[0][0] - strip[1]) < 0.72):
        station, t = gaps[0]
        return [row["front"], round(t * 100), -1, 0, 0, round(station * 100), 0, 0, 0], {
            "type": "fence"
        }
    if not strip:
        return
    rating, start, half, hits, peak = strip
    previous = row["drive"]
    if not previous and (hits < 2 or row["period"] != "modern"):
        return
    if row.get("garage") is None and row["period"] != "modern":
        return
    if start < l + 1.742 or start > r - 1.742:
        return
    if (
        previous
        and abs(previous[2] - start) < max(1.47, previous[4] + 0.18)
        and abs(previous[0] - start) < max(1.716, previous[4] + 0.18)
    ):
        return
    hard = mineral(c, h)
    fits = []
    for wall in row["walls"]:
        edge, v, z, w, dx, dz = wall
        wing = edge != row["front"]
        if w < 5.77 and not wing:
            continue
        if abs(dx) < 0.969:
            continue
        if abs(v - start) > w * 0.5 + 0.2:
            continue
        pad = court(row, u, d, h, hard, wall)
        bayOnly = w < 5.77
        if wing and not bayOnly and not pad:
            continue
        if bayOnly and (row.get("garage") is None or w > 4.78):
            continue
        # Keep a single bay unless the private strip carries a second
        # vehicle width in addition to the observed splay at the kerb.
        wide = False
        if half > 2.03 and w >= 7.76:
            pos = v + dx * np.clip((start - v) / dx, 2.8 - w * 0.5, w * 0.5 - 2.8)
            us = start + (pos - start) * d[:, None] / z
            band = (np.abs(u - us) < 2.034) & (d[:, None] > rim - 1.0) & (d[:, None] < z - 1.32)
            wide = band.sum() > 56 and hard[band].mean() > 0.73 and (h[band] > 2).mean() < 0.055
        width = 4.8 if wide or pad and w >= 7.47 and (half > 1.51 or wing) else 2.65
        reach = w * 0.5 - width * 0.5 - 0.351
        if reach < 0:
            continue
        t = max(-reach, min(reach, (start - v) / dx))
        if width > 3 and abs(t) < 4.35 - w * 0.5:
            t = math.copysign(4.35 - w * 0.5, t)
        target = v + t * dx
        if abs(target - start) > min(1.86, z * 0.226):
            continue
        result = lineFit(u, d, h, c, hard, row, wall, start, target, half)
        if not result:
            continue
        score, tone, shadow = result
        if hits < 2 and not shadow:
            continue
        if shadow and (hits > 2 or peak < 78):
            continue
        if not previous and score < 1.816:
            continue
        span = round(np.clip(half, 1.427, min(2.46, 0.5 * width + 0.24)), 2)
        if min(target - l, r - target, start - l, r - start) < span + 0.147:
            continue
        if not wide and not pad and width > 2.75:
            continue
        if bayOnly:
            door = row["front"]
            here = next((a for a in row["walls"] if a[0] == door), None)
            if not here:
                continue
            # A return parking bay leaves the principal door on its
            # original face. Prefer the quiet side next to that bay.
            foot = math.copysign(min(here[3] * 0.5 - 0.96, 2.45), (target - here[1]) * here[4])
        else:
            door = edge
            room = w * 0.5 - 0.914
            # Preserve an inferred door when still clear of the shutter.
            delta = width * 0.5 + 0.993
            if not wing and abs(row["door"] - t) > delta and not pad:
                foot = row["door"]
            elif t >= 0:
                foot = max(-room, t - delta - 0.542)
            else:
                foot = min(room, t + delta + 0.542)
            if abs(foot - t) < delta:
                continue
        station = start if bayOnly else start - v
        record = [
            door,
            round(foot * 100),
            edge,
            round(t * 100),
            int(width * 100),
            round(station * 100),
            round(span * 100),
            tone,
            round(pad * 100),
        ]
        fits.append(
            (
                record,
                dict(
                    type="wing" if bayOnly else "setback" if wing else "move" if previous else "add",
                    court=bool(pad),
                    shade=shadow,
                    prior=round(abs(previous[2] - start), 2) if previous else None,
                    station=round(start, 2),
                    support=round(float(score), 3),
                    hits=hits,
                ),
            )
        )
    if len(fits) == 1:
        return fits[0]


def supported(row, data, record, proof):
    """Leave uncertain proposals on measured survey rings unchanged.

    A photographed road strip alone is not sufficient. Require first returns
    near grade through a full vehicle width, the same pale crossing on several
    transects, and a material difference from the previous estimate.
    """
    if proof["type"] == "fence" or proof["shade"]:
        return False
    hits, score, station = proof["hits"], proof["support"], proof["station"]
    u, d, h, c = data
    prev = row.get("drive")
    if hits < 3 or score < 1.855:
        return False
    if not prev:
        if hits < 5 or score < 1.953 or record[4] < 375 and not proof["court"]:
            return False
    elif proof["prior"] < max(2.61, prev[4] + 0.7):
        return False
    edge = next(w for w in row["walls"] if w[0] == record[2])
    _, v, z, w, dx, dz = edge
    end = v + record[3] * 0.01 * dx
    depth = z + record[3] * 0.01 * dz
    l, r, rim = row["bounds"]
    if depth - rim < 3.18 or abs(station - end) > 1.396:
        return False
    if abs(dx) < 0.981 or min(station - l, r - station) < record[6] * 0.01 + 0.337:
        return False
    hard = mineral(c, h)
    t = station + (end - station) * d[:, None] / depth
    width = np.clip(record[6] * 0.01 - 0.273, 1.15, 1.72)
    band = (
        (np.abs(u - t) < width) & (d[:, None] > max(0.63, rim - 1.61)) & (d[:, None] < depth - 1.42)
    )
    if band.sum() < 52 or (h[band] > 0.41).mean() > 0.087:
        return False
    ratio = hard[band].mean()
    if ratio < 0.813:
        return False
    # The middle of a driveway can be clear while its edge crosses garden.
    # Check both flanks along the run, tolerating only brief drops.
    for sign in (-1, 1):
        edge = band & (sign * (u - t) > 0.61)
        if edge.sum() < 13 or hard[edge].mean() < 0.7:
            return False
    if prev:
        x, y, b, a, hw, _ = prev
        if y <= a + 0.7:
            return False
        old = x + (b - x) * (d[:, None] - y) / (a - y)
        other = (
            (np.abs(u - old) < min(1.373, hw - 0.177))
            & (d[:, None] > max(0.63, rim - 1.61))
            & (d[:, None] < min(y, depth) - 1.42)
        )
        if other.sum() < 26 or hard[other].mean() + 0.227 > ratio:
            return False
    return True


def main():
    import json, sys

    cache = Path(sys.argv[1])
    out = Path(sys.argv[2])
    rows = json.loads((out / "frontages.json").read_text())
    forms = {}
    seen = 0
    for key, row, data in pages(cache, rows):
        seen += 1
        match = propose(row, *data)
        if match:
            profile, detail = match
            if row["id"] > 0 and not supported(row, data, profile, detail):
                continue
            forms.setdefault(key, []).append(
                {
                    "id": row["id"],
                    "row": [row["stamp"], row["road"], row["front"], *profile],
                    **detail,
                }
            )
    (out / "proposals.json").write_text(json.dumps(forms) + "\n")
    print(seen, "complete height windows,", sum(map(len, forms.values())), "candidate frontages")


if __name__ == "__main__":
    main()
