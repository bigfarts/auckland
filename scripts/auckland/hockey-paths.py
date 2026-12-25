"""Check the secondary perimeter and pale paths at National Hockey Centre."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh
from scipy.spatial import cKDTree

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")


def check(args):
    data = json.loads(check_output(["node", "test/hockey-paths.mjs", "--survey"]))
    native = photo.source.Native(args.native, download=args.download)
    sites = [sh.Point(a["axis"][:2]).buffer(73) for a in data["aprons"]]
    x, z, y, k = scan.cloud(args.laser / "BA31_2043.laz", sites)
    ground = (y > 24) & (y < 42) & (k == 2)
    body = (y > 26) & (y < 44) & (k != 2)
    tree = cKDTree(np.column_stack([x[ground], z[ground]]))
    _, idx = tree.query(np.column_stack([x[body], z[body]]), k=5)
    h = y[body] - np.median(y[ground][idx], axis=1)
    x, z = x[body], z[body]
    elevated = (h > 0.44) & (h < 2.83)
    intervals = {}
    for row in data["rows"]:
        tx, tz = row["tx"], row["tz"]
        u, v = x - row["ax"], z - row["az"]
        t = u * tx + v * tz
        d = abs(u * tz - v * tx)
        length = row["length"]
        keep = elevated & (t > 0) & (t < length) & (d < 1.17)
        hit = int(keep.sum())
        bucket = intervals.setdefault(row["h"], [0, 0, 0, 0])
        bucket[0] += length
        bucket[1] += hit
        bucket[2] += len(np.unique((t[keep] // 4).astype(int)))
        bucket[3] += int(np.ceil(length / 4))
    print("length, elevated returns, occupied and total 4 m intervals", intervals)

    assert intervals[1.8][2] >= 130 and intervals[1.12][2] >= 33
    # Compare to an inset band on the actual turf. Shadows, roofs and
    # grass at the edges are intentionally retained in both samples.
    for a in data["aprons"]:
        X, Z, c, s = a["axis"]
        outer = sh.Polygon(np.array(a["loop"]).reshape(-1, 2))
        j, i, l, w = a["hole"]
        inside = sh.box(j, i, j + l, i + w)
        assert outer.contains(inside)
        border = outer.difference(inside)
        A, B, C, D = outer.bounds
        u, v = np.mgrid[A:C:0.41, B:D:0.41]
        pos = sh.contains_xy(border.buffer(-0.34), u, v)

        def sample(sel):
            U, V = u[sel], v[sel]
            return photo.pixels(native, np.column_stack([X + c * U - s * V, Z + s * U + c * V]))

        rgb = sample(pos)
        control = sample(sh.contains_xy(inside.buffer(-1.5).difference(inside.buffer(-3.5)), u, v))
        clear = lambda q: float(np.mean((np.ptp(q, axis=1) < 23) & (q.mean(axis=1) > 143)))
        assert clear(rgb) > 0.59 and clear(control) < 0.24
        print("pale neutral fraction", round(clear(rgb), 3), round(clear(control), 3))
        print(
            "apron",
            round(X, 2),
            round(border.area),
            len(rgb),
            np.median(rgb, axis=0),
            round(float(np.mean(np.ptp(rgb, axis=1) < 23)), 3),
        )
    print(native.used, "download bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
