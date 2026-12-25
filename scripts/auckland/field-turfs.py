"""Check the final hockey and football masks against imagery and laser observations."""

import argparse
from collections import defaultdict
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import cv2
import laspy
import numpy as np
import rasterio

overview = import_module("architecture-overview")
photo = import_module("architecture-appearance")


class Cache(overview.Source):
    def __init__(self, folder, allowance):
        self.online = photo.Native(folder, allowance)
        super().__init__([folder])

    def read(self, key, start, length):
        try:
            return super().read(key, start, length)
        except FileNotFoundError:
            return self.online.read(key, start, length)


class Field:
    """Stitch the measured patch across 15 cm overview block and sheet seams."""

    def __init__(self, frame, rim, cache):
        x, z, t, L, W = frame[:5]
        c, s = np.cos(t), np.sin(t)
        halfU = L + max(*rim[:2], 2) + 0.5
        halfV = W + max(*rim[2:], 2) + 0.5
        v, u = np.mgrid[-halfV:halfV:0.45, -halfU:halfU:0.45]
        X = x + c * u - s * v
        Z = z + s * u + c * v
        self.xy = np.floor(np.array([X.min(), Z.min()]) / 0.15 - 2) * 0.15
        left, top = self.xy
        width = int((X.max() - left) / 0.15) + 4
        height = int((Z.max() - top) / 0.15) + 4
        result = np.zeros((height, width, 3), np.uint8)
        for i in range(int(X.min() // 480), int(X.max() // 480) + 1):
            for j in range(int((Z.min() + 26400) // 720), int((Z.max() + 26400) // 720) + 1):
                key, p, q = photo.tile(i * 480 + 1, j * 720 - 26399)
                valid = (X >= p) & (X < p + 480) & (Z >= q) & (Z < q + 720)
                col = ((X[valid] - p) // 76.8).astype(int)
                row = ((Z[valid] - q) // 76.8).astype(int)
                for k in np.unique(row * 7 + col):
                    r, c = divmod(int(k), 7)
                    chip = cache.image(key, int(k))
                    x0 = round((p - left) / 0.15) + c * 512
                    z0 = round((q - top) / 0.15) + r * 512
                    dx = min(512, width - x0, 3200 - c * 512)
                    dz = min(512, height - z0, 4800 - r * 512)
                    result[max(0, z0) : z0 + dz, max(0, x0) : x0 + dx] = chip[
                        max(0, -z0) : dz, max(0, -x0) : dx
                    ]
        self.rgb = result
        self.grey = (np.min(result, 2) * 0.7 + np.mean(result, 2) * 0.3).astype(np.float32)

    def sample(self, m, U, V, colour=False):
        x, z, t = m[:3]
        c, s = np.cos(t), np.sin(t)
        i = ((x - self.xy[0] + U * c - V * s) / 0.15 - 0.5).astype("f")
        j = ((z - self.xy[1] + V * c + U * s) / 0.15 - 0.5).astype("f")
        shape = i.shape + ((3,) if colour else ())
        samples = cv2.remap(self.rgb if colour else self.grey, i, j, cv2.INTER_LINEAR).reshape(shape)

        assert np.all(samples.sum(-1) > 0 if colour else samples > 0)
        return samples


def ink(rgb):
    r, g, b = rgb
    y = (r + 2 * g + b) * 0.25
    co = (b - r) * 0.5
    cg = (r + b - 2 * g) * 0.25
    return (
        np.rint([10 + (y - 70) / 4.5, 202 - co / 5.5, 238 + cg / 8])
        .clip([10, 190, 235], [45, 211, 240])
        .astype(int)
    )


def colour(ink):
    r, g, b = ink
    y = 70 + 4.5 * (r - 10)
    co = (202 - g) * 5.5
    cg = (b - 238) * 8
    return np.array([y + cg - co, y - cg, y + cg + co])


def read(I, m, rim):
    u, v = np.meshgrid(np.arange(1 - m[3], m[3] - 1, 0.3), np.arange(1 - m[4], m[4] - 1, 0.3))
    y = I.sample(m, u, v, True)
    held = (np.floor(u) % 4 == 1) & (np.floor(v) % 4 == 1)
    core = np.median(y[~held], axis=0)
    frames = []
    checks = []

    for (a, b, s), extra in zip([(0, 3, -1), (0, 3, 1), (1, 4, -1), (1, 4, 1)], rim):
        d = np.arange(0.36, extra, 0.18)
        r = np.arange(1 - m[4 - a], m[4 - a] - 1, 0.35)
        x, z = np.meshgrid((m[b] + d) * s, r)
        t = I.sample(m, *([x, z] if a == 0 else [z, x]), True)
        match = np.floor(r) % 4 == 1
        frames.append(t[~match].reshape(-1, 3))
        checks.append(t[match].reshape(-1, 3))
    outer = np.median(np.concatenate(frames), axis=0)
    return ink(core), ink(outer), y[held], np.concatenate(checks)


def profiles(marks):
    for index, p in enumerate(marks):
        group = "sides"
        if len(p) == 4:
            a, b, c, d = p
            length = np.hypot(c - a, d - b)
            dx = (c - a) / length
            dz = (d - b) / length
            if length < 0.5:
                group = "dots"
                s = np.array([length / 2])
            else:
                s = np.arange(0.3, length - 0.3, 0.18)
                if index >= 5 and length < 46:
                    group = "inner"
            x = a + s * dx
            z = b + s * dz
            nx = np.full_like(x, -dz)
            nz = np.full_like(z, dx)
            if group == "sides":
                along = z if abs(dx) < 0.2 else x
                test = np.floor(along) % 5 == 3
                x, z, nx, nz = [v[test] for v in (x, z, nx, nz)]
        else:
            group = "arcs"
            a, b, r, start, end = p
            s = np.arange(start + 0.11 / r, end - 0.11 / r, 0.18 / r)
            nx, nz = np.cos(s), np.sin(s)
            x = a + r * nx
            z = b + r * nz
        yield group, np.vstack([x, z, nx, nz])


def checks(I, m, marks):
    groups = defaultdict(list)
    for kind, points in profiles(marks):
        groups[kind].append(points)
    for kind, sets in groups.items():
        x, z, nx, nz = np.concatenate(sets, axis=1)
        # Evaluate local contrast along normal offsets and each 1 m control.
        u = np.arange(-1.62, 1.63, 0.06)[:, None]
        y = I.sample(m, x + nx * u, z + nz * u)
        d = y[7:-7] - np.maximum(y[14:], y[:-14])
        real = d[17:24].max(0) > 9
        false = (d[:7].max(0) > 9).sum() + (d[-7:].max(0) > 9).sum()
        yield kind, len(real), real.sum(), int(false)


def relief(root, x, z, c, s, L, W):
    v, u = np.mgrid[-W + 1 : W - 1, -L + 1 : L - 1]
    x = x + c * u - s * v
    z = z + s * u + c * v
    y = np.full(x.shape, np.nan)
    for i in range(int(x.min() // 4800), 1 + int(x.max() // 4800)):
        for j in range(int((z.min() + 26400) // 7200), 1 + int((z.max() + 26400) // 7200)):
            sheet, left, top = photo.tile(i * 4800 + 1, j * 7200 - 26399, 10)
            mask = (x >= left) & (x < left + 4800) & (z >= top) & (z < top + 7200)
            if not mask.any():
                continue
            a = (x[mask] - left).astype(int)
            b = (z[mask] - top).astype(int)

            def read(layer):
                with rasterio.open(root / layer / (sheet + ".tiff")) as f:
                    t = f.read(1, window=((b.min(), b.max() + 1), (a.min(), a.max() + 1)), masked=True)
                    return t[b - b.min(), a - a.min()].filled(np.nan)

            y[mask] = read("dsm") - read("dem")
    valid = np.isfinite(y)
    return valid.sum(), len(y.ravel()), round(float(np.nanpercentile(y, 99)), 2), int((y > 1.2).sum())


def cloud(root, tile, frame):
    x0, z0, c, s, l, w = frame
    opts = (
        laspy.DecompressionSelection.base()
        .decompress_classification()
        .decompress_point_source_id()
        .decompress_intensity()
    )
    data = []
    with laspy.open(
        root / (tile + ".laz"), laz_backend=laspy.LazBackend.Lazrs, decompression_selection=opts
    ) as f:
        h = f.header
        for r in f.chunk_iterator(320000):
            x = r.X * h.scales[0] + (h.offsets[0] - 1756000 - x0)
            z = 5919600 - z0 - h.offsets[1] - r.Y * h.scales[1]
            u = x * c + z * s
            v = -x * s + z * c
            ok = (abs(u) < l + 3) & (abs(v) < w + 3) & (r.classification == 2) & (r.return_number == 1)
            if ok.any():
                data.append(np.column_stack([u[ok], v[ok], r.intensity[ok], r.point_source_id[ok]]))
    return np.concatenate(data)


def intensity(root, key, frame):
    x, z, c, s, l, w, q = frame
    u, v, y, strips = cloud(root, key, frame[:6]).T
    for tag in np.unique(strips):
        keep = strips == tag
        y[keep] /= np.median(y[keep])
    error = np.minimum(abs(abs(u) - l), abs(abs(v) - w))
    error = np.minimum(error, abs(u))
    if q:
        error = np.minimum(error, abs(abs(u) - q))
        radius = np.hypot(abs(u) - l, np.maximum(0, abs(v) - 1.83))
        error = np.minimum(error, abs(radius - 14.55))
    else:
        error = np.minimum(error, abs(np.hypot(u, v) - 9.1))
    valid = (abs(u) < l + 0.2) & (abs(v) < w + 0.2)
    centre = y[valid & (error < 0.09)]
    flank = y[valid & (error > 0.48) & (error < 0.68)]
    gain = np.median(centre) / np.median(flank) - 1
    print(key, "laser", len(centre), len(flank), round(100 * gain, 2), "%")
    assert len(centre) > 75 and gain > 0.06


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", type=Path)
    parser.add_argument("terrain", type=Path)
    parser.add_argument("--laser", type=Path, help="Folder with original BA31_4128 and BA31_3845 LAZ")
    parser.add_argument("--download", type=int, default=0, help="Optional imagery byte budget")
    args = parser.parse_args()
    cache = Cache(args.images, args.download)
    models = json.loads(check_output(["node", "test/field-turfs.mjs", "--model"]))
    result = defaultdict(lambda: np.zeros(3, dtype=int))
    validation = defaultdict(list)
    independent = {268526339: "BA31_4128", 128952745: "BA31_3845"}
    allGround = objects = 0
    for item in models:
        fid, x, z, c, s, l, w, q, rims, body, rim = item["row"]
        m = np.array([x, z, np.arctan2(s, c), l, w, q])
        I = Field(m, rims, cache)
        core, edge, held, outer = read(I, m, rims)
        assert np.array_equal(core, body) and np.array_equal(edge, rim), fid
        for label, code, samples in [("centre", body, held), ("run-off", rim, outer)]:
            validation[label].append(abs(samples - colour(code)))
        for kind, total, bright, offset in checks(I, m, item["marks"]):
            result[kind] += [total, bright, offset]
            assert bright >= total * 0.65 and offset < total * 0.2, (fid, kind, bright, offset)
        valid, count, p99, high = relief(args.terrain, x, z, c, s, l, w)
        assert valid == count and high < 0.025 * count, (fid, count, valid, p99, high)
        allGround += count
        objects += high
        if args.laser and fid in independent:
            intensity(args.laser, independent[fid], item["row"][1:8])
    for name, (total, bright, offset) in result.items():
        print(name, "n", total, "bright", bright, "at 1 m", offset, "of", 2 * total)
    for name, values in validation.items():
        errors = np.concatenate(values)
        print(name, "samples", len(errors), "RGB MAE", round(float(errors.mean()), 2))
    print(allGround, "height probes", objects, "above 1.2 m", cache.online.used, "bytes downloaded")


if __name__ == "__main__":
    main()
