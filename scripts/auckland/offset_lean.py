"""Check projected roof edges against public imagery, independently of the target.

All units are metres. Coordinates are viewer east, south and NZVD elevation.
Provide registered rasters with upper-left *corners* at origin and square
pixels. No I/O, downloads, dependence on viewer code or writes to the archive.

The vector returned is apparent east and south displacement per metre above
the local terrain. Forward-project a known roof eave into a photo with
    projected = measured_eave + slope * (eave_y - local_dtm)
It is not a physical translation, wall setback or camera calibration. A
single projected roof edge cannot establish the wall's position. Eaves can
overhang and relief in the orthomosaic changes across flight seams.

The DSM supplies the independent neighbourhood edges. Mask the target and
all possible moved positions before fitting. Black indicates a missing pixel.
"""

import cv2
import numpy as np
import shapely as sh


def raster_edges(h):
    """Sample fractional roof discontinuities on a 1 m DSM minus DTM."""
    # A genuine upper edge keeps similar heights along the eave and on
    # the interior side. The first unknown roof heights via local Sobel
    # allow a stable sub-cell normal even on differently oriented buildings.
    filter1 = cv2.GaussianBlur(h, (5, 5), 0.8)
    dx = cv2.Sobel(filter1, cv2.CV_32F, 1, 0)
    dy = cv2.Sobel(filter1, cv2.CV_32F, 0, 1)
    y, x = np.indices(h.shape, dtype=np.float32)
    rows = []
    for i in [0, 1]:
        for sign in [-1, 1]:

            def adj(a):
                return np.roll(a, -sign, i)

            lower = adj(h)
            gx, gy = dx + adj(dx), dy + adj(dy)
            norm = np.maximum(np.hypot(gx, gy), 1e-3)
            gx, gy = gx / norm, gy / norm
            # local central difference along the dominant grid axis
            a = x + sign * 0.5 * (i == 1)
            b = y + sign * 0.5 * (i == 0)

            def sample(r, t=0):
                return cv2.remap(h, a + r * gx + t * gy, b + r * gy - t * gx, cv2.INTER_LINEAR)

            inside = sample(1.24)
            outer = sample(-1.24)
            left = sample(1.2, 1)
            right = sample(1.2, -1)
            mask = (
                (h - lower > 1.68)
                & (h >= 2.18)
                & (h < 17)
                & (inside - outer >= 1.89)
                & (abs(h - inside) < 1.3)
                & (abs(left - inside) < 1.1)
                & (abs(right - inside) < 1.1)
                & ((gx if i == 1 else gy) * sign < -0.42)
            )
            mask[:3] = False
            mask[:, :3] = False
            mask[-3:] = False
            mask[:, -3:] = False
            if not mask.any():
                continue
            # Subcell estimate if one sample straddled the transition.
            at = np.clip(
                ((h + lower) - (inside + outer)) / np.maximum(1.3, inside - outer),
                -0.43,
                0.43,
            )
            a = a + 0.5 + at * sign * (i == 1)
            b = b + 0.5 + at * sign * (i == 0)
            rows.append(np.stack((a, b, h, gx, gy, np.zeros_like(h)), 2)[mask])
    if not rows:
        return np.empty((0, 6), "f4")
    return np.vstack(rows).astype("f4")


def gradients(photo, spacing, sigma):
    sm = cv2.GaussianBlur(photo.astype(np.float32), (5, 5), 0.7)
    patches = cv2.erode(np.any(photo > 0, axis=-1).astype("u1"), np.ones((5, 5), "u1"))
    dx = cv2.Sobel(sm, cv2.CV_32F, 1, 0) / 8
    dy = cv2.Sobel(sm, cv2.CV_32F, 0, 1) / 8
    xx = np.sum(dx * dx, axis=-1)
    yy = np.sum(dy * dy, axis=-1)
    xy = np.sum(dx * dy, axis=-1)
    p = xx + yy + 1
    m = np.minimum(np.sqrt(p) * 0.067, 1.6) * patches / p
    strength = cv2.GaussianBlur(np.stack((xx * m, yy * m, xy * m), 2), (0, 0), sigma / spacing)
    # Need a valid image neighbourhood in every direction of displacement.
    valid = cv2.distanceTransform(patches, cv2.DIST_L2, 5) * spacing
    return strength, valid


def sample_scores(ed, field, offset, spacing):
    x, y = ed[:, 3:5].T
    weights = np.stack((x * x, y * y, 2 * x * y), axis=1)
    groups = []
    for trial in np.array_split(offset, len(offset) // 160 + 1):
        xy = (ed[None, :, :2] + ed[None, :, 2:3] * trial[:, None, :]) / spacing - 0.5
        values = cv2.remap(field, xy.astype(np.float32), None, cv2.INTER_LINEAR)
        groups.append(np.einsum("nik,ik->ni", values, weights))
    return np.concatenate(groups)


def fit(ed, photo, spacing, origin, exclude, centre, R=38, sigma=0.37, minimum=55):
    if len(ed) == 0:
        return
    field, valid = gradients(photo, spacing, sigma)
    ix = np.floor(ed[:, :2] / spacing).astype(int)
    xy = ed[:, :2] + origin
    dist = np.linalg.norm(xy - centre, axis=1)
    keep = (valid[ix[:, 1], ix[:, 0]] > ed[:, 2] * 0.45 + 1.0) & (dist < R)
    keep &= ~sh.contains_xy(exclude, xy[:, 0], xy[:, 1])
    if keep.sum() < minimum:
        return
    xy = xy[keep]
    dist = dist[keep]
    ed = ed[keep]
    w = np.exp(-0.5 * (dist / (R * 0.48)) ** 2) * (1 - 0.7 * ed[:, 5])
    normals = ed[:, 3:5]
    axes = np.linalg.eigvalsh((normals.T * w) @ normals) / w.sum()
    if axes[0] < 0.12:
        return
    grid = np.arange(-0.56, 0.58, 0.04, dtype=np.float32)
    alpha = np.stack(np.meshgrid(grid, grid), axis=2).reshape(-1, 2)
    E = sample_scores(ed, field, alpha, spacing)
    z = E @ w
    k = alpha[z.argmax()]
    gap = z.max() / (z[np.linalg.norm(alpha - k, axis=1) > 0.16].max() + 1e-6) - 1
    board = (np.floor(xy[:, 0] / 8) + np.floor(xy[:, 1] / 8)) % 2
    a = E @ (w * board)
    b = z - a
    split = max(np.linalg.norm(alpha[i.argmax()] - k) for i in (a, b))
    close = E @ (w * (dist < R * 0.63))
    near = np.linalg.norm(alpha[close.argmax()] - k)
    null = z[np.argmin(np.linalg.norm(alpha, axis=1))]
    trial = k + np.stack(
        np.meshgrid(np.arange(-0.04, 0.05, 0.01), np.arange(-0.04, 0.05, 0.01)), axis=2
    ).reshape(-1, 2).astype(np.float32)
    q = sample_scores(ed, field, trial, spacing) @ w
    delta = trial[q.argmax()]
    return dict(
        dx=delta[0],
        dz=delta[1],
        gap=gap,
        split=split,
        near=near,
        n=len(ed),
        ratio=axes[0],
        z=(z.max() - z.mean()) / max(z.std(), 0.0001),
        gain=z.max() / (null + 0.0001) - 1,
        mean_h=np.average(ed[:, 2], weights=w),
        max_h=np.percentile(ed[:, 2], 90),
    )


def walls(p, h, origin, shift):
    # Point order is clockwise in the local survey so compute the sign.
    d = np.roll(p, -1, axis=0) - p
    w = np.linalg.norm(d, axis=1)
    outward = np.sign(np.sum(d[:, 1] * p[:, 0] - d[:, 0] * p[:, 1]))
    rows = []
    for k, (xy, u, L) in enumerate(zip(p, d, w)):
        if L < 2.66:
            continue
        u = u / L
        n = np.array([u[1], -u[0]]) * outward
        t = np.linspace(0.72, L - 0.72, int(np.ceil((L - 1.44) / 0.64)) + 1)
        q = xy + np.outer(t, u)
        pts = q - origin + shift - n * 1.45
        pp = np.floor(pts).astype(int)
        if np.any(pp < 0) or np.any(pp[:, 0] >= h.shape[1]) or np.any(pp[:, 1] >= h.shape[0]):
            return
        levels = h[pp[:, 1], pp[:, 0]]
        alt = levels[(levels > 1.78) & (levels < 19)]
        if len(alt) < 0.58 * len(pts):
            continue
        hp = np.median(alt)
        heights = np.where(np.abs(levels - hp) < 1.7, levels, hp)
        rows.append(np.column_stack((q, np.tile(n, (len(t), 1)), heights, np.full(len(t), k))))
    if len(rows) < 3:
        return
    return np.vstack(rows)


def compare(ed, photo, corner, slope, delta, dil):
    # Compare both hypotheses with the same lean and the same roof width
    # at each side. Orthogonal edges do not inform this shift.
    normals = ed[:, 2:4]
    axis = delta / np.linalg.norm(delta)
    vp = np.abs(normals @ axis)
    base = ed[:, :2] - corner + normals * dil + np.outer(ed[:, 4], slope)
    d = np.arange(-0.45, 1.55, 0.1).round(2)
    value = base[None] + delta * d[:, None, None]
    D = (value / 0.6 - 0.5).astype("f")
    pix = normals.astype("f") * 0.87
    A = cv2.remap(photo, D - pix, None, cv2.INTER_LINEAR)
    B = cv2.remap(photo, D + pix, None, cv2.INTER_LINEAR)
    C = cv2.remap(photo, D - pix * 2, None, cv2.INTER_LINEAR)
    # Colour difference across the boundary must be stronger than roof texture.
    s = np.minimum(124, np.linalg.norm(A.astype("f") - B, axis=2))
    extra = np.minimum(72, np.linalg.norm(A.astype("f") - C, axis=2))
    score = np.clip(s - 0.33 * extra, 0, 120)
    w = np.minimum(1, vp * 1.5) ** 2
    if w.sum() < 8:
        return
    val = score @ w / w.sum()
    direction = normals @ axis > 0.1
    a, b = score[[4, 5], :].mean(0), score[[14, 15], :].mean(0)
    groups = []
    for side in [True, False]:
        sel = (direction == side) & (vp > 0.25)
        if sel.sum() < 3:
            return
        groups.append((float((b[sel] - a[sel]).mean()), float(b[sel].mean()), int(sel.sum())))
    sides = []
    for k in np.unique(ed[:, 5]):
        z = ed[:, 5] == k
        if np.mean(vp[z]) > 0.3:
            sides.append(float(np.mean(b[z] - a[z])))
    return dict(
        before=float(val[4:6].mean()),
        after=float(val[14:16].mean()),
        peak=float(d[np.argmax(val)]),
        gain=float(val[14:16].mean() - val[4:6].mean()),
        margin=float(val[13:17].mean() - val[3:7].max()),
        weakest=min(r[0] for r in groups),
        min_edge=min(r[1] for r in groups),
        better=int(sum(t > 4 for t in sides)),
        count=len(sides),
        sides=sides,
        groups=groups,
    )
