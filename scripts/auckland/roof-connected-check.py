"""Require corroborating aerial edges and roof support on the mapped outline."""

from argparse import ArgumentParser
from collections import Counter
import gzip
from importlib import import_module
import json
from pathlib import Path

import numpy as np
import rasterio
import shapely as sh

from replacement_sites import photo
from roof_wing_edges import confirm, edges

catalogue = import_module("roof-wing").catalogue


def accept(q, image, dsm, dem, stats):
    ring = np.reshape(q[9], (-1, 2)) * 0.1
    p = sh.Polygon(ring)
    if not p.is_valid or p.area < 78:
        return
    # The single outlying tree test in the projection survey applies to
    # the entire dwelling here. Also require two distinct wall normals.
    closed = np.vstack([ring, ring[0]])
    optics = confirm(image, closed, stats)
    if not optics:
        return
    if optics[1] > optics[0] * 0.095:
        stats["foliage"] += 1
        return
    run = np.diff(closed, axis=0)
    length = np.linalg.norm(run, axis=1)
    if (length < 0.29).any():
        return
    aligned = np.array([n >= 4 and hit >= 0.45 * n for hit, n in edges(closed, image)])
    normals = run[aligned] / length[aligned, None]
    if len(normals) < 2 or abs(normals @ normals.T).min() > 0.51:
        stats["parallel"] += 1
        return
    x, z = np.floor(ring.min(0)).astype(int)
    u, w = np.ceil(ring.max(0)).astype(int)
    j, i = np.mgrid[z:w, x:u]
    core = sh.contains_xy(p.buffer(-0.58), i + 0.5, j + 0.5)
    eligible = (i + j * 3) % 5 != 4
    # In a thinner band around the outline, reject low or empty cells
    # and abrupt penetration of the roof by a tree or adjacent structure.
    rim = (
        eligible
        & sh.contains_xy(p.buffer(-0.34), i + 0.5, j + 0.5)
        & ~sh.contains_xy(p.buffer(-1.31), i + 0.5, j + 0.5)
    )
    h = dsm[j[rim], i[rim]]
    g = dem[j[rim], i[rim]]
    empty = (h - g < 1.94).sum()
    if (
        len(h) < 13
        or empty > 0.061 * len(h)
        or (h > q[2] * 0.1 + q[10][1] * 0.1 + 0.72).sum() > 0.056 * len(h)
    ):
        stats["rim"] += 1
        return
    # Compare elevations directly inside and outside the long walls.
    # Stations on a deeply recessed corner or connecting wing are ignored.
    delta = np.roll(ring, -1, axis=0) - ring
    normal = delta[:, ::-1] * np.array([-1.0, 1.0]) / length[:, None]
    n = np.maximum(1, np.floor((length - 0.38) / 1.03).astype(int))
    k = np.repeat(np.arange(len(ring)), n)
    f = (np.arange(len(k)) - (np.cumsum(n) - n)[k] + 0.5) / n[k]
    a = ring[k] + delta[k] * f[:, None]
    inside = a - normal[k] * 1.09
    outside = a + normal[k] * 1.31
    ix, iz = np.floor(inside).astype(int).T
    ox, oz = np.floor(outside).astype(int).T
    paired = np.minimum.reduce([ix, iz, ox, oz]) >= 0
    paired &= np.maximum.reduce([ix, iz, ox, oz]) < 1200
    paired &= (ix + 3 * iz) % 5 != 4
    paired &= (ox + 3 * oz) % 5 != 4
    paired &= sh.contains_xy(p, ix + 0.5, iz + 0.5) & ~sh.contains_xy(p, ox + 0.5, oz + 0.5)
    ok = dsm[iz[paired], ix[paired]] - dsm[oz[paired], ox[paired]] > 0.95
    if len(ok) < 9 or ok.sum() < max(6, 0.41 * len(ok)):
        stats["height"] += 1
        return
    stats["supported"] += 1

    # Separate the group used for actual rendered checks from the final
    # reporting group. The latter's heights never reach the packer.
    def select(group):
        use = core & ((i + j * 3) % 5 == group)
        return np.column_stack([i[use], j[use], dsm[j[use], i[use]]]).round(5).tolist()

    guard, held = select(3), select(4)
    if min(len(guard), len(held)) < 10:
        return
    return [*optics, len(h), int(empty), len(ok), int(ok.sum())], guard, held


def run(fits, dsm, dem, out, controls, report):
    cache = catalogue(dsm)
    counters = Counter()
    with out.open("w") as dest, gzip.open(controls, "wt", compresslevel=2) as guard, gzip.open(
        report, "wt", compresslevel=2
    ) as blind:
        for k, (page, rows) in enumerate(map(json.loads, fits.open())):
            counters["rows"] += len(rows)
            img = photo(page)
            if img is None:
                counters["unavailable"] += len(rows)
                continue
            src, win = cache[page]
            with rasterio.open(src) as f:
                a = f.read(1, window=win)
            with rasterio.open(dem / src.name) as f:
                b = f.read(1, window=win)
            keep = []
            for q in rows:
                supported = accept(q, img, a, b, counters)
                if supported:
                    check, g, h = supported
                    q[-1] = check
                    keep.append(q)
                    print(json.dumps([q[0], g], separators=(",", ":")), file=guard)
                    print(json.dumps([q[0], h], separators=(",", ":")), file=blind)
            if keep:
                print(json.dumps([page, keep], separators=(",", ":")), file=dest)
            if not (k + 1) % 200:
                print(k, counters, flush=True)
    print(counters)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ("fits", "dsm", "dem", "out", "controls", "report"):
        p.add_argument(name, type=Path)
    run(**vars(p.parse_args()))
