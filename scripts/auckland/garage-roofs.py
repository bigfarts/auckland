"""Replay the reviewed garage roofs. Caches contain survey data, not viewer assets."""

from argparse import ArgumentParser
from collections import defaultdict
from contextlib import ExitStack
import gzip
import hashlib
import json
from pathlib import Path

import shapely as sh
import numpy as np
import rasterio as rio
from flat_sheds import source
from replacement_sites import tiles, photo
from garage_surfaces import grid_fit, point_fit


def origin(k):
    return (
        (int(k[2:4]) - 32) * 24000 + (int(k[7:9]) - 1) * 480,
        ('AY AZ BA BB BC'.split().index(k[:2]) - 2) * 36000 - 26400 + (int(k[5:7]) - 1) * 720,
    )


def crop(file, k, selected, cache):
    import laspy

    x0, z0 = origin(k)
    mask = np.zeros((721, 481), bool)
    for key, r, _, _ in selected:
        ring = (
            np.asarray(r[1]).reshape((-1, 2)) / 10 + np.array(key.split('_'), float) * 1200 - [x0, z0]
        )
        a, b = np.floor(np.amin(ring, axis=0) - 6).astype(int)
        c, d = np.ceil(np.amax(ring, axis=0) + 6).astype(int)
        if a >= 481 or b >= 721 or c <= 0 or d <= 0:
            raise ValueError(k)
        mask[max(0, b) : d, max(0, a) : c] = True
    dtype = np.dtype(
        [
            ('x', 'u2'),
            ('z', 'u4'),
            ('y', 'i4'),
            ('src', 'u2'),
            ('flag', 'u1'),
            ('i', 'u2'),
            ('cls', 'u1'),
        ]
    )
    results = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as f:
        u, v, _ = f.header.mins
        a, b, _ = f.header.maxs
        check = np.array(
            [u - 1756000 - x0, 5919600 - b - z0, a - 1756000 - x0 - 480, 5919600 - v - z0 - 720]
        )
        if abs(check).max() > 2:
            raise ValueError((file, check))
        count = f.header.point_count
        for p in f.chunk_iterator(600000):
            x = np.asarray(p.x) - 1756000 - x0
            z = 5919600 - np.asarray(p.y) - z0
            ok = (
                (x >= 0)
                & (z >= 0)
                & (x <= 480)
                & (z <= 720)
                & mask[np.clip(z.astype(int), 0, 720), np.clip(x.astype(int), 0, 480)]
            )
            if not ok.any():
                continue
            sel = p[ok]
            rec = np.empty(ok.sum(), dtype=dtype)
            rec['x'] = np.round(x[ok] * 100)
            rec['z'] = np.round(z[ok] * 100)
            rec['y'] = np.round(np.asarray(sel.z) * 1000)
            rec['src'] = sel.point_source_id
            rec['flag'] = np.asarray(sel.return_number) + np.asarray(sel.number_of_returns) * 16
            rec['i'] = sel.intensity
            rec['cls'] = sel.classification
            results.append(rec)
    if not results:
        raise ValueError(file)
    dest = np.concatenate(results)
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    np.savez_compressed(
        cache / (k + '.npz'),
        points=dest,
        digest=digest,
        n=count,
        ids=np.asarray([r[0] for _, r, _, _ in selected]),
    )
    print(k, len(selected), len(dest), count)


def read_cloud(cache, folder, tile, digest, selected):
    cache.mkdir(parents=True, exist_ok=True)
    file = cache / (tile + '.npz')
    if not file.is_file():
        crop(folder / (tile + '.laz'), tile, selected, cache)
    with np.load(file) as pack:
        if str(pack['digest']) != digest or not {r[0] for _, r, _, _ in selected}.issubset(
            pack['ids']
        ):
            raise ValueError(f'Out of date point cache {file}')
        points = pack['points']
    return points, np.column_stack([points['x'], points['z']]) * 0.01 + origin(tile)


def window(row, datasets):
    key, r, l, u = row
    x0, z0 = [int(q) * 1200 for q in key.split('_')]
    i, j = datasets[0].index(l + x0 + 1756000 + 0.5, 5919600 - z0 - u - 0.5)
    if min(i, j) < 0 or i + 24 > datasets[0].height or j + 24 > datasets[0].width:
        raise ValueError(row)
    bands = [s.read(1, window=rio.windows.Window(j, i, 24, 24), out_dtype='float32') for s in datasets]
    if len(bands) == 2:
        raise ValueError('Missing historical survey at ' + key)
    if len(bands) == 4:
        one, two = bands[-2:]
        bands[2] = np.where((one < -40) | (one > 820) | ~np.isfinite(one), two, one)
    s = np.stack(bands[:3]) - r[2] / 10
    s[~np.isfinite(s) | (s < -26) | (s > 80)] = -30
    grid = np.round(s * 100).astype(np.int16)
    rgb = photo(key) if min(l, u) >= 1 and max(l, u) < 1176 else None
    g = np.arange(24) + 0.5
    if rgb is not None:
        colors = rgb[
            1 + np.floor((u + g[:, None]) / 0.6).astype(int), 1 + np.floor((l + g) / 0.6).astype(int)
        ]
        grid = np.concatenate([grid, colors.transpose(2, 0, 1)], axis=0)
    else:
        grid = np.concatenate([grid, np.zeros_like(grid)])
    return grid


def read_grids(inventory, survey, old):
    keys = defaultdict(set)
    for k, ids in inventory['grid'].items():
        keys[k].update(ids)
    for sites in inventory['returns'].values():
        for k, i in sites:
            keys[k].add(i)
    rows = {}
    grids = {}
    bands = tiles(survey)
    groups = defaultdict(list)
    for k in keys:
        groups[bands[k]].append(k)
    with rio.Env(GDAL_CACHEMAX=67108864):
        for tile, pages in sorted(groups.items()):
            with ExitStack() as files:
                datasets = [
                    files.enter_context(rio.open(f))
                    for p in [survey / 'dsm', survey / 'dem', old / 'old0', old / 'old1']
                    if (f := p / tile).is_file()
                ]
                assert all(
                    d.transform == datasets[0].transform and d.crs.to_epsg() == 2193 for d in datasets
                )
                for key in pages:
                    shells = {r[0]: r for r in source(key)['b']}
                    for sid in sorted(keys[key]):
                        r = shells[sid]
                        assert r[6:8] == [9, 1] and len(r[1]) == 8 and not r[9:10] and sid not in rows
                        l, u = np.floor((np.asarray(r[1]).reshape(-1, 2) / 10).mean(0) - 12).astype(
                            int
                        )
                        row = (key, r, int(l), int(u))
                        grids[sid] = window(row, datasets)
                        rows[sid] = row
    return rows, grids


def margin(row, grid, sample=None):
    """Unused inner edge strip. Select by plan, return number and elevation only."""
    key, r, l, u = row
    ring = np.asarray(r[1]).reshape((-1, 2)) * 0.1
    origin = np.array(key.split('_'), float) * 1200
    poly = sh.Polygon(ring)
    if sample is None:
        a = np.arange(24) + 0.5
        x, z = np.meshgrid(l + a, u + a)
        x, z, h = x.ravel(), z.ravel(), grid[0].ravel() * 0.01
        inset = 0.26
    else:
        pts, xy = sample
        last = (pts['flag'] % 17 == 0) & ~np.isin(pts['cls'], [7, 18])
        near = last & (np.max(abs(xy - origin - ring.mean(axis=0)), axis=1) < 14)
        x, z = (xy[near] - origin).T
        h = pts['y'][near] / 1000 - r[2] * 0.1
        inset = 0.18
    narrow = sh.contains_xy(poly.buffer(-0.09), x, z) & ~sh.contains_xy(poly.buffer(-inset), x, z)
    roof = narrow & (h >= 1.87) & (h <= 4.04)
    pts = np.column_stack([x[roof], z[roof], h[roof] + r[2] * 0.1])
    return int(narrow.sum()), pts.round(4).tolist()


def export_rays(directory, profiles, edges):
    for name, rows in [('checks', [(q[1], q[4]) for q in profiles]), ('edges', edges)]:
        with gzip.open(directory / (name + '.jsonl.gz'), 'wt') as file:
            for sid, points in sorted(rows):
                if points:
                    print(json.dumps([sid, points], separators=(',', ':')), file=file)


def verify_points(args, data):
    """Check grid-derived heights on raw pulses. No plane enters the sample selection."""
    sources = {sid: key for key, ids in data['grid'].items() for sid in ids}
    cases = {}
    for tile, (digest, ids) in data['validation'].items():
        rows = []
        for sid in ids:
            key = sources[sid]
            r = next(q for q in source(key)['b'] if q[0] == sid)
            rows.append((key, r, None, None))
        cloud, xy = read_cloud(args.work / 'validation', args.clouds / 'samples', tile, digest, rows)
        last = (cloud['flag'] % 17 == 0) & ~np.isin(cloud['cls'], [7, 18])
        for key, r, _, _ in rows:
            sid = r[0]
            assert sid not in cases
            local = xy - np.array(key.split('_'), float) * 1200
            poly = sh.Polygon(np.array(r[1]).reshape(-1, 2) / 10)
            inside = sh.contains_xy(poly.buffer(-0.34), *local.T)
            y = cloud['y'] * 0.001
            dz = y - r[2] * 0.1
            low = inside & last & (dz > 1.72) & (dz < 4.54)
            assert low.sum() >= 3
            cases[sid] = np.column_stack([local[low], y[low]]).round(4).tolist()
    with gzip.open(args.work / 'validation.jsonl.gz', 'wt') as file:
        for sid, points in sorted(cases.items()):
            print(json.dumps([sid, points], separators=(',', ':')), file=file)
    print(len(cases), 'grid roofs checked against', sum(map(len, cases.values())), 'last returns')


def replay(args):
    name = 'garage-ridges.json' if args.ridges else 'garage-roofs.json'
    data = json.loads(Path(__file__).with_name(name).read_text())
    if args.validation:
        return verify_points(args, data)
    rows, grids = read_grids(data, args.grid, args.prior)
    results, edges = [], []
    examined = 0

    def retain(sid, item, sample=None):
        nonlocal examined
        if isinstance(item, str):
            raise ValueError(f'Changed evidence for {sid} ({item})')
        results.append(item)
        n, edge = margin(rows[sid], grids[sid], sample)
        edges.append((sid, edge))
        examined += n

    for sites in data['grid'].values():
        for sid in sites:
            retain(sid, grid_fit(rows[sid], grids[sid], clear=args.ridges))
    for tile, sites in data['returns'].items():
        selected = [rows[i] for k, i in sites]

        def scan(name, folder):
            return read_cloud(
                args.work / folder, args.clouds / folder, tile, data[name][tile], selected
            )

        points = scan('current', 'samples')
        prior = scan('earlier', 'old') if tile in data['earlier'] else None
        for key, sid in sites:
            candidate = point_fit(rows[sid], grids[sid], points)
            if isinstance(candidate, str) and prior:
                candidate = point_fit(rows[sid], grids[sid], points, prior)
            retain(sid, candidate, points)
    assert len(results) == len(rows)
    with (args.work / 'profiles.jsonl').open('w') as out:
        for item in sorted(results, key=lambda q: q[:2]):
            print(json.dumps(item, separators=(',', ':')), file=out)
    export_rays(args.work, results, edges)
    print(sum(len(s) for k, s in edges), 'edge samples in band out of', examined)
    print(len(results), 'profiles checked')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ['grid', 'prior', 'clouds', 'work']:
        parser.add_argument(name, type=Path)
    parser.add_argument(
        '--validation', action='store_true', help='Emit the separate raw point comparison only'
    )
    parser.add_argument(
        '--ridges', action='store_true', help='Use the clear, low outbuilding registry'
    )
    replay(parser.parse_args())
