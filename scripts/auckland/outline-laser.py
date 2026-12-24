"""Conservative off-line comparison of viewer plans with the 2024 DSM/DEM."""
import argparse
from collections import Counter
import ctypes as ct
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import rasterio


def compile_kernel(directory):
    source = Path(__file__).with_suffix('.cpp')
    library = Path(directory) / 'outline.so'
    subprocess.run(['c++', '-O3', '-std=c++17', '-shared', '-fPIC', str(source), '-o', str(library)], check=True)
    kernel = ct.CDLL(str(library)).outline_measure
    p, i = ct.c_void_p, ct.c_int
    kernel.argtypes = [p, p, i, i, i, i, p, i, p]
    kernel.restype = i
    return kernel


def measure(kernel, dsm, dem, x, z, records):
    data = []
    for row in records:
        rings = [row[8], *(row[9] or [])]
        data.append(len(rings))
        for ring in rings:
            if len(ring) % 2:
                raise ValueError(row[0])
            data.append(len(ring) // 2)
            data.extend(ring)
    data = np.array(data, dtype=np.int32)
    results = np.empty((len(records), 14), dtype=np.int32)
    assert dsm.flags.c_contiguous and dem.flags.c_contiguous and dsm.dtype == dem.dtype == np.float32
    size = kernel(dsm.ctypes.data, dem.ctypes.data, dsm.shape[1], dsm.shape[0], x, z,
                  data.ctypes.data, len(records), results.ctypes.data)
    assert size == len(data)
    return results


def scan(args, kernel):
    pages = {}
    with args.plans.open('rb') as src:
        for line in src:
            key = line.split(b'"', 2)[1].decode()
            pages[tuple(1200 * int(v) for v in key.split('_'))] = line
    tallies = Counter()
    with args.output.open('w') as out, rasterio.Env(GDAL_CACHEMAX=32000000):
        for i, path in enumerate(sorted((args.survey / 'dsm').glob('*.tiff'))):
            with rasterio.open(path) as a, rasterio.open(args.survey / 'dem' / path.name) as b:
                assert a.crs == b.crs and a.crs.to_epsg() == 2193 and a.res == (1, 1)
                assert a.transform == b.transform and a.shape == b.shape
                u, v = round(a.bounds.left - 1756000), round(5919600 - a.bounds.top)
                assert u % 1200 == v % 1200 == 0
                dsm, dem = a.read(1, out_dtype='float32'), b.read(1, out_dtype='float32')
            for x in range(0, dsm.shape[1], 1200):
                for z in range(0, dsm.shape[0], 1200):
                    line = pages.pop((u + x, v + z), None)
                    if line is None:
                        continue
                    key, page = json.loads(line)
                    readings = measure(kernel, dsm, dem, x, z, page)
                    rows = [[r[0], r[1], *m] for r, m in zip(page, readings.tolist()) if m[1] or m[5]]
                    tallies['tested'] += len(page)
                    tallies['data'] += len(rows)
                    tallies['height_or_edges'] += sum(
                        total >= 15 and valid >= .9*total and high >= .8*valid
                        for total, valid, high, *_ in readings.tolist())
                    if rows:
                        out.write(json.dumps([key, rows], separators=(',', ':')) + '\n')
            del dsm, dem
            if i % 15 == 0:
                print(i, path.name, tallies)
    print('Remaining pages outside laser coverage', len(pages))
    print(tallies)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('plans', 'survey', 'output'):
        parser.add_argument(key, type=Path)
    with TemporaryDirectory() as tmp:
        scan(parser.parse_args(), compile_kernel(tmp))
