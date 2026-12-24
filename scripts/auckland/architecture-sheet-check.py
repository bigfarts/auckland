"""Check measured standing ribs against native 75 mm windows and the shared scan."""
from importlib import import_module
from pathlib import Path
import argparse
import json

import cv2
import numpy as np

reference = import_module("architecture-tile-check")


def maps():
    def image(name):
        path = Path("public/assets/detail") / ("corrugated_iron_03_" + name + ".jpg")
        return cv2.imread(str(path))[::-1, :, ::-1].astype("f") / 255

    def filtered(a):
        # Common footprint in the 2048-square maps. 75 mm covers about 13
        # texels across a 61 x 190 mm scan and 57 along the 2.7 m dimension.
        p = cv2.copyMakeBorder(a, 72, 72, 72, 72, cv2.BORDER_WRAP)
        return cv2.GaussianBlur(p, (0, 0), 4.8, sigmaY=17.2)[72:-72, 72:-72]

    colour = image("diff")
    colour = np.where(colour < 0.04045, colour / 12.92, ((colour + 0.055) / 1.055) ** 2.4)
    normal = image("nor_gl") * 2 - 1
    assert colour.shape == normal.shape == (2048, 2048, 3)
    # Signed unit normal X should cross zero at the physical crest.
    gx = normal[:, :, 0].mean(axis=0)
    assert np.argmax(abs(np.fft.rfft(gx))) == 61
    angle = (np.arange(2048) + 0.5) * (2 * np.pi * 61 / 2048)
    wave = np.exp(-1j * angle)
    crest = -np.angle(1j * (gx @ wave)) / (2 * np.pi)
    tint = 2 * (colour.mean(axis=0) / colour.mean(axis=0).mean(axis=0) - 1).T @ wave / len(wave)
    print("Crest phase", round(float(crest), 4), "cosine", tint.real.round(4), "sine", -tint.imag.round(4))
    assert abs(crest - 0.0217) < 0.001
    assert np.max(abs(tint - (np.array([0.1526, 0.0717, 0.0353]) + 0.0322j))) < 0.001
    return filtered(colour), filtered(normal)


def join(phase, width, span):
    a, b = phase - span * 0.5, phase + span * 0.5
    return ((np.floor(b) - np.floor(a)) * width + np.minimum(b % 1, width) - np.minimum(a % 1, width)) / span


def render(textures, pitch, slope, offset, earlier):
    results = []
    z, x = np.mgrid[:64, :64].astype("f")
    for heading in np.radians([13, 29, 47, 67, 81]):
        dx, dz = np.cos(heading), np.sin(heading)
        phase = ((dx * x + dz * z) * 0.075 + offset) / pitch
        v = (-dz * x + dx * z) * (0.075 * np.hypot(1, slope)) + 3.1
        span = 0.075 * (abs(dx) + abs(dz)) / pitch
        u = (phase * 2048 / 61).astype("f")
        v = (v * 2048 / 2.7).astype("f")
        colour, norm = [cv2.remap(t, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP) for t in textures]
        right = join(phase - 12.5 / 190, 20 / 190, span)
        left = join(phase + 32.5 / 190, 20 / 190, span)
        web = 1.45 * (right - left)
        if not earlier:
            web /= 1 + (np.hypot(1, 1.45) - 1) * (1 - (right + left))
            angle = 2 * np.pi * phase[:, :, None]
            t = min(1, span / 1.08)
            tint = np.cos(angle) * [0.1526, 0.0717, 0.0353] - 0.0322 * np.sin(angle)
            colour /= 1 + 0.72 * (1 - t * t * (3 - 2 * t)) * tint
        grey = colour @ np.array([6.187 * 0.225, 5.395 * 0.68, 5.415 * 0.095], dtype="f")
        nx = web + 0.045 * 0.81 * norm[:, :, 0]
        ny = 0.81 * norm[:, :, 1]
        n = np.stack((nx, ny, np.ones_like(nx)), axis=2)
        n /= np.linalg.norm(n, axis=2)[:, :, None]
        for elevation in np.radians([38, 56, 72]):
            c, s = np.cos(elevation), np.sin(elevation)
            for a in np.radians(np.arange(0, 360, 45) + 22.5):
                sun = np.array([c * np.cos(a), c * np.sin(a), s], dtype="f")
                light = 0.32 + 0.68 * (n @ sun).clip(0, 1)
                signal = 128 * (grey * light / 0.73) ** (1 / 2.2)
                results.append(reference.metrics(signal, dx, dz))
    return np.median(results, axis=0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path, help="packed courses.json")
    parser.add_argument("samples", type=Path, help="native samples.npy saved by architecture-tile-check.py")
    args = parser.parse_args()
    cv2.setNumThreads(1)
    textures = maps()
    sites = reference.observations(json.loads(args.report.read_bytes()), np.load(args.samples), "iron", 0.055)
    sites = [r for r in sites if abs(r[1] * 1000 - 190) < 9.5]
    print(len(sites), "roofs,", sum(r[0] for r in sites), "native windows")
    if not sites:
        raise ValueError("no supported measured sheet roofs in report and survey")
    photo = np.array([r[3] for r in sites])
    print("Row power, rib power, row/rib ratio, RMS / median grey")
    reference.summarize("Photo", photo)
    error = []
    for earlier in [True, False]:
        metrics = np.array([render(textures, p, m, 1 + (i * 0.37) % 2, earlier)
                            for i, (_, p, m, _) in enumerate(sites)])
        reference.summarize("Earlier" if earlier else "Revised", metrics)
        error.append(abs(metrics[:, 3] - photo[:, 3]))
    print("Closer RMS on", int(np.sum(error[1] < error[0])), "of", len(sites), "roofs")
