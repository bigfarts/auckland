"""Check unchanged rectangular dwellings against the two Auckland surface generations."""

from argparse import ArgumentParser
from collections import Counter
from contextlib import ExitStack
from pathlib import Path
import json
import gzip
import rasterio as rio
import numpy as np
import shapely as sh
from garage_surfaces import frame, best, surface, planes
from replacement_sites import tiles, paired_grid


def profile(key, r, datasets):
    q, c, A = frame(r)
    l, u = np.floor(c - 12).astype(int).tolist()
    a = q - [l, u]
    if np.any(a < 0.5) or np.any(a > 23.5) or min(l, u) < 1 or max(l, u) >= 1176:
        return 'edge'
    footprint = sh.Polygon(a)
    if not footprint.is_valid or not 28 <= footprint.area <= 270:
        return 'plan'
    outline = (q - c) @ A.T
    extent = np.ptp(outline, axis=0)
    if footprint.area / extent.prod() < 0.951:
        return 'rectangle'
    floors = r[6]
    row = key, r, l, u
    grid = paired_grid(row, datasets)
    k = np.arange(24) + 0.5
    z, x = np.where(sh.contains_xy(footprint.buffer(-0.38), k, k[:, None]))
    if len(x) < 18:
        return 'count'
    uv = (np.column_stack([x + 0.5 + l, z + 0.5 + u]) - c) @ A.T
    d, g, o, R, G, B = grid[:, z, x].astype(float)
    d, g, o = d * 0.01, g * 0.01, o * 0.01
    visible = (R + G + B) > 34
    green = (G > 42) & (G > R + 6) & (G > B + 6) & (G > R * 1.073)
    lo = 2.08 * floors
    hi = 4.13 * floors + 2.85
    valid = (d >= lo) & (d < hi) & (d - g > 1.98 * floors) & (d - g < hi + 0.4)
    prior = (o > lo) & (o < hi)
    agree = valid & prior & (np.abs(o - d) < 0.235)
    if green.mean() > 0.114 or visible.mean() < 0.94:
        return 'photo'
    if valid.mean() < 0.945 or prior.mean() < 0.9:
        return 'uncovered'
    if np.percentile(np.abs(g), 88) > 0.72 or np.ptp(g) > 1.38:
        return 'grade'
    if agree.mean() < 0.763 or np.median(np.abs(d - o)) > 0.145:
        return 'changed'
    # Cells of group 3 only enter the acceptance checks. Group 4 is
    # reserved for a geometry comparison after selection. The coverage
    # and two-date agreement checks see the whole footprint.
    group = (x + l + 3 * (z + u)) % 5
    fit = group < 3
    if min(fit.sum(), valid[fit].sum()) < 11 or (group == 3).sum() < 3 or (group == 4).sum() < 3:
        return 'small'
    a0 = valid & fit
    a1 = prior & fit
    ix = np.vstack((uv[a0], uv[a1]))
    if np.min(np.ptp(ix, 0) / extent) < 0.57:
        return 'spread'
    kind, P, err = best(ix, np.r_[d[a0], o[a1]], outline)
    if np.quantile(err, 0.82) > 0.143 or np.median(err) > 0.071:
        return 'residual'
    pred = surface(uv, P)
    e0 = np.abs(pred - d)
    e1 = np.abs(pred - o)
    if (
        np.percentile(e0[a0], 90) > 0.17
        or np.percentile(e1[a1], 88) > 0.19
        or np.median(e0[a0]) > 0.085
    ):
        return 'date'
    core = fit & agree & (e0 < 0.15) & (e1 < 0.18)
    if core.sum() < 7 or np.min(np.ptp(uv[core], axis=0) / extent) < 0.50:
        return 'support'
    if kind == 'gable':
        side = np.argmin(uv[core] @ P[:, :2].T + P[:, 2], axis=1)
        if min(np.bincount(side, minlength=2)) < 4:
            return 'side'
    elif kind == 'slope' and np.linalg.norm(P[0, :2]) > 0.11 and np.min(abs(P[0, :2])) > 0.044:
        return 'azimuth'
    y = surface(outline, P)
    w, peak, F = planes(A, outline, P)
    if min(y) < 2.27 * floors or max(y) > 4.1 * floors + 1.48 or w < 22 * floors or F[1] < 120:
        return 'height'
    if abs(peak - r[4]) > 12 or abs(w - r[3]) > 10:
        return 'move'
    if kind == 'flat' and r[3] == r[4] and abs(peak - r[4]) < 3:
        return 'similar'
    valid3 = valid & (group == 3)
    if valid3.sum() < 3 or e0[valid3].mean() > 0.104 or e0[valid3].max() > 0.31:
        return 'hold'
    if np.median(e1[group == 3]) > 0.17:
        return 'old'

    def rays(mask):
        return [
            [int(x[i]) + l + 0.5, int(z[i]) + u + 0.5, round(d[i] + 0.1 * r[2], 3)]
            for i in np.flatnonzero(mask)
        ]

    return (
        [key, r[0], r[10], kind, [w, peak, r[5], floors, 1, F]],
        rays(valid3),
        rays(valid & (group == 4)),
    )


def verify_points(plans, clouds, work, extended=False):
    """Replay the laser check from original LAZ files or a validated crop."""
    from importlib import import_module

    read_cloud = import_module('garage-roofs').read_cloud
    name = 'roof-extended-points.json' if extended else 'roof-paired-points.json'
    manifest = json.loads(Path(__file__).with_name(name).read_text())
    ids = {sid for _, items in manifest.values() for sid in items}
    rows = {}
    read = gzip.open if plans.suffix == '.gz' else open
    with read(plans, 'rt') as source:
        for line in source:
            k, page = json.loads(line)
            for r in page:
                if r[0] in ids:
                    assert r[0] not in rows
                    rows[r[0]] = (k, r, None, None)
    assert set(rows) == ids
    done = set()
    with gzip.open(work / 'dense.gz', 'wt') as out:
        for tile, (digest, entries) in sorted(manifest.items()):
            selected = [rows[i] for i in entries]
            pts, xy = read_cloud(work / 'controls', clouds, tile, digest, selected)
            # Single and last returns. Exclude noise, then use a wide
            # storey-based range without seeing the predicted pitch.
            last = (pts['flag'] % 17 == 0) & ~np.isin(pts['cls'], [7, 18])
            for page, r, _, _ in selected:
                local = xy - np.array(page.split('_'), float) * 1200
                polygon = sh.Polygon(np.array(r[1]).reshape(-1, 2) * 0.1)
                inside = sh.contains_xy(polygon.buffer(-0.40), *local.T)
                height = pts['y'] * 0.001
                dz = height - 0.1 * r[2]
                mask = inside & last & (dz > 1.85 * r[6]) & (dz < 4.25 * r[6] + 3)
                assert mask.sum() >= 10 and r[0] not in done
                done.add(r[0])
                plot = np.column_stack([local[mask], height[mask]]).round(4).tolist()
                print(json.dumps([r[0], plot], separators=(',', ':')), file=out)
    assert done == ids
    print(len(done), 'plans compared with raw returns')


def run(plans, survey, old, work):
    bands = tiles(survey)
    count = Counter()
    with rio.Env(GDAL_CACHEMAX=67108864), ExitStack() as out:
        files = out.enter_context(ExitStack())
        tile = None
        fits = out.enter_context(open(work / 'fits.jsonl', 'w'))
        samples = [
            out.enter_context(gzip.open(work / (name + '.gz'), 'wt')) for name in ['review', 'spare']
        ]
        n = 0
        for line in open(plans):
            k, page = json.loads(line)
            if k not in bands:
                count['missing'] += len(page)
                continue
            if tile != bands[k]:
                tile = bands[k]
                files.close()
                datasets = [
                    files.enter_context(rio.open(f))
                    for p in [survey / 'dsm', survey / 'dem', old / 'old0', old / 'old1']
                    if (f := p / tile).is_file()
                ]
                assert all(
                    d.transform == datasets[0].transform and d.crs.to_epsg() == 2193
                    for d in datasets
                )
            if len(datasets) < 3:
                count['prior'] += len(page)
                continue
            for r in page:
                n += 1
                if n % 5000 == 0:
                    print(n, 'plans sampled')
                result = profile(k, r, datasets)
                if isinstance(result, str):
                    count[result] += 1
                    continue
                fit, review, spare = result
                count['fit-' + fit[3]] += 1
                print(json.dumps(fit, separators=(',', ':')), file=fits)
                for target, rows in zip(samples, [review, spare]):
                    print(json.dumps([fit[1], rows], separators=(',', ':')), file=target)
    print(n, 'plans with two sources', count)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    for name in ['plans', 'survey', 'old', 'work']:
        parser.add_argument(name, type=Path)
    parser.add_argument('--clouds', type=Path, help='Compare the registered raw laser tiles only')
    parser.add_argument('--extended', action='store_true', help='Replay the pitch extension control tiles')
    args = parser.parse_args()
    if args.extended and not args.clouds:
        parser.error('--extended requires --clouds')
    args.work.mkdir(parents=True, exist_ok=True)
    if args.clouds:
        verify_points(args.plans, args.clouds, args.work, args.extended)
    else:
        run(args.plans, args.survey, args.old, args.work)
