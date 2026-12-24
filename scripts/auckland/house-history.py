"""Compare dated roof boundaries with surveyed Auckland footprints.

Run house-history-rows.mjs and roof_history_source.py first. The derived
table contains only positive footprint IDs, plan signatures and a broad
evidence class. Never fit a construction year or a material from a scan.
"""

import argparse
import base64
import ctypes
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import cv2
import numpy as np

from roof_history_source import filename, grid, load_files

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = Path(__file__).with_name('roof_history_source.json')
CONTROL = 'sn5308'


def plans(source):
    pages, keys, stamps, positions = [], [], [], []
    vertices, offsets = [], [0]
    with source.open('rb') as src:
        for line in src:
            page, houses = json.loads(line)
            i, j = map(int, page.split('_'))
            for fid, stamp, ring in houses:
                if len(ring) < 6 or len(ring) % 2 or not 0 < fid < 2**31:
                    raise ValueError((page, fid))
                x, z = ring[::2], ring[1::2]
                positions.append(
                    ((min(x) + max(x)) * 0.05 + i * 1200, (min(z) + max(z)) * 0.05 + j * 1200)
                )
                pages.append(page)
                keys.append(fid)
                stamps.append(stamp)
                offsets.append(offsets[-1] + len(x))
                for a, b in zip(x, z):
                    vertices.append((a + 12000 * i, b + 12000 * j))
    return (
        pages,
        np.array(keys, 'i4'),
        np.array(stamps, 'u4'),
        np.array(positions, 'f8'),
        np.array(offsets, 'i4'),
        np.array(vertices, 'i4'),
    )


def historical(folder, survey, tile, requested):
    x, z, res, w, h = grid(survey, tile)
    out = np.zeros((h, w), 'u1')
    path = filename(folder, survey, tile)
    if not set(requested) <= set(json.loads(path.with_suffix('.json').read_text())):
        raise ValueError(f'Incomplete survey {path}')
    allowed = set(requested)
    for i, data in load_files(path):
        if i not in allowed:
            continue
        q = cv2.imdecode(np.frombuffer(data, 'u1'), cv2.IMREAD_UNCHANGED)
        if q is None or q.shape[:2] != (512, 512):
            raise ValueError((survey, tile, i))
        patch = cv2.cvtColor(q, cv2.COLOR_BGR2GRAY) if q.ndim == 3 else q
        if q.ndim == 3 and q.shape[2] == 4:
            patch[q[:, :, 3] < 232] = 0
        row, col = divmod(i, (w + 511) // 512)
        box = out[row * 512 : row * 512 + 512, col * 512 : col * 512 + 512]
        box[:] = patch[: box.shape[0], : box.shape[1]]
    return x, z, res, out


def contemporary(path):
    i, j = map(int, path.stem.split('_'))
    data = base64.b64decode(path.read_bytes().split(b'"')[3])
    image = cv2.imdecode(np.frombuffer(data, 'u1'), cv2.IMREAD_COLOR)
    if image is None or image.shape != (2002, 2002, 3):
        raise ValueError(path)
    # One pixel of overlap is stored along each edge.
    return i * 1200 - 0.6, j * 1200 - 0.6, 0.6, cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)


def build(work):
    so = Path(work) / 'boundary.so'
    source = Path(__file__).with_suffix('.cpp')
    subprocess.run(
        ['c++', '-O3', '-std=c++17', '-shared', '-fPIC', str(source), '-o', str(so)], check=True
    )
    lib = ctypes.CDLL(str(so))
    for run in [lib.measure, lib.context]:

        def arr(dtype):
            return np.ctypeslib.ndpointer(dtype, flags='C_CONTIGUOUS')

        run.argtypes = [
            ctypes.c_int,
            arr('i4'),
            arr('f4'),
            arr('u1'),
            ctypes.c_int,
            ctypes.c_int,
            ctypes.c_float,
            arr('f4'),
        ]
        run.restype = None
    return lib


def regions(pos, name, tiles):
    # Historical sheets are rectangular, walking sheets square. They
    # share a 24 by 36 km grid. Exclude clipped plans near sheet edges.
    if name == 'now':
        width, depth = 1200, 1200
    else:
        size = int(next(iter(tiles)).split('_')[1])
        width, depth = round(0.48 * size), round(0.72 * size)
    address = (pos[:, 0] // width) * 4096 + (pos[:, 1] + 26400) // depth
    order = address.argsort(kind='stable')
    keys, ranges = np.unique(address[order], return_index=True)
    targets = dict(zip(keys, np.split(order, ranges[1:])))
    for tile in tiles:
        if name == 'now':
            i, j = map(int, tile.stem.split('_'))
            x, z = i * 1200, j * 1200
        else:
            x, z, _, _, _ = grid(name, tile)
        group = targets.get((x // width) * 4096 + (z + 26400) // depth)
        if group is not None:
            yield tile, group


def assess(lib, db, folder, name, tiles, controls):
    _, ids, _, pos, offsets, vertices = db
    metrics = np.full((len(ids), 7), -1, 'f4')
    window = np.full((len(ids), 6), -1, 'f4') if name in (FIF, LAST) else None
    if name == 'now':
        tiles = sorted((ROOT / 'Auckland-data/detail').glob('*.js'))
    for tile, indexes in regions(pos, name, tiles):
        if name == 'now':
            x, z, scale, img = contemporary(tile)
        else:
            x, z, scale, img = historical(folder, name, tile, tiles[tile])
        h, w = img.shape
        length = len(indexes)
        cuts = np.zeros(length + 1, 'i4')
        cuts[1:] = np.cumsum(offsets[indexes + 1] - offsets[indexes])
        path = np.concatenate([vertices[offsets[i] : offsets[i + 1]] for i in indexes])
        points = np.ascontiguousarray((path * 0.1 - [x, z]) / scale - 0.5, dtype='f4')
        out = np.full((length, 6), -1, 'f4')
        lib.measure(length, cuts, points, img, w, h, scale, out)
        metrics[indexes, :6] = out
        if window is not None:
            out.fill(-1)
            lib.context(length, cuts, points, img, w, h, scale, out)
            window[indexes] = out
        if controls:
            # A nearby offset retains the orientation, shape and general
            # development density. A neighbouring home can match by chance.
            angle = (ids[indexes] % 701) * (2 * np.pi / 701)
            direction = np.stack([np.cos(angle), np.sin(angle)], axis=1)
            points += np.repeat(direction * 14.1 / scale, np.diff(cuts), axis=0)
            out.fill(-1)
            lib.measure(length, cuts, points, img, w, h, scale, out)
            metrics[indexes, 6] = out[:, 0]
    return metrics, window


EARLY = ('sn146', 'sn143', 'sn139', 'sn147')
FIF = 'sn583'
MID = 'sn3800'
LAST = 'sn9938'


def clearing(table, windows, name):
    # Low variation across the *whole* plan and its surroundings, with
    # contrast nearby. A missing, uniformly blank or overexposed scan
    # supplies no negative evidence. Shading and foliage are ambiguous too.
    avg, sd, spread, local, edge, count = windows[name][:, :6].T
    score = table[name][:, 0]
    return (
        (avg > 34)
        & (avg < 208)
        & (sd < 8.8)
        & (spread < 58)
        & (count > 699)
        & (local > 15)
        & (edge > 8)
        & (sd < 0.42 * local)
        & (score >= 0)
        & (score < 0.146)
    )


def classify(table, windows, control=False):
    """Return evidence bins, never a construction year or a certain style."""
    # All positive gates are tested again in the control at a displaced
    # position. Each uses a complete second search for the best match.
    k = 6 if control else 0
    early = np.maximum.reduce([table[n][:, k] for n in EARLY])
    f, m, l, recent = (table[n][:, k] for n in (FIF, MID, LAST, 'now'))
    present = (recent >= 0.49) & (l >= 0.48) & (m >= 0.46) & (np.maximum(l, m) >= 0.66)
    # A broad earlier time bracket, requiring independent later flights.
    pre = present & (early >= 0.747) & (f >= 0.435)
    mid = present & (f >= 0.715)
    f_clear = clearing(table, windows, FIF)
    later = present & f_clear & (m >= 0.725) & (l >= 0.55) & (early < 0.316)
    established = present & (m >= 0.815) & (l >= 0.67)
    # For recent development, require evidence of an earlier open site,
    # an unambiguous contemporary silhouette and no earlier positive.
    undeveloped = (
        clearing(table, windows, LAST)
        & (m >= 0)
        & (m < 0.18)
        & (f < 0.243)
        & (early < 0.258)
        & (recent >= 0.616)
    )
    return np.select([pre, mid, later, established, undeveloped], [1, 2, 3, 4, 5], 0).astype('u1')


def write(result, db, destination):
    pages, ids, stamps = db[:3]
    groups = {}
    for k in np.flatnonzero(result):
        groups.setdefault(pages[k], []).append([int(ids[k]), int(stamps[k]), int(result[k])])
    destination.write_text(json.dumps(groups, separators=(',', ':')) + '\n')


def validation(code, check):
    # The 1978-79 flight is never used by classify, including for weak
    # 1975 matches or apparently bare ground. Report only common coverage.
    matched = (check[:, 0] >= 0) & (check[:, 6] >= 0)
    for value in [1, 2, 3, 4, 5]:
        group = check[matched & (code == value)]
        if not len(group):
            continue
        pairs = group[:, [0, 6]]
        print(
            '1978/79 survey',
            value,
            len(group),
            'median scores',
            np.round(np.median(pairs, axis=0), 3),
            'fraction above 0.45',
            np.round((pairs >= 0.45).mean(axis=0), 3),
        )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('plans', type=Path)
    cli.add_argument('blocks', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument(
        '--audit', action='store_true', help='Also run the displaced and reserved-flight checks'
    )
    cli.add_argument('--scores', type=Path, help='Save intermediate metrics for review')
    args = cli.parse_args()
    cv2.setNumThreads(1)
    db = plans(args.plans)
    files = json.loads(MANIFEST.read_text())
    table, windows = {}, {}
    if args.scores:
        args.scores.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as work:
        lib = build(work)
        for name in (*EARLY, FIF, MID, LAST, 'now'):
            score, window = assess(lib, db, args.blocks, name, files.get(name), args.audit)
            print('Measured', name, int((score[:, 0] >= 0).sum()), flush=True)
            table[name] = score
            if window is not None:
                windows[name] = window
            if args.scores:
                np.save(args.scores / (name + '-metrics.npy'), score)
                if window is not None:
                    np.save(args.scores / (name + '-window.npy'), window)
        result = classify(table, windows)
        write(result, db, args.output)
        print('Counts by class', np.bincount(result), flush=True)
        if args.audit:
            print('Displaced', np.bincount(classify(table, windows, True)), flush=True)
            check, _ = assess(lib, db, args.blocks, CONTROL, files[CONTROL], True)
            if args.scores:
                np.save(args.scores / (CONTROL + '-metrics.npy'), check)
            validation(result, check)


if __name__ == '__main__':
    main()
