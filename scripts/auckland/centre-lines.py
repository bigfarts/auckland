"""Recover centre markings on lower-speed two-way streets.

Run `python3 scripts/auckland/centre-lines.py` on the packed Auckland
sheets. Add `--check` to verify the committed result. Only public street
geometry and the paired 2024–25 orthophotos in Auckland-data are needed.

Sample brightness every 50 cm along a mapped carriageway. Test the ridge
against asphalt on BOTH sides, then test its continuity or the periodicity
of independent strokes. This is an estimate at 60 cm image resolution.
The road axis limits the search. Fit each supported stroke to its observed
crest and keep the mapped alignment under uncertain occlusion.
The nominal 3 m stripe / 7 m gap comes from NZTA TCD manual, part 5.
Output contains local 5 cm polyline vertices, never the image pixels.
"""

from argparse import ArgumentParser
from collections import defaultdict
from struct import pack
import base64
import json

import cv2
import numpy as np

from forecourt_survey import objects, project, tiles

detail = project / "Auckland-data/detail"
dest = project / "src/auckland/streetscape-centre-data.js"
across = np.arange(-2.7, 2.71, 0.3)


def eligible(row):
    _, k, width, lanes, flags, speed, name, _ = row
    # Ordinary ground-level two-way streets. Major roads, fast approaches,
    # one-way links, bridges, slip lanes and roundabouts have separate paint.
    return (
        bool(name)
        and k in (6, 7, 8)
        and 510 <= width <= 1520
        and lanes == 2
        and not flags & 95
        and flags & 128
        and speed <= 60
    )


def projection(page):
    code = page.read_bytes().split(b'"')[3]
    return cv2.imdecode(np.frombuffer(base64.b64decode(code), "u1"), cv2.IMREAD_GRAYSCALE)[1:-1, 1:-1]


def frame(path):
    p = np.reshape(path, (-1, 2)) * 0.05
    v = np.diff(p, axis=0)
    s = np.linalg.norm(v, axis=1)
    return p, v, s, np.r_[0.0, np.cumsum(s)]


def sample(path, image):
    p, v, length, dist = frame(path)
    where = np.arange(0.25, dist[-1], 0.5)
    if len(where) < 30:
        return None
    j = np.searchsorted(dist, where, side="right") - 1
    e = v[j] / length[j, None]
    mid = p[j] + e * (where - dist[j])[:, None]
    xy = mid[:, None, :] + e[:, ::-1][:, None, :] * [1.0, -1.0] * across[:, None]
    pixels = (xy * (len(image) / 1200) - 0.5).astype("f4")
    return cv2.remap(image, pixels, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def ridge(cross):
    c = cross.astype("f4")
    # Compare the ridge with the running surface 0.9–1.5 m either side.
    l = (c[:, :-10] + c[:, 1:-9] + c[:, 2:-8]) / 3
    r = (c[:, 8:-2] + c[:, 9:-1] + c[:, 10:]) / 3
    p = c[:, 5:-5]
    # A stripe is narrow and brighter than both adjoining wheel tracks.
    e = p - np.maximum(l, r)
    e = np.minimum(e, 1.3 * (p - (c[:, 3:-7] + c[:, 7:-3]) * 0.5))
    e = np.minimum(e, 3.8 * (p - (c[:, 4:-6] + c[:, 6:-4]) * 0.5) + 6)
    mask = (np.minimum(l, r) > 46) & (np.maximum(l, r) < 176) & (np.abs(l - r) < 20) & (p < 188)
    clean = np.where(mask, np.clip((e - 4) / 14, 0, 1), 0)
    return clean


def spans(mask):
    a, b = np.nonzero(np.diff(np.r_[0, mask, 0]) != 0)[0].reshape(-1, 2).T
    return zip(a, b)


def find_paint(x):
    if len(x) < 30:
        return [], []
    e = ridge(x)
    h = e.max(axis=1)
    if h.sum() < 5:
        return [], []
    solid = []
    centre = e @ np.arange(-4.0, 5.0) * 0.3 / np.maximum(0.002, e.sum(axis=1))

    def spread(w, n):
        return np.convolve(w, np.ones(n), mode="same")

    block = spread(spread(h, 25) >= 15.8, 23) > 0
    if len(h) >= 60:
        soft = h > 0.032
        count = np.maximum(1, spread(soft, 49))
        var = spread(centre * centre * soft, 49) / count - (spread(centre * soft, 49) / count) ** 2
        long = (count > 35) & (spread(h, 49) > 12.12) & (var < 0.0324)
        block |= spread(long, 39) > 0
    # Keep gaps at side streets or crossings.
    block &= spread(h > 0.08, 7) > 1
    near = spread(h > 0.114, 7)
    for a, b in spans(block):
        pts = np.flatnonzero(h[a:b] > 0.114) + a
        if len(pts) < 16:
            continue
        c = centre[pts]
        if np.std(c) > 0.366 or abs(np.median(c)) > 0.94:
            continue
        # A bright, worn centre strip may persist for a complete block.
        # Use the width of the cross-road response to distinguish paint
        # from tyre polishing and the join between two coats of asphalt.
        profile = x[pts].astype("f4")
        col = e[pts].argmax(axis=1) + 5
        pos = np.arange(len(col))
        base = 0.5 * (profile[pos, col - 4] + profile[pos, col + 4])
        peak = profile[pos, col] - base
        shoulders = 0.5 * (profile[pos, col - 2] + profile[pos, col + 2]) - base
        width = np.median(shoulders / np.maximum(1.0, peak))
        if width > 0.50 or width > 0.39 and h[a:b].mean() < 0.58:
            continue
        # Trim isolated bright points ahead of the line.
        good = pts[near[pts] >= 3]
        if len(good) and good[-1] - good[0] >= 16:
            solid.append((int(good[0]), int(good[-1]) + 1))
    window = spread(h, 7)
    window[block] = 0
    if window.max() < 1.4:
        return solid, []
    energy = window - 0.069 * spread(h, 17)
    top = np.where(energy > 1.23)[0]
    top = top[(top >= 5) & (top < len(h) - 5)]
    top = top[(energy[top] >= energy[top - 1]) & (energy[top] > energy[top + 1])]
    good = []
    for v in top:
        if energy[v] < np.max(energy[v - 5 : v + 6]):
            continue
        gap = window[max(0, v - 8)] + window[min(len(x) - 1, v + 8)]
        if gap > window[v] * 0.75:
            continue
        u = h[v - 3 : v + 4]
        s = centre[v - 3 : v + 4]
        if not np.any(u > 0.18) or np.ptp(s[u > 0.18]) > 0.749:
            continue
        side = np.average(s, weights=u)
        if abs(side) > 0.993:
            continue
        c = v + np.dot(np.arange(-3.0, 4.0), u) / u.sum()
        good.append((c + 0.5, side))
    runs = []
    for a, u in good:
        if runs:
            d = a - runs[-1][-1][0]
            if (17.1 <= d <= 22.9 or 36.4 <= d <= 45.1) and abs(u - runs[-1][-1][1]) < 0.61:
                runs[-1].append((a, u))
                continue
        runs.append([(a, u)])
    dash = []
    for run in runs:
        if len(run) < 3:
            continue
        dist = np.asarray([a for a, _ in run])
        # A nominal 3 + 7 m cycle is common, but old segments in the
        # survey vary. Fit each run, allowing a missed stripe in shadow.
        cycle = np.r_[0.0, np.cumsum(np.rint(np.diff(dist) / 20))]
        index = cycle - cycle.mean()
        pitch = (dist @ index) / (index @ index)
        fitted = index * pitch + dist.mean()
        if (
            not 17.6 <= pitch <= 22.83
            or np.std(dist - fitted) > 1.65
            or cycle[-1] + 1 > 1.381 * len(run)
        ):
            continue
        # Dark joints in an otherwise continuous stripe are common under
        # tree crowns. Demand distinct gaps and stronger support when
        # fewer than four paint strokes survive.
        peak = (dist - 0.5).round().astype(int)
        between = (peak[1:] + peak[:-1]) // 2
        step = np.arange(-2, 3)
        gap = h[between[:, None] + step]
        ink = h[peak[:, None] + step]
        strength = ink.mean()
        if gap.mean() > 0.139 or (gap > 0.042).mean() > 0.362:
            continue
        if len(run) == 3 and (strength < 0.705 or gap.mean() > 0.076):
            continue
        for at in 0.68 * dist + 0.32 * fitted:
            if all(at + 3 < a or at - 3 > b for a, b in solid):
                dash.append(round(float(at), 2))
    return solid, dash


def lateral(profile):
    # Estimate the crest within the 60 cm source texel. Subtract the
    # asphalt gradient across the line before taking a local centroid.
    e = ridge(profile)
    k = np.argmax(e, axis=1) + 5
    i = np.arange(len(e))
    step = np.arange(-2, 3)
    c = profile.astype("f4")
    left = 0.5 * (c[i, k - 4] + c[i, k - 3])
    right = 0.5 * (c[i, k + 4] + c[i, k + 3])
    floor = ((left + right) * 0.5)[:, None] + ((right - left) / 7)[:, None] * step
    y = np.maximum(0.0, c[i[:, None], k[:, None] + step] - floor - 1.9)
    offset = 0.3 * (k - 9 + y @ step / np.maximum(y.sum(axis=1), 0.01))
    return offset, e.max(axis=1)


def fit(points, cross, weight, index, dash):
    good = np.flatnonzero(weight > 0.081)
    if len(good) < (3 if dash else max(11, 0.48 * len(points))):
        return
    w, c, at = weight[good], cross[good], points[good]
    soft = w * np.clip(1.27 - 2 * np.abs(c - np.median(c)), 0.03, 1.0)
    base = np.average(c, weights=soft)
    if abs(base) > 1.06:
        return
    if dash:
        if np.average((c - base) ** 2, weights=w) > 0.021 or w.mean() < 0.35:
            return
        return np.full(len(index), base)
    if np.average((c - base) ** 2, weights=soft) > 0.09:
        return

    def predict(q):
        # Local linear fit with a second pass downweighting outliers.
        # Limit the slope so a stop bar or parked car cannot bend an end.
        t = at - q
        local = w * np.maximum(0.0, 1.0 - (t / 11.0) ** 2) ** 2
        if local.sum() < 1.5:
            return base
        estimate, slope = base, 0.0
        for _ in range(2):
            f = local * np.clip(1.5 - 2.6 * abs(c - estimate - slope * t), 0.025, 1.0)
            total = f.sum()
            if total < 0.55:
                return base
            u, v = (f @ t) / total, (f @ c) / total
            slope = np.clip((f @ (c * (t - u))) / ((f @ ((t - u) ** 2)) + 6.0), -0.068, 0.068)
            estimate = v - u * slope
        return estimate

    out = np.clip([predict(q) for q in index], -1.14, 1.14)
    if np.average((np.interp(at, index, out) - c) ** 2, weights=w) <= 0.0365:
        return out


def traced(path, solid, dash, profile):
    p, v, length, dist = frame(path)
    if profile is not None:
        cross, weight = lateral(profile)

    def position(t):
        k = np.clip(np.searchsorted(dist, t, side="right") - 1, 0, len(length) - 1)
        e = v[k] / length[k, None]
        return p[k] + e * (t - dist[k])[:, None], k, e

    def aligned(start, stop, original, broken):
        first, end = round(start * 2), min(len(profile), round(stop * 2))
        index = np.linspace(start, stop, 1 + int(np.ceil((stop - start) / 7.5)))
        offset = fit(np.arange(first, end) * 0.5 + 0.25, cross[first:end], weight[first:end], index, broken)
        if offset is None or np.max(np.abs(offset)) < 0.072:
            return
        t = original if broken else np.unique(np.r_[original, index])
        xy, k, e = position(t)
        # Both sides of a sheet cut share the map edge, but not the image.
        # Ease long lines back to it. Never split a dash between two fits.
        room = np.minimum(xy, 1200.0 - xy).min(axis=1)
        if broken and np.min(room) < 1.1:
            return
        shift = np.interp(t, index, offset)
        if not broken:
            shift *= np.clip((room - 0.4) / 6.0, 0.0, 1.0)
        side = e[:, ::-1] * [1.0, -1.0]
        corner = (dist[k] == t) & (k > 0)
        if np.any(corner):
            previous = k[corner] - 1
            incoming = v[previous] / length[previous, None]
            side[corner] += incoming[:, ::-1] * [1.0, -1.0]
            side[corner] /= np.maximum(1.7, 1.0 + (e[corner] * incoming).sum(1))[:, None]
        xy += side * shift[:, None]
        if not broken:
            xy = cv2.approxPolyDP(xy.astype("f4"), 0.056, False).reshape(-1, 2)
        points = np.rint(xy * 20).astype(int)
        size = np.linalg.norm(np.diff(points, axis=0), axis=1).sum() * 0.05
        if (broken and abs(size - 3) < 0.08) or (not broken and size >= 8):
            return points

    for broken, intervals in ((False, solid), (True, [(a - 3, a + 3) for a in dash])):
        for a, b in intervals:
            start, stop = max(0.0, a * 0.5), min(dist[-1], b * 0.5)
            original = np.r_[start, dist[(dist > start + 0.016) & (dist < stop - 0.016)], stop]
            points = None if profile is None else aligned(start, stop, original, broken)
            if points is None:
                points = np.rint(position(original)[0] * 20).astype(int)
            points = points[np.r_[True, np.any(np.diff(points, axis=0) != 0, axis=1)]]
            if len(points) > 1:
                yield broken, points


def encode(groups):
    result = {}
    for key, parts in sorted(groups.items()):
        if not parts:
            continue
        data = bytearray()
        for _, points in parts:
            assert points.min() >= -20 and points.max() <= 24020
            data.extend(pack("<H", len(points)))
            data.extend(points.astype("<i2").tobytes())
        result[key] = base64.b64encode(data).decode("ascii")
    lines = [json.dumps(k) + ":" + json.dumps(value) for k, value in result.items()]
    return (
        "// Measured centre lines, estimated from 60 cm aerial imagery by centre-lines.py.\n"
        "// Each sheet stores vertex counts and local signed coordinate pairs in 5 cm units.\n"
        "export default {\n" + ",\n".join(lines) + "\n}\n"
    )


def totals(groups):
    counts = [0, 0]
    measure = [0.0, 0.0]
    for parts in groups.values():
        for broken, points in parts:
            counts[int(broken)] += 1
            measure[int(broken)] += np.linalg.norm(np.diff(points, axis=0), axis=1).sum() * 0.05
    print(f"{counts[0]:,} solid sections and {counts[1]:,} dashes on {len(groups)} sheets")
    print(f"Solid {measure[0]/1000:.3f} km, broken {measure[1]/1000:.3f} km of painted strokes")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--audit", help="Output local coordinates before and after fitting for review")
    args = parser.parse_args()
    report = []
    groups = defaultdict(list)
    inspected = marked = 0
    for page in sorted(detail.glob("*.js")):
        path = tiles / page.name
        if not path.exists():
            continue
        ways = [r for r in objects(path)["r"] if eligible(r) and len(r[7]) >= 4]
        if not ways:
            continue
        image = projection(page)
        if len(image) < 1600:
            continue
        for way in ways:
            values = sample(way[7], image)
            if values is None:
                continue
            inspected += 1
            solid, dash = find_paint(values)
            if not (solid or dash):
                continue
            marked += 1
            strokes = list(traced(way[7], solid, dash, values))
            groups[page.stem].extend(strokes)
            if args.audit:
                x, z = [1200 * int(v) for v in page.stem.split("_")]
                old = traced(way[7], solid, dash, None)
                for (broken, points), (_, prior) in zip(strokes, old, strict=True):
                    report.append([way[0], broken, x, z, prior.tolist(), points.tolist()])
    if args.audit:
        with open(args.audit, "w") as f:
            json.dump(report, f, separators=(",", ":"))
    text = encode(groups)
    print(f"{marked:,} of {inspected:,} road sections have measured paint")
    totals(groups)
    if args.check:
        if dest.read_text() != text:
            raise SystemExit("Packed centre lines are out of date.")
        print("Centre lines match.")
    else:
        dest.write_text(text)


if __name__ == "__main__":
    main()
