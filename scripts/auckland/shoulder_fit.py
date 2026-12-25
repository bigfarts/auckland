"""Trace a left or right shoulder from 30 cm stations and 15 cm transverse samples."""

from dataclasses import dataclass

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d


def continuous(rays):
    """Accept only a through road or an aligned split around a median."""
    if len(rays) not in (2, 3) or len({r[0] for r in rays}) != 1:
        return False
    legs = sorted(rays, key=lambda r: r[1])
    # A two-way stem must lead to another two-way or a complementary
    # pair of one-way legs. Check direction as well as centreline angle.
    if [r[1] for r in legs] not in ([0, 0], [-1, 0, 1]):
        return False
    _, _, x, z = legs.pop(len(legs) // 2)
    length = np.hypot(x, z)
    return length > 0 and all(
        x * u + z * v < -0.95 * length * np.hypot(u, v) for _, _, u, v in legs
    )


@dataclass
class Line:
    start: int
    offsets: np.ndarray
    kind: str
    merit: float

    @property
    def end(self):
        return self.start + len(self.offsets)


def white(g, c):
    # Shoulder paint is narrow and surrounded by ordinary asphalt. Compare
    # against both its 30 cm flanks and wheel tracks 45 to 75 cm away.
    q = g[:, 14:42]
    inner = (g[:, 9:37] + g[:, 10:38] + g[:, 11:39]) / 3
    outer = (g[:, 17:45] + g[:, 18:46] + g[:, 19:47]) / 3
    lift = q - np.maximum(inner, outer)
    narrow = q - 0.5 * (g[:, 12:40] + g[:, 16:44])
    peak = (
        (q >= g[:, 13:41])
        & (q > g[:, 15:43])
        & (q > 115)
        & (lift > 19)
        & (narrow > 16)
        & (np.minimum(inner, outer) > 35)
        & (np.abs(inner - outer) < 37)
    )
    wide = cv2.dilate(peak.astype("u1"), np.ones((1, 3), "u1"))
    enough = cv2.boxFilter(
        wide, -1, (1, 9), normalize=False, borderType=cv2.BORDER_CONSTANT
    )
    hit = peak & (enough >= 5)
    filled = cv2.morphologyEx(hit.astype("u1"), cv2.MORPH_CLOSE, np.ones((5, 1), "u1"))
    n, labels, boxes, _ = cv2.connectedComponentsWithStats(filled)
    for k in range(1, n):
        x, a, w, h, _ = boxes[k]
        if h < 40:
            continue
        j, m = np.nonzero(
            (labels[a : a + h, x : x + w] == k) & hit[a : a + h, x : x + w]
        )
        if len(j) < 34:
            continue
        row, col = j + a, m + x
        lo, hi = row[0], row[-1] + 1
        if hi - lo < 40 or len(row) < 0.71 * (hi - lo):
            continue
        if np.min(np.diff(row)) < 1:
            keep = np.bincount(row)[row] == 1
            if keep.mean() < 0.96:
                continue
            row, col = row[keep], col[keep]
            lo, hi = row[0], row[-1] + 1
        mid = col + 14
        median = np.median(lift[row, col])
        if median < 30 or np.median(q[row, col]) < 127:
            continue
        if np.median(np.abs(outer[row, col] - inner[row, col])) > (
            21 if median >= 55 else 14
        ):
            continue
        if (
            np.median(c[row, mid]) > 4
            or np.median(c[row, mid + 5]) > 5
            or np.median(c[row, mid - 5]) > 5
        ):
            continue
        if np.median(g[row, mid + 5]) > 174 or np.median(g[row, mid - 5]) > 174:
            continue
        # Centroid of the stripe above the local road level, then a short
        # low-pass filter to remove pixel-centre jitter on shallow diagonals.
        base = 0.5 * (inner[row, col] + outer[row, col])
        near = g[row[:, None], mid[:, None] + [-1, 0, 1]]
        weight = np.maximum(0, near - base[:, None] - 7)
        sub = (weight[:, 2] - weight[:, 0]) / np.maximum(1.0, weight.sum(1))
        offset = (mid + sub) * 0.15
        at = np.arange(lo, hi)
        fit = gaussian_filter1d(np.interp(at, row, offset), 2.2, mode="nearest")
        if (
            np.std(fit[row - lo] - offset) > 0.055
            or np.max(np.abs(np.diff(fit))) > 0.083
        ):
            continue
        if np.min(fit) < 2.18 or np.max(fit) > 6.12:
            continue
        yield Line(lo, fit, "white", median)


def amber(g, c):
    # Find each short yellow dash by its brightness and colour over
    # the flanking asphalt ahead of it and behind. A second independent
    # test requires a coherent train of repeated dashes on the same side.
    if len(g) < 35:
        return
    q = g[4:-4, 20:49]
    y = c[4:-4, 20:49]
    lift = q - np.maximum(g[:-8, 20:49], g[8:, 20:49])
    yellow = y - 0.5 * (c[:-8, 20:49] + c[8:, 20:49])
    ridge = q - g[4:-4, 18:47]
    peak = (lift > 18) & (yellow > 8) & (y > 3) & (q > 119) & (ridge > 13)
    n, labels, boxes, _ = cv2.connectedComponentsWithStats(peak.astype("u1"))
    pulses = []
    for k in range(1, n):
        x, a, w, h, _ = boxes[k]
        if h < 2 or h > 6 or w > 4:
            continue
        j, m = np.nonzero(labels[a : a + h, x : x + w] == k)
        r, v = j + a, m + x
        contrast = np.max(lift[r, v])
        if contrast < 29 or np.max(yellow[r, v]) < 13:
            continue
        if np.max(y[r, v]) < 7:
            continue
        lateral = np.average(v + 20, weights=lift[r, v])
        pulses.append((a + 4, h, lateral, contrast))
    if len(pulses) < 4:
        return
    pulses.sort()
    before = np.zeros(len(pulses), "i4")
    after = np.zeros(len(pulses), "i4")
    for u, v, index in [(1, 0, before), (-1, len(pulses) - 1, after)]:
        for i in range(v, len(pulses) if u > 0 else -1, u):
            a, h, lat, _ = pulses[i]
            for j in range(i - u, -1 if u > 0 else len(pulses), -u):
                b, t, far, _ = pulses[j]
                gap = u * (a - b + 0.5 * (h - t))
                if gap > 11.5:
                    break
                if gap >= 6.5 and abs(lat - far) < 1.75:
                    index[i] = max(index[i], 1 + index[j])
    for i, (a, h, lat, contrast) in enumerate(pulses):
        if before[i] + after[i] < 3:
            continue
        yield Line(a, np.full(h, lat * 0.15), "amber", contrast)


def measure(image):
    for side in [-1, 1]:
        g = image[:, 57::side, 1].astype("f4")
        c = image[:, 57::side, 0].astype("f4") - image[:, 57::side, 2]
        for p in [*white(g, c), *amber(g, c)]:
            p.offsets *= side
            yield p
