"""Optional consistency check against the native Auckland 7.5 cm imagery.

Compare source RGB before the renderer's lighting transformation. These
are different samples of the same capture and contain shadows and glare.
"""

from argparse import ArgumentParser
from functools import lru_cache
from importlib import import_module
import json
import math
from pathlib import Path
import sys
import numpy as np
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
native = import_module("architecture-native")
survey = import_module("architecture-appearance")


def extent(key, col, row):
    x, z = survey.corner(key, col, row)
    left, top = survey.corner(key)
    return x, z, min(x + 38.4, left + 480), min(z + 38.4, top + 720)


def compare(report, images):
    # Read only photographic blocks in the manifests. Clip the partial
    # blocks at each tile's south and east edges to avoid double-counting.
    cell = 0.075
    blocks = sorted(set(native.blocks()) | set(map(tuple, survey.NATIVE_BLOCKS)))
    rect = [extent(*block) for block in blocks]
    tree = sh.STRtree(sh.box(*np.asarray(rect).T))
    chip = lru_cache(maxsize=32)(native.Cached(images).chip)
    directory = Path("Auckland-data/sheets")
    errors, keys = [], set()
    for q in report:
        key, fid = q["key"], q["id"]
        x, z, _ = q["centre"]
        # The generator admits only plans with diagonal <= 67 m.
        if not len(tree.query(sh.box(x - 34, z - 34, x + 34, z + 34))):
            continue
        r = survey.rows(directory, key)[fid]
        assert q["previous"] == r[5]
        core = survey.shape(key, r).buffer(-2.8)
        if core.is_empty:
            continue
        left, top, right, bottom = core.bounds
        samples = []
        for i in tree.query(core):
            x, z, u, v = rect[i]
            a = max(0, math.floor((left - x) / cell))
            b = min(round((u - x) / cell), math.ceil((right - x) / cell))
            c = max(0, math.floor((top - z) / cell))
            d = min(round((v - z) / cell), math.ceil((bottom - z) / cell))
            if a >= b or c >= d:
                continue
            xs = x + (np.arange(a, b) + 0.5) * cell
            zs = z + (np.arange(c, d) + 0.5) * cell
            pixels = chip(*blocks[i])[c:d, a:b]
            hit = sh.contains_xy(core, xs[None, :], zs[:, None]) & np.any(pixels != 0, axis=2)
            if hit.any():
                samples.append(pixels[hit])
        if not samples:
            continue
        pixels = np.vstack(samples)
        if len(pixels) * cell**2 < 12 or len(pixels) < 0.85 * round(core.area / cell**2):
            continue
        reference = np.median(pixels, axis=0)
        pair = np.asarray([survey.split(r[5]), q["rgb"]])
        errors.append(np.abs(pair - reference).mean(axis=1))
        keys.add(key)
    if not errors:
        raise ValueError("No sufficiently covered roof interiors")
    before, after = np.asarray(errors).T
    print("Roofs", len(before), "sheets", len(keys), "improved", (after < before).sum())
    print("Mean absolute RGB error", round(before.mean(), 3), "to", round(after.mean(), 3))
    assert after.mean() < before.mean()


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("report", type=Path)
    cli.add_argument("images", nargs="+", type=Path)
    args = cli.parse_args()
    compare(json.loads(args.report.read_text()), args.images)
