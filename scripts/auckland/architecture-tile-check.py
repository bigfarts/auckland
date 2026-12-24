"""Compare the shared interlock relief with stable 7.5 cm tile survey windows."""
from importlib import import_module
from pathlib import Path
import argparse
import json

import cv2
import numpy as np
import shapely as sh

courses = import_module("architecture-courses")
survey = courses.survey


def observations(report, samples, cover="tile", min_slope=0.18):
    # Only results from the native pass have seven audit entries. The
    # overview, and its unused 7.5 cm control blocks, stay independent.
    roofs = {r[1]: r[3] for r in report if r[2] == cover and len(r[9]) == 7}
    for _, row, outline, a in courses.native.candidates(Path("Auckland-data/sheets"), samples):
        if row[0] not in roofs:
            continue
        # Do not reselect only the survey's strongest spectral peaks.
        keep = (a[:, 5] > min_slope) & (a[:, 6] < 0.13) & (a[:, 14] + a[:, 17] > 0.05)
        keep &= sh.contains_xy(outline.buffer(-1.72), *a[:, :2].T)
        gray = a[:, 7:10] @ [0.299, 0.587, 0.114]
        keep &= (gray > 35) & (gray < 242)
        q = a[keep]
        if len(q) < 5:
            continue
        estimates = np.c_[q[:, 14], q[:, 17], q[:, 14] / (q[:, 17] + 0.001), q[:, 10] / gray[keep]]
        yield len(q), roofs[row[0]] / 1000, np.median(q[:, 5]), np.median(estimates, axis=0)


def sample_map(signal, pitch, slope):
    # Approximate an overhead pixel by averaging the map over its footprint
    # followed by a soft optical response. Wrap across both repeated edges.
    sx = 0.075 * 64 / 0.273
    sy = 0.075 * 64 * np.hypot(1, slope) / pitch
    padded = cv2.copyMakeBorder(signal, 28, 28, 28, 28, cv2.BORDER_WRAP)
    mean = cv2.boxFilter(padded, -1, (round(sx), round(sy)))
    filtered = cv2.GaussianBlur(mean, (0, 0), 4.1)[28:-28, 28:-28]
    z, x = np.mgrid[:64, :64].astype("f")
    for heading in np.radians([13, 29, 47, 67, 81]):
        dx, dz = np.cos(heading), np.sin(heading)
        u = ((dx * x + dz * z) * sx + 23).astype("f")
        v = ((-dz * x + dx * z) * sy + 61).astype("f")
        gray = cv2.remap(filtered, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        yield metrics(gray, dx, dz)


def metrics(gray, dx, dz):
    hp = gray - cv2.GaussianBlur(gray, (0, 0), 1.15)
    crop = hp * survey.win
    power = abs(np.fft.rfft2(crop, (96, 96))[survey.take]) ** 2
    power /= power.sum()
    dot = np.abs(survey.fx * (-dz) + survey.fz * dx) / survey.mag
    rows, ribs = power[dot > 0.977].sum(), power[dot < 0.21].sum()
    return rows, ribs, rows / (ribs + 0.001), crop.std() / np.median(gray[22:42, 22:42])


def synthetic(path, sites, old=False):
    colour, normal = np.fromfile(path, np.uint8).reshape(2, 512, 512, 4)
    pigment = colour[:, :, 0].astype("f") / 255
    for _, pitch, slope, _ in sites:
        n = (normal[:, :, :3].astype("f") - 127.5) / 127.5
        # getTangentFrame normalises by the larger of the two gradients.
        n[:, :, 1] *= (0.273 if old else 0.326) / pitch
        n /= np.linalg.norm(n, axis=2)[:, :, None]
        results = []
        for elevation in np.radians([38, 56, 72]):
            c, s = np.cos(elevation), np.sin(elevation)
            for a in np.radians(np.arange(0, 360, 45) + 22.5):
                sun = np.array([c * np.cos(a), c * np.sin(a), s], dtype="f")
                light = 0.32 + 0.68 * (n @ sun).clip(0, 1)
                signal = 128 * ((pigment * light) / 0.73) ** (1 / 2.2)
                results.extend(sample_map(signal, pitch, slope))
        yield np.median(results, axis=0)


def summarize(name, metrics):
    print(name, "10th / median / 90th percentiles")
    print(np.percentile(list(metrics), [10, 50, 90], axis=0).round(4), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path, help="packed courses.json")
    parser.add_argument("relief", type=Path, help="raw maps from test/architecture-tile-relief.mjs")
    parser.add_argument("--baseline", type=Path, help="optional old maps, without aspect adjustment")
    parser.add_argument("--samples", type=Path, help="optional local .npy cache of extracted survey windows")
    parser.add_argument("--survey", type=Path)
    parser.add_argument("--rgb", type=Path, nargs="+")
    args = parser.parse_args()
    cv2.setNumThreads(1)
    if args.samples and args.samples.exists():
        samples = np.load(args.samples)
    elif args.survey and args.rgb:
        samples = courses.extract(args.survey, courses.Source(args.rgb))
        if args.samples:
            np.save(args.samples, samples)
    else:
        parser.error("provide --survey and --rgb, or existing --samples")
    sites = list(observations(json.loads(args.report.read_bytes()), samples))
    if not sites:
        raise ValueError("no native tile roofs in report and survey")
    print(len(sites), "roofs,", sum(r[0] for r in sites), "native windows")
    print("Course power, rib power, course/rib ratio, RMS / median grey")
    summarize("Photo", (r[3] for r in sites))
    summarize("Shared relief", synthetic(args.relief, sites))
    if args.baseline:
        summarize("Earlier relief", synthetic(args.baseline, sites, old=True))
