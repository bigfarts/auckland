"""Measure repeated open shade roofs beside the registered bowling greens."""

import argparse
import base64
from collections import defaultdict
from functools import lru_cache
from importlib import import_module
import json
from pathlib import Path
import struct

import numpy as np
import rasterio

from bowling_greens import pair, tiles, basis


source = import_module("architecture-appearance")


def greens():
    path = Path("src/auckland/streetscape-green-survey.js")
    pages = json.loads(path.read_text().split("export default ")[1])
    for key, data in pages.items():
        i = round(int(key)/32768)
        j = int(key) - 32768*i
        for row in struct.iter_unpack("<I5H2BH", base64.b64decode(data)):
            fid, x, z, length, width, angle, kind, *_ = row
            assert kind == 64
            yield fid, [i*48000+x, j*48000+z, length, width, angle]


def core(fetch, key, col, row, a, b, width):
    u, v = np.mgrid[-.412:.412:31j, -.33:.33:11j]
    across = np.array([a[1]-b[1], b[0]-a[0]]) / np.linalg.norm(a-b)
    pos = .5*(a+b) + u[:, :, None]*(b-a) + v[:, :, None]*across*width
    pixels = np.floor(pos).astype(int).reshape(-1, 2)
    result = []
    for dc, dr in np.unique(pixels//512, axis=0):
        data = fetch(key, col+int(dc), row+int(dr))
        ix, iy = (pixels[np.all(pixels//512 == [dc, dr], axis=1)] % 512).T
        result.append(data[iy, ix])
    return np.median(np.vstack(result), axis=0).astype(int)


def measure(frame, site, root, files, shift=0):
    x, z, length, width, angle = frame
    gx, gz, l, w, yaw = site
    u, v = np.array([x-gx*.025, z-gz*.025]) @ basis(yaw*np.pi/32768).T
    gap = max(abs(u) - .005*l, abs(v) - .005*w)
    if not -.2 <= gap <= 2.75 + .5*width or not 2.7 <= length <= 38 or not 1.2 <= width <= 4:
        raise ValueError(("Check placement", frame))
    name = files[f"{int(x//1200)}_{int(z//1200)}"]
    dem, dsm = pair(root, name)
    iy, ix = dem.index(1756000+x, 5919600-z)
    x0, z0 = dem.xy(iy, ix)
    r = max(6, round(.5*np.hypot(length, width)) + 2)
    window = rasterio.windows.Window(ix-r, iy-r, 2*r+1, 2*r+1)
    ground = dem.read(1, window=window).astype(float)
    top = dsm.read(1, window=window).astype(float)
    dz, dx = np.mgrid[-r:r+1, -r:r+1]
    local = np.stack([dx + x0-1756000-x, dz + 5919600-z0-z], axis=-1)
    along, across = (local @ basis(angle).T).transpose(2, 0, 1)
    along *= 2 / length
    across *= 2 / width
    mask = (abs(along) < 1) & (abs(across) < 1)
    valid = (top-ground >= 1.78) & (top-ground <= 3) & (ground > -3)
    ok = mask & valid
    if shift:
        previous = (abs(along) < 1) & (abs(across + .02*shift/width) < 1)
        if np.sum(previous & valid) > ok.sum():
            raise ValueError(("Lost support at shifted roof", frame))
    if ok.sum() < 3 or ok.sum() < .75*mask.sum():
        raise ValueError(("Check height", frame))
    # A single long cover has to be supported all the way across.
    # Require a return from every two-metre interval along its span.
    if length > 8:
        bins = np.histogram(along[ok], bins=int(np.ceil(length / 2)), range=(-1, 1))[0]
        if ok.sum() < 100 or min(bins) < 3:
            raise ValueError(("Discontinuous long cover", frame))
    return along[ok], across[ok], top[ok], ground[ok], int(mask.sum())


def observations(root, source_dir, download):
    registered = dict(greens())
    native = source.Native(source_dir, download=download)
    fetch = lru_cache(4)(native.chip)
    files = tiles(root)
    groups = defaultdict(list)
    sources = Path(__file__).with_name("bowling-shades.json")
    for fid, key, col, row, kind, bays, segments, *row_fit in json.loads(sources.read_text()):
        # A continuous row can cross more than one host green.
        # Translate only the laser crop and model. Sample the photograph
        # at its original image coordinates before correcting for lean.
        shift, group = row_fit if row_fit else (0, fid)
        if abs(shift) > 60:
            raise ValueError(("Uncertain registration", shift))
        origin = np.array(source.corner(key, col, row))
        for ax, az, bx, bz, breadth in segments:
            a, b = np.array([ax, az]), np.array([bx, bz])
            x, z = origin + .0375*(a + b)
            length = .075*np.linalg.norm(b-a)
            width = .075*breadth
            angle = np.arctan2(bz-az, bx-ax)
            x += .01*shift * -np.sin(angle)
            z += .01*shift * np.cos(angle)
            rgb = core(fetch, key, col, row, a, b, breadth)
            pose = (x, z, length, width, angle)
            u, v, top, ground, count = measure(pose, registered[fid], root, files, shift)
            # One rise shared between like roofs. The actual eave elevation
            # is still measured per roof, including any grade difference.
            profile = np.zeros(len(top))
            if kind == "gable":
                profile = 1 - abs(v)
            elif kind == "mono":
                profile = .5*(v+1)
            elif kind == "hip":
                profile = np.minimum(1-abs(v), (1-abs(u))*length/width)
            elif kind != "flat":
                raise ValueError(kind)
            plan = [round(n*100) for n in [x, z, .075*(bx-ax), .075*(bz-az), width]]
            groups[fid].append((plan, kind, bays, rgb, profile, top, ground, count, group))
    return registered, groups


def section_rise(items):
    changes = []
    if items[0][1] == "flat":
        return 0
    for _, _, _, _, profile, top, _, _, _ in items:
        h = top[:, None] - top
        delta = profile[:, None] - profile
        useful = delta > .30
        changes.extend(h[useful] / delta[useful])
    value = round(100*np.median(changes))
    if len(changes) < 30 or not 9 <= value <= 56:
        raise ValueError("Insufficient slope evidence")
    return value


def slope_check(items):
    # Estimate rise on alternate shelters. Each remaining roof contributes
    # half its own measurements to set absolute height for both models.
    # Report the other half as a repeatability check on this survey.
    flat, fitted = [], []
    for j in range(2):
        rise = .01 * section_rise(items[1-j::2])
        for _, _, _, _, profile, y, _, _, _ in items[j::2]:
            flat.extend(abs(y[1::2] - np.median(y[::2])))
            h = y - rise*profile
            fitted.extend(abs(h[1::2] - np.median(h[::2])))
    return flat, fitted


def build(registered, groups):
    output = ["// Generated by scripts/auckland/bowling_shades.py. Plan in cm, NZVD2016.",
              "// Source pitch pose, then roof centre, span vector, width, eave, rise, form, bays and RGB.",
              "export const greenRoofs={"]
    errors = []
    n, total = 0, 0
    pool = defaultdict(list)
    for items in groups.values():
        for item in items:
            pool[item[-1], item[1]].append(item)
    slopes = {key: section_rise(items) for key, items in pool.items()}
    for key, items in pool.items():
        if key[1] == "mono":
            flat, fitted = slope_check(items)
            print(key[0], "split samples", len(flat), "median flat and sloping residual (m)",
                  np.round([np.median(flat), np.median(fitted)], 3))
            if np.median(fitted) >= np.median(flat):
                raise ValueError(("Unstable slope", key))
    for fid, items in sorted(groups.items()):
        code = ",".join(str(v) for v in registered[fid])
        output.append(f"  {fid}:[{code},[")
        for plan, kind, bays, rgb, profile, top, ground, count, group in items:
            rise = slopes[group, kind]
            total += count
            eave = round(100*np.median(top-.01*rise*profile))
            error = np.abs(top-.01*(eave+rise*profile))
            if np.median(error) > .17 or not 1.9 < .01*eave-np.median(ground) < 2.8:
                raise ValueError((fid, plan, error.tolist()))
            errors.extend(error)
            n += 1
            colour = int(rgb[0])*65536 + int(rgb[1])*256 + int(rgb[2])
            info = [*plan, eave, rise, {"hip": 1, "mono": 2}.get(kind, 0), bays]
            values = ",".join(map(str, info))
            output.append(f"    [{values},0x{colour:06x}],")
        output.append("  ]],")
    output.append("}")
    print(len(groups), "host greens", n, "covers", len(errors), "/", total, "height samples",
          "median/p90 absolute residual (m)", np.round(np.percentile(errors, [50, 90]), 3))
    return "\n".join(output) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0, help="Maximum bytes of missing public imagery")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.write_text(build(*observations(args.survey, args.native, args.download)))
