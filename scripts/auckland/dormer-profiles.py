"""Find small twin-pitched cross roofs projecting above one measured plane."""

from argparse import ArgumentParser
from pathlib import Path
from collections import Counter
from importlib import import_module
import json
import numpy as np
from scipy.ndimage import maximum_filter1d
from scipy.optimize import least_squares
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import shapely as sh

clouds = import_module("dormer-clouds")


def clusters(xy, hot):
    (index,) = np.nonzero(hot)
    if len(index) < 16:
        return
    pairs = cKDTree(xy[hot]).query_pairs(0.48, output_type="ndarray")
    graph = csr_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(len(index),) * 2)
    n, groups = connected_components(graph, directed=False)
    for k in np.where(np.bincount(groups, minlength=n) >= 16)[0]:
        yield index[groups == k]


def high_bins(intercept):
    # Sweep a known fall through each across-slope section.
    # Opposing faces generate two compact peaks in intercept space.
    start = intercept.min()
    bins = np.round((intercept - start) / 0.05).astype(int)
    hist = np.convolve(np.bincount(bins), np.ones(5), mode="full")[2:-2]
    idx = np.where((hist >= 7) & (hist == maximum_filter1d(hist, 11)))[0]
    if not len(idx):
        return np.empty(0)
    return np.array(
        [np.mean(group) * 0.05 + start for group in np.split(idx, np.where(np.diff(idx) > 1)[0] + 1)]
    )


def projected(u, v, y, positive, crest, grade):
    # A sparse scan line can split a genuine ridge in plan. Search for
    # a pair of opposing gradients in cross section before applying the
    # same plane and lower-roof requirements to the original 3D samples.
    (index,) = np.nonzero(positive)
    if len(index) < 16:
        return
    across, up, heights = v[index], u[index], y[index]
    choices = []
    for slope in [0.46, 0.58, 0.71, 0.83, 0.95, 1.07, 1.18]:
        left = high_bins(heights - slope * across)
        right = high_bins(heights + slope * across)
        if not len(left) or not len(right):
            continue
        ridge = (left[:, None] + right[None, :]) * 0.5
        centres = (right[None, :] - left[:, None]) * (0.5 / slope)
        mask = (
            (ridge > crest - 2.18)
            & (ridge < crest - 0.08)
            & (centres > across.min() + 0.32)
            & (centres < across.max() - 0.32)
        )
        for x, peak in zip(centres[mask], ridge[mask]):
            t = across - x
            delta = np.abs(heights - peak + slope * np.abs(t))
            good = (delta < 0.144) & (np.abs(t) < 2.17) & (up > (peak - crest) / grade - 5.3)
            a, b = (good & (t < -0.038)).sum(), (good & (t > 0.038)).sum()
            if min(a, b) < 7 or a + b < 16:
                continue
            if np.ptp(up[good]) < 0.83 or np.ptp(t[good]) < 0.92:
                continue
            if np.ptp(up[good]) > 4.8:
                continue
            score = a + b + min(a, b) * 1.74 - np.sum(delta[good]) * 2.2
            choices.append((score, x, index[good]))
    seen = []
    for _, x, q in sorted(choices, key=lambda m: -m[0]):
        if any(abs(x - x0) < 1.67 for x0 in seen):
            continue
        seen.append(x)
        yield q


def boundary(value, mask, lower):
    # Estimate a discontinuity at each outside edge, between the last
    # return from the lower sheet and the first on the upper one.
    near = np.min(value[mask])
    before = value[lower & (value < near)]
    return near - 0.5 * (min(0.19, near - before.max()) if len(before) else 0.12)


def boundary_fit(u, t, h, y, levels, train, a, w):
    # Search between adjacent returns at each discontinuity. A point
    # near the front can straddle wall and roof. A single such return
    # should not shift the entire plane across its lower roof.
    m = train & (u > a - 0.35) & (np.abs(t) < w + 0.29) & (levels > h + 0.15)
    depth, side = u[m], np.abs(t[m])

    def steps(vec, x, limit):
        q = np.unique(vec[np.abs(vec - x) < limit])
        if len(q) < 2:
            return np.array([x])
        return np.unique(np.r_[x, 0.5 * (q[1:] + q[:-1])])

    front = steps(depth, a, 0.32)
    half = steps(side, w, 0.226)
    prior = np.abs(y[m] - h[m])
    after = np.abs(y[m] - levels[m])
    gain = np.clip(prior - after, -0.71, 0.71)
    # Keep equal support in both directions. Penalise poorly constrained
    # jumps across a gap in the samples by one typical high return.
    score = ((depth >= front[:, None]) * gain) @ (side[:, None] <= half)
    score -= np.abs(front[:, None] - a) * 2.35 + np.abs(half - w) * 3.46
    i, j = np.unravel_index(np.argmax(score), score.shape)
    return round(float(front[i]), 2), round(float(half[j]), 2)


def section(xy, y, h, groups, frame, height, outline, counts, alternate):
    normal, k, grade, crest = frame
    along = np.array([-normal[1], normal[0]])
    u, v = xy @ normal - k, xy @ along
    parent = crest + grade * u
    train = groups < 3
    residual = y - h
    valid = (np.abs(parent - h) < 0.011) & (u < -0.13)
    positive = train & valid & (residual > 0.4) & (residual < 3.5) & (y < crest + 0.14)

    candidates = []
    seeds = projected(u, v, y, positive, crest, grade) if alternate else clusters(xy, positive)
    for q in seeds:
        if np.ptp(v[q]) < 0.92 or np.ptp(v[q]) > 4.7 or np.ptp(u[q]) < 0.82 or np.ptp(u[q]) > 4.8:
            counts["extent"] += 1
            continue

        # A dormer ridge runs across the main pitch. Fit two opposing
        # slopes with a horizontal ridge. A step, vent or tilted array
        # cannot explain the two required gradients.
        p = np.median(v[q]), np.quantile(y[q], 0.96) + 0.05, 0.8
        centre, peak, pitch = least_squares(
            lambda a: a[1] - a[2] * np.abs(v[q] - a[0]) - y[q],
            p,
            loss="soft_l1",
            f_scale=0.051,
            max_nfev=24,
        ).x

        if not (0.41 < pitch < 1.22 and peak < crest - 0.12 and peak > crest - 2.1):
            counts["pitch"] += 1
            continue
        # Fit the centre of both faces free of mixed edge returns.
        for tolerance in [0.165, 0.105]:
            clean = q[np.abs(y[q] - (peak - pitch * np.abs(v[q] - centre))) < tolerance]
            if len(clean) < 16:
                break
            centre, peak, pitch = least_squares(
                lambda a: a[1] - a[2] * np.abs(v[clean] - a[0]) - y[clean],
                [centre, peak, pitch],
                loss="soft_l1",
                f_scale=0.036,
                max_nfev=14,
            ).x
        if not (0.41 < pitch < 1.22 and peak < crest - 0.12 and peak > crest - 2.1):
            counts["pitch"] += 1
            continue
        centre = round(float(centre), 2)
        top = round(float(peak), 2)
        pitch = round(float(pitch), 2)
        t = v - centre
        levels = top - pitch * np.abs(t)
        inliers = q[np.abs(levels[q] - y[q]) < 0.122]

        if len(inliers) < max(16, 0.628 * len(q)):
            counts["planes"] += 1
            continue
        both = True
        for side in (-1, 1):
            sample = inliers[side * t[inliers] > 0.035]
            if len(sample) < 7 or np.ptp(u[sample]) < 0.67 or np.ptp(v[sample]) < 0.29:
                both = False
                break
            basis = np.column_stack((u[sample], t[sample], np.ones(len(sample))))
            dv, dt, _ = np.linalg.lstsq(basis, y[sample], rcond=None)[0]

            if abs(dv) > 0.131 or abs(dt + side * pitch) > 0.197:
                both = False
                break
        if not both:
            counts["paired"] += 1
            continue

        # All thresholds above and boundary refinements below are blind
        # to groups three and four.
        base_ok = valid & train & (np.abs(residual) < 0.35)
        raw = max(abs(t[inliers]))
        a = boundary(u, inliers, base_ok & (np.abs(t) < 0.81 * raw))
        apron = base_ok & (u > a) & (u < a + 0.77)
        left = -boundary(t, inliers, apron)
        right = -boundary(-t, inliers, apron)
        width = round(float((left + right) * 0.5), 2)
        # Beyond the ridge the opposite face falls below this same apex.
        # Those low returns belong to a different slope and cannot locate
        # the margins of the projection on this one.
        a, width = boundary_fit(u, t, h, y, levels, train & valid, a, width)
        if abs(right - left) > 0.36:
            counts["asymmetric"] += 1
            continue
        candidates.append((a, width, top, pitch, centre))

    for a, width, top, pitch, centre in candidates:
        # Repeated projections on one plane can share their section.
        # Three or more independently fitted peaks are required.
        siblings = [
            row[:4]
            for row in candidates
            if abs(row[0] - a) < 0.23
            and abs(row[1] - width) < 0.24
            and abs(row[2] - top) < 0.095
            and abs(row[3] - pitch) < 0.14
        ]
        if len(siblings) >= 3:
            a, width, top, pitch = np.round(np.median(siblings, axis=0), 2)
        t = v - centre
        levels = top - pitch * np.abs(t)
        high, foot = top - pitch * width, crest + grade * a
        tip, tail = (top - crest) / grade, (high - crest) / grade

        if (
            not 0.56 < width < 2.1
            or not 0.68 < high - foot < 2.31
            or not 0.87 < tail - a
            or not 1.51 < tip - a < 5.17
        ):
            counts["size"] += 1
            continue

        pos = np.array([[a, -width], [tail, -width], [tip, 0], [tail, width], [a, width]])
        xz = (pos[:, :1] + k) * normal + (pos[:, 1:] + centre) * along
        # Seating includes the entire valley and the eave ends, not
        # just the three points of a fitted front triangle.
        if not sh.contains(outline, sh.Polygon(xz)):
            counts["footprint"] += 1
            continue
        probes = np.vstack((xz, 0.5 * (np.roll(xz, 1, axis=0) + xz), xz.mean(axis=0)))
        if np.max(np.abs(height(probes) - (crest + grade * (probes @ normal - k)))) > 0.022:
            counts["edge"] += 1
            continue

        before = train & (u > a - 0.72) & (u < a - 0.07) & (np.abs(t) < width - 0.02)
        side = train & (u > a) & (u < tail) & (np.abs(t) > width + 0.06) & (np.abs(t) < width + 1.05)
        wings = [before, side & (t < 0), side & (t > 0)]

        if any(m.sum() < 3 or np.median(abs(residual[m])) > 0.326 for m in wings):
            counts["lower"] += 1
            continue

        changed = (u >= a) & (u < tip) & (np.abs(t) < width) & (levels > h + 0.1)

        def stats(mask):
            index = mask & changed
            n = int(index.sum())
            m = int(min((index & (t > 0)).sum(), (index & (t < 0)).sum()))
            if not n:
                return [0, 0, 0, 0, 0, 0]
            old = np.abs(y[index] - h[index])
            new = np.abs(y[index] - levels[index])
            return [
                n,
                m,
                round(float(old.mean()), 4),
                round(float(new.mean()), 4),
                round(float((new < 0.158).mean()), 4),
                round(float(np.median(new)), 4),
            ]

        fit = stats(train)
        check = stats(groups == 3)
        core = (u > a + 0.18) & (np.abs(t) < width - 0.16) & (levels > h + 0.15)
        face = stats(train & core)
        verify = stats((groups == 3) & core)

        # Returns near a soffit can include wall and sheet. Require
        # the interior of both faces as well as the complete footprint.
        if (
            fit[0] < 23
            or fit[1] < 8
            or fit[3] > 0.21
            or fit[2] - fit[3] < 0.51
            or fit[4] < 0.78
            or fit[5] > 0.077
            or face[0] < 14
            or face[1] < 5
            or face[3] > 0.121
            or face[4] < 0.846
        ):
            counts["train"] += 1
            continue
        if (
            check[0] < 7
            or check[1] < 2
            or check[3] > 0.23
            or check[2] - check[3] < 0.42
            or check[4] < 0.721
            or check[5] > 0.108
            or verify[0] < 4
            or verify[1] < 1
            or verify[3] > 0.159
            or verify[4] < 0.74
        ):
            counts["guard"] += 1
            continue
        xy0 = (a + k) * normal + centre * along
        angle = round(np.arctan2(normal[1], normal[0]) * 720 / np.pi)
        profile = [round(q * 100) for q in [*xy0, width, top, pitch, grade, foot]]
        profile.insert(2, angle)
        counts["accepted"] += 1
        yield profile, sh.Polygon(xz), fit, check, stats(groups == 4)


def trial(record, cloud, counts):
    _, ring, (tile, key, stamp, drop, r) = record
    xy = cloud[:, :2] * 0.001
    y = cloud[:, 2] * 0.001
    height, directions = clouds.roof(ring, drop, r)
    h = height(xy)
    groups = clouds.groups(xy)
    outline = sh.Polygon(ring).buffer(-0.224)
    if outline.is_empty:
        return
    picks = []
    for alternate in (False, True):
        if picks:
            break
        for frame in directions:
            for q in section(xy, y, h, groups, frame, height, outline, counts, alternate):
                if any(q[1].distance(q0[1]) < 0.43 for q0 in picks):
                    counts["collision"] += 1
                    continue
                picks.append(q)
                if alternate:
                    counts["by section"] += 1
    if picks:
        return [tile, key, r[0], stamp, [p[0] for p in picks], [p[2:] for p in picks]]


def run(args):
    counts = Counter()
    with args.output.open("w") as target:
        for tile, rows in sorted(clouds.survey(args.sites).items()):
            path = args.cache / (tile + ".npz")
            with np.load(path) as arrays:
                for row in rows:
                    fid = str(row[2][-1][0])
                    if fid not in arrays:
                        continue
                    counts["trial"] += 1
                    result = trial(row, arrays[fid], counts)
                    if result:
                        counts["buildings"] += 1
                        print(json.dumps(result, separators=(",", ":")), file=target)
    print(counts)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for name in ["sites", "cache", "output"]:
        parser.add_argument(name, type=Path)
    run(parser.parse_args())
