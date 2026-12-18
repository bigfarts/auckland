"""Verify held-out high crowns with classified LAS columns, away from tile seams.

python3 scripts/auckland/vegetation-summit-validation.py /path/to/windows/*.laz

These are independent samples at native resolution from the same Auckland
survey flight, not observations of species or unambiguous trunk positions.
The extractor uses no LAS classes. Check only class 5, high vegetation.
"""
from pathlib import Path
import argparse
import base64
import json
import re
import runpy
import struct

import numpy as np
from sample import SPAN, tag

measure = runpy.run_path(str(Path(__file__).with_name("vegetation-stems.py")))["above_ground"]


def centres(data, x, z, w, d):
    for i in range(x//SPAN, (x+w-1)//SPAN+1):
        for j in range(z//SPAN, (z+d-1)//SPAN+1):
            if tag((i,j)) not in data:
                continue
            page = base64.b64decode(data[tag((i,j))])
            for bits, spread, _ in struct.iter_unpack("<IBh", page):
                u = i*SPAN + (bits & 2047) + .5 - x
                v = j*SPAN + (bits >> 11 & 2047) + .5 - z
                if 14 < u < w-14 and 14 < v < d-14:
                    yield u, v, 5+.25*(bits >> 22 & 63), 1.2+.2*(spread & 15), 1.2+.2*(spread >> 4)


def compare(data, tile):
    x, z, w, d, p, q, height, ground = measure(tile)
    occupied = np.zeros((4*d, 4*w), "f4")
    np.maximum.at(occupied, ((4*q[~ground]).astype("i4"), (4*p[~ground]).astype("i4")), height[~ground])

    def probe(u, v, h, rx, rz, shift):
        a, b = round((u+shift)*4), round(v*4)
        ys = occupied[b-18:b+18, a-18:a+18]
        dv, du = np.mgrid[-17.5:18, -17.5:18] / 4
        dist = np.hypot(du/rx, dv/rz)
        keep = (dist <= 1) & (ys >= max(3.45, .60*h))
        cap = ys[(dist <= 1) & (np.hypot(du,dv) < 2.1)]
        sectors = np.floor(np.arctan2(dv[keep],du[keep])*4/np.pi).astype("i4")
        return [int(keep.sum()), len(set(sectors)), int((cap >= .82*h).sum()), round(float(cap.max()), 2)]

    for ordinal, crown in enumerate(centres(data, x, z, w, d)):
        # Alternate east and west to avoid casting a preferred shadow.
        yield dict(tile=tile.stem, crown=crown, actual=probe(*crown, 0),
                   offset=probe(*crown, 8.5 if ordinal%2 else -8.5))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tiles", type=Path, nargs="+")
    parser.add_argument("--data", type=Path, default=Path(__file__).resolve().parents[2] /
                        "src/auckland/vegetation-summit-data.js")
    parser.add_argument("--report", type=Path)
    opt = parser.parse_args()
    data = dict(re.findall(r'"([-0-9_]+)":"([^"]+)"', opt.data.read_text()))
    result = []
    for tile in opt.tiles:
        entries = list(compare(data, tile))
        print(tile.stem, len(entries), "crowns", flush=True)
        result.extend(entries)
    if not result:
        raise SystemExit("No covered garden crowns")
    if opt.report:
        opt.report.write_text(json.dumps(result))
    for mode in ("actual", "offset"):
        survey = np.array([r[mode] for r in result])
        occupied = survey[:,0] >= 24
        wide = survey[:,1] >= 5
        crest = survey[:,2] >= 8
        print(mode, len(survey), "volume", occupied.sum(), "breadth", wide.sum(),
              "crest", crest.sum(), "all", (occupied & wide & crest).sum())


if __name__ == "__main__":
    main()
