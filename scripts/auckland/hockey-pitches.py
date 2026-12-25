"""Verify two signed omissions at the National Hockey Centre."""

import argparse
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np
import shapely as sh

checks = import_module("open-pitches")
source = checks.source


def cloud(path, sites):
    parts = []
    options = laspy.DecompressionSelection.base().decompress_classification().decompress_z()
    x0, z0, x1, z1 = sh.union_all(sites).bounds
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=options) as las:
        h = las.header
        for p in las.chunk_iterator(300000):
            x = p.X * h.scales[0] + (h.offsets[0] - 1756000)
            z = 5919600 - h.offsets[1] - p.Y * h.scales[1]
            use = (x >= x0) & (x <= x1) & (z >= z0) & (z <= z1) & (p.classification != 18)
            if use.any():
                parts.append(
                    np.column_stack(
                        [x[use], z[use], p.Z[use] * h.scales[2] + h.offsets[2], p.classification[use]]
                    )
                )
    return np.concatenate(parts).T


def evidence(args):
    review = json.loads(Path(__file__).with_suffix(".json").read_text())
    low = {r[1][0]: r for r in json.loads(args.empty.read_text())}
    native = source.Native(args.native, download=args.download)
    key = review[0]["key"]
    plans = source.rows(Path("Auckland-data/sheets"), key)
    ids = [row["id"] for row in review] + [review[0]["witness"][0]]
    sites = [source.shape(key, plans[fid]) for fid in ids]
    tile = source.tile(*sites[0].centroid.coords[0], 10)[0]
    dem, dsm = checks.pair(args.survey, tile + ".tiff")
    x, z, y, k = cloud(args.laser / "BA31_2043.laz", sites)
    for row, site in zip(review, sites):
        fid = row["id"]
        page, r, laser, match = low[fid]
        assert page == key and r[1] == laser[1] == match[1] == row["stamp"]
        assert row["survey"] == [*match[3:5], match[-1], *laser[3:5], *laser[7:9]]
        use = sh.contains_xy(site.buffer(-0.24), x, z)
        crest = y[use] - np.median(y[use & (k == 2)])
        above = crest > 1.1
        assert [use.sum(), (k[use] == 2).sum(), above.sum()] == row["laser"]
        assert not np.any(k[use] == 6) and crest.max() < 1.85
        if above.any():
            # All of the higher returns follow one narrow line.
            points = np.c_[x[use][above], z[use][above]]
            local = points - points.mean(axis=0)
            along, across = (local @ np.linalg.svd(local, full_matrices=False)[2].T).T
            assert np.ptp(across) < 0.25 and np.ptp(along) > 4
        x0, z0, x1, z1 = site.bounds
        v, u = np.mgrid[z0:z1:0.12, x0:x1:0.12]
        inside = sh.contains_xy(site.buffer(-0.24), u, v)
        rgb = checks.pixels(native, np.c_[u[inside], v[inside]])
        red, green, blue = rgb.T
        if row["surface"][0] == 4:
            cover = (blue - red > 50) & (blue - green > 35)
            assert cover.mean() > .85
        else:
            cover = (green - red > 5) & (green - blue > 5)
            assert cover.mean() > .48
        print(
            fid, "orthophoto", cover.sum(), len(cover), "laser", use.sum(), round(float(crest.max()), 2)
        )
    elevated = checks.grid(dem, dsm, sites[-1], 0.65) > 1.8
    assert elevated.sum() >= 50 and elevated.mean() > 0.95
    print("control", ids[-1], elevated.sum(), len(elevated), native.used, "download bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("empty", type=Path, help="Pre-change outline report empty.json")
    parser.add_argument("survey", type=Path)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    evidence(parser.parse_args())
