"""Compare the registered sports light banks with the original 2024 laser points."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh

scan = import_module("hockey-pitches")
pages = {
    "BA31_2043": {999818136, 999818137, 999818138, 999818139},
    "BA32_4528": {82249070, 295585327},
    "BA32_3718": {328526669, 328526678},
}


def residual(site, cloud):
    x, z, y, k = cloud
    dx, dz = x - site["x"], z - site["z"]
    # Isolate high returns without using the fitted heights. Do not
    # restrict by class. Some real lamp banks are labelled vegetation.
    mask = (np.hypot(dx, dz) < 3.55) & (y - site["grade"] > 11)
    x, z, y = dx[mask], dz[mask], y[mask]
    angle = site["yaw"]
    c, s = np.cos(angle), np.sin(angle)
    u, v = x * c - z * s, z * c + x * s
    error = np.full_like(u, np.inf)
    tiers = []
    for h, n, gap, *offset in site["banks"]:
        reach = offset[0] if offset else 0.164
        # A small box enclosing the tilted lamp housing and its bar.
        width = (n - 1) * gap * 0.5 + 0.376
        along = np.maximum(0, abs(u) - width)
        across = np.maximum(0, abs(v - reach) - 0.386)
        above = np.maximum(0, abs(y - h + 0.211) - 0.211)
        d = np.hypot(above, np.hypot(along, across))
        error = np.minimum(error, d)
        tiers.append(int((d < 0.41).sum()))
    return len(error), int((error < 0.41).sum()), min(tiers), float(np.max(y) - site["top"])


def crown_control(cloud):
    x, z, y, k = cloud
    result = []
    for a, b in [(13333, 5838), (13351, 5866), (13298, 5901)]:
        cell = (np.floor(x) == a) & (np.floor(z) == b)
        assert ((y[cell] > 26) & (y[cell] < 27)).any()
        high = (np.hypot(x - a - 0.5, z - b - 0.5) < 2.5) & (y > 18) & (y < 25)
        result.append(int(high.sum()))
    assert result[:2] == [0, 0] and result[2] > 200
    print("Returns below the lamp banks, 18-25 m NZVD2016", result)


def shadows(rows, path):
    # Back-project the three-lens bars to visible pavement behind them.
    native = scan.source.Native(path, download=0)
    # Narrow swath along the shadow direction, starting at the optical
    # bar centre. Sample on the original native grid, not an overview.
    u, v = np.mgrid[0:3, 3:11] * 0.075
    estimates = []
    for site in rows:
        if site["way"] != 999818138 or np.cos(site["yaw"]) >= 0:
            continue
        x, z = site["x"], site["z"]
        reach = site["banks"][0][3]
        s, c = np.sin(site["yaw"]), np.cos(site["yaw"])
        points = np.stack([x + s * (reach - v) - c * u, z + c * (reach - v) + s * u], axis=-1)
        rgb = scan.checks.pixels(native, points)
        assert np.all(np.isfinite(rgb))
        shade = rgb.mean(axis=-1) < 144
        assert shade.any()
        estimates.append(float(np.median(v[shade])) + 0.0375)
    assert len(estimates) == 4
    print("TigerTurf 2 shadow strips behind the bars, m", np.round(estimates, 3))
    assert max(abs(t - 0.53) for t in estimates) < 0.2


def replay(laser, native):
    root = Path(__file__).resolve().parents[2]
    rows = json.loads(check_output(["node", "test/turf-lights.mjs", "--model"], cwd=root))
    if native is not None:
        shadows(rows, native)
    total = []
    for tile, ids in pages.items():
        sites = [r for r in rows if r["way"] in ids]
        buffers = [sh.Point(r["x"], r["z"]).buffer(4) for r in sites]
        if tile == "BA32_4528":
            buffers.extend(sh.Point(x, z).buffer(4) for x, z in [(13333, 5838), (13298, 5901)])
        cloud = scan.cloud(laser / (tile + ".laz"), buffers)
        if tile == "BA32_4528":
            crown_control(cloud)
        tests = np.array([residual(site, cloud) for site in sites])
        total.extend(tests)
        print(
            tile,
            len(sites),
            "sites",
            int(tests[:, 0].sum()),
            "returns",
            int(tests[:, 1].sum()),
            "within 41 cm",
            "minimum support",
            int(tests[:, 2].min()),
            "peak error",
            round(abs(tests[:, 3]).max(), 3),
        )
    a = np.array(total)
    assert len(a) == len(rows) == 39
    assert abs(a[:, 3]).max() < 0.04 and a[:, 2].min() >= 7
    assert (a[:, 1] / a[:, 0]).min() >= 0.80
    print(int(a[:, 1].sum()), "of", int(a[:, 0].sum()), "returns within 41 cm of the bank envelopes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path, help="Folder with the three public LAZ tiles")
    parser.add_argument("--native", type=Path, help="Optional local cache of LINZ orthophoto blocks")
    args = parser.parse_args()
    replay(args.laser, args.native)
