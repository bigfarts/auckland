"""Optional check of the signed kerb fits against local Auckland 2024 point clouds."""

import json
import sys
import warnings
from collections import defaultdict
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from scipy.optimize import least_squares
from scipy.spatial import cKDTree

from common import E, N
from turning_heads import build, here, raw_page, unit_path


def traces(ground, orig, direction, stations, half=0.72):
    centre = np.mean(stations)
    tree = cKDTree(ground[:, :2])
    rows = []
    for O, T in zip(orig, direction):
        n = np.array([-T[1], T[0]])
        P = ground[
            tree.query_ball_point(O + T * centre, np.ptp(stations) / 2 + half + 1.9)
        ]
        if not len(P):
            rows.append([0, 0])
            continue
        span = (P[:, :2] - O) @ n
        take = abs(span) < half
        pts = P[take]
        u = (pts[:, :2] - O) @ T
        delta = u[None, :] - stations[:, None]
        y = pts[:, 2]
        i = pts[:, 3]
        h = []
        light = []
        for pos in [-1.24, -0.38, -0.095, 0.34, 0.77]:
            selection = abs(delta - pos) < (0.25 if pos == -1.24 else 0.18)
            val = lambda v: np.nanmedian(
                np.where(selection, v[None, :], np.nan), axis=1
            )
            h.append(val(y))
            light.append(val(i))
        ref = 0.5 * (light[0] + light[1])
        brightness = 0.5 * (light[3] + light[4]) / ref
        hdelta = h[3] - h[2] - 0.43 * (h[1] - h[0]) / 0.86
        rise = h[4] - h[1] - 1.15 * (h[1] - h[0]) / 0.86
        base = np.nanmedian(i[(u > 1) & (u < stations[0] - 0.15)])
        # Prefer a low dark gutter before the kerb rather than the bright verge behind it.
        if not np.isfinite(base):
            base = np.percentile(i, 25)
        score = (
            0.66 * np.clip((brightness - 1.12) * 2.2, -0.56, 1)
            + 0.60 * np.clip(hdelta * 9, -1, 1)
            + 0.28 * np.clip(rise * 5, -1, 1)
        )
        score -= np.clip((ref / base - 1.14) * 3, 0, 1)
        score -= np.clip(abs(h[1] - h[0]) - 0.11, 0, 1) * 3
        if np.isfinite(score).any():
            best = np.nanargmax(score)
            tr = [stations[best], score[best]]
        else:
            tr = [0, 0]
        rows.append(tr)
    return np.array(rows)


def circle(ground, origin, tangent, width, inside=False):
    if inside:
        angle = np.arange(48) * 2 * np.pi / 48
    else:
        angle = np.arctan2(tangent[1], tangent[0]) + np.linspace(-1.965, 1.965, 59)
    rays = np.stack([np.cos(angle), np.sin(angle)], axis=1)
    # Survey into the island from the road. At a cul-de-sac work out
    # from the tagged node, omitting the fan facing the entry.
    if inside:
        bins = traces(
            ground, origin + rays * 6.4, -rays, np.arange(2.45, 4.31, 0.04), 0.53
        )
        xy = rays * (6.4 - bins[:, 0, None])
    else:
        positions = np.broadcast_to(origin, rays.shape)
        bins = traces(
            ground,
            positions,
            rays,
            np.arange(max(width * 0.5 + 0.3, 4.4), 12.61, 0.1),
            0.69,
        )
        xy = rays * bins[:, 0, None]
    supported = bins[:, 1] > (0.71 if inside else 0.73)
    test = np.arange(len(angle)) % 3 == 1
    fit = supported & ~test
    assert fit.sum() > 8

    def residual(p):
        return np.linalg.norm(xy - p[:2], axis=1) - p[2]

    estimate = [0, 0, 3 if inside else np.median(bins[fit, 0])]
    result = least_squares(
        lambda p: residual(p)[fit],
        estimate,
        loss="soft_l1",
        f_scale=0.09 if inside else 0.22,
    )
    x, z, r = result.x if inside else np.round(result.x, 2)
    error = abs(residual([x, z, r]))
    checks = []
    for take in (fit, test & supported):
        checks.append(
            [int(np.sum(error[take] < 0.38)), round(float(np.median(error[take])), 2)]
        )
    return np.round([*(origin + [x, z]), r], 2), checks, xy[test & supported] + origin


def ground(path, windows):
    """Retain only class-2 NZTM returns within each small analysis window."""
    out = defaultdict(list)
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as f:
        for q in f.chunk_iterator(150000):
            take = np.asarray(q.classification) == 2
            x = np.asarray(q.x)[take] - E
            z = N - np.asarray(q.y)[take]
            y = np.asarray(q.z)[take]
            values = np.asarray(q.intensity)[take]
            for name, origin, size in windows:
                a, b = origin
                keep = (abs(x - a) < size) & (abs(z - b) < size)
                if keep.any():
                    out[name].append(
                        np.column_stack([x[keep], z[keep], y[keep], values[keep]])
                    )
    return {k: np.concatenate(v) for k, v in out.items()}


def replay(folders):
    plans = json.loads((here / "turning-heads.json").read_text())
    for key, plan in plans.items():
        s = raw_page(key)
        offset = np.array(key.split("_"), int) * 1200
        scans = defaultdict(list)
        jobs = []
        for row in plan["heads"]:
            road = next(q for q in s["r"] if q[0] == row["way"])
            path = np.round(unit_path(road[7], 0.05) + offset, 2)
            point = np.array(row["marker"]) * 0.1 + offset
            if np.linalg.norm(path[-1] - point) < 0.1:
                path = path[::-1]
            origin = path[0]
            scans[row["tile"]].append((road[0], origin, 16.5))
            jobs.append((road[0], row, origin, path[0] - path[1], road[2] * 0.01))
        if "junction" in plan:
            j = plan["junction"]
            row = j["island"]
            origin = np.array(row["origin"])
            for tile in j["tiles"]:
                scans[tile].append(("island", origin, 6))
            jobs.append(("island", row, origin, None, None))
        clouds = defaultdict(list)
        for tile, windows in scans.items():
            sheet, number = tile.split("_")
            names = [tile + ".laz", f"CL2_{sheet}_2024_1000_{number}.laz"]
            path = next(
                (root / f for root in folders for f in names if (root / f).exists()),
                None,
            )
            if path is None:
                raise FileNotFoundError(names[-1])
            for name, pts in ground(path, windows).items():
                clouds[name].append(pts)
        changes = build(key, plan)[1]
        for name, row, origin, tangent, width in jobs:
            g = np.concatenate(clouds[name])
            if name == "island":
                g = g[np.linalg.norm(g[:, :2] - origin, axis=1) < 6]
            result, checks, sample = circle(g, origin, tangent, width, name == "island")
            assert np.allclose(
                result, row.get("circle", row.get("pavers")), rtol=0, atol=0.006
            ), (result, name)
            assert checks == row["support"], (name, checks)
            a, b, *_ = row["ring"]
            old = s["c"][a][b]
            current = list(old)
            for i, j, _, _, edits in changes:
                if (a, b) != (i, j):
                    continue
                for start, count, vertices in edits:
                    current[2 * start : 2 * (start + count)] = vertices

            def error(p):
                line = sh.LineString(unit_path(p, 0.02) + offset)
                return round(float(np.median(sh.distance(sh.points(sample), line))), 2)

            print(
                name,
                len(sample),
                "held rays, median kerb error (m)",
                error(old),
                "to",
                error(current),
            )


if __name__ == "__main__":
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", "All-NaN slice encountered", RuntimeWarning)
        warnings.filterwarnings("ignore", "Mean of empty slice", RuntimeWarning)
        replay([Path(p) for p in sys.argv[1:]])
