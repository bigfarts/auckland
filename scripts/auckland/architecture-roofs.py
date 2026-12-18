"""Fit Auckland roof ridges using the existing survey cache and packed outlines.

    python -B scripts/auckland/architecture-roofs.py /path/to/survey/cache
    python -B scripts/auckland/architecture-roofs.py /path/to/survey/cache --cell=-1,2

Only Auckland-data/roofs is written. The companion arithmetic kernel is
compiled into a temporary directory. Measurements are optional at runtime.
"""
import argparse
import base64
import ctypes as ct
import gzip
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import time
import cv2
import numpy as np
from common import pack, store, tag
from sample import gather

DATA = Path(__file__).resolve().parents[2] / 'Auckland-data'
PAD = 80
KINDS = (1, 2, 3, 4, 5, 6, 7, 9)


def kernel(target):
    source = Path(__file__).with_suffix('.cpp')
    path = Path(target) / 'roof-survey.so'
    subprocess.run([os.environ.get('CXX', 'c++'), '-O3', '-std=c++17', '-fPIC', '-shared',
                    str(source), '-o', str(path)], check=True)
    fit = ct.CDLL(str(path)).roof_survey
    fit.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_int, ct.c_int, ct.c_void_p,
                    ct.c_int, ct.c_float, ct.c_float, ct.c_int, ct.c_int, ct.c_void_p, ct.c_void_p]
    fit.restype = ct.c_int
    return fit


def decode(path):
    buffer = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    magic, i, j, trees, size = struct.unpack_from('<4siiII', buffer)
    if magic != b'AKL2' or path.stem != tag((i, j)):
        raise ValueError(f'Not an Auckland street sheet: {path}')
    return json.loads(buffer[-size:])['b']


def valid(r):
    if r[6] not in KINDS or r[8] not in (1, 2, 3) or r[4] - r[3] < 8:
        return False
    if len(r) > 10 and (r[10] or r[11]):
        return False
    return 6 <= len(r[1]) <= 332


def surfaces(root, key):
    dem, surface, rgb = gather(root, key, PAD)
    y = surface + cv2.resize(dem, surface.shape[::-1])
    red, green, blue = cv2.split(rgb)
    leaves = (green > red * 1.105) & (green > blue * 1.26)
    avoid = cv2.resize(leaves.view(np.uint8), surface.shape[::-1], interpolation=cv2.INTER_NEAREST)
    usable = ((surface > 1.76) & (avoid == 0) & np.isfinite(y)).view(np.uint8)
    return np.ascontiguousarray(y, np.float32), np.ascontiguousarray(usable)


def measure(root, key, fit, report=None):
    buildings = [r for r in decode(DATA / 'sheets' / (tag(key) + '.js')) if valid(r)]
    summary = np.zeros(9, np.float64)
    summary[0] = len(buildings)
    if not buildings:
        return {}, summary
    y, valid_mask = surfaces(root, key)
    elevation, mask = y.ctypes.data, valid_mask.ctypes.data
    out, diagnostics = (ct.c_int * 32)(), (ct.c_float * 6)()
    result = {}
    for r in buildings:
        plan = np.asarray(r[1], dtype=np.int32)
        limit = 2 if r[6] == 9 else 3 if r[6] in (1, 2) else 4
        diagnostics[5] = 0
        n = fit(elevation, mask, y.shape[0], PAD, plan.ctypes.data, len(plan) // 2,
                (r[2] + r[3]) * .1, (r[4] - r[3]) * .1, r[8], limit,
                out, diagnostics)
        if not diagnostics[5]:
            continue
        summary[1] += 1
        summary[2] += diagnostics[0]
        summary[3] += diagnostics[1]
        if n:
            if (n - 1) % 5 or n > 1 + limit * 5:
                raise ValueError(f'Bad roof descriptor at {key} fid {r[0]}')
            result[r[0]] = out[:n]
            wings = (n - 1) // 5
            summary[4] += 1
            summary[4 + wings] += 1
        if report is not None:
            report.append([r[0], r[6], round(diagnostics[0], 3),
                           round(diagnostics[1], 3), int(diagnostics[5]), out[:n]])
    return result, summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, help='Source folder containing the local survey cache')
    parser.add_argument('--out', type=Path, default=DATA / 'roofs')
    parser.add_argument('--cell', type=lambda s: tuple(map(int, s.split(','))), action='append')
    parser.add_argument('--diagnostics', type=Path)
    parser.add_argument('--resume', action='store_true')
    args = parser.parse_args()
    if args.out.resolve() == (DATA / 'sheets').resolve():
        parser.error('Select a separate destination for the roof measurements.')
    keys = args.cell or [tuple(map(int, p.stem.split('_'))) for p in (DATA / 'sheets').glob('*.js')]
    keys.sort(key=lambda k: (((k[0] // 4) * 4 + 2) ** 2 + (((k[1] + 22) // 6) * 6 - 19) ** 2,
                             k[1], k[0]))
    start, size = time.monotonic(), 0
    total = np.zeros(9, np.float64)
    with tempfile.TemporaryDirectory() as tmp:
        fit = kernel(tmp)
        for i, key in enumerate(keys, 1):
            filename = args.out / (tag(key) + '.js')
            if args.resume and filename.exists():
                continue
            rows = [] if args.diagnostics else None
            result, summary = measure(args.root, key, fit, rows)
            total += summary
            payload = base64.b64encode(gzip.compress(pack(result), compresslevel=7, mtime=0))
            raw = b'globalThis.loadAuckland("' + tag(key).encode() + b'","' + payload + b'");\n'
            store(raw, filename)
            if rows is not None:
                store(pack(rows), args.diagnostics / (tag(key) + '.json'))
            size += len(raw)
            if i <= 5 or i % 75 == 0 or i == len(keys):
                tried, count, first, final, roofs, *parts = total
                print(f'{i}/{len(keys)} cells, {int(roofs):,} fitted of {int(count):,} valid '
                      f'({int(tried):,} candidates), by wing count {list(map(int, parts))}, '
                      f'robust loss {first/max(1,count):.3f} -> {final/max(1,count):.3f}, '
                      f'{size/1e6:.2f} MB, {time.monotonic()-start:.1f}s', flush=True)


if __name__ == '__main__':
    main()
