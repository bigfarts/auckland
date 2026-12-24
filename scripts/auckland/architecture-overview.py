"""Conservative tile-course test from 15 cm imagery, with alias checks."""

from collections import Counter, defaultdict
from functools import lru_cache
from importlib import import_module
from pathlib import Path
import argparse
import io
import json
import math
import cv2
import tifffile
import numpy as np
import shapely as sh
from scipy.fft import rfft2
from numpy.lib.stride_tricks import sliding_window_view

courses = import_module("architecture-courses")
native = courses.native
survey = courses.survey
cv2.setNumThreads(1)
MANIFEST = Path(__file__).with_name("architecture-overview.json")


class Source(courses.Source):
    @lru_cache(maxsize=8)
    def layout(self, key):
        with tifffile.TiffFile(io.BytesIO(self.read(key, 0, 65536))) as tile:
            page = tile.pages[1]
            assert page.shape[:2] == (4800, 3200) and page.tilewidth == page.tilelength == 512
            return list(zip(page.dataoffsets, page.databytecounts))

    @lru_cache(maxsize=4)
    def image(self, key, k):
        a, n = self.layout(key)[k]
        b = self.read(key, a, n)
        rgb = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
        assert rgb.shape == (512, 512, 3)
        return rgb[:, :, ::-1].copy()


def spectrum():
    # Express frequencies on the common 7.5 cm grid to reuse the existing
    # physical spacing estimator. Keep 4.8 m Hann windows and FFT resolution.
    x, z = np.meshgrid(np.fft.rfftfreq(48), np.fft.fftfreq(48))
    m = np.hypot(x, z)
    yes = m > 0.235
    w = np.hanning(32).astype(np.float32)
    return x[yes] * 0.5, z[yes] * 0.5, m[yes] * 0.5, yes, w[:, None] * w[None, :]


fx, fz, mag, take, win = spectrum()


def course(img, u, v, a):
    # Spectra from points independently selected by LiDAR planes.
    g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype("f")
    hp = g - cv2.GaussianBlur(g, (0, 0), 0.75)
    patch = sliding_window_view(hp, (32, 32))[v - 16, u - 16] * win
    power = abs(rfft2(patch, (48, 48))) ** 2
    band = power[:, take]
    total = band.sum(1)
    band[total < 0.35 * power.sum((1, 2))] = 0
    band /= np.maximum(total, 1)[:, None]
    strongest = np.argmax(band, axis=1)
    pp = band[np.arange(len(band)), strongest]
    out = np.zeros((len(band), 22))
    out[:, :7] = a[:, :7]
    out[:, 10] = patch.std((1, 2))
    out[:, 11] = mag[strongest]
    out[:, 12] = pp
    out[:, 20] = fx[strongest]
    out[:, 21] = fz[strongest]
    idx = np.flatnonzero(pp > 0.017)
    if not len(idx):
        return out
    dot = abs(fx * a[idx, 3, None] + fz * a[idx, 4, None]) / np.maximum(mag * a[idx, 5, None], 1.0e-5)
    values = band[idx]
    out[idx, 13] = dot[np.arange(len(idx)), strongest[idx]]
    for j, mask in [(14, dot > 0.977), (17, dot < 0.21)]:
        selected = values * mask
        best = selected.argmax(1)
        out[idx, j] = selected.sum(1)
        out[idx, j + 1] = mag[best]
        out[idx, j + 2] = selected[np.arange(len(idx)), best]
    px = sliding_window_view(img, (10, 10), axis=(0, 1))[v[idx] - 5, u[idx] - 5]
    out[idx, 7:10] = np.median(px, axis=(2, 3))
    return out


def replicas(q):
    # Fourier frequencies outside the Nyquist square can land on the same
    # observed peak. Exclude directions compatible with a different course
    # period or a transverse rib, including tight 76 mm corrugations.
    wave = 2 * q[:, 20:22]
    f = 2 * q[:, 11]
    slope = np.hypot(1, q[:, 5])
    folded = np.zeros((len(q), 3), dtype=bool)
    for x in range(-2, 3):
        for z in range(-2, 3):
            if not x and not z:
                continue
            trial = wave + [x, z]
            freq = np.linalg.norm(trial, axis=1)
            cosine = np.abs((trial * wave).sum(axis=1) / (freq * f))
            along = 0.15 * slope / freq
            folded[:, 0] |= (cosine > 0.989) & (along > 0.245) & (along < 0.43)
            folded[:, 1] |= (cosine < 0.145) & (freq > 0.15 / 0.23) & (freq < 0.15 / 0.15)
            folded[:, 2] |= (cosine < 0.145) & (freq > 0.15 / 0.08) & (freq < 0.15 / 0.072)
    return folded


def enhanced(a):
    tile, _ = survey.evidence(a)
    ok = tile & (a[:, 6] < 0.18) & (a[:, 5] > 0.185) & (a[:, 10] >= 0.30)
    ok &= 2 * np.abs(a[:, 20:22]).max(axis=1) < 0.47
    return ok


def centre(key, k):
    return survey.corner(key, (k % 7) * 2, (k // 7) * 2)


def probes(field, key, k):
    # Solve 1 m DSM planes in batches, without filling or extrapolating
    # missing cells. A coarse observation requires a continuous steep face.
    h, left, top = field
    x, z = centre(key, k)
    v, u = np.mgrid[16:497:7, 16:497:7]
    ok = ((k % 7) * 512 + u + 16 <= 3200) & ((k // 7) * 512 + v + 16 <= 4800)
    u, v = u[ok], v[ok]
    X, Z = x + u * 0.15, z + v * 0.15
    i, j = np.floor(X - left).astype(int), np.floor(Z - top).astype(int)
    keep = h[j, i] > 0
    if keep.sum() < 3:
        return
    u, v, X, Z, i, j = [a[keep] for a in (u, v, X, Z, i, j)]
    dz, dx = np.mgrid[-2:3, -2:3]
    p = (i + left + 0.5 - X)[:, None] + dx.ravel()
    q = (j + top + 0.5 - Z)[:, None] + dz.ravel()
    y = sliding_window_view(h, (5, 5))[j - 2, i - 2].reshape(-1, 25)
    r = (p * p + q * q < 4.225) & (y > 0)
    ids = np.flatnonzero(r.sum(1) >= 10)
    if not len(ids):
        return
    w = r[ids]
    a = np.stack([p[ids] * w, q[ids] * w, w], axis=2)
    obs = (y[ids] * w)[:, :, None]
    at = a.swapaxes(1, 2)
    coeff = np.linalg.solve(at @ a, at @ obs)
    err = (a @ coeff - obs).squeeze(-1)
    rms = np.sqrt((err * err).sum(1) / w.sum(1))
    dx, dz, z0 = coeff[:, :, 0].T
    slope = np.hypot(dx, dz)
    valid = (rms < 0.18) & (slope > 0.185) & (slope < 0.925) & (abs(err).max(1) <= 0.65)
    if not valid.any():
        return
    idx = ids[valid]
    return (
        u[idx],
        v[idx],
        np.column_stack([X[idx], Z[idx], z0[valid], dx[valid], dz[valid], slope[valid], rms[valid]]),
    )


def select(key, r, p, a):
    active = enhanced(a)
    if active.sum() < 10:
        return
    active[active] &= ~replicas(a[active]).any(1)
    if active.sum() < 10:
        return
    # Preserve the denominator and the unfiltered competing directions.
    raw = survey.evidence(a)[0]
    if active.sum() < 0.63 * raw.sum():
        return
    limited = a.copy()
    limited[~active, 12:20] = 0
    vote = courses.resolve(key, r, p, limited)
    if vote and vote[1] == "tile":
        vote[5][5] = native.blind(p, a)
        vote[5].append(int(raw.sum() - active.sum()))
        return vote


def candidates(path, key, a):
    # Reject a plan cheaply before looking up every window under it.
    bits = enhanced(a)
    if bits.sum() < 10:
        return
    points = sh.points(a[:, :2])
    tree = sh.STRtree(points)
    i, j = map(int, key.split("_"))
    for r in survey.rows(path, key).values():
        if not r[5] or r[6] not in (1, 2, 3, 4, 5, 6, 7, 8) or len(r[1]) < 6:
            continue
        if any(r[10:12]) or not r[8]:
            continue
        ring = np.asarray(r[1]).reshape(-1, 2) * 0.1
        span = np.ptp(ring, axis=0)
        if span.max() > 67 or span.prod() < 65:
            continue
        x, z = ring.min(axis=0) + np.array([i, j]) * 1200
        ids = tree.query(sh.box(x, z, x + span[0], z + span[1]))
        if bits[ids].sum() < 10:
            continue
        p = survey.shape(key, r)
        if not p.is_valid or p.area < 65:
            continue
        ids = np.sort(ids)
        near = a[ids[sh.contains(p.buffer(-0.97), points[ids])]]
        if len(near) >= 10:
            yield r, p, near


def pages(manifest, path):
    blocks = manifest if isinstance(manifest, dict) else json.loads(manifest.read_text())
    sheets = defaultdict(list)
    for name, keys in blocks.items():
        if len(keys) != len(set(keys)) or not all(0 <= k < 70 for k in keys):
            raise ValueError(name)
        for k in keys:
            x, z = centre(name, k)
            for i in range(math.floor((x - 68) / 1200), math.floor((x + 145) / 1200) + 1):
                for j in range(math.floor((z - 68) / 1200), math.floor((z + 145) / 1200) + 1):
                    key = f"{i}_{j}"
                    if (path / (key + ".js")).exists():
                        sheets[key].append((name, k))

    def order(key):
        i, j = map(int, key.split("_"))
        return survey.tile(i * 1200 + 600, j * 1200 + 600, 10)[0], i, j

    for key in sorted(sheets, key=order):
        yield key, sheets[key]


def generate(root, source, manifest=MANIFEST, path=Path("Auckland-data/sheets")):
    stats = Counter()

    @lru_cache(maxsize=180)
    def extract(name, k):
        stats["blocks"] += 1
        h = courses.field(root, *centre(name, k), span=90)
        loc = probes(h, name, k)
        if not loc:
            return
        u, v, points = loc
        a = course(source.image(name, k), u, v, points)
        stats["probes"] += len(a)
        return a

    result = defaultdict(list)
    ordered = list(pages(manifest, path))
    print(len(ordered), "pages", flush=True)
    for h, (key, group) in enumerate(ordered):
        stats["page"] += 1
        if h % 40 == 0:
            print(stats, flush=True)
        chunks = [a for name, k in group if (a := extract(name, k)) is not None]
        if not chunks:
            continue
        for r, p, samples in candidates(path, key, np.vstack(chunks)):
            stats["candidates"] += 1
            vote = select(key, r, p, samples)
            if vote:
                result[key].append(vote)
                stats["selected"] += 1
    print(stats, flush=True)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    parser.add_argument("--manifest", type=Path, default=MANIFEST)
    args = parser.parse_args()
    rows = generate(args.survey, Source(args.sources), args.manifest)
    args.out.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
