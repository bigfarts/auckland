"""Check the surveyed playing surfaces against two public LINZ observations."""

import argparse
import base64
import json
from importlib import import_module
from pathlib import Path
from subprocess import check_output

import laspy
import numpy as np
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

source = import_module("field-lines")


def cloud(path, frame):
    x0, z0, c, s = frame
    chunks = []
    options = laspy.DecompressionSelection.base().decompress_classification()
    options = options.decompress_z().decompress_intensity()
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=options) as las:
        h = las.header
        for p in las.chunk_iterator(320000):
            x = p.X * h.scales[0] + (h.offsets[0] - 1756000 - x0)
            z = 5919600 - z0 - h.offsets[1] - p.Y * h.scales[1]
            u = x * c + z * s
            v = -x * s + z * c
            keep = (abs(u - 35) < 83) & (abs(v + 5) < 72) & (p.classification != 18)
            if keep.any():
                chunks.append(np.column_stack((
                    u[keep], v[keep], p.Z[keep] * h.scales[2] + h.offsets[2],
                    p.intensity[keep], p.classification[keep], p.return_number[keep],
                )))
    return np.concatenate(chunks)


def rgb(native, frame, u, v):
    x0, z0, c, s = frame
    x = x0 + c * u - s * v
    z = z0 + s * u + c * v
    result = np.full((*x.shape, 3), np.nan, dtype=np.float32)
    for i in range(int(x.min() // 480), int(x.max() // 480) + 1):
        for j in range(int((z.min() + 26400) // 720), int((z.max() + 26400) // 720) + 1):
            key, left, top = source.photo.tile(480 * i + 1, 720 * j - 26399)
            col = ((x - left) // 38.4).astype(int)
            row = ((z - top) // 38.4).astype(int)
            valid = (x >= left) & (x < left + 480) & (z >= top) & (z < top + 720)
            for n in np.unique((row * 13 + col)[valid]):
                r, c = divmod(int(n), 13)
                mask = valid & (col == c) & (row == r)
                tx, tz = source.photo.corner(key, c, r)
                ix = np.floor((x[mask] - tx) / 0.075).astype(int)
                iz = np.floor((z[mask] - tz) / 0.075).astype(int)
                result[mask] = native.chip(key, c, r)[iz, ix, :]
    assert np.isfinite(result).all()
    return result


def tone(native, model):
    v, u = np.mgrid[-63.8:53:.15, -35:105.8:.15]
    values = rgb(native, model["frame"], u, v)
    red, green, blue = np.moveaxis(values, -1, 0)
    selected = (green - red > 12) & (green - blue > 10)
    selected &= (v < 52.85) & ((v > -52.85) | (u < 46.5))
    selected &= ~((u >= 34) & (u <= 36.8) & (abs(v) < 12.6))
    held = (np.floor(u) % 4 == 1) & (np.floor(v) % 4 == 1)
    good = (selected & ~held).astype(np.float32)
    mean = gaussian_filter(green * good, 9) / np.maximum(.01, gaussian_filter(good, 9))
    x = np.arange(-35, 105.1, 3.5)
    y = np.arange(-62, 50.1, 3.5)
    sample = mean[np.rint((y + 63.8) / .15).astype(int)][:, np.rint((x + 35) / .15).astype(int)]
    fitted = np.rint((sample - 100) / 2.625).clip(0, 15).astype(int)
    # Extend the nearest row beneath the north-east trim. Blend across
    # the separately painted central strip without allowing it to bleed.
    fitted[:3, x > 46.4] = fitted[3, x > 46.4]
    fitted[:, 20] = np.rint(.5 * (fitted[:, 19] + fitted[:, 21])).astype(int)
    rows = ["".join(format(v, "x") for v in row) for row in fitted]
    assert rows == model["tone"]
    validate = selected & held & (abs(v) < 52)
    # Replay the actual 8-bit 87.5 cm paving mask under bilinear sampling.
    data = np.frombuffer(base64.b64decode(model["body"]), np.uint8).reshape(141, 173, 4)
    estimate = RegularGridInterpolator((np.arange(141)*.875 - 67.25, np.arange(173)*.875 - 40.25), data[:, :, :3])
    r, g, b = np.rint(estimate((v[validate], u[validate]))).T
    g = 100 + 5.25 * (g - 190)
    delta = np.column_stack((g + 22 - 2 * r, g, g - 8 - 4.6 * (b - 242))) - values[validate]
    flat = np.median(values[good > 0], axis=0) - values[validate]
    print("colour", len(g), "held out, mean absolute RGB", np.mean(abs(delta)), "flat", np.mean(abs(flat)))
    assert np.mean(abs(delta)) < .8 * np.mean(abs(flat))


def points(rows):
    for row in rows:
        if len(row) == 4:
            x, y, a, b = row
            dx, dy = a - x, b - y
            length = np.hypot(dx, dy)
            t = np.linspace(.04, .96, max(1, round(length / .15)))
            yield np.column_stack((
                x + dx * t, y + dy * t, np.full_like(t, -dy / length), np.full_like(t, dx / length),
            ))
        else:
            x, y, r, a, b = row
            t = np.linspace(a, b, round((b - a) * r / .15))
            yield np.column_stack((x + r * np.cos(t), y + r * np.sin(t), np.cos(t), np.sin(t)))


def check_mark(name, rows, native, frame, ground):
    u, v, dx, dy = np.concatenate(list(points(rows))).T
    offset = np.linspace(-.45, .45, 25)
    channels = rgb(native, frame, u[:, None] + dx[:, None] * offset, v[:, None] + dy[:, None] * offset)
    signal = channels[:, :, 0] if name == "cricket" else channels.mean(axis=-1)
    peak = signal[:, abs(offset) < .12].max(axis=1)
    contrast = peak - signal[:, abs(offset) > .27].mean(axis=1)
    visible = contrast > 15
    error = abs(offset[signal.argmax(axis=1)])[visible]
    # Sample intensity across the modelled paint centre and two parallel
    # controls with fixed probes. Never align or rescale using the laser.
    distance = cKDTree(np.column_stack((u, v))).query(ground[:, :2], distance_upper_bound=.65)[0]
    core = ground[distance < .16, 3]
    flank = ground[(distance > .32) & (distance < .58), 3]
    gain = np.median(core) / np.median(flank) - 1
    print(name, len(u), "probes", np.mean(visible), "bright, lateral", np.median(error),
          "m, laser", len(core), len(flank), "gain", gain)
    assert np.mean(visible) > .95 and np.median(error) < .08 and gain > .03


def check_perimeter(native, model, ground):
    index = cKDTree(ground[:, :2])

    def energy(xy):
        return np.median(ground[index.query(xy, k=4)[1], 3], axis=-1)

    p = np.array(model["turf"])
    pairs = []
    for a, b in zip(p, np.roll(p, -1, axis=0), strict=True):
        length = np.linalg.norm(b - a)
        unit = (b - a) / length
        inward = unit[::-1] * [-1, 1]
        t = np.arange(.4, length - .4, .25)
        xy = a + t[:, None, None] * unit + np.array([-.82, .82])[:, None] * inward
        light = rgb(native, model["frame"], xy[..., 0], xy[..., 1])[..., 0]
        l = energy(xy)
        assert np.median(light[:, 0]) > np.median(light[:, 1])
        assert np.median(l[:, 0]) > 1.18 * np.median(l[:, 1])
        pairs.append([light, l])
    aerial, laser = np.concatenate(pairs, axis=1)
    print("apron", len(laser), "probes, RGB red", np.median(aerial, axis=0),
          "laser", np.median(laser, axis=0))
    # Lighter cricket mat and the two otherwise green controls at its sides.
    for u, v, width, length in model["mat"]:
        xy = np.zeros((80, 3, 2))
        xy[..., 0] = u + width * .5 + np.array([-2.4, 0, 2.4])
        xy[..., 1] = np.linspace(v + .5, v + length - .5, 80)[:, None]
        g = np.median(rgb(native, model["frame"], xy[..., 0], xy[..., 1])[..., 1], axis=0)
        intensity = np.median(energy(xy), axis=0)
        print("mat", g, intensity)
        assert g[1] > max(g[0], g[2]) + 10
        assert intensity[1] > 1.4 * max(intensity[0], intensity[2])


def peaks(data):
    u, v, h, _, classification, _ = data.T
    # Former central mast. Strong lamp cluster. No foliage.
    head = (np.hypot(u - 35.4, v + 40) < 4) & (h > 31)
    assert head.sum() > 60 and np.all(classification[head] == 1)
    assert np.sum((h > 44.3) & (h < 45.1) & head) >= 60
    # Rail and net behind the western goal. Despite the class code, all
    # high points sit along the backstop and span the crest of the frame.
    net = (np.hypot(u + 1.8, v + 52) < 3) & (h > 27)
    assert net.sum() >= 6 and np.ptp(u[net]) > 3.5 and np.max(abs(v[net] + 53.3)) < .2
    # Negative control. The shrub beyond the south-east corner has a
    # spread of high observations in both directions. Do not filter it.
    shrub = (np.hypot(u - 106.6, v - 58.6) < 2.5) & (h > 29) & (classification == 5)
    assert shrub.sum() > 140 and min(np.ptp(u[shrub]), np.ptp(v[shrub])) > 2
    print("tree controls", head.sum(), net.sum(), shrub.sum())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    args = parser.parse_args()
    model = json.loads(check_output([
        "node", "test/ashley-fields.mjs", "--model"
    ], cwd=Path(__file__).resolve().parents[2]))
    native = source.photo.Native(args.native, download=args.download)
    frame = model["frame"]
    data = cloud(args.las / "BA31_1149.laz", frame)
    ground = data[(data[:, 4] == 2) & (data[:, 5] == 1)]
    peaks(data)
    tone(native, model)
    check_perimeter(native, model, ground)
    ring, white, dashed = [q[-1] for q in model["marks"]]
    for name, rows in (
        ("outer", [row for i, row in enumerate(white) if i % 24 < 5]),
        ("interior", [row for i, row in enumerate(white) if i % 24 >= 5]),
        ("cricket", ring),
        ("technical", dashed),
    ):
        check_mark(name, rows, native, frame, ground)


if __name__ == "__main__":
    main()
