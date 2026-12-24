"""Compare packed 60 cm centre-line adjustments to native 7.5 cm imagery.

Use the optional --audit output of centre-lines.py. Without --fetch,
the only reads are local. See centre-lines.md.
"""

import json
from argparse import ArgumentParser
from pathlib import Path
from runpy import run_path

import cv2
import numpy as np
import tifffile

# Use the same LINZ source, TIFF range checks and disk cache as centre-gaps.py.
survey = run_path(str(Path(__file__).with_name("centre-gaps.py")))


def location(record):
    _, _, x, z, old, new = record
    points = np.array(old) * 0.05 + [x, z]
    delta = np.diff(points, axis=0)
    length = np.linalg.norm(delta, axis=1)
    stations = np.r_[0.0, np.cumsum(length)]
    mid = stations[-1] * 0.5
    k = np.searchsorted(stations, mid, side="right") - 1
    t = delta[k] / length[k]
    p = points[k] + t * (mid - stations[k])
    l = int(p[0] // 480) * 480
    h = int((p[1] + 26400) // 720) * 720 - 26400
    key = survey["key_at"](l, h)
    pixel = (p - [l, h]) / 0.075 - 0.5
    u, v = (pixel // 512).astype(int)
    local = pixel - [512 * u, 512 * v]
    # Keep the whole control window inside one block.
    if np.min(np.minimum(local, 512 - local)) < 38 or np.min(np.minimum(pixel, [6400, 9600] - pixel)) < 38:
        return
    side = t[::-1] * [1.0, -1.0]
    q = np.array(new) * 0.05 + [x, z]
    d = np.diff(q, axis=0)
    size = np.linalg.norm(d, axis=1)
    unit = d / size[:, None]
    near = q[:-1] + unit * np.clip(((p - q[:-1]) * unit).sum(1), 0.0, size)[:, None]
    estimate = side @ (near[np.argmin(np.linalg.norm(p - near, axis=1))] - p)
    return key, int(u + 13 * v), local, t, side, estimate


def controls(rows, catalogue):
    bins = [[], []]
    for row in rows:
        window = location(row)
        if window and window[0] in catalogue:
            bins[int(row[1])].append((row[0], window))
    used = set()
    for k, items in enumerate(bins):
        for i in np.random.default_rng(40 + k).permutation(len(items)):
            fid, window = items[i]
            if fid in used:
                continue
            used.add(fid)
            yield k, window
            if len(used) >= 200 * (k + 1):
                break


def observed(image, pixel, t, side):
    # Compare 25 transverse profiles in a 1.8 m window. The peak
    # search runs about the old map axis, independently of the new fit.
    xy = pixel + np.arange(-12, 13)[:, None, None] * t + np.arange(-25, 26)[None, :, None] * side
    gray = cv2.remap(image, xy.astype("f4"), None, cv2.INTER_LINEAR).astype("f4")
    centre = gray[:, 5:-5]
    left = 0.5 * (gray[:, 1:-9] + gray[:, :-10])
    right = 0.5 * (gray[:, 9:-1] + gray[:, 10:])
    lift = centre - np.maximum(left, right)
    i = lift.argmax(1)
    m = np.arange(len(i))
    good = (
        (centre[m, i] > 120)
        & (lift[m, i] > 35)
        & (np.minimum(left, right)[m, i] > 33)
        & (np.abs(left - right)[m, i] < 35)
    )
    if good.sum() < 17 or np.std(i[good]) > 1.36:
        return
    col = i[good, None] + np.arange(-1, 2)[None, :] + 5
    base = 0.5 * (left[m, i] + right[m, i])
    weights = np.maximum(gray[m[good, None], col] - base[good, None] - 8, 0.0)
    offsets = ((col - 25) * weights).sum(1) / np.maximum(0.001, weights.sum(1))
    return np.median(offsets) * 0.075


def review(report, cache, fetch):
    if fetch:
        cache.mkdir(exist_ok=True, parents=True)
    survey["catalogue"].__globals__["cache"] = cache
    selected = list(controls(json.loads(report.read_text()), survey["catalogue"](fetch)))
    keys = sorted({w[0] for _, w in selected})
    survey["ensure"]([(key, 0, 16384) for key in keys], fetch)
    parts = {}
    for _, (key, n, *_) in selected:
        with tifffile.TiffFile(survey["filename"](key, 0)) as f:
            part = f.pages[0]
            assert part.shape == (9600, 6400, 4) and (part.tilelength, part.tilewidth) == (512, 512)
            parts[key, n] = key, part.dataoffsets[n], part.databytecounts[n]
    needed = list(parts.values())
    for i in range(0, len(needed), 160):
        survey["ensure"](needed[i : i + 160], fetch)
    results = [[], []]
    for k, (key, n, pixel, t, side, estimate) in selected:
        _, a, _ = parts[key, n]
        actual = observed(survey["image"](key, a), pixel, t, side)
        if actual is not None:
            results[k].append([abs(actual), abs(actual - estimate)])
    for kind, errors in zip(["solid", "dash"], results):
        print(
            kind, len(errors), "visible, median absolute offset", np.round(np.median(errors, axis=0), 3), "m"
        )
        print("Over 25 cm", np.sum(np.array(errors) > 0.25, axis=0))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    review(args.report, args.cache, args.fetch)
