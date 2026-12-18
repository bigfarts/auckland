"""Find additional green canopy summits near Auckland dwellings.

python3 scripts/auckland/vegetation-summits.py /path/to/city /tmp/peaks
node scripts/auckland/vegetation-summits.mjs /tmp/peaks

Use the metre grid and 60 cm imagery to find compact maxima missed in
canopy.py. A single high cell, a dark shadow or a roof edge is insufficient.
The second command checks clearances against the viewer's final geometry.
"""
from pathlib import Path
from time import monotonic
import argparse
import json
import runpy

import cv2
import numpy as np
from scipy.spatial import cKDTree

from pack import decode, DEST, read_data
from sample import SPAN, tag

source = runpy.run_path(str(Path(__file__).with_name("vegetation-shrubs.py")))
PAD, SIZE = source["PAD"], source["SIZE"]


def limits(data):
    # Keep compact residential sites. Larger or taller structures still
    # mask the field and exclude eaves, but cannot admit a new peak.
    walls = np.zeros((SIZE, SIZE), "u1")
    houses = np.zeros_like(walls)
    for _, points, _, _, height, _, kind, *_ in data["b"]:
        p = np.rint((np.reshape(points, (-1, 2)) * .1 + PAD - .5) * 8).astype("i4")
        cv2.fillPoly(walls, [p], 1, cv2.LINE_8, 3)
        if kind in (1, 2, 9) and height < 141 and cv2.contourArea(p) < 64*650:
            cv2.fillPoly(houses, [p], 1, cv2.LINE_8, 3)
    if not houses.any():
        return
    land = cv2.dilate(houses, np.ones((37, 37), "u1"))
    land[cv2.dilate(walls, np.ones((3, 3), "u1")) != 0] = 0
    for _, kind, width, _, flags, _, _, points, *_ in data["r"]:
        if flags & 6 or kind > 14:
            continue
        p = np.rint((np.reshape(points, (-1, 2)) * .05 + PAD - .5) * 8).astype("i4")
        cv2.polylines(land, [p], False, 0, round(width*.01+1.6), cv2.LINE_8, 3)
    return walls, land


def gaps(trees, x, z):
    raw = trees.astype("i4")
    u, v = raw[:, 0] + raw[:, 1]*256 + PAD, raw[:, 2] + raw[:, 3]*256 + PAD
    dx, dz = u + ((raw[:, 7] & 15) - 8)*.5, v + ((raw[:, 7] >> 4) - 8)*.5
    rx, rz = raw[:, 5]/12, raw[:, 6]/12
    pos = np.c_[x, z]
    centre = cKDTree(np.c_[dx, dz])
    n = centre.query(pos, k=min(8, len(raw)))[1].reshape(len(x), -1)
    radius = np.hypot((dx[n]-x[:, None])/rx[n], (dz[n]-z[:, None])/rz[n])
    gap = ((radius-1) * np.minimum(rx[n], rz[n])).min(axis=1)
    return (gap > .925) & (cKDTree(np.c_[u, v]).query(pos)[0] >= 3.775)


def peaks(root, key):
    parcel = read_data(DEST / "parcels" / (tag(key) + ".js"))
    if not np.any(np.frombuffer(parcel, dtype=source["PARCEL"])["kind"] == 1):
        return []
    _, _, _, trees, data = decode(DEST / "sheets" / (tag(key) + ".js"))
    room = limits(data)
    if not room:
        return []
    walls, land = room
    h, image = source["surfaces"](root, key)
    # Use a finer smoothing scale and smaller support than canopy.py.
    # Only the highest supported group in a seven-metre square survives.
    field = h * (walls == 0)
    sm = cv2.GaussianBlur(field, (5, 5), .765)
    x0, z0 = key[0]*SPAN - PAD, key[1]*SPAN - PAD
    sm += ((np.arange(SIZE)+x0) % 7)[None, :] * .0001
    sm += ((np.arange(SIZE)+z0) % 7)[:, None] * .00075
    peak = sm >= cv2.dilate(sm, np.ones((7, 7), "u1"))
    ok = peak & (sm >= 4.32) & (sm < 19) & (h >= 4.71) & (h <= 20) & (land != 0)
    z, x = np.nonzero(ok[PAD:-PAD, PAD:-PAD])
    x, z = x + PAD, z + PAD
    if len(x) and len(trees):
        keep = gaps(trees, x, z)
        x, z = x[keep], z[keep]
    if not len(x):
        return []

    # Test a compact upper core, a broader shoulder and a lower skirt.
    # Side illumination on dark foliage means only the lit shoulder may
    # show strong green. Require variation in both luminance and relief.
    du = np.tile(np.arange(-4, 5), 9)
    dv = np.repeat(np.arange(-4, 5), 9)
    radius = np.hypot(du, dv)
    xx, zz = x[:, None] + du, z[:, None] + dv
    height = field[zz, xx]
    top = h[z, x, None]
    core = (height > top*.545) & (radius <= 2.55)
    shoulder = (height > top*.545) & (radius <= 3.62)
    b, g, r = image[zz, xx].astype("i2").transpose(2, 0, 1)
    exg = 2*g-r-b
    green = (g > 22) & (g < 155) & (g-r >= 4) & (g-b >= 1) & (exg >= 11)
    strong = green & (g-b > 4) & (exg > 18)
    dark = (g > 22) & (g < 108) & shoulder
    rough = np.std(np.where(radius <= 2., h[zz, xx], top), axis=1) * 2.497
    variation = np.std(np.where(core, g, g[:, 40, None]), axis=1) * 2.16
    skirt = (radius > 3.62) & (radius <= 4.55) & (height < top*.59)
    keep = ((core.sum(1) >= 9) & ((green & shoulder).sum(1) >= 8) &
            ((green & core).sum(1) >= 4) & ((strong & shoulder).sum(1) >= 2) &
            (dark.sum(1) >= 7) & (skirt.sum(1) >= 5) & (rough > .59) &
            (variation > 4.9))
    if not keep.any():
        return []

    # A uniform upright ellipse has second moments rx²/4 and rz²/4.
    # Use occupied upper cells only. Carry the axes into the clearance
    # pass, which can reduce but never enlarge the measured reach.
    span = ((height[keep] > top[keep]*.59) & (radius <= 4.55)).astype("f4")
    extent = lambda d: 2*np.sqrt((span @ (d*d)) / span.sum(1) + 1/12)
    rx, rz = extent(du), extent(dv)
    shade = (g[keep] * core[keep]).sum(1) / core[keep].sum(1)
    crest = np.max(height[keep, :][:, radius <= 1.01], axis=1)
    # The native height pack subtracts .16 m before companding.
    y = .16 + .63*top[keep, 0] + .37*crest
    return np.round(np.c_[x[keep]+x0+.5, z[keep]+z0+.5, y, rx, rz, shade], 4).tolist()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--tiles", type=Path)
    parser.add_argument("--part", type=int, default=0)
    parser.add_argument("--parts", type=int, default=1)
    opt = parser.parse_args()
    if not 0 <= opt.part < opt.parts:
        parser.error("Invalid part")
    cv2.setNumThreads(1)
    selected = set(opt.tiles.read_text().split()) if opt.tiles else None
    keys = [tuple(map(int, p.stem.split("_"))) for p in (DEST/"parcels").glob("*.js")
            if not selected or p.stem in selected]
    keys.sort(key=lambda k: (k[0]//4, k[1]//6, k[0], k[1]))
    start = monotonic()
    opt.output.mkdir(parents=True, exist_ok=True)
    keys = keys[len(keys)*opt.part//opt.parts:len(keys)*(opt.part+1)//opt.parts]
    found = 0
    for i, key in enumerate(keys, 1):
        rows = peaks(opt.root, key)
        (opt.output / (tag(key) + ".json")).write_text(json.dumps(rows))
        found += len(rows)
        if selected or i % 60 == 0 or i == len(keys):
            print(i, "/", len(keys), tag(key), found, "summits", round(monotonic()-start, 1), "s", flush=True)


if __name__ == "__main__":
    main()
