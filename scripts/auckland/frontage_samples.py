"""Read only first returns and current urban colour for low planting."""
from functools import lru_cache

import cv2
import numpy as np

from sample import SPAN, catalog

@lru_cache(maxsize=4)
def heights(path):
    # The small values we need are entirely within the first byte.
    # Omit restored tall tree and tower peaks.
    with np.load(path) as d:
        return d["surface"]


@lru_cache(maxsize=23)
def aerial(path):
    return cv2.imread(str(path))


def sheets(root, key, colour):
    i, j = key
    seen = set()
    for u in range(i - 1, i + 2):
        for v in range(j - 1, j + 2):
            for src, name, x, z, w, h in catalog(root)[u, v]:
                if (src, name) in seen:
                    continue
                seen.add((src, name))
                if colour and src == "urban":
                    path = root / "ortho60" / (name + ".webp")
                elif not colour and src.startswith("part"):
                    path = root / "heights" / (name + "-" + src[-1] + ".npz")
                else:
                    continue
                if path.exists():
                    yield path, x - SPAN * i, z - SPAN * j, w, h
