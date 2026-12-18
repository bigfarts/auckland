"""Fit planes to high-uncertainty roofs left by the two previous surveys.

Run from the project root. Never edits a sheet or the AKV2 archives.
    python -B scripts/auckland/architecture-returns.py CACHE /tmp/returns.json
    node scripts/auckland/architecture-returns.mjs /tmp/returns.json --write
"""
from argparse import ArgumentParser
from base64 import b64decode
import ctypes as ct
from gzip import decompress
from importlib import import_module
import json
import os
from pathlib import Path
import subprocess
import tempfile
from time import monotonic

import cv2
import numpy as np

survey = import_module('architecture-roofs')
SOURCE = Path(__file__).resolve()
DATA = SOURCE.parents[2]/'src'/'auckland'
cv2.setNumThreads(1)


def kernel(folder):
    lib = Path(folder)/'returns.so'
    subprocess.run([os.environ.get('CXX', 'c++'), '-std=c++17', '-O3', '-fPIC', '-shared',
                    str(SOURCE.with_suffix('.cpp')), '-o', str(lib)], check=True)
    fit = ct.CDLL(str(lib)).roof_returns
    fit.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_int, ct.c_int,
                    ct.c_void_p, ct.c_int, ct.c_float, ct.c_float, ct.c_float,
                    ct.c_int, ct.c_void_p, ct.c_void_p]
    fit.restype = ct.c_int
    return fit


def candidates(page, skip):
    path = survey.DATA/'roofs'/page
    if not path.is_file():
        return
    profiles = json.loads(decompress(b64decode(path.read_bytes().split(b'"')[3])))
    for r in survey.decode(survey.DATA/'sheets'/page):
        if r[0] < 1 or r[6] not in (1, 2) or not 1 <= r[7] <= 3:
            continue
        if len(r[1]) > 80 or r[3] < 21 or r[4] > 175 or r[8] not in (1, 2):
            continue
        if r[0] in skip or str(r[0]) in profiles or not survey.valid(r):
            continue
        if r[9:10] and r[9]:
            continue
        yield r


def scan(cache, keys, fit):
    past = (DATA/'architecture-recovery-data.js').read_text().split('export const recovered=')[1]
    skip = set(map(int, json.loads(past)))
    skip.update(json.loads((DATA/'structures.json').read_text())['omit'])
    skip.update(int(n) for x in json.loads(
        (DATA/'architecture-clearance-data.js').read_text().split('export const reviewed=')[1]
    ).values() for n in x)
    out = (ct.c_int * 24)()
    info = (ct.c_float * 6)()
    profiles = {}
    count = 0
    total = 0
    samples = []
    start = monotonic()
    for t, key in enumerate(keys):
        page = '%d_%d' % key
        houses = list(candidates(page+'.js', skip))
        total += len(houses)
        if houses:
            y, mask = survey.surfaces(cache, key)
            for r in houses:
                poly = np.asarray(r[1], np.int32)
                n = fit(y.ctypes.data, mask.ctypes.data, y.shape[0], survey.PAD,
                        poly.ctypes.data, poly.size // 2,
                        r[2]*.1, r[3]*.1, r[4]*.1, r[8], out, info)
                if n:
                    assert n in (7, 12, 17, 22)
                    profiles.setdefault(page, {})[r[0]] = out[:n]
                    count += 1
                    samples.append(info[:])
        if (t+1) % 300 == 0 or t+1 == len(keys):
            print(f'{t+1}/{len(keys)} sheets, {count}/{total} new profiles, '
                  f'{monotonic()-start:.1f} s', flush=True)
    if samples:
        a = np.array(samples)
        print(f'{int(a[:, 4].sum())} held-out returns. Mean capped hold-out cost '
              f'{np.average(a[:, 2], weights=a[:, 4]):.3f} -> '
              f'{np.average(a[:, 3], weights=a[:, 4]):.3f}')
    return profiles


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--cells', help='Optional comma-separated list of i_j pages')
    args = parser.parse_args()
    names = args.cells.split(',') if args.cells else [
        f.stem for f in (survey.DATA/'sheets').glob('*.js')]
    pages = [tuple(map(int, name.split('_'))) for name in names]
    pages.sort(key=lambda q: (q[0]//4, q[1]//6, *q))
    with tempfile.TemporaryDirectory() as temp:
        results = scan(args.cache, pages, kernel(temp))
    args.output.write_text(json.dumps(results, separators=(',', ':'), sort_keys=True)+'\n')
