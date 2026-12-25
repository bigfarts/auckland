"""Check Ostend Domain car park paint, surface and entrance evidence."""

from importlib import import_module
from pathlib import Path
from subprocess import check_output
import argparse
import json

import laspy
import numpy as np
from shapely import Polygon, contains_xy

source = import_module("architecture-appearance")
key = "BA33_1000_2905"
origin = source.corner(key, 3, 4)


def plan():
    root = Path(__file__).resolve().parents[2]
    return json.loads(check_output(["node", "--input-type=module", "-e", """
    import {district} from './test/district.mjs'
    import {domainPaint} from './src/auckland/streetscape-domain-apron.js'
    const g={patches:[],save(){},restore(){},setLineDash(){},transform(a,b,c,d,x,z){this.origin=[x,z,a]},
      beginPath(){this.loop=[]},moveTo(x,z){this.loop.push([x,z])},
      lineTo(x,z){this.loop.at(-1).push(x,z)},closePath(){},fill(){this.patches.push(this.loop[0])},
      stroke(){this.lines=this.loop}}
    domainPaint(g,{tar:1,roadWhite:2},null,0,district().get('21_-6'))
    console.log(JSON.stringify(g))
    """], cwd=root))


def cloud(laser):
    groups = []
    with laspy.open(laser, laz_backend=laspy.LazBackend.Lazrs) as data:
        for block in data.chunk_iterator(100_000):
            u = (np.asarray(block.x)-1756000-origin[0])/.075
            v = (5919600-np.asarray(block.y)-origin[1])/.075
            take = (u >= -130) & (u < 960) & (v >= 0) & (v < 930)
            if np.any(take):
                groups.append(np.column_stack([u[take], v[take], np.asarray(block.z)[take],
                                               np.asarray(block.classification)[take]]))
    return np.vstack(groups).T


def photo(native):
    rgb = np.vstack([np.hstack([native.chip(key, i, j) for i in [2, 3, 4]]) for j in [4, 5]])

    def pixel(u, v):
        a, b = u+512-.5, v-.5
        j, i = np.floor(a).astype(int), np.floor(b).astype(int)
        r, t = (a-j)[..., None], (b-i)[..., None]
        return ((1-t)*((1-r)*rgb[i, j]+r*rgb[i, j+1])
                + t*((1-r)*rgb[i+1, j]+r*rgb[i+1, j+1]))

    return pixel


def check_surfaces(polygons, laser, pixel):
    x, z, _, kind = laser
    medians = []
    for index, patch in enumerate(polygons):
        assert patch.is_valid
        interior = patch.buffer(-1)
        low, top, high, bottom = np.round(interior.bounds).astype(int)
        u, v = np.mgrid[low:high, top:bottom] + .5
        sample = contains_xy(interior, u, v)
        for cover in polygons[index+1:]:
            sample &= ~contains_xy(cover, u, v)
        rgb = pixel(u[sample], v[sample])
        median = np.median(rgb, axis=0)
        medians.append(median)
        use = contains_xy(interior, x, z)
        fraction = np.mean(kind[use] == 2)
        print(index, round(patch.area*.075**2, 1), "m²", len(rgb), "pixels, median",
              np.rint(median).astype(int), int(use.sum()), "returns, ground", round(float(fraction), 3))
        assert fraction > (.70 if index == 2 else .85)
    lot, entrance, island, *edges, threshold, _, _ = medians
    assert np.max(abs(np.asarray(edges)-[[111, 116, 107], [125, 125, 108],
                                         [66, 75, 77], [108, 110, 104]])) < 3
    assert np.max(abs(lot-[127, 136, 131])) < 3
    assert entrance[1]-lot[1] > 20 and threshold[1]-lot[1] > 30 and island[1] > 220


def verify(native, laser):
    records = plan()
    assert np.allclose(records["origin"], [origin[0]-25200, origin[1]+7200, .075], rtol=0)
    polygons = [Polygon(np.asarray(row).reshape(-1, 2)) for row in records["patches"]]
    pixel = photo(native)
    check_surfaces(polygons, cloud(laser), pixel)
    t = np.linspace(.05, .95, 85)
    scores = []
    for a, b, c, d in records["lines"]:
        length = np.hypot(a-c, b-d)

        def read(shift):
            return pixel(a+(c-a)*t+(d-b)*shift/length,
                         b+(d-b)*t-(c-a)*shift/length).mean(axis=1)

        contrast = read(0) - np.maximum(read(-3), read(3))
        scores.append((np.mean(contrast), np.mean(contrast > 5)))
    average, fraction = np.asarray(scores).T
    print(len(scores), "paint runs, contrast", average.round(1), "support", fraction.round(2))
    assert len(scores) == 21 and min(average) > 11 and min(fraction) > .45
    assert np.sum(fraction >= .75) >= 20


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path, help="BA33_2905.laz")
    parser.add_argument("native", type=Path, help="Cache of 7.5 cm TIFF blocks")
    parser.add_argument("--download", type=int, default=0, help="Maximum optional public range bytes")
    args = parser.parse_args()
    cache = source.Native(args.native, download=args.download)
    verify(cache, args.laser)
    print(cache.used, "bytes fetched")
