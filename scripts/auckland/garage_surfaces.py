"""Fit a low roof from the 2016–18 and 2024 DSMs or independent laser observations."""

import numpy as np
import shapely as sh


def frame(r):
    q = np.array(r[1]).reshape(-1, 2) / 10
    c = q.mean(axis=0)
    delta = q - np.roll(q, 1, axis=0)
    j = np.argmax(np.linalg.norm(delta, axis=1))
    axis = delta[j] - delta[j - 2]
    u, v = axis / np.linalg.norm(axis)
    if u < 0:
        u, v = -u, -v
    A = np.array([[u, v], [-v, u]])
    return q, c, A


def surface(uv, planes):
    return (uv @ planes[:, :2].T + planes[:, 2]).min(axis=1)


def robust(X, h, scale, norm=0):
    w = np.ones(len(h))
    for _ in range(5):
        XX = X.T * w
        g = XX @ X
        if norm:
            g[0, 0] += norm
        try:
            v = np.linalg.solve(g, XX @ h)
        except np.linalg.LinAlgError:
            return
        w = scale / np.maximum(scale, np.abs(X @ v - h))
    return v


def possibilities(uv, h, outline, tol):
    u, v = uv.T
    ones = np.ones_like(u)
    # Plane with one fall, or flat.
    m = robust(np.column_stack([u, v, ones]), h, tol)
    if m is not None:
        s = np.linalg.norm(m[:2])
        if s < 0.305:
            yield 'slope', m[None, :]
    yield 'flat', np.array([[0, 0, np.median(h)]])
    for j in [1, 0]:
        a, b = uv[:, 1 - j], uv[:, j]
        half = np.ptp(outline[:, j]) * 0.5
        if half > 5.6 or np.ptp(a) < 1.5 or np.ptp(b) < half * 1.06:
            continue
        if j == 0 and half > 0.70 * np.ptp(outline[:, 1]):
            continue
        for offset in [0, -0.12 * half, 0.12 * half]:
            t = b - offset
            if min(sum(t < -0.25), sum(t > 0.25)) < 4:
                continue
            # Include a weak along-ridge fall to account for settlement.
            m = robust(np.column_stack([a, -abs(t), ones]), h, tol, len(a) * 0.8)
            if m is None:
                continue
            du, s, y = m
            if not (0.092 < s < 0.69 and abs(du) < min(0.068, s * 0.285)):
                continue
            if j:
                yield 'gable', np.array([[du, s, y - s * offset], [du, -s, y + s * offset]])
            else:
                yield 'gable', np.array([[s, du, y - s * offset], [-s, du, y + s * offset]])


def best(uv, h, outline, tol=0.066):
    top = 1e6
    winner = None
    for kind, P in possibilities(uv, h, outline, tol):
        err = abs(surface(uv, P) - h)
        tail = np.minimum(err, tol * 3)
        penalty = {'flat': 0.0, 'slope': 0.011, 'gable': 0.017}[kind]
        s = tail.mean() + 0.23 * tail.std() + penalty
        if s < top:
            top = s
            winner = kind, P, err
    return winner


def planes(axes, outline, P):
    k = np.arange(31) / 30
    xy = outline @ axes
    foot = surface(outline, P)
    wall = min(int(foot.min() * 10 + 0.10), int(foot.mean() * 10))
    edge = (
        outline[:, None, :] + (np.roll(outline, -1, axis=0) - outline)[:, None, :] * k[None, :, None]
    )
    peak = max(surface(edge.reshape(-1, 2), P).max(), surface(np.zeros((1, 2)), P)[0])
    if len(P) == 2:
        # The summit of the two clipped planes lies at an endpoint of the seam.
        deltas = outline @ (P[0, :2] - P[1, :2]) + P[0, 2] - P[1, 2]
        for i, delta in enumerate(deltas):
            if delta * deltas[i - 1] < 0:
                x = outline[i] + (outline[i - 1] - outline[i]) * delta / (delta - deltas[i - 1])
                peak = max(peak, surface(x[None, :], P)[0])
    # A sub-20 cm rise should still use the measured pitch in both meshes.
    crest = round(peak * 10)
    wall = min(wall, crest - 2)
    if wall < 21 and foot.min() >= 2.06 and crest >= 23:
        wall = 21
    gradient = P[:, :2] @ axes
    bias = P[:, 2] - wall * 0.1 + gradient @ xy.min(axis=0)
    coeff = np.rint(1e4 * np.column_stack([gradient, bias])).astype(int).ravel().tolist()
    return wall, crest, [-32768, round((peak - 0.1 * wall) * 1000), len(P), *coeff, 2 ** len(P) - 1]


def geometry_stamp(r):
    code = 2166136261
    for v in (
        r[2],
        len(r[1]),
        *r[1],
        *r[3:5],
        *r[6:9],
        len(r[12]) if len(r) > 12 else 0,
        *(r[12] if len(r) > 12 else []),
        0,
    ):
        code = ((code ^ v) * 16777619) & 0xFFFFFFFF
    return code


def observations(row, sample):
    key, r, _, _ = row
    rows, allxy = sample
    q, c, A = frame(r)
    world = c + np.array(key.split('_'), float) * 1200
    poly = sh.Polygon(q - c)
    match = np.where((abs(allxy[:, 0] - world[0]) < 14) & (abs(allxy[:, 1] - world[1]) < 14))[0]
    xy = allxy[match] - world
    edge = sh.contains_xy(poly.buffer(-0.18), *xy.T)
    raw = rows[match[edge]]
    h = raw['y'] / 1000 - r[2] / 10
    uv = xy[edge] @ A.T
    return r, (q - c) @ A.T, uv, h, raw


def grid_fit(row, grid, *, clear=False):
    key, r, l, u = row
    q, c, A = frame(r)
    outline = (q - c) @ A.T
    polygon = sh.Polygon(q - [l, u])
    if polygon.area / polygon.minimum_rotated_rectangle.area < 0.924:
        return 'skew'
    z, x = np.where(
        sh.contains_xy(polygon.buffer(-0.26), 0.5 + np.arange(24), 0.5 + np.arange(24)[:, None])
    )
    if len(x) < 14:
        return 'count'
    uv = (np.column_stack([x + l + 0.5, z + u + 0.5]) - c) @ A.T
    d, g, o, R, G, B = grid[:, z, x].astype(float)
    d, g, o = d / 100, g / 100, o / 100
    green = (G > R + 6) & (G > B + 6) & (G > 42) & (G > 1.073 * R)
    valid = (d >= 1.87) & (d <= 3.91) & (d - g > 1.85) & (d - g < 4.32)
    prior = (o >= 1.87) & (o <= 3.91)
    agree = valid & prior & (abs(o - d) < 0.225)
    # Ordinary sheds have weaker evidence of a bad original roof than
    # the over-height group. Require strong, clear coverage in both years.
    if clear and (
        len(x) < 17 or sum(agree) < 14 or agree.mean() < 0.76 or green.mean() > 0.17
        or valid.mean() < 0.90 or prior.mean() < 0.86 or not (R + G + B).any()
    ):
        return 'obscured'
    if np.mean(d < 1.695) > 0.053 or np.mean(o < 1.7) > 0.17:
        return 'blank'
    if np.percentile(abs(g), 85) > 0.64 or np.ptp(g) > 0.92:
        return 'step'
    if sum(agree) < 8 or agree.mean() < 0.29:
        return 'coverage'
    if max(valid.mean(), prior.mean()) < 0.74 or min(valid.mean(), prior.mean()) < 0.37:
        return 'paired'
    if np.mean(green[agree]) > 0.345 or np.mean(green) > 0.72:
        return 'colour'
    if np.ptp(d[agree]) > 1.51:
        return 'range'
    higher = (~valid) & (d > 3.91)
    # A uniformly high, new observation may be changed construction.
    if sum(higher) >= 6 and np.ptp(d[higher]) < 1.06 and np.mean(green[higher]) < 0.38:
        return 'upper'
    # Keep complete spatial footprints independent of the date split.
    check = (x + 3 * z) % 5 == 1
    train = ~check
    if sum(valid & check) < (3 if clear else 2) or sum(agree & train) < 6:
        return 'small'
    ix = np.concatenate([uv[valid & train], uv[prior & train]])
    h = np.r_[d[valid & train], o[prior & train]]
    if np.any(np.ptp(ix, 0) / np.ptp(outline, 0) < 0.577):
        return 'short'
    kind, P, err = best(ix, h, outline)
    if np.quantile(err, 0.8) > 0.135 or np.median(err) > 0.075:
        return 'fit'
    pred = surface(uv, P)
    # The returns that are low in both years form the core of the roof.
    gap = abs(pred - d)
    if (
        np.quantile(gap[valid & train], 0.75) > 0.153
        or np.quantile(abs(pred - o)[prior & train], 0.84) > 0.168
        or np.max(gap[agree & train]) > 0.298
    ):
        return 'annual'
    good = agree & train & (gap < 0.18)
    if np.any(np.ptp(uv[good], 0) / np.ptp(outline, 0) < 0.45):
        return 'core'
    if len(P) == 2:
        side = np.argmin(ix @ P[:, :2].T + P[:, 2], axis=1)
        if min(np.bincount(side[err < 0.143], minlength=2)) < 4:
            return 'pitch'
    elif kind == 'slope' and np.linalg.norm(P[0, :2]) > 0.132:
        if np.min(abs(P[0, :2])) > 0.059:
            return 'angle'
    y = surface(outline, P)
    if y.min() < 2.09 or y.max() > 3.96:
        return 'height'
    w, p, F = planes(A, outline, P)
    if w < 21 or p > 45 or (not clear and p >= r[4] - 3):
        return 'size'
    if F[1] < 118 or w < 22 and r[3] > 22 and min(y) < 2.12:
        return 'shallow'
    # Reject inconsistent observations on independent grid cells.
    hold = valid & check
    if gap[hold].mean() > 0.142 or gap[hold].max() > 0.319:
        return 'held'
    if sum(prior & check) >= 2 and np.median(abs(pred - o)[prior & check]) > 0.163:
        return 'older'
    if clear and (gap[hold].mean() > 0.113 or gap[hold].max() > 0.226):
        return 'spread'
    if clear and kind == 'flat' and r[3] == r[4] and abs(p - r[4]) < 3:
        return 'flat'
    data = [
        [int(x[k]) + l + 0.5, int(z[k]) + u + 0.5, round(d[k] + r[2] / 10, 3)]
        for k in np.where(hold)[0]
    ]
    return (
        key,
        r[0],
        geometry_stamp(r),
        [w, p, F],
        data,
        [kind, int(sum(good)), int(sum(higher)), round(np.mean(gap[hold]), 4)],
    )


def point_fit(row, grid, tiles, old=None):
    key, r, l, u = row
    sid = r[0]
    _, outline, uv, y, s = observations(row, tiles)
    if len(y) < 116:
        return 'data'
    q, c, A = frame(r)
    poly = sh.Polygon(q - [l, u])
    if poly.area / poly.minimum_rotated_rectangle.area < 0.911:
        return 'skew'
    inner = sh.contains_xy(poly.buffer(-0.38), 0.5 + np.arange(24), 0.5 + np.arange(24)[:, None])
    rows, col = np.where(inner)
    olduv = (np.column_stack([col + l + 0.5, rows + u + 0.5]) - c) @ A.T
    d, g, o = grid[:3, inner].astype(float) * 0.01
    if len(g) < 7 or min(o) < -15 or np.percentile(abs(g), 85) > 0.73:
        return 'terrain'
    # Independent flight when there is more than one comparably dense strip.
    last = (s['flag'] % 17 == 0) & ~np.isin(s['cls'], [7, 18])
    low = (y >= 1.88) & (y <= 4.04) & last
    interior = sh.contains_xy(sh.Polygon(outline).buffer(-0.78), *uv.T)
    if sum(last & interior & (y < 1.695)) > max(3, sum(low & interior) * 0.095):
        return 'open'
    if sum(low) < 63:
        return 'low'
    high = y > 4.1
    tree = (s['flag'] // 16 >= 2) | (s['cls'] == 5)
    if sum(high) > len(y) * 0.13 and sum(high & tree) < 0.68 * sum(high):
        return 'tall'
    if sum(low) < len(y) * 0.055:
        return 'thin'
    groups, ns = np.unique(s['src'][low], return_counts=True)
    eligible = groups[(ns >= 19) & (ns <= sum(ns) * 0.47)]
    if len(eligible):
        check = s['src'] == eligible[-1]
        test = 'flight'
    else:
        check = (np.floor(2 * uv[:, 0]) + 2 * np.floor(2 * uv[:, 1])) % 5 == 1
        test = 'strip'
    if sum(low & check) < 12:
        return 'small'
    if sum(low & ~check) < 41:
        return 'train'
    # Where most rays are occluded, use the earlier cloud for geometry.
    if old:
        _, _, base, h_old, rec = observations(row, old)
        active = (h_old >= 1.88) & (h_old <= 4.04) & (rec['flag'] % 17 == 0) & (rec['cls'] == 6)
        if sum(active) < 54:
            return 'earlier'
        reserve = active & ((np.floor(2 * base[:, 0]) + 2 * np.floor(2 * base[:, 1])) % 5 == 1)
        if reserve.sum() < 9:
            return 'early-test'
        xy, H = base[active & ~reserve], h_old[active & ~reserve]
        test = 'date'
        check = np.ones_like(check)
    else:
        xy, H = uv[low & ~check], y[low & ~check]
        # Use returns nearest the low surface within each small neighbourhood.
        # Multiple echoes above 3 m often include a few low hanging leaves.
        bins = (np.floor(xy[:, 0] * 1.8) * 64 + np.floor(xy[:, 1] * 1.8)).astype(int)
        idx = np.unique(bins, return_inverse=True)[1]
        floors = np.full(idx.max() + 1, 99.0)
        np.minimum.at(floors, idx, H)
        agree = H - floors[idx] < 0.36
        xy, H = xy[agree], H[agree]
        if len(H) < 37:
            return 'scatter'
    kind, P, error = best(xy, H, outline, 0.047)
    fitted = error < 0.115
    if sum(fitted) < 35 or np.median(error) > 0.061 or np.mean(fitted) < 0.741:
        return 'fit'
    width = np.ptp(xy[fitted], 0) / np.ptp(outline, 0)
    if min(width) < 0.535:
        return 'extent'
    if len(P) == 2:
        side = np.argmin(xy @ P[:, :2].T + P[:, 2], axis=1)
        if min(np.bincount(side[fitted], minlength=2)) < 10:
            return 'pitch'
    elif kind == 'slope' and np.linalg.norm(P[0, :2]) > 0.129 and min(abs(P[0, :2])) > 0.071:
        return 'angle'
    height = surface(outline, P)
    if height.min() < 2.06 or height.max() > 4.13:
        return 'height'
    # Verify independent ground-relative DSM support across the inferred roof,
    # including a prior date when available.
    expected = surface(olduv, P)
    support = (abs(o - expected) < 0.254) | (abs(d - expected) < 0.189)
    if sum(support) < 5 or np.mean(support) < 0.285:
        return 'grid'
    width = np.ptp(olduv[support], 0) / np.ptp(outline, 0)
    if min(width) < 0.387:
        return 'range'
    w, h, F = planes(A, outline, P)
    if w < 21 or h > 46 or h >= r[4] - 3:
        return 'size'
    # Test the lower band before isolating any one pulse on it.
    reserved = check & low
    gap = abs(surface(uv, P) - y)
    err = gap[reserved]
    probed = reserved & (gap < 0.298)
    summary = [len(err), int(sum(probed)), round(np.median(err), 4), round(np.percentile(err, 78), 4)]
    if old:
        match = reserved & (gap < 0.186)
        independent = abs(surface(base[reserve], P) - h_old[reserve])
        if (
            independent.mean() > 0.088
            or max(independent) > 0.193
            or sum(match) < 46
            or sum(match) < sum(reserved) * 0.454
            or sum(match & (s['cls'] == 6)) < 10
            or len(np.unique(s['src'][match])) < 2
        ):
            return 'date-change'
        z = np.column_stack([base[reserve] @ A + c, h_old[reserve] + r[2] * 0.1])
        return (
            key,
            sid,
            geometry_stamp(r),
            [w, h, F],
            z.round(4).tolist(),
            [kind, test, int(sum(fitted)), *summary],
        )
    if summary[2] > 0.119 or summary[3] > 0.23 or sum(probed) < 11:
        return 'guard'
    # Keep the count and quantiles for the complete low band in the report.
    # The geometry check uses the dominant surface below the leaves.
    xz = uv[probed] @ A + c
    z = np.column_stack([xz, y[probed] + r[2] * 0.1])
    return (
        key,
        sid,
        geometry_stamp(r),
        [w, h, F],
        z.round(4).tolist(),
        [kind, test, int(sum(fitted)), *summary],
    )
