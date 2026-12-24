"""Measure previously unregistered roof courses using cached 2024 imagery."""

from collections import Counter, defaultdict
from functools import lru_cache
from importlib import import_module
from pathlib import Path
import argparse
import io
import json

import numpy as np
import rasterio
import tifffile
from rasterio.windows import Window

native = import_module("architecture-native")
survey = native.survey
MANIFEST = Path(__file__).with_name("architecture-courses.json")


class Source(native.Cached):
    def read(self, key, i, n):
        for root in self.folders:
            path = root / f"{key}-{i}.bin"
            if path.is_file():
                b = path.read_bytes()
                if i == 0 and len(b) >= 16384:
                    with tifffile.TiffFile(io.BytesIO(b)) as image:
                        tags = image.pages[0].tags
                        _, _, _, e, n0, _ = tags[33922].value
                        if tags[33550].value[:2] != (0.075, 0.075) or not np.allclose(
                            (e - 1756000, 5919600 - n0), survey.corner(key), rtol=0, atol=0.001
                        ):
                            raise ValueError(f"Unexpected orthophoto grid {path}")
                    return b
                if len(b) == n and i > 0:
                    return b
                raise ValueError(f"Incomplete range {path}")
        return super().read(key, i, n)


def blocks(manifest=MANIFEST):
    existing = set(native.blocks()).union(map(tuple, survey.NATIVE_BLOCKS))
    data = manifest if isinstance(manifest, dict) else json.loads(manifest.read_bytes())
    for key, indices in data.items():
        for k in indices:
            block = key, k % 13, k // 13
            if not 0 <= k < 247 or block in existing:
                raise ValueError(block)
            existing.add(block)
            yield block


@lru_cache(12)
def height(sheet, x, z):
    f = rasterio.open(sheet)
    assert f.crs.to_epsg() == 2193 and f.res == (1, 1)
    assert f.bounds.left == x + 1756000 and f.bounds.top == 5919600 - z
    return f


def field(root, x, z, span=52):
    # Re-use the original 5 by 5 plane estimator, sampling the co-registered
    # one metre rasters at their actual centres. Join at source boundaries.
    a, b = round(x) - 6, round(z) - 6
    result = np.zeros((span, span), dtype="f")
    sources = {survey.tile(p, q, 10) for p in [a, a + span - 1] for q in [b, b + span - 1]}
    for name, left, top in sorted(sources):
        ground = root / "dem" / (name + ".tiff")
        surface = root / "dsm" / (name + ".tiff")
        if not ground.exists() or not surface.exists():
            continue
        x0, x1 = max(a, left), min(a + span, left + 4800)
        z0, z1 = max(b, top), min(b + span, top + 7200)
        rect = Window(x0 - left, z0 - top, x1 - x0, z1 - z0)
        h = height(surface, left, top).read(1, window=rect)
        g = height(ground, left, top).read(1, window=rect)
        keep = (g > -20) & (h - g > 1.8) & (h - g < 480)
        result[z0 - b : z1 - b, x0 - a : x1 - a][keep] = h[keep]
    return result, a, b


def extract(root, source, manifest=MANIFEST):
    def order(k):
        x, z = survey.corner(*k)
        return survey.tile(x + 19, z + 19, 10)[0], k

    chunks = []
    for i, k in enumerate(sorted(blocks(manifest), key=order)):
        h = field(root, *survey.corner(*k))
        if not h[0].any():
            continue
        q = list(survey.texture(root, source, k, step=13, min_inband=0.35, field=h))
        if q:
            chunks.append(np.asarray(q))
        if i % 100 == 0:
            print(i, "blocks,", sum(len(arr) for arr in chunks), "samples", flush=True)
    return np.vstack(chunks)


def resolve(key, r, p, a):
    selected = native.select(r, p, a)
    if not selected:
        return
    cover, mm, axis, independent, q = selected
    # The published swatch remains unchanged. Exclude mixed and foliage
    # colours that could represent a neighbouring tree or an older roof.
    rgb = np.median(q[:, 7:10], axis=0)
    change = np.max(abs(rgb - survey.split(r[5])))
    spread = np.ptp(np.quantile(q[:, 7:10], [0.1, 0.9], axis=0), axis=0).max()
    if change > 35 or spread > 64 or rgb[1] > max(1.122 * rgb[0], 1.224 * rgb[2]):
        return
    audit = [len(a), len(q), *independent, native.blind(p, a), round(float(change), 2)]
    probes = np.column_stack((q[:, :2], native.angle(q))).round(5).tolist()
    return [r, cover, mm, axis, None, audit, probes]


def generate(samples):
    result = defaultdict(list)
    counts = Counter()
    for key, r, p, a in native.candidates(Path("Auckland-data/sheets"), samples):
        counts["plans"] += 1
        detected = resolve(key, r, p, a)
        if detected:
            result[key].append(detected)
            counts[detected[1]] += 1
    print(len(samples), "probes", len(result), "pages", counts, flush=True)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    args = parser.parse_args()
    samples = extract(args.survey, Source(args.sources))
    rows = generate(samples)
    args.out.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
