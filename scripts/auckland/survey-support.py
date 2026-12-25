"""Independent first-return check of registered house envelopes.

Usage: survey-support.py 11_11 BB32_0630.laz fit.json support.json
Use LAS metre coordinates, EPSG:2193. See survey-additions.md.
"""
from pathlib import Path
import json
import sys

import laspy
import numpy as np
import shapely as sh


def support(sheet, laser, fit):
    i, j = (int(v) for v in sheet.split("_"))
    origin = np.array([1756000 + 1200 * i, 5919600 - 1200 * j])
    sites = json.loads(Path(__file__).with_name("survey-additions.json").read_text())
    roofs = {}
    for site in sites:
        if site["sheet"] != sheet:
            continue
        row, = fit[str(site["id"])]
        assert row[0] == site["id"]
        shape = sh.Polygon(np.asarray(row[1]).reshape(-1, 2) * .1)
        inside, core = shape.buffer(-.65), shape.buffer(-2)
        assert not core.is_empty
        sh.prepare(inside)
        sh.prepare(core)
        roofs[row[0]] = (inside, core)
    assert roofs
    checked = {k: {"pulses": [], "ground": 0} for k in roofs}
    with laspy.open(laser, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for rows in cloud.chunk_iterator(150000):
            first = np.asarray(rows.return_number) == 1
            kind = np.asarray(rows.classification)
            keep = first & ((kind == 6) | (kind == 2))
            x = np.asarray(rows.x)[keep] - origin[0]
            z = origin[1] - np.asarray(rows.y)[keep]
            h = np.asarray(rows.z)[keep]
            kind = kind[keep]
            if not len(x):
                continue
            # The stripes in the tile are much smaller than the sheet.
            tile = sh.box(x.min(), z.min(), x.max(), z.max())
            for fid, (inside, core) in roofs.items():
                if not sh.intersects(inside, tile):
                    continue
                a, b, c, d = inside.bounds
                mask = (x >= a) & (x <= c) & (z >= b) & (z <= d)
                u, v = x[mask], z[mask]
                roof = sh.contains_xy(inside, u, v) & (kind[mask] == 6)
                ground = sh.contains_xy(core, u, v) & (kind[mask] == 2)
                points = np.column_stack([u[roof], v[roof], h[mask][roof]])
                checked[fid]["pulses"].extend(points.round(3).tolist())
                checked[fid]["ground"] += int(ground.sum())
    return checked


if __name__ == "__main__":
    _, key, path, fitted, destination, *adjacent = sys.argv
    fit = json.loads(Path(fitted).read_text())
    paths = [path, *adjacent]
    assert len({Path(p).resolve() for p in paths}) == len(paths)
    checks = support(key, path, fit)
    for extra in adjacent:
        for fid, samples in support(key, extra, fit).items():
            checks[fid]["pulses"].extend(samples["pulses"])
            checks[fid]["ground"] += samples["ground"]
    print("Roofs", len(checks), "building returns", sum(len(r["pulses"]) for r in checks.values()),
          "minimum", min(len(r["pulses"]) for r in checks.values()),
          "ground inside core", [(k, q["ground"]) for k, q in checks.items() if q["ground"]])
    Path(destination).write_text(json.dumps({key: checks}, separators=(",", ":")))
