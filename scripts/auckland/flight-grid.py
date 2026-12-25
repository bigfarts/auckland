"""Fit a local relief offset to the Auckland urban photo mosaic."""

from pathlib import Path
import ctypes as ct
import argparse, subprocess, time
import cv2
import numpy as np
from vehicle_crossings import sheet
from infill_fit import objects
from offset_lean import raster_edges

cv2.setNumThreads(1)
rad = 8
step = 0.06
span = rad * 2 + 1
alpha = np.stack(np.meshgrid(np.arange(-rad, rad + 1), np.arange(-rad, rad + 1)), -1).reshape(-1, 2) * step
null = len(alpha) // 2
centres = np.stack(np.meshgrid(np.arange(30, 1200, 60), np.arange(30, 1200, 60)), -1).reshape(-1, 2)
rng = np.arange(400)
close_grid = np.linalg.norm(alpha[None] - alpha[:, None], axis=2) < 0.15


def library(path):
    c = ct.CDLL(str(Path(path).resolve())).accumulate_roofs
    i, p = ct.c_int, ct.c_void_p
    c.argtypes = [i, p, p, p, p, p, p, i, ct.c_float]
    c.restype = None
    return c


def labels(key):
    rows = objects(tuple(map(int, key.split("_"))))["b"]
    label = np.zeros((1200, 1200), "i4")
    ids = [0]
    for i, r in enumerate(rows):
        ids.append(r[0])
        p = (np.asarray(r[1], "i4").reshape(-1, 2) * 8 - 40) // 10
        if len(p) >= 3:
            cv2.fillPoly(label, [p], i + 1, shift=3)
    return label, np.array(ids, "i8")


def scores(image, h, labels, n, cpp):
    # The C++ sampler uses the known collar and fixed raster stride.
    # Validate before passing pointers into the compiled kernel.
    if image.shape != (2002, 2002, 3) or image.dtype != np.uint8:
        raise ValueError("Expected 60 cm BGR detail page with one-pixel collar")
    if h.shape != (1200, 1200) or labels.shape != h.shape or labels.dtype != np.int32:
        raise ValueError("Expected 1 m height raster and matching int32 plan indices")
    e = raster_edges(h)
    if len(e) < 160:
        return
    x, z, _, gx, gz, _ = e.T
    ix, iz = (x + gx * 1.24).astype(int), (z + gz * 1.24).astype(int)
    rx, rz = (x - gx * 1.72).astype(int), (z - gz * 1.72).astype(int)
    # A height break is attributed only if one side is inside a plan
    # and the other is outside it. Group by building, never by pixel.
    ids = labels[iz, ix]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    mask = cv2.erode((gray > 2).astype("u1"), np.ones((33, 33), "u1"))
    eligible = (
        (ids > 0) & (ids != labels[rz, rx]) & (mask[1 + (z / 0.6).astype(int), 1 + (x / 0.6).astype(int)] > 0)
    )
    e = e[eligible]
    ids = ids[eligible]
    if len(e) < 160:
        return
    if ids.max() >= n:
        raise ValueError("Invalid plan index")
    sm = cv2.GaussianBlur(gray, (5, 5), 0.72)
    dx = cv2.Sobel(sm, cv2.CV_32F, 1, 0, scale=1 / 8)
    dz = cv2.Sobel(sm, cv2.CV_32F, 0, 1, scale=1 / 8)
    # A strong contrasting ridge must not overwhelm other visible edges.
    # The score is the normal projection of this local gradient tensor.
    power = dx * dx + dz * dz + 1
    weight = np.minimum(np.sqrt(power) * 0.096, 1.58) / power
    field = lambda x: cv2.GaussianBlur(x * weight, (5, 5), 0.66)
    xx = field(dx * dx)
    zz = field(dz * dz)
    xz = field(2 * dx * dz)
    out = np.zeros((n, len(alpha) + 6), "f")
    cpp(
        len(e),
        e.ctypes.data,
        ids.ctypes.data,
        xx.ctypes.data,
        zz.ctypes.data,
        xz.ctypes.data,
        out.ctypes.data,
        rad,
        step,
    )
    return out


def peak(scores):
    best = scores.argmax(1)
    ix = np.arange(len(best))
    top = scores[ix, best]
    clipped = (abs(alpha[best]) > 0.47).any(1)
    sub = np.minimum(len(alpha) - span - 1, np.maximum(span, best))
    shift = []
    for k in (1, span):
        a, b = scores[ix, sub - k], scores[ix, sub + k]
        shift.append(np.clip(0.5 * (a - b) / np.minimum(a + b - 2 * top, -1e-7), -0.5, 0.5))
    v = alpha[best] + step * np.stack(shift, axis=1)
    v[clipped] = alpha[best[clipped]]
    close = close_grid[best]
    gap = top / (np.max(np.where(close, -1, scores), axis=1) + 1e-5) - 1
    return v, gap, top


def agreement(rows):
    n = rows[:, 0]
    xx, xz = (rows[:, 1:3] / np.maximum(n[:, None], 1)).T
    return 0.5 - np.hypot(xx - 0.5, xz)


def fit(raw, ids):
    # Reserve every fifth building by identity, and split all training plans.
    group = ((ids * 2654435761) & 0xFFFFFFFF) % 10
    # A single long edge has no information about motion along itself.
    selected = (raw[:, 0] >= 12) & (agreement(raw) > 0.067)
    dat = raw[selected]
    ids = ids[selected]
    group = group[selected]
    if not len(ids):
        return
    count = dat[:, 0]
    xx = dat[:, 4:6] / count[:, None]
    split = group >= 6
    use = group >= 2
    d2 = (centres[:, 0, None] - xx[:, 0]) ** 2 + (centres[:, 1, None] - xx[:, 1]) ** 2
    w = np.exp(-0.5 * d2 / 39**2) * use * (d2 < 88**2)
    # Limit the influence of a single warehouse or apartment complex.
    w *= np.minimum(1, 75 / count)
    n = (w > 0).sum(1)
    q = w @ count
    good = (n >= 4) & (q > 98)
    if not np.any(good):
        return
    d2 = d2[good]
    w = w[good].astype("f")
    e = dat[:, 6:]
    t = w @ e
    a = (w * split) @ e
    near = (w * (d2 < 47**2)) @ e
    v, gap, top = peak(t)
    va, _, _ = peak(a)
    vb, _, _ = peak(t - a)
    vn, _, _ = peak(near)
    diff = np.maximum(np.linalg.norm(va - v, axis=1), np.linalg.norm(vb - v, axis=1))
    centre = np.linalg.norm(vn - v, axis=1)
    gain = top / (t[:, null] + 1e-5) - 1
    den = (top - t.mean(1)) / np.maximum(0.001, t.std(1))
    support = (w * count) ** 2
    effective = (w @ count) ** 2 / np.maximum(0.001, support.sum(1))
    balance = np.minimum(a.max(1), (t - a).max(1)) / np.maximum(0.001, top)
    nearby = ((d2 < 47**2) & (w > 0)).sum(1)
    summary = np.column_stack(
        [
            rng[good],
            v,
            gap,
            diff,
            centre,
            gain,
            den,
            n[good],
            q[good],
            effective,
            balance,
            nearby,
            top / q[good],
        ]
    )
    # Test only plans with two-dimensional support and enough samples.
    val = (~use) & (count >= 19) & (agreement(dat) > 0.155)
    e_test = e[val]
    if not len(e_test):
        return summary, np.zeros((0, 12)), np.empty((0, len(alpha)), "u1")
    vt, gt, pt = peak(e_test)
    i = np.floor(xx[val] / 60).astype(int)
    i = i[:, 0] + i[:, 1] * 20
    meta = np.column_stack(
        [
            ids[val],
            xx[val],
            dat[val, 3] / count[val],
            count[val],
            i,
            vt,
            gt,
            pt / (e_test[:, null] + 1e-5) - 1,
            pt / count[val],
            agreement(dat[val]),
        ]
    )
    # Keep every independent score, including indistinct and clipped
    # peaks, for direct tests against the unshifted projection.
    profiles = np.rint(e_test / count[val, None] * 150).clip(0, 255).astype("u1")
    return summary, meta, profiles


def run(cache, work, keys):
    work.mkdir(exist_ok=True, parents=True)
    target = work / "flight.so"
    subprocess.run(
        [
            "c++",
            "-std=c++17",
            "-O3",
            "-shared",
            "-fPIC",
            str(Path(__file__).with_name("flight-score.cpp")),
            "-o",
            str(target),
        ],
        check=True,
    )
    cpp = library(target)
    for key in keys:
        dst = work / (key + ".npz")
        if dst.exists():
            continue
        t = time.monotonic()
        labels0, ids = labels(key)
        if len(ids) < 5:
            continue
        page = sheet(cache, key)
        if page is None:
            continue
        first = time.monotonic()
        raw = scores(*page, labels0, len(ids), cpp)
        if raw is None:
            continue
        second = time.monotonic()
        out = fit(raw, ids)
        if not out:
            continue
        summary, meta, profiles = out
        np.savez(dst, grid=summary.astype("f"), tests=meta, profiles=profiles)
        print(
            key,
            len(ids) - 1,
            int(raw[:, 0].sum()),
            len(summary),
            len(meta),
            "seconds",
            *[round(k, 3) for k in (first - t, second - first, time.monotonic() - second)],
            flush=True
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument("--keys", help="comma-separated survey sheets, default is every detail page")
    args = parser.parse_args()
    keys = args.keys.split(",") if args.keys else [p.stem for p in Path("Auckland-data/detail").glob("*.js")]
    order = lambda key: tuple(map(int, key.split("_")))
    run(args.cache, args.work, sorted(keys, key=order))
