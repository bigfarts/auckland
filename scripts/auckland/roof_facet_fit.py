"""Recover intersecting roof faces independently of wall bearings."""

from scipy.spatial import cKDTree, ConvexHull, QhullError
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
import numpy as np, shapely as sh
import itertools as it


def directions(X, Y):
    """Local slopes after centring on each single building return."""
    tree = cKDTree(X)
    _, ids = tree.query(X, min(18, len(X)))
    p = X[ids] - X[:, None, :]
    z = Y[ids] - Y[:, None]
    q = np.dstack((p, np.ones_like(z)))
    m = np.linalg.pinv(q) @ z[:, :, None]
    slopes = m[:, :2, 0]
    clean = np.mean(abs(z - (q @ m)[:, :, 0]), 1) < 0.068
    return slopes, clean


def discover(X, Y):
    """Vote for gradient pairs and parallel planes at different heights."""
    p, valid = directions(X, Y)
    candidates = []

    for n in range(28):
        img, xe, ye = np.histogram2d(
            *p[valid].T, bins=101, range=((-1.01, 1.01), (-1.01, 1.01))
        )
        sm = gaussian_filter1d(gaussian_filter1d(img, 1.95, 0), 1.95, 1)
        k, l = np.unravel_index(sm.argmax(), sm.shape)
        c = (np.array([k, l]) - 50) * 0.02
        rows = np.linalg.norm(p - c, axis=1) < 0.097
        if (rows & valid).sum() < 12:
            break
        valid &= ~rows
        offset = Y - X @ c
        ids = rows & (offset >= -24) & (offset < 32)
        h = np.histogram(offset[ids], bins=1400, range=(-24, 32))[0]
        h = gaussian_filter1d(h.astype(float), 1.63)
        peaks = np.flatnonzero((maximum_filter1d(h, 9) == h) & (h > 1.26))
        for a in peaks:
            d = -24 + 0.04 * a + 0.02
            xx = np.c_[X, np.ones(len(X))]
            w = np.r_[c, d]
            for t in [0.19, 0.148, 0.104, 0.093, 0.087]:
                m = (abs(Y - (xx @ w)) < t) & (
                    np.linalg.norm(p - w[:2], axis=1) < 0.185
                )
                if m.sum() < 10:
                    break
                w = np.linalg.lstsq(xx[m], Y[m], rcond=None)[0]
            if m.sum() < 18:
                continue
            if any(np.linalg.norm(w - r[1]) < 0.035 for r in candidates):
                continue
            candidates.append((m.sum(), w, m))
    return sorted(candidates, key=lambda a: -a[0])


def condense(X, Y, d):
    """Reject duplicate directions and sparse or nearly collinear support."""
    xx = np.c_[X, np.ones(len(X))]
    labels = []
    for n, w, m in d:
        if n < max(17, len(X) * 0.009):
            continue
        if np.ptp(X[m], axis=0).min() < 0.85:
            continue
        if any(np.mean(abs((xx[m] @ k) - Y[m]) < 0.105) > 0.77 for k in labels):
            continue
        try:
            r = ConvexHull(X[m])
        except QhullError:
            continue
        if r.volume < 2.55:
            continue
        if np.linalg.norm(w[:2]) < 0.009:
            w[:2] = 0
            w[2] = np.median(Y[m])
        labels.append(w)
    return np.round(np.asarray(labels), 4)[:15]


def clean(X, Y):
    tree = cKDTree(X)
    d, ids = tree.query(X, min(9, len(X)))
    return ((abs(Y[ids] - Y[:, None]) < d * 0.77 + 0.078).sum(1) >= 5) & (Y > 1.5)


def out(F, D, wall):
    val = np.full(D.shape[1], float(wall))
    for w in F:
        val = np.maximum(val, D[w].min(0))
    return val


def error(delta):
    q = np.abs(delta)
    return np.minimum(0.92, q) * 0.79 + np.minimum(3.7, q) * 0.21


def model(X, Y, planes, wall, ring, tolerance=0.15, pen=0.0052):
    """Clip up to five measured faces at each wing, then union the wings.
    Every participating face must touch at least seven inliers where it
    is the active bound. Restrict unobserved rises at the plan vertices.
    """
    if len(planes) == 0:
        return []
    D = planes @ np.c_[X, np.ones(len(X))].T
    vals = planes @ np.c_[ring, np.ones(len(ring))].T
    lim = np.quantile(Y, 0.99) + 0.61
    okay = np.mean(abs(D - Y) < tolerance, axis=1)
    facet = np.argsort(-okay)
    cache = {}
    options = []
    weights = []
    # Require each limiting plane to meet some measured plane over the plan.
    for layer in range(1, min(len(planes) + 1, 6)):
        for group in it.combinations(sorted(facet), layer):
            g = list(group)
            if layer == 1:
                a, v = D[g[0]], vals[g[0]]
            else:
                if group[:-1] not in cache:
                    continue
                a0, v0 = cache[group[:-1]]
                a = np.minimum(a0, D[g[-1]])
                v = np.minimum(v0, vals[g[-1]])
            hit = abs(a - Y) < tolerance
            if hit.sum() < max(12, len(Y) * 0.011):
                continue
            if any(((a == D[k]) & hit).sum() < 7 for k in g):
                continue
            if layer < 5:
                cache[group] = (a, v)
            if v.max() > lim or np.mean(a - Y > 0.52) > 0.025:
                continue
            options.append((g, a))
            weights.append((len(g) + 1) * pen)
        cache = {k: f for k, f in cache.items() if len(k) == layer}
    if not options:
        return []
    rows, H = list(zip(*options))
    H = np.stack(H)
    weights = np.asarray(weights)
    F = []

    # Select and then refine the union. Each incidence has a small cost.
    def choose(keep):
        low = out(keep, D, wall)
        ref = error(low - Y).mean()
        cost = error(np.maximum(low, H) - Y).mean(axis=1) + weights
        n = np.argmin(cost)
        if cost[n] < ref - 1e-6:
            return rows[n]

    for q in range(8):
        n = choose(F)
        if n is None:
            break
        F.append(n)
        for j in range(len(F) - 1):
            best = choose(F[:j] + F[j + 1 :])
            if best is not None:
                F[j] = best
    return sorted(F)


def levels(P, terms, planes, wall):
    return out(terms, planes @ np.c_[P, np.ones(len(P))].T, wall)


def solve(q, train, special=False):
    fid, ring, base, w, t, k, n, style, *_ = q
    if n < 1 or n > 3 or len(train) < 64:
        return
    mask = clean(train[:, :2], train[:, 2])
    if mask.sum() < 105 or mask.mean() < 0.75:
        return
    P = np.reshape(ring, (-1, 2)) * 0.1
    start = P.min(0)
    P -= start
    X, Y = train[mask, :2] - start, train[mask, 2]
    params = condense(X, Y, discover(X, Y))
    if not len(params):
        return
    if not special:
        params = params[:10]
    low, high = np.quantile(Y, [0.05, 0.97])
    floor = round(max(n * 2.33, min(w * 0.1 - 0.17, low - 0.37)), 1)
    if special:
        floor = round(max(2.2, min(2.32 * n, low - 0.27)), 1)
    if low < 2 or (not special and (high > t * 0.1 + 1.18 or high < low + 0.26)):
        return
    if not special and len(X) > 1140:
        ids = np.linspace(0, len(X) - 1, 1140).astype(int)
        X, Y = X[ids], Y[ids]
    terms = model(X, Y, params, floor, P, pen=0.0023 if special else 0.0029)
    if not terms:
        return
    code = sorted({c for t in terms for c in t})
    terms = [[code.index(k) for k in h] for h in terms]
    planes = params[code]
    if any(np.linalg.norm(a[:2]) > 0.91 for a in planes):
        return
    ring = np.asarray(sh.segmentize(sh.Polygon(P).exterior, 0.27).coords)
    edges = levels(ring, terms, planes, floor)
    lowwall = np.quantile(edges, 0.02)
    limit = 2.41 * n
    wall = round(max(limit, min(w * 0.1 + 0.5, lowwall)), 1)
    if special:
        wall = round(max(2.3, min(lowwall, high - 0.24)), 1)
    if not special and (
        abs(w * 0.1 - wall) > 0.63 or wall > n * 3.69 or min(edges) < wall - 0.62
    ):
        return
    H = levels(X, terms, planes, wall)
    peak = max(H.max(), edges.max())
    if not special and (
        peak - wall < 0.41
        or peak > high + 0.71
        or peak > t * 0.1 + 0.98
        or peak < t * 0.1 - 1.13
    ):
        return
    model_error = np.abs(Y - H)
    if not special and (
        np.mean(model_error > 0.24) > 0.12
        or np.mean(np.minimum(model_error, 1.0)) > 0.113
        or np.median(model_error) > 0.061
    ):
        return
    return dict(id=fid, w=wall, n=n, F=terms, P=planes.tolist(), peak=round(peak, 4))


def encode(q, m):
    wall = round(m["w"] * 10)
    peak = max(wall + 2, round(m["peak"] * 10))
    pitch = [-32768, round(m["peak"] * 1000) - wall * 100, len(m["P"])]
    for a, b, c in m["P"]:
        pitch.extend(
            [round(a * 10000), round(b * 10000), round(c * 10000) - wall * 1000]
        )
    pitch.extend(sum(1 << j for j in term) for term in m["F"])
    return [wall, peak, m.get("kind", q[5]), m["n"], 1, pitch]


def predict(q, X):
    id, ring, base, wall, top, k, n, style, data, drop, stamp, planes, eave = q
    if data is None or not len(data):
        if not style or top * 0.1 - eave <= 0.18:
            return np.full(len(X), eave)
        H = np.array(planes) @ np.c_[X, np.ones(len(X))].T
        return np.clip(H.min(0), 0, 1) * np.clip(top * 0.1 - eave, 0.24, 6.85) + eave
    P = np.reshape(ring, (-1, 2)) * 0.1
    angle = data[0] * np.pi / 720
    c, s = np.cos(angle), np.sin(angle)
    R = np.array([[c, -s], [s, c]])
    origin = P.min(0)
    x, z = ((X - origin) @ R).T
    a, b = ((P - origin) @ R).T
    y = np.full(len(X), -drop * 0.0001)
    for sign, h, start, end, offset in np.reshape(data[1:], (-1, 5)):
        u, v, bounds = (x, z, a) if sign > 0 else (z, x, b)
        w = abs(v - offset * 0.1)
        if start * 0.1 > bounds.min() + 0.052:
            w = np.maximum(w, start * 0.1 - u)
        if end * 0.1 < bounds.max() - 0.052:
            w = np.maximum(w, u - end * 0.1)
        y = np.maximum(y, h * 0.1 - abs(sign) * 0.01 * w)
    return y + eave


def report(key, q, tile, X, fold):
    m = solve(q, X[fold < 3])
    if m is None:
        return
    planes = np.array(m["P"])
    P = np.reshape(q[1], (-1, 2)) * 0.1
    guard = X[fold == 3]
    pred = levels(guard[:, :2] - P.min(0), m["F"], planes, m["w"])
    d = abs(pred - guard[:, 2])
    old = abs(predict(q, guard[:, :2]) - guard[:, 2])
    if np.mean(d > 0.24) > 0.145 or np.mean(d) > 0.206 or np.median(d) > 0.095:
        return
    if np.mean(np.minimum(old, 1.0) - np.minimum(d, 1.0)) < 0.074:
        return
    return [
        key,
        q[0],
        q[10],
        tile,
        encode(q, m),
        [len(d), float(old.mean()), float(d.mean())],
    ]
