"""Replay turf line registration against 7.5 cm aerials and ground laser intensity."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import laspy
import numpy as np


photo = import_module("architecture-appearance")
SITES = {
    56060377: "BA31_4148",
    53544116: "BB32_0408",
    714628367: "BA31_2735",
    53544119: "BB32_0408",
}

# Adjacent Williams Park field. The summer rectangle is visible but
# its traces fail the second check. Keep this control out of the app.
CONTROL = [
    53544119,
    0,
    [
        [-3508, 17, 20, 490, 500, 980],
        [-3008, 25, 20, 150, 160, 180, 210, 230, 420, 490, 500, 980],
        [-2309, 30, 30, 60, 80, 130, 150, 180, 350, 380, 430, 460, 510, 550,
         580, 630, 660, 700, 730, 780, 800, 860, 890, 940, 950, 980],
        [-989, 7, 20, 50, 60, 100, 120, 150, 240, 270, 330, 350, 390, 410,
         450, 490, 510, 560, 590, 640, 670, 710, 730, 780, 800, 850, 870, 930, 950, 980],
        [-6, 16, 20, 150, 330, 350, 360, 410, 420, 490, 510, 980],
        [1004, 20, 30, 60, 80, 120, 140, 180, 220, 260, 280, 320, 340, 380, 400, 440,
         460, 490, 510, 550, 570, 610, 630, 680, 720, 770, 790, 840, 880, 930, 950, 980],
        [2289, 12, 20, 60, 90, 140, 160, 200, 220, 270, 290, 340, 370, 420,
         450, 490, 510, 550, 580, 630, 650, 690, 720, 760, 790, 830, 860, 900, 930, 970],
        [2986, -4, 20, 490, 510, 980],
        [3495, 16, 20, 500, 510, 980],
    ],
    [
        [203, 71, -350, 350],
        [4894, 58, -350, -10, 0, 350],
        [5093, 85, -350, 350],
        [9818, -114, -350, 350],
    ],
]


def ground(path, frames):
    """Local coordinates and return intensity per field, reading each tile once."""
    requests = {k: [] for k in frames}
    options = laspy.DecompressionSelection.base().decompress_classification()
    options = options.decompress_intensity().decompress_point_source_id()
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=options) as f:
        h = f.header
        for row in f.chunk_iterator(384000):
            keep = (row.classification == 2) & (row.return_number == 1)
            x = row.X[keep] * h.scales[0] + (h.offsets[0] - 1756000)
            z = 5919600 - h.offsets[1] - row.Y[keep] * h.scales[1]
            for k, (a, u, v, length) in frames.items():
                t = (x - a[0]) * u[0] + (z - a[1]) * u[1]
                s = (x - a[0]) * v[0] + (z - a[1]) * v[1]
                valid = (abs(t) < 42) & (s > -16) & (s < length + 16)
                if valid.any():
                    requests[k].append(np.column_stack((
                        t[valid], s[valid], row.intensity[keep][valid], row.point_source_id[keep][valid]
                    )))
    return {k: np.concatenate(parts) for k, parts in requests.items()}


def pixels(native, x, z):
    values = np.full(x.shape, np.nan)
    for i in range(int(x.min() // 480), int(x.max() // 480) + 1):
        for j in range(int((z.min() + 26400) // 720), int((z.max() + 26400) // 720) + 1):
            key, left, top = photo.tile(480 * i + 1, 720 * j - 26399)
            col = ((x - left) // 38.4).astype(int)
            row = ((z - top) // 38.4).astype(int)
            valid = (x >= left) & (x < left + 480) & (z >= top) & (z < top + 720)
            for n in np.unique((row * 13 + col)[valid]):
                r, c = divmod(int(n), 13)
                mask = valid & (col == c) & (row == r)
                tx, tz = photo.corner(key, c, r)
                ix = np.floor((x[mask] - tx) / 0.075).astype(int)
                iz = np.floor((z[mask] - tz) / 0.075).astype(int)
                values[mask] = native.chip(key, c, r)[iz, ix].mean(axis=-1)
    assert np.isfinite(values).all()
    return values


def aerial(native, frame, lines):
    a, u, v, _ = frame
    at = []
    for orientation, rows in enumerate(lines):
        for c, m, *ends in rows:
            for low, high in zip(ends[::2], ends[1::2], strict=True):
                run = np.arange(low * .1 + .15, high * .1 - .14, .15)
                across = c * .01 + m * .0001 * run
                at.extend((s, t, orientation) for s, t in zip(across, run, strict=True))
    across, run, orientation = np.array(at).T
    offset = np.linspace(-.45, .45, 25)
    probes = across[:, None] + offset
    long = orientation[:, None] == 0
    p = np.where(long, probes, run[:, None])
    q = np.where(long, run[:, None], probes)
    y = pixels(native, a[0] + u[0] * p + v[0] * q, a[1] + u[1] * p + v[1] * q)
    flank = y[:, abs(offset) > .27].mean(axis=1)
    peak = y[:, abs(offset) < .095].max(axis=1)
    bright = (peak - flank) >= 15
    error = abs(offset[np.argmax(y, axis=1)])
    return len(at), np.mean(bright), np.median(error[bright]), np.median(peak - flank)


def laser(points, rows, orientation):
    u, v, intensity, strip = points.T
    if orientation:
        u, v = v, u
    normalized = intensity.copy()
    for k in np.unique(strip):
        use = strip == k
        normalized[use] /= np.median(intensity[use])
    normalized = np.clip(normalized, .74, 1.26)
    shifts = np.arange(-.6, .601, .025)
    scores = []
    for c, m, *ends in rows:
        offset = u - (c * .01 + v * m * .0001)
        for low, high in zip(ends[::2], ends[1::2], strict=True):
            edges = np.linspace(low * .1, high * .1, max(1, round((high - low) / 24)) + 1)
            for a, b in zip(edges[:-1], edges[1:], strict=True):
                valid = (v >= a) & (v < b) & (abs(offset) < 1.1)
                if valid.sum() < 8:
                    continue
                dist = abs(offset[valid, None] - shifts)
                centre = np.maximum(0, 1 - (dist / .195) ** 2)
                flank = np.maximum(0, 1 - ((dist - .381) / .17) ** 2)
                ok = (centre.sum(0) > .95) & (flank.sum(0) > 2)
                sample = normalized[valid]
                score = np.full(len(shifts), np.nan)
                middle = centre[:, ok].T @ sample / centre[:, ok].sum(0)
                outside = flank[:, ok].T @ sample / flank[:, ok].sum(0)
                score[ok] = (middle - outside) * 100
                scores.append(score)
    # Estimate a single alignment per direction, then check at that
    # fixed offset on separate segments. Never move individual marks.
    fit = np.nanmean(scores[::2], axis=0)
    pick = np.argmax(np.where(abs(shifts) <= .201, fit, -np.inf))
    check = np.stack(scores[1::2])
    held = check[np.isfinite(check[:, pick]), pick]
    away = np.max(np.nanmean(check[:, abs(shifts) >= .32], axis=0))
    t = held.mean() * np.sqrt(len(held)) / held.std(ddof=1)
    return shifts[pick], len(held), held.mean(), t, away


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    args = parser.parse_args()
    native = photo.Native(args.native, download=args.download)
    source = json.loads(check_output(
        ["node", "test/field-lines.mjs", "--model"], cwd=Path(__file__).resolve().parents[2]
    ))
    frames = {}
    for k, start, end, *_ in source["frames"]:
        if k in SITES:
            a = np.array(start[:2])
            d = np.array(end[:2]) - a
            length = np.linalg.norm(d)
            v = d / length
            frames[k] = a, np.array([v[1], -v[0]]), v, length
    surfaces = {}
    for tile in sorted(set(SITES.values())):
        sub = {k: frame for k, frame in frames.items() if SITES[k] == tile}
        surfaces.update(ground(args.las / (tile + ".laz"), sub))
    assert {r[0] for r in source["pitchLines"]} == set(SITES) - {CONTROL[0]}
    for k, _, *lines in [*source["pitchLines"], CONTROL]:
        n, bright, err, gain = aerial(native, frames[k], lines)
        print(f"{k}  {n} probes  {bright:.1%} bright  median {err:.3f} m  gain {gain:.1f}")
        valid = bright >= .72 and err < .08
        for orientation, group in enumerate(lines):
            shift, count, contrast, t, placebo = laser(surfaces[k], group, orientation)
            print(f"  {shift:+.3f} m  {count} held  contrast {contrast:+.2f}%  t {t:.2f}  offset {placebo:+.2f}%")
            valid &= count >= 35 and contrast > 1 and t >= 2.5 and contrast > placebo
        assert valid == (k != CONTROL[0])


if __name__ == "__main__":
    main()
