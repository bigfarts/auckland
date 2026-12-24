"""Read selected historical LINZ orthophotos without downloading unused pages.

The cache holds original compressed WebP blocks. The stable
manifest lists survey, sheet and row-major block index at the native
(or first overview) level specified below. A tile with no pixels in the
selected area is stored as an empty index. Data stays out of the viewer.
"""

from pathlib import Path
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import re
import struct
import threading
import time

import requests

HOST = 'https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/'
# The first overview is sufficient to identify a roof outline on the
# fine-scale photos. Use the original scans for the broader surveys.
SOURCES = {
    'sn146': ('1940', 0.24, 1),
    'sn143': ('1940-1941', 0.32, 1),
    'sn147': ('1940-1949', 0.32, 1),
    'sn139': ('1939-1940', 0.4, 1),
    'sn583': ('1950-1960', 0.25, 1),
    'sn3800': ('1975', 0.75, 0),
    'sn5308': ('1978-1979', 0.75, 0),
    'sn9938': ('2000', 0.75, 0),
}
LOCAL = threading.local()


def grid(name, tile):
    code, scale, rc = tile.split('_')
    left = (int(code[2:]) - 32) * 24000 + (int(rc[2:]) - 1) * int(scale) * 0.48
    top = (
        (('AY', 'AZ', 'BA', 'BB', 'BC').index(code[:2]) - 2) * 36000
        - 26400
        + (int(rc[:2]) - 1) * int(scale) * 0.72
    )
    _, gsd, level = SOURCES[name]
    metres = gsd * (2**level)
    return (
        round(left),
        round(top),
        metres,
        round(int(scale) * 0.48 / metres),
        round(int(scale) * 0.72 / metres),
    )


def read_span(url, a, b, local):
    if not 0 <= a < b < 130_000_000 or b - a > 32_000_000:
        raise ValueError('Out-of-range scan offset')
    if local and local.is_file():
        with local.open('rb') as source:
            source.seek(a)
            return source.read(b - a)
    if not hasattr(LOCAL, 'session'):
        LOCAL.session = requests.Session()
        LOCAL.session.headers.update({'User-Agent': 'AucklandWalk/1.0 roof history'})
    for attempt in range(4):
        try:
            with LOCAL.session.get(
                url, headers={'Range': f'bytes={a}-{b-1}'}, timeout=(9, 50), stream=True
            ) as r:
                r.raise_for_status()
                if r.status_code != 206 or not r.headers.get('Content-Range', '').startswith(
                    f'bytes {a}-{b-1}/'
                ):
                    raise ValueError('Expected a range response')
                if int(r.headers.get('Content-Length', 0)) != b - a:
                    raise ValueError('Unexpected source length')
                raw = r.content
                if len(raw) != b - a:
                    raise ValueError('Incomplete source')
                LOCAL.bytes += len(raw)
                return raw
        except (requests.RequestException, ValueError):
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def locations(header, level, w, h):
    if header[:4] != b'II*\0':
        raise ValueError('Expected a little-endian classic TIFF')
    (off,) = struct.unpack_from('<I', header, 4)
    for _ in range(level + 1):
        tags = {}
        (n,) = struct.unpack_from('<H', header, off)
        for k in range(n):
            tag, fmt, count, val = struct.unpack_from('<HHII', header, off + 2 + k * 12)
            tags[tag] = (val, fmt, count)
        (off,) = struct.unpack_from('<I', header, off + 2 + n * 12)
    if [tags[k][0] for k in (256, 257, 259, 322, 323)] != [w, h, 50001, 512, 512]:
        raise ValueError(f'Unexpected TIFF structure {tags}')
    blocks = ((w + 511) // 512) * ((h + 511) // 512)
    result = []
    for k in (324, 325):
        ptr, fmt, count = tags[k]
        if count != blocks or fmt != 4:
            raise ValueError('Unexpected TIFF offsets')
        result.append(struct.unpack_from(f'<{count}I', header, ptr))
    return list(zip(*result))


def ranges(indices, entries):
    spans = []
    for i in indices:
        pos, length = entries[i]
        if not pos and not length:
            continue
        if pos < 1024 or not 20 <= length < 2_000_000:
            raise ValueError('Invalid historical block offset')
        a, b = pos - 4, pos + length
        if spans and 0 <= a - spans[-1][1] < 96000 and b - spans[-1][0] < 18_500_000:
            spans[-1][1] = b
            spans[-1][2].append(i)
        else:
            spans.append([a, b, [i]])
    return spans


def filename(folder, survey, tile):
    if survey not in SOURCES or not re.fullmatch(
        r'[A-Z]{2}[0-9]{2}_(1000|5000|10000)_[0-9]{4}', tile
    ):
        raise ValueError('Unexpected sheet name')
    return folder / (survey + '-' + tile + '.tiles')


def load_files(dst):
    with dst.open('rb') as f:
        while pair := f.read(8):
            k, n = struct.unpack('<II', pair)
            if not 20 <= n < 2_000_000:
                raise ValueError('Invalid WebP block length')
            data = f.read(n)
            if len(data) != n or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
                raise ValueError('Incomplete WebP block')
            yield k, data


def acquire(args, survey, tile, indices):
    dst = filename(args.folder, survey, tile)
    # Metadata is deterministic and holes in sparse source imagery are
    # recorded as missing. Repeat runs only fetch newly requested areas.
    stamp = dst.with_suffix('.json')
    if dst.exists() and stamp.exists():
        known = set(json.loads(stamp.read_text()))
        missing = sorted(set(indices) - known)
        if not missing:
            return 0
        saved = dict(load_files(dst))
    else:
        saved, known, missing = {}, set(), indices
    _, _, _, w, h = grid(survey, tile)
    years, scale, level = SOURCES[survey]
    url = f'{HOST}auckland_{survey}_{years}_{scale}m/rgb/2193/{tile}.tiff'
    local = args.full / (survey + '-' + tile + '.tiff') if args.full else None
    LOCAL.bytes = 0
    head = read_span(url, 0, 12288, local)
    blocks = locations(head, level, w, h)
    if not all(0 <= k < len(blocks) for k in indices):
        raise ValueError('Unexpected block index')
    for a, b, which in ranges(missing, blocks):
        data = read_span(url, a, b, local)
        for k in which:
            pos, length = blocks[k]
            if struct.unpack_from('<I', data, pos - 4 - a)[0] != length:
                raise ValueError('Missing COG block leader')
            raw = data[pos - a : pos - a + length]
            if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP' or len(raw) != length:
                raise ValueError('Corrupt survey block')
            saved[k] = raw
    part = dst.with_suffix('.part')
    with part.open('wb') as out:
        for k in sorted(saved):
            out.write(struct.pack('<II', k, len(saved[k])))
            out.write(saved[k])
    part.replace(dst)
    stamp.write_text(json.dumps(sorted(set(indices) | known)))
    return LOCAL.bytes


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    cli.add_argument('--manifest', type=Path, default=Path(__file__).with_suffix('.json'))
    cli.add_argument('--full', type=Path)
    cli.add_argument('--only', nargs='+', help='Survey identifiers to retrieve')
    cli.add_argument('--jobs', type=int, choices=[1, 2, 3, 4], default=2)
    args = cli.parse_args()
    args.folder.mkdir(parents=True, exist_ok=True)
    files = json.loads(args.manifest.read_text())
    if args.only and not set(args.only) <= files.keys():
        cli.error('Survey identifiers must appear in the manifest.')
    missing = []
    total = 0
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        tasks = [
            (name, key, pool.submit(acquire, args, name, key, indices))
            for name, sheets in files.items()
            if not args.only or name in args.only
            for key, indices in sheets.items()
        ]
        for i, (name, key, job) in enumerate(tasks):
            try:
                total += job.result()
                print(i + 1, name, key, total, flush=True)
            except Exception as exc:
                print('Failed', name, key, str(exc)[:230], flush=True)
                missing.append(key)
    if missing:
        raise SystemExit(f'{len(missing)} failed surveys. Run again to fill gaps.')


if __name__ == '__main__':
    main()
