"""Replay straight driveway checks at the road-facing ends of detached sheds."""
import argparse
import json
import sys
from importlib import import_module
from pathlib import Path

import numpy as np

from replacement_sites import photo, tiles

aerial = import_module("architecture-courses")
raster = import_module("roof-party").raster

# Reviewed from the 7.5 cm orthophoto. At the street end, lateral
# movement to the right and clear half-width, both in centimetres.
review = {
    3656532: (-26, 141),
    3732966: (0, 156),
    4110394: (-44, 147),
}


def neutral(rgb):
    r, g, b = rgb.astype(float).T
    light = .24*r + .63*g + .13*b
    green = ((g-r > 3) & (g-b > 5)) | ((g-b > 13) & (g-r > -4)) | ((g-b > 24) & (g-r > -9))
    return ~green & (np.ptp(rgb, axis=1) < 24) & (light > 51) & (light < 235), green, light


def rate(mask, where):
    return mask[where].mean() if where.any() else -1.


def candidate(q, root, grid):
    key = q["key"]
    if key not in grid:
        return
    x, z, nx, nz, run = (q[k] for k in ("x", "z", "nx", "nz", "stop"))
    origin = np.array(key.split("_"), int) * 1200
    leg = x, z, x + nx*run, z + nz*run

    def points(step):
        left, top = np.floor((np.minimum(leg[:2], leg[2:]) - origin - 4)/step).astype(int)
        right, bottom = np.ceil((np.maximum(leg[:2], leg[2:]) - origin + 4)/step).astype(int)
        j, i = np.mgrid[top:bottom, left:right]
        x0, z0 = (i+.5)*step + origin[0] - x, (j+.5)*step + origin[1] - z
        return i, j, x0*nx+z0*nz, z0*nx-x0*nz, (i+3*j) % 5 == 4

    i, j, d, t, held = points(.6)
    src = photo(key)
    hard, green, light = (v.reshape(i.shape) for v in neutral(src[j+1, i+1].reshape(-1, 3)))
    a, b, depth, side, check = points(1.)
    bounds = np.array([a.min(), b.min(), a.max()+1, b.max()+1]) + np.tile(origin, 2)
    ground, surface = [raster(root / mode / grid[key], bounds) for mode in ("dem", "dsm")]
    dh = surface-ground
    low = (dh > -.27) & (dh < .32) & (ground > 0)
    best = None
    for offset in np.arange(-.75, .81, .15):
        dist = abs(t-offset*d/run)
        core = (d >= 1.) & (d <= run-.58) & (dist < 1.17)
        edge = (d >= 1.) & (d < run-4.5) & (dist > 1.) & (dist < 1.46)
        outside = (d >= 1.) & (d < run-4.5) & (dist > 1.86) & (dist < 2.65)
        road = (depth >= 1.) & (depth <= run-.52) & (abs(side-offset*depth/run) < 1.21)
        train = core & ~held
        score = (rate(hard, train) + .48*rate(hard, edge & ~held) + .58*rate(low, road & ~check)
                 - .20*rate(green, train) + .17*rate(green, outside & ~held) - .092*abs(offset))
        if best is None or score > best[0]:
            best = score, core, edge, road
    score, core, edge, road = best
    if (score < 1.75 or rate(hard, core) < .83 or rate(hard, edge) < .83
            or rate(green, core) > .11 or rate(low, road) < .80 or rate(dh > 2.28, road) > .03
            or rate(hard, core & held) < .82 or rate(low, road & check) < .80
            or (ground[road] <= 0).any() or (surface[road] <= 0).any()):
        return
    print(q["id"], "held aerial", int((core & held).sum()), round(rate(hard, core & held), 3),
          "held low", int((road & check).sum()), round(rate(low, road & check), 3), file=sys.stderr)
    return int(round(np.median(light[core])))


def native(q, side, width, source):
    x, z, nx, nz, length = (q[k] for k in ("x", "z", "nx", "nz", "stop"))
    # Sample inside the narrower swept corridor all the way to the
    # kerb. Verify each third separately, allowing for cars and shade.
    d, t = np.mgrid[.9:length-.48:.15, -1.10:1.10:.15]
    d, t = d.ravel(), t.ravel()
    t += d/length * side*.01
    u, v = x+nx*d-nz*t, z+nz*d+nx*t
    keys = {aerial.survey.tile(i, j) for i in (u.min(), u.max()) for j in (v.min(), v.max())}
    rgb = np.zeros((len(t), 3))
    for key, left, top in keys:
        a = np.floor((u-left) / .075).astype(int)
        b = np.floor((v-top) / .075).astype(int)
        take = (a >= 0) & (b >= 0) & (a < 6400) & (b < 9600)
        indices = a//512 + 13*(b//512)
        for block in np.unique(indices[take]):
            ok = take & (indices == block)
            chip = source.chip(key, int(block % 13), int(block // 13))
            rgb[ok] = chip[b[ok] % 512, a[ok] % 512]
    hard, green, light = neutral(rgb)
    parts = [rate(hard, (d >= start*length/3) & (d < (start+1)*length/3)) for start in range(3)]
    print(q["id"], "native neutral", np.round(parts, 3), "green", green.mean().round(3), file=sys.stderr)
    r, g, b = rgb.T
    assert np.all(light > 1) and width*.01 >= q["half"]-.001
    assert min(parts) > .58 and parts[-1] > .86 and green.mean() < .14
    assert ((g-r > 5) & (g-b > 6)).mean() < .04


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("cache", type=Path, nargs="+")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    grid, src = tiles(args.survey), aerial.Source(args.cache)
    measured = {}
    for q in map(json.loads, sys.stdin):
        tone = candidate(q, args.survey, grid)
        if not tone or q["id"] not in review:
            continue
        offset, width = review[q["id"]]
        native(q, offset, width, src)
        measured[q["id"]] = [*q["record"], offset, width, tone]
    assert set(measured) == set(review)
    lines = ["// Measured private runs to a public kerb. Heights, plan, road and",
             "// shutter are bound into the first signature. See long-drives.md.",
             "export default new Map(["]
    rows = [json.dumps([k, v], separators=(",", ":")) for k, v in sorted(measured.items())]
    text = "\n".join(lines) + "\n  " + ",\n  ".join(rows) + "\n])\n"
    if args.check:
        assert Path("src/auckland/architecture-long-drives.js").read_text() == text
    else:
        print(text, end="")
