"""Calibrate the existing scans in the close weatherboard and plaster shaders."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates


assets = Path(__file__).resolve().parents[2] / "public/assets"


def read(name):
    return np.array(Image.open(assets / (name + ".jpg")), dtype="f") / 255


def boards():
    normal = read("detail/white_planks_clean_nor_gl") * 2 - 1
    across = normal[:, :, 0].mean(axis=0)
    # The siding UV generator uses 21 boards. Check both the registration
    # and the clear face left over after discarding the scan's own groove.
    u = (np.arange(len(across)) + .5) / len(across)
    phase = (21 * u) % 1
    bins = np.floor(phase * 64).astype(int)
    profile = np.bincount(bins, weights=across) / np.bincount(bins)
    valid = (phase >= .199) & (phase < .920)
    clear = np.sqrt(np.mean(across[valid] ** 2))
    print("Original normal range", np.ptp(profile), "clear RMS", clear)
    assert np.ptp(profile) > .5 and clear < .008


def plaster():
    rgb = read("painted_plaster_wall")
    linear = np.where(rgb < .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    # 6.5 mm across the full possible luminance interval. The measured
    # distribution in this particular scan occupies only a small part.
    rise = (linear @ np.float32([.2126, .7152, .0722])) * 6.5
    spread = float(np.ptp(np.percentile(rise, [5, 95])))
    print("Height RMS, 90% range in mm", rise.std(), spread)
    assert .73 < spread < .92

    for k in (1, 2, 4, 8, 16):
        n = len(rise) // k
        height = rise.reshape(n, k, n, k).mean(axis=(1, 3))
        step = 2000 / n
        # Pair derivatives on independent 2x2 pixel groups. Fixed nominal
        # 2 m repeat and 60 degrees between the light and the base normal.
        i = np.arange(n)
        x = (height[:, i | 1] - height[:, i & -2]) / step
        y = (height[i | 1] - height[i & -2]) / step
        slope = x * x + y * y
        weight = 1 / np.sqrt(1 + 6.25 * slope)
        angle = np.degrees(np.arctan(weight * np.sqrt(slope)))
        rms = np.sqrt((angle ** 2).mean())
        response = .5 * (1 - np.sqrt(3) * x * weight) / np.sqrt(1 + weight ** 2 * slope)
        print("Pixel mm, tilt RMS deg, light mean and std", step, rms, response.mean(), response.std())
        assert abs(response.mean() - .5) < .012 and angle.max() < 22
        if k == 1:
            assert 7 < rms < 12
        if k >= 4:
            assert rms < 1.1
        if k not in (4, 8, 16):
            continue

        # Four by three adjacent plaster repeats at walking distances.
        u, v = np.meshgrid((np.arange(4*n) + .5) / n, (np.arange(3*n) + .5) / n)
        s = u + .061 * np.sin(.87*u - 1.38*v)
        t = v + .061 * np.sin(1.38*u + .87*v)
        shifted = map_coordinates(height, [n*t - .5, n*s - .5], order=1, mode="grid-wrap")
        cx = np.corrcoef(shifted[:, :-n].ravel(), shifted[:, n:].ravel())[0, 1]
        cy = np.corrcoef(shifted[:-n].ravel(), shifted[n:].ravel())[0, 1]
        print("Adjacent repeat correlations", cx, cy)
        assert max(abs(cx), abs(cy)) < .2 and abs(shifted.mean() - height.mean()) < .002


if __name__ == "__main__":
    boards()
    plaster()
