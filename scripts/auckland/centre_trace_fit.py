"""Trace paint in 15 cm profiles along a mapped two-lane road.

Rows increase along the directed way. The middle of the 45 columns is
the source road axis. All cross-road offsets in strokes are in metres.
"""

from dataclasses import dataclass
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter


@dataclass
class Stroke:
    start: int
    end: int
    offset: np.ndarray
    dash: bool
    contrast: float


def rowruns(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def line_paths(scan, shoulder=None):
    """Output single-stripe candidates and independently supported pairs."""
    g = scan.astype("f4")
    # Thin ridges brighter than both wheel tracks, measured in a ±2.55m corridor.
    centre = g[:, 5:-5]
    left = (g[:, :-10] + g[:, 1:-9] + g[:, 2:-8]) / 3
    right = (g[:, 8:-2] + g[:, 9:-1] + g[:, 10:]) / 3
    lift = centre - np.maximum(left, right)
    side = centre - 0.5 * (g[:, 3:-7] + g[:, 7:-3])
    maximum = (centre >= g[:, 4:-6]) & (centre > g[:, 6:-4])
    peak = (
        maximum
        & (centre > 111)
        & (lift > 17)
        & (side > 13)
        & (np.minimum(left, right) > 35)
        & (np.abs(left - right) < 47)
    )
    # Require longitudinal persistence while allowing slow drift around a bend.
    wide = cv2.dilate(peak.astype("u1"), np.ones((1, 3), "u1"))
    support = cv2.boxFilter(wide, -1, (1, 13), normalize=False, borderType=cv2.BORDER_CONSTANT)
    hit = peak & (support >= 7)
    if not hit.any():
        return [], []
    # Two central dashes and a shoulder can otherwise look like the
    # parallel rails of a painted median. Remove only hits coincident
    # with the separate edge survey. Leave true wide medians intact.
    if shoulder is not None:
        row, col = np.nonzero(hit)
        outer = abs(col - 17) >= 13
        row, col = row[outer], col[outer]
        if len(row):
            covered = shoulder(row, (col - 17) * 0.15)
            hit[row[covered], col[covered]] = False
    pairs = paired_rails(g, hit, lift)
    filled = cv2.morphologyEx(
        hit.astype("u1"),
        cv2.MORPH_CLOSE,
        np.ones((10, 1), "u1"),
        borderType=cv2.BORDER_CONSTANT,
        borderValue=0,
    )
    # Oblique hatch bars and bar ends may touch both parallel rails.
    n, labels, boxes, _ = cv2.connectedComponentsWithStats(filled)
    result = []
    for label in range(1, n):
        x, a, w, h, _ = boxes[label]
        if h < 12:
            continue
        j, k = np.nonzero((labels[a : a + h, x : x + w] == label) & hit[a : a + h, x : x + w])
        if len(j) < 11:
            continue
        k += x
        low = np.full(h, 36)
        high = np.full(h, -1)
        np.minimum.at(low, j, k)
        np.maximum.at(high, j, k)
        for lo, hi in rowruns((high - low) < 4):
            selected = np.flatnonzero((j >= lo) & (j < hi))
            if len(selected) < 11:
                continue
            row = j[selected] + a
            col = k[selected]
            length = row[-1] - row[0] + 1
            if length < 12 or (28 < length < 38) or len(np.unique(row)) < length * 0.617:
                continue
            contrast = np.median(lift[row, col])
            if contrast < 25 or np.median(centre[row, col]) < 123:
                continue
            brightness = centre[row, col]
            around = g[row[:, None], col[:, None] + [4, 5, 6]]
            background = 0.5 * (left[row, col] + right[row, col])
            weight = np.maximum(0.0, around - background[:, None] - 7.0)
            sub = (weight[:, 2] - weight[:, 0]) / np.maximum(weight.sum(axis=1), 1)
            u = (col + sub - 17) * 0.15
            at = row - row[0]
            vote = np.bincount(at, weights=brightness)
            cross = np.bincount(at, weights=brightness * u) / np.maximum(1.0, vote)
            # Interpolate over very short wear gaps only.
            valid = vote > 0
            along = np.arange(length)
            cross = np.interp(along, along[valid], cross[valid])
            fit = gaussian_filter1d(cross, 3.4, mode="nearest")
            if np.std(cross[valid] - fit[valid]) > 0.069 or np.max(abs(np.diff(fit))) > 0.059:
                continue
            result.append(Stroke(int(row[0]), int(row[-1]) + 1, fit, length <= 28, float(contrast)))
    return sorted(result, key=lambda s: s.start), pairs


def candidates(strokes):
    # Require a second visible dash at a similar offset and cadence.
    # A single short bright patch can be a manhole, arrow or vehicle.
    result = set()
    for i, p in enumerate(strokes):
        if not p.dash:
            if np.median(abs(p.offset)) < 0.98 and np.max(abs(p.offset)) < 1.57:
                result.add(i)
        elif np.median(abs(p.offset)) < 1.05:
            for j, q in enumerate(strokes[i + 1 :], start=i + 1):
                distance = 0.5 * (q.end + q.start - p.start - p.end)
                if distance > 80:
                    break
                if distance < 54 or not q.dash or abs(p.offset[-1] - q.offset[0]) > 0.29:
                    continue
                if np.median(abs(q.offset)) > 1.05:
                    continue
                if min(p.contrast, q.contrast) < 29:
                    continue
                result.update([i, j])
                break
    return result


def paired_rails(g, hit, lift):
    # Two parallel crests around a median can disappear simultaneously
    # where diagonal bars meet the rails. Interpolate only short gaps.
    row = np.flatnonzero(hit.sum(1) == 2)
    if len(row) < 24:
        return []
    col = np.flatnonzero(hit[row]).reshape(-1, 2) % hit.shape[1]
    offset = (col - 17) * 0.15
    width = offset[:, 1] - offset[:, 0]
    valid = (width > 0.78) & (width < 3.8) & (abs(offset.mean(1)) < 0.95)
    row, col = row[valid], col[valid]
    if len(row) < 24:
        return []
    around = g[row[:, None, None], col[:, :, None] + [4, 5, 6]]
    shoulder = 0.5 * (g[row[:, None], col + 1] + g[row[:, None], col + 9])
    weight = np.maximum(0.0, around - shoulder[:, :, None] - 7.0)
    sub = (weight[:, :, 2] - weight[:, :, 0]) / np.maximum(weight.sum(axis=2), 1.0)
    offset = (col + sub - 17) * 0.15
    raw = median_filter(offset, size=(31, 1), mode="nearest")
    valid = np.abs(raw - offset).max(1) < 0.176
    row, col, offset = row[valid], col[valid], offset[valid]
    if len(row) < 24:
        return []
    weak = np.minimum(lift[row, col[:, 0]], lift[row, col[:, 1]])
    jump = np.abs(np.diff(offset, axis=0)).max(1)
    dt = np.diff(row)
    breaks = np.flatnonzero((dt > 44) | (jump > 0.24 + 0.024 * dt)) + 1
    result = []
    for indices in np.split(np.arange(len(row)), breaks):
        if len(indices) < 24:
            continue
        a, b = int(row[indices[0]]), int(row[indices[-1]]) + 1
        if b - a < 51 or len(indices) < 0.285 * (b - a) or np.median(weak[indices]) < 26:
            continue
        at = row[indices] - a
        along = np.arange(b - a)
        trace = np.array([np.interp(along, at, d) for d in offset[indices].T])
        fit = gaussian_filter1d(trace, 4.2, axis=1, mode="nearest")
        if np.max(abs(np.diff(fit))) > 0.04 or np.std(trace[:, at] - fit[:, at]) > 0.065:
            continue
        if np.percentile(np.abs((fit[0] + fit[1]) * 0.5), 85) > 0.81:
            continue
        if np.percentile(fit[1] - fit[0], 20) < 1.0:
            continue
        result.append((a, b, fit[0], fit[1]))
    return result


def hatches(g, a, b, left, right):
    n = b - a
    if n < 55:
        return []
    # Search across the median at several observed diagonal angles.
    # Each hit needs white paint over the entire interior and dark
    # asphalt on both sides, independently of road direction.
    along = np.arange(n, dtype="f4")
    u = 0.5 * (left + right)
    width = np.maximum(0.0, (right - left) * 0.5 - 0.21)
    offset = np.linspace(-1.0, 1.0, 11)[None, :] * width[:, None]
    y = (22.0 + (u[:, None] + offset) / 0.15).astype("f4")
    slopes = np.array([1.15, 1.4, 1.65, 1.9, 2.15, 2.4, 2.65])
    x = along[None, :, None] + slopes[:, None, None] * offset[None, :, :] / 0.15
    xy = np.stack((np.broadcast_to(y, x.shape), x), axis=-1).astype("f4")
    profile = cv2.remap(g[a:b], xy.reshape(-1, 11, 2), None, cv2.INTER_LINEAR).reshape(x.shape)
    light = np.sort(profile, axis=2)[:, :, 2]
    base = np.median(profile, axis=2)
    dark = np.maximum(np.roll(base, 14, 1), np.roll(base, -14, 1))
    score = light - dark
    score[light < 125] = 0
    choose = score.max(0)
    marks = []
    for lo, hi in rowruns(choose > 24):
        if hi - lo < 4 or hi - lo > 18 or lo < 9 or hi >= n - 9:
            continue
        slope = int(np.argmax(score[:, lo:hi].sum(1) - np.abs(slopes - 2.0) * 34))
        at = (lo + hi - 1) * 0.5
        k = round(at)
        pulse = profile[slope, k]
        if k - 6 - (hi - lo) // 2 < 0 or k + 6 + (hi - lo) // 2 >= n:
            continue
        if width[k] < 0.37 or np.min(pulse) < 113 or np.median(pulse) < 140:
            continue
        ref = profile[slope, [k - 6 - (hi - lo) // 2, k + 6 + (hi - lo) // 2]]
        if np.median(pulse - np.maximum(*ref)) < 28:
            continue
        dy = slopes[slope]
        if (hi - lo) * 0.15 / np.hypot(dy, 1) > 0.94:
            continue
        quad = []
        for edge, delta in [(left, lo - 0.5), (right, lo - 0.5), (right, hi - 0.5), (left, hi - 0.5)]:
            s = at
            for _ in range(3):
                t = np.interp(s, along, edge)
                s = delta + dy * (t - u[k]) / 0.15
            quad.append((s + a, t))
        if min(q[0] for q in quad) < a - 0.65 or max(q[0] for q in quad) > b - 0.35:
            continue
        marks.append((at, np.asarray(quad)))
    return [p for s, p in marks if any(36 < abs(s - t) < 146 for t, q in marks)]


def measured(scan, shoulder=None):
    singles, pairs = line_paths(scan, shoulder)
    used = candidates(singles)
    protected = np.zeros(len(scan), bool)
    lines = []
    for a, b, left, right in pairs:
        protected[a:b] = True
        for off in (left, right):
            lines.append(Stroke(a, b, off, False, 0.0))
    for i in sorted(used):
        p = singles[i]
        for l, r in rowruns(~protected[p.start : p.end]):
            if p.dash and r - l < 0.97 * (p.end - p.start):
                continue
            if not p.dash and r - l < 38:
                continue
            lines.append(Stroke(p.start + l, p.start + r, p.offset[l:r], p.dash, p.contrast))
    return lines, pairs
