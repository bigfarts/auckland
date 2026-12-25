"""Check inferred lean against orthophotos and available classified point returns."""

from pathlib import Path
import argparse
import numpy as np
import cv2
from loading_surfaces import photo


def orthophoto(x, z):
    i, j = int(x // 1200), int(z // 1200)
    if not Path(f"Auckland-data/detail/{i}_{j}.js").exists():
        return
    img = photo(f"{i}_{j}")
    if not img.any():
        return
    v, u = np.mgrid[-16:17, -16:17]
    map = np.stack(((u + x - 1200 * i) / 0.6 - 0.5, (v + z - 1200 * j) / 0.6 - 0.5), -1)
    a = cv2.remap(cv2.GaussianBlur(img, (3, 3), 0.55), map.astype("f4"), None, cv2.INTER_LINEAR)
    b, g, r = a.transpose(2, 0, 1).astype("f4")
    return (2 * g - r - b) / np.maximum(1, 2 * g + r + b)


def laser(x, z, y, path):
    import laspy

    top = np.zeros((33, 33), "f")
    east = 1756000 + x
    north = 5919600 - z
    # First echoes on points independently classified as high vegetation.
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as f:
        for p in f.chunk_iterator(200000):
            i = np.floor(np.asarray(p.x) - east + 16.5).astype("i4")
            j = np.floor(north - np.asarray(p.y) + 16.5).astype("i4")
            ok = (
                (i >= 0)
                & (i < 33)
                & (j >= 0)
                & (j < 33)
                & (p.classification == 5)
                & (p.return_number == 1)
            )
            np.maximum.at(top, (j[ok], i[ok]), np.asarray(p.z)[ok] - y)
    return top


def files(roots):
    import laspy

    files = {}
    for root in roots:
        for path in sorted(Path(root).glob("*.laz")):
            if path.name in files:
                continue
            with laspy.open(path) as f:
                h = f.header
                files[path.name] = (
                    path,
                    h.mins[0] - 1756000,
                    5919600 - h.maxs[1],
                    h.maxs[0] - 1756000,
                    5919600 - h.mins[1],
                )
    return files.values()


def validate(rows, source):
    colours = [[], []]
    levels = []
    for row in rows:
        x, z, h, y = map(float, row[:4])
        a, b = row[4:].reshape(2, 33, 33)
        mask = a > h * 0.44
        new = b > h * 0.44
        greenness = orthophoto(x, z)
        if greenness is not None and (mask & ~new).any() and (new & ~mask).any():
            colours[0].append(greenness[mask & ~new].mean())
            colours[1].append(greenness[new & ~mask].mean())
        path = next(
            (p for p, l, t, r, d in source if l + 17 < x < r - 17 and t + 17 < z < d - 17), None
        )
        if not path:
            continue
        top = laser(x, z, y, path)
        observed = top > h * 0.44
        stats = []
        for pred, test in [(a, mask), (b, new)]:
            both = observed & test
            stats.append([both.sum(), (observed | test).sum(), np.abs(pred - top)[both].sum()])
        print(path.name, x, z, np.round(stats, 2).tolist(), flush=True)
        levels.append(stats)
    colour = np.asarray(colours)
    if colour.size:
        print(
            "Greenness drop/add",
            colour.shape[1],
            colour.mean(axis=1),
            np.count_nonzero(colour[1] > colour[0]),
        )
    if levels:
        rows = np.array(levels)
        matched, union, loss = rows.sum(axis=0).T
        print("Laser", len(rows), matched, union, matched / union, loss / matched)
        iou = rows[:, :, 0] / rows[:, :, 1]
        print("Improved", sum(iou[:, 1] > iou[:, 0]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("models")
    parser.add_argument("roots", nargs="*")
    args = parser.parse_args()
    data = np.fromfile(args.models, "<f").reshape(-1, 2182)
    validate(data, files(args.roots))
