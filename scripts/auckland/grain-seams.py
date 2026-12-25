"""Measure radial seams and side ribs in the licensed BB32_1000_1221 image."""
from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json

import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates

# Eave centres, radii and clear wall angle ranges in the six-chip
# mosaic. These are image coordinates, not surveyed ground positions.
RIMS = {
    4080412: (395.5, 671.5, 102.8, -1.22, 1.15),
    4079978: (890, 458, 103, -1.25, 1.12),
    4080414: (598.5, 681, 68.5, -.9, 1.08),
    4079976: (736.5, 626.5, 68.5, -.9, 1.03),
    4079972: (676.5, 477.5, 68.4, -1.08, .81),
    4079974: (538.5, 532.5, 68, -.94, 1.02),
}


def photo(paths):
    chips = import_module("architecture-native").Cached(paths)
    key = "BB32_1000_1221"
    data = np.concatenate([
        np.concatenate([chips.chip(key, col, row) for col in (2, 3, 4)], axis=1)
        for row in (6, 7)
    ])
    return data.mean(2)


def unwrap(img, a, b, angle, t):
    # The height changes the centre and nominal radius in the image.
    x, y, r = (a[:, None] + (b - a)[:, None] * t)[:, :, None]
    u, v = x + r * np.cos(angle), y + r * np.sin(angle)
    return map_coordinates(img, (v, u), order=1)


def barrel(img, rim, base, a, b, low, high):
    angle = np.linspace(a, b, 768)
    sample = unwrap(img, rim, base, angle, np.linspace(low, high, 33))
    # Remove slowly varying illumination. Measure angular repeats without
    # joining the two ends of the visible arc.
    width = len(angle) * .058 / (b - a)
    band = (sample - gaussian_filter1d(sample, width, axis=1)).mean(0)
    cycles = np.arange(10, 85)
    strength = abs(np.exp(-1j * np.outer(cycles, angle)) @ band) / len(angle)
    return int(cycles[strength.argmax()]), float(strength.max())


def crown(img, rim, base, lid, peak):
    # Extrapolate the offset of the apex from the 20.1 m working yard.
    tip = rim + (rim - base) * (peak - lid) / (lid - 2010)
    tip[2] = 0
    angle = np.linspace(-np.pi, np.pi, 1440, endpoint=False)
    raw = unwrap(img, tip, rim, angle, np.linspace(.30, .66, 55))
    folds = gaussian_filter1d(raw, 8, axis=1, mode="wrap") - raw
    # Limit the influence of conveyors and strong shadows.
    blurred = (np.clip(folds, -4, 4) * (raw > 130)).mean(0)
    strength = abs(np.fft.rfft(blurred))
    return int(np.argmax(strength[18:90]) + 18)


def verify(img, rows):
    assert {q[0] for q in rows} == RIMS.keys()
    for sid, dx, dz, radius, lid, peak in rows:
        x, y, r, a, b = RIMS[sid]
        rim = np.array([x, y, r], float)
        base = np.array([
            (130 + dx * .01) / .075 - 1024.5,
            (272 + dz * .01) / .075 - 3072.5,
            radius * .01 / .075,
        ])
        assert 1 < r / base[2] < 1.05
        seams = crown(img, rim, base, lid, peak)
        bands = [barrel(img, rim, base, a, b, lo, hi) for lo, hi in ((.1, .37), (.4, .66))]
        print(sid, seams, [(f, round(s, 2)) for f, s in bands])
        if radius > 600:
            assert seams == 60
            assert all(abs(freq - 45) <= 1 and power > 4 for freq, power in bands)
        else:
            assert seams == 30
            # The smallest arc is obstructed. Retain it as a negative
            # control. The other small walls also show a second harmonic.
            supported = any(min(abs(f - 20), abs(f - 40)) <= 1 and p > 2 for f, p in bands)
            assert supported == (sid != 4079974)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("controls", type=Path, help="Surveyed grain rings before JS packing")
    parser.add_argument("native", type=Path, nargs="+", help="Native Auckland urban aerial TIFF or cache")
    args = parser.parse_args()
    groups = json.loads(args.controls.read_text())
    group = next(g for g in groups if g["origin"] == [9730, 17792])
    verify(photo(args.native), group["rings"])
