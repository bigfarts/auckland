"""Recover unregistered pitches from two Auckland surface surveys."""

from pathlib import Path
from argparse import ArgumentParser
from importlib import import_module
from itertools import combinations
from collections import Counter
import gzip
import json

import numpy as np
import shapely as sh
from replacement_sites import photo

from garage_surfaces import surface, robust

fit = import_module("roof-storey-asymmetric").displaced_eaves
prior = import_module("roof-primary-control").elevation


def sample(key, r, sheets, stats):
    ring = np.array(r[1]).reshape(-1, 2) * 0.1
    l, u = np.floor(ring.min(axis=0)).astype(int)
    a, b = np.ceil(ring.max(axis=0)).astype(int)
    if min(l, u) < 0 or max(a, b) > 1200 or a - l > 52 or b - u > 52:
        return
    shape = sh.Polygon(ring)
    if not shape.is_valid or not 25 <= shape.area <= 592:
        return
    dsm, dem, historical = sheets
    j, i = np.mgrid[u:b, l:a]
    inside = sh.contains_xy(shape.buffer(-0.43), i + 0.5, j + 0.5)
    if inside.sum() < 23:
        return
    z, x = j[inside], i[inside]
    d, h = dsm[z, x] - r[2] * 0.1, historical[z, x] - r[2] * 0.1
    g = dem[z, x] - r[2] * 0.1
    lower, upper = r[6] * 1.81, r[6] * 4.23 + 2.9
    good = np.isfinite(d) & np.isfinite(h) & np.isfinite(g)
    ok = good & (d > lower) & (h > lower) & (d < upper) & (h < upper) & ((d - g) > 1.83)
    if ok.mean() < 0.95:
        return
    stats["covered"] += 1
    matched = ok & (abs(d - h) < 0.235)
    if matched.mean() < 0.73 or np.median(abs(d - h)) > 0.153:
        return
    stats["consistent"] += 1
    grid = photo(key)
    if grid is None:
        return
    R, G, B = (
        grid[1 + np.floor((z + 0.5) / 0.6).astype(int), 1 + np.floor((x + 0.5) / 0.6).astype(int)]
        .astype(float)
        .T
    )
    clear = ((R + G + B) > 34) & ~((G > R * 1.056) & (G > 42) & (G > R + 5) & (G > B + 6))
    keep = matched & clear
    if clear.mean() < 0.91 or keep.mean() < 0.67:
        return
    trim = ((x + 3 * z) % 5 < 3) & keep
    if trim.sum() < 12 or np.ptp(d[trim]) < 0.22:
        return
    stats["sample"] += 1
    return (
        np.column_stack(
            [
                x[good] + 1200 * z[good],
                np.rint(d[good] * 1000),
                np.rint(h[good] * 1000),
                np.rint(g[good] * 1000),
                keep[good],
            ]
        )
        .astype(int)
        .ravel()
        .tolist()
    )


def axes(path):
    delta = np.roll(path, -1, axis=0) - path
    weights = np.linalg.norm(delta, axis=1)
    angle = np.arctan2(delta[:, 1], delta[:, 0])
    vector = weights @ np.exp(4j * angle)
    if abs(vector) < weights.sum() * 0.78:
        return
    c, s = np.cos(np.angle(vector) / 4), np.sin(np.angle(vector) / 4)
    return np.array([[c, s], [-s, c]])


def encode(outline, A, f):
    local = outline @ A.T
    # The upper envelope of the facets is a minimum. Its high point
    # can lie at a corner, an edge intersection or a three-way hip.
    z = local
    uv = [local]
    alt = local @ f[:, :2].T + f[:, 2]
    for a, b in combinations(range(len(f)), 2):
        h = alt[:, a] - alt[:, b]
        g = np.roll(h, 1)
        live = h * g < 0
        if live.any():
            t = (h[live] / (h - g)[live])[:, None]
            uv.append(z[live] + t * (np.roll(z, 1, axis=0)[live] - z[live]))
    if len(f) > 2:
        poly = sh.Polygon(z)
        for a, b, c in combinations(range(len(f)), 3):
            mat = f[[b, c]] - f[a]
            if abs(np.linalg.det(mat[:, :2])) < 1e-7:
                continue
            x = np.linalg.solve(mat[:, :2], -mat[:, 2])
            if sh.contains_xy(poly, *x):
                uv.append(x[None, :])
    high = surface(np.vstack(uv), f).max()
    low = alt.min()
    wall = int(low * 10 + 0.1)
    roof = round(high * 10)
    wall = min(wall, roof - 2)
    slopes = f[:, :2] @ A
    bias = f[:, 2] - wall * 0.1 + slopes @ outline.min(axis=0)
    q = np.rint(1e4 * np.column_stack([slopes, bias])).astype(int).ravel().tolist()
    return wall, roof, [-32768, round(1000 * (high - wall * 0.1)), len(f), *q, (1 << len(f)) - 1]


def offer(key, row, cells):
    code, d, h, g, match = np.reshape(cells, (-1, 5)).T
    d, h, g = d * 0.001, h * 0.001, g * 0.001
    x, z = code % 1200, code // 1200
    fold = (x + 3 * z) % 5
    good = match.astype(bool)
    fit_ok = (fold < 3) & good
    check = fold == 3
    extra = fold == 4
    if min(check.sum(), extra.sum()) < 5 or (good & check).sum() < 4:
        return "small"
    xy = np.column_stack([x, z]) + 0.5
    path = np.reshape(row[1], (-1, 2)) * 0.1
    f = axes(path)
    if f is None:
        return "axes"
    old = prior(row, xy, row[8], row[3])
    if abs(old[fit_ok] - d[fit_ok]).mean() < 0.11:
        return "similar"
    mid = path.mean(axis=0)
    q = (path - mid) @ f.T
    uv = (xy - mid) @ f.T
    pts = uv[fit_ok]
    limits = np.ptp(q, axis=0)
    if min(np.ptp(pts, axis=0) / limits) < 0.51:
        return "extent"
    # The historical elevation is weighted lower than the current
    # surface. Both dates must still pass the independent checks.
    y = 0.72 * d[fit_ok] + 0.28 * h[fit_ok]
    level = row[6]
    low = level * 2.19
    high = level * 4.1 + 2.42
    box = np.column_stack([q.min(axis=0), q.max(axis=0)]).ravel()
    models = []
    a = robust(np.column_stack([pts, np.ones(len(pts))]), y, 0.061)
    if a is not None:
        m = np.linalg.norm(a[:2])
        if 0.015 < m < 0.361 and (m < 0.121 or min(abs(a[:2])) < 0.042):
            models.append(a[None, :])
    proposal = fit(pts, y, box, False, (low, high))
    if proposal:
        models.append(np.roll(proposal[1], -1, axis=1))
    if not models:
        return "pitch"

    def score(m):
        return np.minimum(0.5, abs(surface(pts, m) - y)).mean() + 0.012 * (len(m) - 1)

    p = min(models, key=score)
    s = surface(uv, p)
    a, b = abs(s - d), abs(s - h)
    core = fit_ok & (a < 0.175) & (b < 0.204)
    if core.sum() < 10 or core.sum() < 0.75 * fit_ok.sum():
        return "fit"
    for residual in (a, b):
        if np.median(residual[fit_ok]) > 0.099 or np.quantile(residual[fit_ok], 0.84) > 0.191:
            return "residual"
    if min(np.ptp(uv[core], axis=0) / limits) < 0.49:
        return "coverage"
    if len(p) > 1:
        face = (uv[core] @ p[:, :2].T + p[:, 2]).argmin(axis=1)
        for j in range(len(p)):
            use = face == j
            if use.sum() < 4 or np.ptp(uv[core][use] @ p[j, :2]) < 0.147:
                return "side"
    if np.min(s - g) < 2.03:
        return "ground"
    if surface(q, p).min() < max(2.27, level * 2.15):
        return "wall"
    wall, peak, planes = encode(path - mid, f, p)
    if peak > min(high * 10, 124) or wall < level * 22 or planes[1] < 160 or planes[1] > 6840:
        return "height"
    if abs(peak - row[4]) > 14 or abs(wall - row[3]) > 14:
        return "move"
    # Check separate grid cells against both generations, and include
    # potentially occluded samples. Leave group 4 for the emitted mesh.
    for obs, res in ((d, a), (h, b)):
        if res[check].mean() > 0.189 or np.median(res[check]) > 0.126:
            return "check"
        if np.quantile(res[check], 0.85) > 0.31:
            return "tail"
        for use in (check, fold < 3):
            if res[use].mean() + 0.042 > abs(old[use] - obs[use]).mean():
                return "change"

    def rays(mask):
        return [
            [i + 0.5, j + 0.5, round(v + 0.1 * row[2], 3)]
            for i, j, v in zip(x[mask].tolist(), z[mask].tolist(), d[mask].tolist())
        ]

    category = ["", "fall", "gable", "halfHip", "hip"][len(p)]
    return (
        [key, row[0], row[10], category, [wall, peak, row[5], level, 1, planes]],
        rays(check),
        rays(extra),
    )


def task(line):
    return offer(*json.loads(line))


def run(source, work, jobs):
    from multiprocessing import Pool

    stats = Counter()
    with gzip.open(source, "rt") as reader, (work / "candidates.jsonl").open("w") as out, gzip.open(
        work / "check.gz", "wt"
    ) as check, gzip.open(work / "extra.gz", "wt") as extra, Pool(jobs) as pool:
        for result in pool.imap(task, reader, chunksize=48):
            stats["plans"] += 1
            if isinstance(result, str):
                stats[result] += 1
            else:
                r, c, e = result
                stats[r[3]] += 1
                stats["possible"] += 1
                print(json.dumps(r, separators=(",", ":")), file=out)
                print(json.dumps([r[1], c], separators=(",", ":")), file=check)
                print(json.dumps([r[1], e], separators=(",", ":")), file=extra)
            if stats["plans"] % 5000 == 0:
                print(stats)
    print(stats)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("work", type=Path)
    p.add_argument("--jobs", type=int, default=1)
    p.add_argument("--plans", type=Path, help="Rebuild the sample cache from a gzipped row export")
    p.add_argument("--survey", type=Path)
    p.add_argument("--old", type=Path)
    opts = p.parse_args()
    opts.work.mkdir(parents=True, exist_ok=True)
    if opts.plans:
        if not (opts.survey and opts.old):
            p.error("--plans requires --survey and --old")
        import_module("roof-dual-grid").collect(
            opts.plans, opts.survey, opts.old, opts.source, reader=sample
        )
    run(opts.source, opts.work, opts.jobs)
