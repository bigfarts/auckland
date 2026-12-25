"""Measure compact garden patches below the main tree survey.
From the repository root, run with the paired 2024 survey directory and
the LAZ tiles listed in TILES. See vegetation-low-beds.md.
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict
import math
from pathlib import Path
import runpy
import struct

import cv2
import laspy
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components

from loading_surfaces import heights, photo
from sample import E, N, SPAN, extents, tag

page = runpy.run_path(str(Path(__file__).with_name("vegetation-stems.py")))["page"]
TARGET = Path("src/auckland/vegetation-low-beds-data.js")
TILES = """
AZ31_0110 AZ31_1736 AZ31_4936 AZ31_4941 AZ31_4942 AZ31_5033 BA31_1149 BA31_2122
BA31_2734 BA31_2735 BA31_2832 BA31_3049 BA31_3250 BA31_3525 BA31_3531 BA31_3533
BA31_3548 BA31_3632 BA31_3649 BA31_3722 BA31_3742 BA31_3750 BA31_3849 BA31_3921
BA31_3946 BA31_3949 BA31_4032 BA31_4125 BA31_4128 BA31_4141 BA31_4148 BA31_4237
BA31_4238 BA31_4326 BA31_4343 BA31_4349 BA31_4428 BA31_4433 BA31_4533 BA31_4536
BA31_4637 BA31_4645 BA31_4646 BA31_4737 BA31_4750 BA32_2202 BA32_2705 BA32_2805
BA32_3007 BA32_3718 BA32_3806 BA32_4015 BA32_4205 BA32_4218 BA32_4221 BA32_4247
BA32_4248 BA32_4249 BA32_4301 BA32_4303 BA32_4308 BA32_4330 BA32_4333 BA32_4335
BA32_4336 BA32_4435 BA32_4510 BA32_4532 BA32_4610 BA32_4627 BA32_4706 BA32_4709
BA32_4727 BA32_4732 BA32_4918 BB31_3442 BB31_4945 BB31_4946 BB31_4947 BB32_0108
BB32_0218 BB32_0313 BB32_0408 BB32_0415 BB32_0417 BB32_0531 BB32_0615 BB32_0625
BB32_0627 BB32_0630 BB32_0631 BB32_0632 BB32_0633 BB32_0721 BB32_0726 BB32_1127
BB32_1321 BB32_1322 BB32_1324 BB32_1327 BB32_1427 BB32_1527 BB32_1731 BB32_2036
BB32_2141 BB32_2231 BB32_4024
""".split()


def frame(name):
    return extents(name.replace("_", "_1000_"))[:2]


def layers(survey, x, z):
    # All four survey boundaries align exactly with the metre and 60 cm
    # rasters. The outline and road masks only select an outer working
    # band. Actual placement consults the current in-game paths and walls.
    walls, homes, streets = (np.zeros((720, 480), "u1") for _ in range(3))
    ground = np.empty((720, 480), "f4")
    surface = np.empty_like(ground)
    colour = np.empty((1200, 800, 3), "u1")
    for i in range(x // SPAN, (x+479) // SPAN + 1):
        for j in range(z // SPAN, (z+719) // SPAN + 1):
            u, v, key = i * SPAN, j * SPAN, tag((i, j))
            left, top = max(x, u), max(z, v)
            right, bottom = min(x+480, u+SPAN), min(z+720, v+SPAN)

            def window(a, b, scale=1):
                return np.s_[round((top-b)/scale):round((bottom-b)/scale),
                             round((left-a)/scale):round((right-a)/scale)]

            alt, delta = heights(key, survey)
            ground[window(x, z)] = alt[window(u, v)]
            surface[window(x, z)] = delta[window(u, v)]
            colour[window(x, z, .6)] = photo(key)[window(u, v, .6)]
            data = page((i, j))

            def pixels(points, scale):
                p = np.asarray(points).reshape(-1, 2) * scale + [u-x-.5, v-z-.5]
                return np.rint(p).astype("i4")

            for b in data.get("b", ()):
                p = pixels(b[1], .1)
                cv2.fillPoly(walls, [p], 1)
                if b[6] in (1, 2, 9):
                    cv2.polylines(homes, [p], True, 1, 22)
            for r in data.get("r", ()):
                if 3 <= r[1] <= 8 and r[4] & 128 and not r[4] & 6:
                    cv2.polylines(streets, [pixels(r[7], .05)], False, 1, 33)
    return ground, surface, colour, (1-walls)*homes*streets


def points(tile, x, z, ground, band):
    # Keep enough room beyond each edge to avoid cutting a cluster at a
    # fence. Round in three dimensions before the hold-out and the graph.
    keep = cv2.dilate(band, np.ones((5, 5), "u1"))
    rows = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as reader:
        sx, sy, sh = reader.header.scales
        dx, dz, dy = reader.header.offsets
        for scan in reader.chunk_iterator(240000):
            k = np.asarray(scan.classification)
            use = ((k == 3) | (k == 4)) & ~np.asarray(scan.withheld, dtype=bool)
            p = scan.X[use]*sx + (dx-E-x)
            q = (N-z-dz) - scan.Y[use]*sy
            h = scan.Z[use]*sh + dy
            i = np.clip(p.astype("i4"), 0, 479)
            j = np.clip(q.astype("i4"), 0, 719)
            rows.append(np.c_[p, q, h, k[use]][keep[j, i] > 0].astype("f4"))
    if not rows or not any(map(len, rows)):
        return np.empty((0, 4))
    p, q, y, k = np.vstack(rows).T
    maps = [np.resize(a, (math.ceil(len(a)/512), 512))-.5 for a in (p, q)]
    base = cv2.remap(ground, *maps, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    coords = np.rint(np.c_[p*100, q*100, (y-base.ravel()[:len(p)])*100]).astype("i4")
    a, b, h = coords.T
    use = (h > 10) & (h < 255) & (a >= 0) & (a < 48000) & (b >= 0) & (b < 72000)
    return np.column_stack((coords[use], k[use]-3)).astype("f4") * [.01, .01, .01, 1]


def axis(u, v):
    return .5 * math.atan2(2*np.dot(u, v), np.dot(u, u)-np.dot(v, v))


def components(points):
    # Form short runs in plan. A single crown may have foliage all the
    # way from the ground to its top so vertical distance counts less.
    pts = points[points[:, 2] > .317]
    if not len(pts):
        return
    links = cKDTree(pts[:, :3]*[1, 1, .29]).query_pairs(.555, output_type="ndarray")
    graph = csr_matrix((np.ones(len(links), "u1"), links.T), shape=(len(pts),)*2)
    _, labels = connected_components(graph, directed=False)
    order = np.argsort(labels)
    for ids in np.split(order, np.flatnonzero(np.diff(labels[order]))+1):
        if not 7 <= len(ids) <= 640:
            continue
        a = pts[ids]
        if a[:, 3].sum() < 5 or a[:, 2].max() < .568:
            continue
        x, z, _, _ = a.T
        u, v = x - x.mean(), z - z.mean()
        angle = axis(u, v)
        tx, tz = math.cos(angle), math.sin(angle)
        s = u*tx + v*tz
        length, width = np.ptp(s), np.ptp(v*tx - u*tz)
        if not .406 <= width <= 3.2 or not .564 <= length <= 8.4 or width < .177*length:
            continue
        n = max(1, math.ceil((length-.23)/1.535))
        part = np.minimum(n-1, ((s-s.min())*(n/length)).astype("i4"))
        for i in range(n):
            sub = a[part == i]
            if len(sub) >= 7:
                yield sub


def shape(a):
    x, z, y, medium = a.T
    if medium.sum() < 5:
        return
    h = np.percentile(y, 93)
    if not .596 <= h <= 1.88 or np.ptp(y) < .22:
        return
    # Reject flat lids and rails above grass. Check the minor direction
    # of the upper third separately, even for a broad cluster at its base.
    top = a[y >= h*.696, :2]
    if len(top) < 5 or np.percentile(y, 78) - np.percentile(y, 22) < .133:
        return
    u, v = (top-top.mean(axis=0)).T
    trace = np.dot(u, u) + np.dot(v, v)
    gap = math.hypot(np.dot(u, u)-np.dot(v, v), 2*np.dot(u, v))
    if trace-gap < 2*len(top)*.119**2:
        return
    cx, cz = x.mean(), z.mean()
    u, v = x-cx, z-cz
    angle = axis(u, v)
    s, c = math.sin(angle), math.cos(angle)
    q, w = u*c+v*s, v*c-u*s
    left, right = np.percentile(np.column_stack((q, w)), [3, 97], axis=0)
    rx, rz = (right-left)*.5 + .115
    if min(rx, rz) < .326 or max(rx, rz) > 1.094 or rz < .438*rx:
        return
    d, e = (left+right)*.5
    inner = ((q-d)/rx)**2 + ((w-e)/rz)**2 < .37
    if inner.sum() < 3 or y[inner].max() < h*.714:
        return
    return cx+(d*c-e*s), cz+(d*s+e*c), h, rx, rz, angle


def identify(samples, ground, surface, colour, band):
    split = (np.rint(samples[:, :3]*100).astype("i4") @ [17, 23, 29]) % 5 == 0
    reserved = samples[split]
    tree = cKDTree(reserved[:, :2])
    for a in components(samples[~split]):
        result = shape(a)
        if not result:
            continue
        x, z, h, rx, rz, angle = result
        if min(x, z, 480-x, 720-z) < 1.53 or not band[int(z), int(x)]:
            continue
        i, j = a[:, :2].astype("i4").T
        y = surface[j, i]
        if surface[int(z), int(x)] < .36 or np.mean((y > .416) & (y < 2.31)) < .757:
            continue
        if np.max(y) > 2.67 or np.ptp(ground[j, i]) > .497:
            continue
        # A coloured edge alone is too easily explained by lawn bleeding
        # onto a path. Look for green at the centre and over the returns.
        i, j = (a[:, :2] / .6).astype("i4").T
        b, g, r = colour[j, i].astype("i2").T
        leaf = 2*g-r-b
        green = (g > 26) & (g < 149) & (g-r >= 4) & (g-b >= 5) & (leaf >= 15) & (r > b*.69)
        if np.mean(green) < .662 or leaf.mean() < max(18.2, .17*g.mean()) or g.mean() > 128:
            continue
        if len(np.unique((j*800+i)[green])) < 3:
            continue
        blue, mid, red = colour[int(z/.6), int(x/.6)].astype("i2")
        if mid < red+2 or mid < blue+3 or 2*mid-red-blue < 15 or g.std() < 4:
            continue
        # This fifth of the returns has not influenced clustering or the
        # dimensions. Require two in the envelope, one toward its top.
        controls = reserved[tree.query_ball_point([x, z], max(rx, rz)+.06)]
        if len(controls) < 2:
            continue
        p, q, y, k = controls.T
        p, q, co, si = p-x, q-z, math.cos(angle), math.sin(angle)
        inside = ((p*co+q*si)/(rx+.056))**2 + ((q*co-p*si)/(rz+.056))**2 <= 1
        yes = inside & (y > .301) & (y < h+.28)
        if yes.sum() >= 2 and np.any(yes & (y > h*.688) & (k == 1)):
            yield x, z, h, rx, rz, angle, g.mean(), np.mean(a[:, 2] >= .81*h), yes.sum()


def encode(groups, x, z, h, rx, rz, angle, green, upper):
    # Stabilize half-step rounding. Quantize the common origin once to
    # centimetre-scale station positions and preserve the fitted axes.
    x, z, h, rx, rz, angle, green, upper = np.round(
        [x, z, h, rx, rz, angle, green, upper], 4).tolist()
    i, p = divmod(round(40*x), 48000)
    j, q = divmod(round(40*z), 48000)
    a = round(32*angle/math.pi) % 32
    b, c, d = round(40*rx)-13, round(40*rz)-13, round(20*h)-8
    light = min(7, max(0, int((green-50)/10)))
    assert 0 <= b < 32 and 0 <= c < 32 and 0 <= d < 32
    flags = a | (b << 5) | (c << 10) | (d << 15) | (light << 20) | (int(upper >= .71) << 23)
    groups[tag((i, j))].append(struct.pack("<HH", p, q) + flags.to_bytes(3, "little"))


def table(groups):
    lines = ["// LINZ Auckland 2024 vegetation returns and 2024–25 urban colour.",
             "// Generated by scripts/auckland/vegetation-low-beds.py.", "export default {"]
    for key, data in sorted(groups.items()):
        text = base64.b64encode(b"".join(sorted(data))).decode("ascii")
        lines.append('  "' + key + '":')
        for i in range(0, len(text), 112):
            end = "+" if i+112 < len(text) else ","
            lines.append('    "' + text[i:i+112] + '"' + end)
    return "\n".join(lines + ["}", ""])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("tiles", nargs="+", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--out", type=Path, default=TARGET)
    args = parser.parse_args()
    paths = {tile.stem: tile for tile in args.tiles}
    missing = sorted(set(TILES)-set(paths))
    if missing:
        parser.error("Missing survey tiles " + " ".join(missing))
    groups = defaultdict(list)
    controls = 0
    for name in TILES:
        x, z = frame(name)
        fields = layers(args.survey, x, z)
        samples = points(paths[name], x, z, fields[0], fields[3])
        for u, v, h, rx, rz, angle, g, upper, count in identify(samples, *fields):
            encode(groups, x+u, z+v, h, rx, rz, angle, g, upper)
            controls += count
    output = table(groups)
    if args.check:
        if args.out.read_text() != output:
            raise SystemExit("Measured beds differ from " + str(args.out))
    else:
        args.out.write_text(output)
    print(sum(map(len, groups.values())), "garden stations,", controls, "reserved returns")


if __name__ == "__main__":
    main()
