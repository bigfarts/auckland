"""Replay measured rear-lot strips. See parcel-lanes.md for inputs and approach."""

import argparse
import base64
import gzip
import json
from pathlib import Path

import numpy as np

from loading_surfaces import heights, photo


def samples(position, axes, start, end, pixel):
    """Use each grid's original cell centres. Return a separate confirmation split."""
    corners = position + np.array(
        [[d, t] for d in (-3, 3) for t in (start - 0.5, end + 0.5)]
    ) @ axes
    a, b = np.floor(corners.min(axis=0) / pixel).astype(int)
    c, d = np.ceil(corners.max(axis=0) / pixel).astype(int)
    assert 0 <= a < c <= 1200 / pixel and 0 <= b < d <= 1200 / pixel
    j, i = np.mgrid[b:d, a:c]
    x = (i + 0.5) * pixel - position[0]
    z = (j + 0.5) * pixel - position[1]
    lateral = x * axes[0, 0] + z * axes[0, 1]
    along = x * axes[1, 0] + z * axes[1, 1]
    return i, j, lateral, along, (i + 3 * j) % 5 == 4


def parcel(key):
    file = Path("Auckland-data/parcels", key + ".js")
    data = gzip.decompress(base64.b64decode(file.read_bytes().split(b'"')[3]))
    kind = np.frombuffer(data, "u1").reshape(-1, 10)[:, 8]
    ends = np.frombuffer(data, "<i2").reshape(-1, 5)[:, :4] * 0.05
    return kind, ends.reshape(-1, 2, 2)


def guides(parcel, position, axes, half):
    kind, ends = parcel
    points = (ends - position) @ axes.T
    d, t = points[:, :, 0], points[:, :, 1]
    reach = np.ptp(t, axis=1)
    front = (
        (kind == 1)
        & (np.abs(t.mean(axis=1)) < 0.8)
        & (d.min(axis=1) < -half + 0.18)
        & (d.max(axis=1) > half - 0.18)
        & (np.ptp(d, axis=1) < 5.3)
    )
    assert front.any(), "No matching front guide"
    sides = ((kind == 2) | (kind == 3)) & (reach > 2) & (np.ptp(d, axis=1) < 0.4)
    # Both sides may be clipped several times. Follow successive intervals
    # straight inland from the far side of an oblique street entrance.
    distances = []
    for sign in (-1, 1):
        across = sign * d.mean(axis=1)
        chosen = sides & (across > half - 0.12) & (across < 3.06)
        far = 1.6
        for a, b in sorted(np.sort(t[chosen], axis=1).tolist()):
            if a <= far + 0.36:
                far = max(b, far)
        distances.append(far)
    return min(distances)


def rate(value, sample):
    assert sample.any()
    return float(value[sample].mean())


def measure(key, q, grid, rgb, parcel):
    x, z, u, v = q["frame"]
    position = np.array([x, z]) - np.array(key.split("_"), int) * 1200
    # Perpendicular W and inward T. The street lies on the negative T side.
    axes = np.array([[u, v], [v, -u]]) / np.hypot(u, v)
    [(_, rear, _, apron, half, tone)] = q["mouths"]
    end, start = -rear, -apron
    paired = guides(parcel, position, axes, half)
    i, j, d, t, held = samples(position, axes, start, end, 0.6)
    b, g, r = rgb[j, i].astype(float).transpose(2, 0, 1)
    light = 0.18 * b + 0.60 * g + 0.22 * r
    grass = ((g - r > 4) & (g - b > 6)) | ((g > r) & (g - b > 14)) | (2 * g - r - b > 25)
    mineral = (
        ~grass
        & (np.maximum(abs(g - r), abs(g - b)) < 22)
        & (abs(b - r) < 27)
        & (light > 76)
        & (light < 232)
    )
    lane = (t > start + 0.66) & (t < end - 0.3) & (abs(d) < half - 0.1)
    kerb = lane & (t < start + 2.56)
    gate = lane & (abs(t) < 1.78)
    last = lane & (t > end - 2.76)
    m, n, a, s, check = samples(position, axes, start, end, 1)
    ground, delta = grid[0][n, m], grid[1][n, m]
    area = (s > start + 0.68) & (s < end - 0.32) & (abs(a) < half - 0.18)
    low = (abs(delta) < 0.37) & (ground > 0)
    slope, base = np.polyfit(s[area], ground[area], 1)
    residual = np.abs(ground[area] - s[area] * slope - base)
    assert 20 <= paired and -1.2 <= end - paired <= 5
    assert 1.25 <= half <= 1.65 and tone in (1, 2)
    assert rate(mineral, lane) >= 0.97 and rate(grass, lane) <= 0.015
    assert all(rate(mineral, side) >= 0.9 for side in (kerb, gate, last))
    assert rate(mineral, lane & held) >= 0.95
    assert (lane & held).sum() >= 24 and (area & check).sum() >= 6
    assert low[area].all() and low[area & check].all()
    assert abs(slope) <= 0.13 and np.percentile(residual, 98) < 0.5
    assert 108 < np.median(light[lane]) < 223
    # A good overall share cannot rescue a strip with an isolated gap.
    for left in np.arange(start + 0.7, end - 1.7, 1.2):
        part = lane & (t >= left) & (t < left + 2.4)
        assert rate(mineral, part) >= 0.71
    return np.array([
        lane.sum(), (lane & mineral).sum(), (lane & held).sum(),
        (lane & held & mineral).sum(), area.sum(), (area & check).sum()
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    args = parser.parse_args()
    data = Path("src/auckland/streetscape-parcel-lanes.js").read_text()
    pages = json.loads(data.split("export default ", 1)[1])
    values = []
    for key, rows in pages.items():
        grid = heights(key, args.survey)
        rgb, lots = photo(key), parcel(key)
        for q in rows:
            try:
                values.append(measure(key, q, grid, rgb, lots))
            except AssertionError as exc:
                raise AssertionError((key, q["street"])) from exc
    assert len(values) == 35
    n, m, a, b, h, g = np.sum(values, axis=0)
    print(f"{len(values)} lanes on {len(pages)} sheets")
    print(f"Mineral aerial cells {m}/{n}, confirmation split {b}/{a}")
    print(f"Low surface cells {h}/{h}, confirmation split {g}/{g}")


if __name__ == "__main__":
    main()
