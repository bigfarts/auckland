"""Measure mineral walkways between individual dwellings and the public footway."""

import argparse, math, json
from pathlib import Path
import cv2
import numpy as np
from vehicle_crossings import sheet

# u is in metres along the road and v is measured inwards from the
# walking strip. The private mask uses the same frame as the renderer.


def surface(page, q, i, j, u, v):
    x, z, tx, tz, side = q[3:8]
    X = x - i * 1200 + tx * u - tz * side * v
    Z = z - j * 1200 + tz * u + tx * side * v
    image, delta = page
    pos = np.stack((X, Z), axis=-1)
    px = cv2.remap(image, (pos.reshape(-1, pos.shape[-2], 2) / 0.6 + 0.5).astype('f'), None, cv2.INTER_LINEAR)
    b, g, r = px.reshape(X.shape + (3,)).astype('f').transpose((-1, *range(X.ndim)))
    y = 0.4 * g + 0.32 * b + 0.28 * r
    h = delta[Z.astype(int).clip(0, 1199), X.astype(int).clip(0, 1199)]
    h[(X < 0) | (Z < 0) | (X >= 1200) | (Z >= 1200)] = 255
    green = ((g - b > 14) & (g - r > 3)) | ((g - b >= 23) & (g - r >= -3))
    pigment = 2 * g - b - r
    clean = (pigment < 19) & (g - b < 16) & (y >= 68) & (y <= 234) & (np.abs(b - r) < 29)
    return y, pigment, h, green, clean


def sample(page, q, i, j, a, h, b, d, lateral, start=0.72, end=0.36):
    length = np.hypot(b - a, d - h)
    ticks = np.linspace(start, length - end, max(3, 1 + int((length - end - start) / 0.296)))
    x, z = (b - a) / length, (d - h) / length
    u = a + ticks[:, None] * x + lateral * z
    v = h + ticks[:, None] * z - lateral * x
    return surface(page, q, i, j, u, v)


def spur(page, q, i, j):
    a, h, margin, *drive = q[8:]
    if not drive or h < 4.94 or margin > h - 2.42 or margin < 0.54:
        return
    y = np.linspace(0.996, h - 0.864, 1 + int((h - 1.86) / 0.355))
    u = np.arange(-2, 3) * 0.18 + a * y[:, None] / h
    v = y[:, None] + np.zeros_like(u)
    _, _, _, grass, _ = surface(page, q, i, j, u, v)
    X, Y, U, V, r = drive
    D = min(Y - 0.16, h - 0.46)
    length = Y - V
    if h < 4.94 or length < 4.5 or D < h - 2.47 or D < margin + 1.54:
        return

    def x_at(v):
        return X + (U - X) * (Y - v) / length

    station = x_at(D)
    gap = abs(station - a) - r
    if not 0.4 < gap < 4.52:
        return
    # A continuous lawn across the old route is stronger than a single
    # discoloured pixel. Look across the full predicted walk and its sides.
    old = y < min(h - 1.65, D - 0.76)
    if old.sum() < 4:
        return
    lawn = grass[old]
    if lawn.mean() < 0.34 or lawn[:, 2].mean() < 0.43:
        return
    # A real drive must reach the walking line. Test outside the
    # garage opening, excluding the wings but including the centre.
    lat = np.linspace(-0.91, 0.91, 5)
    driveh = np.linspace(1.07, D - 0.4, 1 + int((D - 1.47) / 0.392))[:, None]
    PU = x_at(driveh) + lat
    pv = driveh + 0 * lat
    lamp, _, rise, turf, hard = surface(page, q, i, j, PU, pv)
    if (rise < 0.52).mean() < 0.65 or hard.mean() < 0.64 or turf.mean() > 0.14:
        return
    # Measure a short passage to the nearer shoulder, with no public cut.
    sign = math.copysign(1, station - a)
    best = None
    for step in [0.44, 0.82, 1.17, 1.61, 2.05]:
        d = min(D, h - step)
        if d <= margin + 1.08:
            continue
        b = x_at(d) - sign * (r - 0.307)
        run = math.hypot(b - a, h - d)
        if run > 4.77:
            continue
        s, t, hgt, g, c = sample(page, q, i, j, a, h, b, d, np.linspace(-0.46, 0.46, 5), 0.415, 0.045)
        c = c & (s >= 88)
        value = float(np.median(s))
        if c.mean() < 0.68 or g.mean() > 0.17 or value < 101 or value > 218 or (hgt > 0.58).mean() > 0.27:
            continue
        score = c.mean() - 0.36 * (hgt > 0.42).mean() - 0.3 * g.mean() - 0.16 * np.std(s) / 45 - 0.05 * step
        if best is None or score > best[0]:
            best = [score, d, b, run, c.mean(), value, np.std(s), g.mean(), (hgt < 0.48).mean()]
    if not best:
        return
    score, d, _, _, _, value, sd, plants, low = best
    if (
        score >= 0.67
        and low >= 0.83
        and sd < 25
        and plants <= 0.08
        and lawn.mean() >= 0.5
        and turf.mean() < 0.09
        and hard.mean() >= 0.746
        and (rise < 0.48).mean() >= 0.8
        and np.std(lamp) < 36
    ):
        return "spur", 1, value, round((h - d) * 20), 0


def pad(page, q, i, j):
    if len(q) < 16:
        return
    a, h, margin, X, Y, U, V, r = q[8:]
    start = max(margin + 0.38, 1.35)
    end = min(h - 0.63, Y - 0.42)
    if Y < h - 1.07 or end < start + 2.04 or margin < 0.5 or Y - V < 3:
        return
    left = (X + (U - X) * (Y - start) / (Y - V)) - a * start / h
    right = (X + (U - X) * (Y - end) / (Y - V)) - a * end / h
    if (
        left * right < 0
        or min(abs(left), abs(right)) - r < 1.08
        or max(abs(left), abs(right)) - r > 4.64
        or abs(right - left) > 1.74
    ):
        return
    # Interpolate across the gap, between the visible walking stripe
    # and the near shoulder of the vehicle slab. Stay inside the title.
    n = 2 + int((end - start) / 0.345)
    v = np.linspace(start, end, n)[:, None]
    side = math.copysign(1, left)
    d = X + (U - X) * (Y - v) / (Y - V) - side * (r - 0.572)
    u = a * v / h + (d - a * v / h) * np.linspace(0, 1, 13)
    y, leaf, rise, grass, clean = surface(page, q, i, j, u, 0 * u + v)
    clear = clean & (rise < 0.39) & (y > 96) & (y < 222)
    if clear.mean() < 0.884 or clear[:, 0].mean() < 0.74:
        return
    if (
        np.min(clear.mean(0)) < 0.707
        or np.min(clear.mean(1)) < 0.51
        or np.max(rise[:, 2:-1]) > 0.78
        or grass.mean() > 0.019
    ):
        return
    mean = np.median(y)
    spread = np.percentile(np.abs(y - mean), 88)
    if not 104 <= mean <= 213 or spread > 29 or np.std(y) > 21:
        return
    return "pad", 2, mean, 0, 0


def landing(page, q, i, j):
    a, h, margin, *g = q[8:]
    start = max(margin + 0.44, 1.52)
    end = h - 0.69
    if abs(a) > 1.56 or end < start + 2.19 or margin < 0.48:
        return
    n = 2 + int((end - start) / 0.36)
    v = np.linspace(start, end, n)[:, None]
    u = a * v / h + np.arange(-10, 11) * 0.225
    y, leaf, rise, grass, clean = surface(page, q, i, j, u, 0 * u + v)
    clear = clean & (rise < 0.39) & (y > 96) & (y < 217)
    core = clear[:, 7:14]
    if core.mean() < 0.915 or np.min(core.mean(1)) < 0.555:
        return
    mid = np.median(y[:, 7:14])
    spread = np.percentile(abs(y[:, 7:14] - mid), 92)
    if mid < 108 or mid > 202 or spread > 26 or rise[:, 7:14].max() > 0.704:
        return
    acceptable = clear & (abs(y - mid) < 29)
    possible = acceptable.mean(0) > 0.848
    if not np.all(possible[7:14]):
        return

    def span(mask):
        n = np.flatnonzero(~mask)
        return int(n[0] if n.size else len(mask)) - 1

    l, r = span(possible[10::-1]), span(possible[10:])
    # The edges are half a pixel past the last supported sample only
    # where the next pixels show a colour or elevation change.
    if min(l, r) < 3 or max(l, r) < 5:
        return
    confirmed = 0
    for bound, x in [(l, 10 - l), (r, 10 + r)]:
        if bound < 10:
            check = x + (-1 if x < 10 else 1) * min(2, 10 - bound)
            verified = ((mid - y[:, check]) > 18) | grass[:, check] | (rise[:, check] > 0.53)
            confirmed += int(verified.mean() >= 0.45)
    # Stay well inside the supported area when the slab continues
    # beyond this frontage. These dimensions are lower bounds.
    l = max(3, min(9, l - 1))
    r = max(3, min(9, r - 1))
    if max(l, r) < 5 or min(l, r) < 3:
        return
    band = slice(10 - l, 11 + r)
    hard = clear[:, band].mean()
    if hard < 0.93 or grass[:, band].mean() > 0.018 or rise[:, band].max() > 0.72:
        return
    if not confirmed and (spread > 18 or hard < 0.976):
        return
    if g:
        X, Y, U, V, rw = g
        if Y <= V + 0.52:
            return
        space = (X + (U - X) * (Y - v) / (Y - V)) - a * v / h
        if np.min(np.where(space > 0, space - r * 0.225, -space - l * 0.225)) < rw + 0.3:
            return
    # Sample the outer section separately. Do not measure a private pad
    # from the sidewalk, or conclude that a lawn contains a walk.
    tt = np.linspace(1, start, 6)[:, None]
    approach = a * tt / h + np.array([-0.28, 0, 0.28])
    _, _, lh, lg, lc = surface(page, q, i, j, approach, tt + approach * 0)
    if lc.mean() < 0.72 or lg.mean() > 0.088 or lh.max() > 1.04:
        return
    return "landing", 3, mid, l, r


def survey(lines, source):
    for line in lines:
        i, j, rows = json.loads(line)
        page = sheet(source, f"{i}_{j}")
        if page is None:
            continue
        for q in rows:
            measure = pad(page, q, i, j) or spur(page, q, i, j) or landing(page, q, i, j)
            if not measure:
                continue
            kind, mode, light, offset, other = measure
            code = mode + (4 if light < 155 else 0) + (offset << 3) + (other << 10)
            yield [i, j, q, kind, code]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lines", type=Path)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    cv2.setNumThreads(1)
    with args.lines.open() as entries:
        for record in survey(entries, args.cache):
            print(json.dumps(record, separators=(",", ":")))
