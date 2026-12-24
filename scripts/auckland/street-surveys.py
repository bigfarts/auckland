"""Assemble aligned 1 m Auckland surface/ground grids for offline modelling.

Inputs are the 2024 LINZ Part 1 and Part 2 COGs in NZTM2000. The manifest
lists selected 512 m blocks in row-major order. Never interpolate a missing
pixel. Part 1 has precedence on overlaps. Use --prior to read previous
DSM range downloads, e.g. the cache from roof_primary_blocks.py.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import re
import struct
import threading
import time

import numpy as np
import rasterio
from rasterio.io import MemoryFile
import requests

BASE = 'https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/'
LOCAL = threading.local()


def fetch(url, span=None):
    if not hasattr(LOCAL, 'session'):
        LOCAL.session = requests.Session()
        LOCAL.session.headers.update({'User-Agent': 'AucklandWalk/1.0 surface survey'})
    bounds = {}
    if span:
        first, last = span
        if not 0 <= first < last <= 100_000_000:
            raise ValueError(span)
        bounds = {'Range': f'bytes={first}-{last-1}'}
    for attempt in range(4):
        try:
            with LOCAL.session.get(url, headers=bounds, stream=True, timeout=(10, 65)) as r:
                r.raise_for_status()
                if span and (r.status_code != 206 or not r.headers.get(
                        'Content-Range', '').startswith(f'bytes {first}-{last-1}/')):
                    raise ValueError('Unexpected range response')
                size = int(r.headers['Content-Length'])
                if not 0 < size <= 100_000_000 or (span and size != last-first):
                    raise ValueError('Unexpected survey length')
                data = r.content
                if len(data) != size:
                    raise ValueError('Incomplete survey')
                LOCAL.received += size
                return data
        except (requests.RequestException, ValueError):
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def sparse(url, blocks, prior):
    # Preserve the original compressed TIFF blocks. Strip overview links
    # and use sparse TIFF offsets to leave unrequested areas as NoData.
    saved = []
    for path in prior:
        a, b = map(int, path.stem.split('-')[-2:])
        if b-a == path.stat().st_size:
            saved.append((a, b, path))

    def read(a, b):
        for x, y, path in saved:
            if x <= a and y >= b:
                with path.open('rb') as src:
                    src.seek(a-x)
                    return src.read(b-a)
        return fetch(url, (a, b))

    head = bytearray(read(0, 4096))
    if head[:4] != b'II*\x00':
        raise ValueError('Expected a classic TIFF')
    ifd, = struct.unpack_from('<I', head, 4)
    n, = struct.unpack_from('<H', head, ifd)
    tags = {}
    for k in range(n):
        tag, kind, count, arg = struct.unpack_from('<HHII', head, ifd+2+k*12)
        tags[tag] = (arg, kind, count)
    if [tags[k][0] for k in [256, 257, 322, 323]] != [4800, 7200, 512, 512]:
        raise ValueError('Unexpected source grid')
    if any(tags[k][1:] != (4, 150) for k in (324, 325)):
        raise ValueError('Unexpected source blocks')
    off, size = (tags[k][0] for k in (324, 325))
    pos, length = (struct.unpack_from('<150I', head, p) for p in (off, size))
    head[8:ifd] = bytes(ifd-8)
    struct.pack_into('<I', head, ifd+2+12*n, 0)
    for p in (off, size):
        head[p:p+600] = bytes(600)
    spans = []
    for k in sorted(blocks, key=pos.__getitem__):
        if not pos[k] and not length[k]:
            continue
        a, b = pos[k]-4, pos[k]+length[k]+4
        if not (4096 < a < b and length[k]):
            raise ValueError('Missing elevation block')
        # Reuse cached bytes before considering wider HTTP ranges.
        hit = next((str(p) for x, y, p in saved if x <= a and y >= b), None)
        if spans and spans[-1][3] == hit and a-spans[-1][1] < 90000 and b-spans[-1][0] < 24000000:
            spans[-1][1] = b
            spans[-1][2].append(k)
        else:
            spans.append([a, b, [k], hit])
    for a, b, ks, _ in spans:
        buf = read(a, b)
        for k in ks:
            i = pos[k]-a
            if struct.unpack_from('<I', buf, i-4)[0] != length[k]:
                raise ValueError('Unexpected TIFF block')
            struct.pack_into('<I', head, off+4*k, len(head))
            struct.pack_into('<I', head, size+4*k, length[k])
            head.extend(buf[i:i+length[k]])
    return bytes(head)


def build(options, mode, key, parts):
    out = options.folder / mode / (key+'.tiff')
    LOCAL.received = 0
    if out.is_file():
        return key, mode, 0
    profile = None
    for part, blocks in sorted(parts.items()):
        if part not in ('1', '2') or not re.fullmatch(r'[A-Z]{2}[0-9]{2}_10000_[0-9]{4}', key):
            raise ValueError('Invalid LINZ sheet')
        url = f'{BASE}auckland-part-{part}_2024/{mode}_1m/2193/{key}.tiff'
        if blocks == 'full':
            data = fetch(url)
        else:
            if not blocks or any(not 0 <= k < 150 for k in blocks):
                raise ValueError('Invalid survey blocks')
            prior = []
            if options.prior and mode == 'dsm':
                prior = list(options.prior.glob(f'{key}-{part}-*-*.bin'))
            data = sparse(url, blocks, prior)
        with MemoryFile(data) as mem, mem.open() as ds:
            if (ds.crs.to_epsg() != 2193 or ds.res != (1, 1) or ds.nodata != -9999
                    or ds.shape != (7200, 4800) or ds.dtypes != ('float32',)):
                raise ValueError('Unexpected Auckland elevation source')
            if len(parts) > 1:
                if profile is None:
                    profile = ds.profile
                    combined = ds.read(1)
                else:
                    if ds.transform != profile['transform']:
                        raise ValueError('Mismatched survey grids')
                    patch = ds.read(1)
                    np.copyto(combined, patch, where=combined == -9999)
    tmp = out.with_suffix('.part')
    if profile:
        with rasterio.open(tmp, 'w', **profile, sparse_ok=True, MAX_Z_ERROR=0) as target:
            target.write(combined, 1)
        with rasterio.open(tmp) as check:
            if not np.array_equal(check.read(1), combined):
                raise ValueError('Unexpected data loss in merged survey')
    else:
        tmp.write_bytes(data)
    tmp.replace(out)
    return key, mode, LOCAL.received


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    cli.add_argument('--prior', type=Path)
    cli.add_argument('--jobs', type=int, choices=range(1, 5), default=2)
    cli.add_argument('--layers', nargs='+', choices=['dsm', 'dem'], default=['dsm', 'dem'])
    cli.add_argument('--only', nargs='+', help='Subset of sheet names')
    args = cli.parse_args()
    sheets = json.loads(Path(__file__).with_suffix('.json').read_text())
    absent = set(args.only or ()) - sheets.keys()
    if absent:
        cli.error(f'Unknown sheets: {sorted(absent)}')
    for mode in set(args.layers):
        (args.folder / mode).mkdir(exist_ok=True, parents=True)
    queue = [(mode, key, parts) for key, parts in sheets.items()
             if not args.only or key in args.only for mode in dict.fromkeys(args.layers)]
    total = 0
    failed = []
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        pending = [pool.submit(build, args, *job) for job in queue]
        for i, task in enumerate(pending):
            try:
                key, mode, n = task.result()
                total += n
                print(i+1, key, mode, n, total, flush=True)
            except Exception as exc:
                print(i+1, queue[i][:2], str(exc), flush=True)
                failed.append(queue[i][:2])
    if failed:
        raise SystemExit(f'{len(failed)} pages failed. Retry to fill in gaps.')
