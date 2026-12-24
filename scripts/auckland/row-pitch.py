"""Measure rows of regular adjacent gables on unmodified single-rise roofs.

Only fit interior 2024 survey cells. Hold back a fifth of the roof in
spatial patches before testing any orientation, pitch, level or count.
Samples in the local sheet are in metres. Heights are NZVD2016.
"""

import argparse
import base64
from collections import Counter
import json
import math
from pathlib import Path
import warnings

import numpy as np
import rasterio
import shapely as sh
from scipy.optimize import least_squares

SPAN = 1200
DATA = Path(__file__).resolve().parents[2] / 'Auckland-data'


def reserve(x, z):
    return (np.floor(x * 0.5) + 2 * np.floor(z * 0.5)) % 5 == 2


def section(row, dsm, dem, i, j, stats):
    _, ring, datum, wall, peak, kind, _, style, _, _, cx, cz, planes = row[:13]
    poly = np.reshape(ring, (-1, 2)) * 0.1
    origin = np.array([cx, cz]) * 0.05
    points = poly - origin
    edge = np.roll(points, -1, axis=0) - points
    area = 0.5 * abs(points[:, 0] @ edge[:, 1] - points[:, 1] @ edge[:, 0])
    if area < 78 or area > 22000:
        return
    phase = np.arctan2(edge[:, 1], edge[:, 0])
    angle = np.angle(np.exp(4j * phase) @ (edge**2).sum(axis=1)) * 0.25
    basis = np.array([[math.cos(angle), -math.sin(angle)], [math.sin(angle), math.cos(angle)]])
    corners = points @ basis
    spans = np.ptp(corners, axis=0)
    if min(spans) < 6.2 or max(spans) < 8.75 or area < 0.862 * np.prod(spans):
        return
    polygon = sh.Polygon(poly)
    if not polygon.is_valid:
        return
    stats['rectangles'] += 1
    l, t = np.floor(poly.min(axis=0)).astype(int)
    r, b = np.ceil(poly.max(axis=0)).astype(int)
    if i + l < 0 or j + t < 0 or i + r > dsm.shape[1] or j + b > dsm.shape[0]:
        return
    x, z = np.meshgrid(np.arange(l, r) + 0.5, np.arange(t, b) + 0.5)
    core = sh.contains_xy(polygon.buffer(-0.69), x, z)
    u, v = x[core], z[core]
    if len(u) < 61:
        return
    h = dsm[j + v.astype(int), i + u.astype(int)]
    g = dem[j + v.astype(int), i + u.astype(int)]
    if min(h.min(), g.min()) < -100:
        return
    holdout = reserve(u, v)
    fit = ~holdout
    if fit.sum() < 46 or holdout.sum() < 7:
        return
    # The high interior must be a single occupied surface throughout.
    eave, top = (wall + datum) * 0.1, (peak + datum) * 0.1
    if ((h - g)[fit] < 1.82).mean() > 0.036 or (
        (h[fit] < eave - 0.85) | (h[fit] > top + (0.95 if style else 2.4))
    ).mean() > 0.068:
        return
    old = eave + (top - eave) * np.clip(
        np.minimum.reduce([a * u + b * v + c for a, b, c in planes]), 0, 1
    )
    if np.mean(np.abs(old[fit] - h[fit])) < 0.165:
        return
    stats['tested'] += 1
    xy = np.c_[u, v] - origin
    y = h[fit].astype(float)
    loc = xy[fit] @ basis
    mid = np.median(y)
    response = np.clip(y - mid, -2.6, 2.6)
    response -= response.mean()
    sd = np.std(response)
    if sd < 0.145:
        return
    # A symmetric run of N complete bays has maxima halfway between
    # the outer eave and first trough, and at each successive bay centre.
    # Search both axes, including transverse gables over a long frontage.
    proposals = []
    for a in (0, 1):
        width, length = spans[a], spans[1 - a]
        if length < 6.2 or width < 8.75:
            continue
        n = np.arange(max(2, math.ceil(width / (16 if kind < 3 else 27))), min(14, int(width / 4.12)) + 1)
        if not len(n):
            continue
        start = corners[:, a].min()
        d = (loc[:, a] - start) / width
        strength = 2 * (np.exp(2j * np.pi * np.outer(n, d)) @ response) / len(response)
        idx = np.argmax(0.4 * abs(strength) - 0.6 * strength.real)
        coef = -strength[idx]
        if coef.real > 0.45 * sd and abs(coef) > 0.153 and abs(coef) > 0.81 * sd:
            proposals.append(
                (
                    float(coef.real / sd),
                    angle + a * np.pi * 0.5,
                    int(n[idx]),
                    float(width / n[idx]),
                    float(np.angle(coef) / (2 * np.pi)),
                )
            )
    if not proposals:
        return
    stats['potential'] += 1
    return origin, points, xy, h.astype(float), old, fit, sorted(proposals, reverse=True)


def survey(path, source, stats):
    pages = {}
    with path.open('rb') as f:
        for line in f:
            key = line.split(b'"', 2)[1].decode()
            pages[tuple(SPAN * int(n) for n in key.split('_'))] = line
    with rasterio.Env(GDAL_CACHEMAX=24000000):
        for src in sorted((source / 'dsm').glob('*.tiff')):
            with rasterio.open(src) as a, rasterio.open(source / 'dem' / src.name) as b:
                assert a.transform == b.transform and a.crs.to_epsg() == b.crs.to_epsg() == 2193
                assert a.res == b.res == (1, 1)
                u, v = round(a.bounds.left - 1756000), round(5919600 - a.bounds.top)
                sheets = [
                    (x, z)
                    for x in range(0, a.width, SPAN)
                    for z in range(0, a.height, SPAN)
                    if (x + u, z + v) in pages
                ]
                if not sheets:
                    continue
                dsm, dem = a.read(1, out_dtype='float32'), b.read(1, out_dtype='float32')
            for x, z in sheets:
                key, rows = json.loads(pages.pop((x + u, z + v)))
                for row in rows:
                    stats['envelopes'] += 1
                    data = section(row, dsm, dem, x, z, stats)
                    if data:
                        yield key, row, data
            del dsm, dem


def project(a, x):
    return x @ [math.cos(a), math.sin(a)]


def ordinate(t, short, arch):
    if arch:
        k = (t % 1) * 8
        lo = np.minimum(k.astype(int), 7)
        return (np.sqrt(lo * (8 - lo)) * (1 + lo - k) + np.sqrt((1 + lo) * (7 - lo)) * (k - lo)) * 0.25
    return np.minimum((t % 1) / (1 - short), (1 - (t % 1)) / short)


def fit_profile(proposal, corners, xy, y, mode):
    """Bound direction and both ends against measured wall geometry."""
    _, direction, count, period, phase = proposal
    arch = mode == 'arch'
    asym = mode == 'asym'
    angle = 0.033
    extent = min(0.18 * period, 0.91)
    offset = np.clip(phase * period, -extent, extent)

    def profile(p):
        a, left, right = p[:3]
        edges = project(a, corners)
        x0, x1 = edges.min() + left, edges.max() + right
        pitch = (x1 - x0) / count
        short = p[5] if asym else 0.5
        return x0, pitch, short

    def error(p):
        x0, pitch, short = profile(p)
        t = (project(p[0], xy) - x0) / pitch
        return (p[3] - y) + ordinate(t, short, arch) * p[4]

    low, top = np.quantile(y, [0.055, 0.945])
    lower = [direction - angle, -extent, -extent, low - 1.48, 0.25]
    upper = [direction + angle, extent, extent, low + 0.53, 6.95]
    result = None
    for seed in ([0.25, 0.75] if asym else [0.5]):
        initial = [direction, offset, offset, low, np.clip(top - low, 0.27, 6.94)]
        opt = least_squares(
            error,
            initial + ([seed] if asym else []),
            bounds=(lower + ([0.08] if asym else []), upper + ([0.92] if asym else [])),
            loss='soft_l1',
            f_scale=0.116,
            max_nfev=45,
        )
        if result is None or opt.cost < result.cost:
            result = opt
    angle, _, _, eave, rise = result.x[:5]
    x0, pitch, short = profile(result.x)
    if short > 0.5:
        angle += np.pi
        short = 1 - short
        x0 = -x0 - count * pitch
    # The optimisation starts at a valley. The renderer starts at a
    # peak, then falls to the next valley in "short" periods. Put the
    # origin at the bounding-box centre, independent of the sheet seam.
    # Round once in the units consumed by architecture-fold-plan.js.
    turn = round(short * 1000)
    angle, period = round((angle % (2 * np.pi)) * 1e5), round(pitch * 1000)
    shift = round(turn * 0.001 * period - 1000 * x0) % period
    mode = 4 if arch else 3 if turn < 260 else 0
    return [round(eave * 100), round((eave + rise) * 100), [angle, period, shift, turn, mode]]


def predicted(section, xy):
    wall, peak, (a, period, shift, steep, mode) = section
    short = steep * 0.001
    d = project(a * 0.00001, xy)
    t = (d * 1000 + shift) / period - short
    f = ordinate(t, short, mode == 4)
    return (wall + (peak - wall) * f) * 0.01, f, t


def single(corners, xy, y, direction):
    """Best single centred gable or hip as a stronger counterfactual."""
    c = np.c_[project(direction, corners), project(direction + math.pi * 0.5, corners)]
    p = np.c_[project(direction, xy), project(direction + math.pi * 0.5, xy)]
    d = np.minimum(p - c.min(axis=0), c.max(axis=0) - p)
    choices = [d[:, 0], d[:, 1], d.min(axis=1)]

    def regress(f):
        gain, base = np.polyfit(f, y, 1)
        return abs(y - (base + f * gain)).mean() if gain >= 0 else abs(y - np.median(y)).mean()

    return min(regress(f) for f in choices)


def select(data):
    _, points, xy, h, _, fit, proposals = data
    p = xy[fit]
    y = h[fit]
    models = []
    for proposal in proposals:
        base = fit_profile(proposal, points, p, y, 'ordinary')
        ordinary = abs(y - predicted(base, p)[0]).mean()
        skew = fit_profile(proposal, points, p, y, 'asym')
        skew_error = abs(y - predicted(skew, p)[0]).mean()
        arch = fit_profile(proposal, points, p, y, 'arch')
        arch_error = abs(y - predicted(arch, p)[0]).mean()
        if arch_error < 0.84 * min(ordinary, skew_error):
            # Barrel vaults need a different end treatment. Never infer
            # a glasshouse from a rounded silhouette alone.
            continue
        if skew[2][4] == 3 and proposal[2] >= 3 and skew_error < ordinary * 0.64:
            model = skew
        else:
            model = base
        models.append((abs(y - predicted(model, p)[0]).mean(), model, proposal))
    if not models:
        return
    _, model, proposal = min(models)
    return model, proposal


def stats_for(data, model, proposal):
    _, points, xy, h, old, fit, _ = data
    wall, peak, (angle, _, _, steep, _) = model
    rise = (peak - wall) * 0.01
    direction = angle * 0.00001
    length = project(direction + math.pi * 0.5, points)
    p = xy[fit]
    y = h[fit]
    span = project(direction + math.pi * 0.5, p)
    strip = np.minimum(2, ((span - length.min()) * (3 / np.ptp(length))).astype(int))
    guess, shape, t = predicted(model, p)
    edges = predicted(model, points)[2]
    lo, hi = round(edges.min()), round(edges.max())
    if hi - lo != proposal[2]:
        return
    delta = max(abs(edges.min() - lo), abs(edges.max() - hi))
    err = abs(y - guess)
    before = abs(y - old[fit])
    stats = dict(
        n=hi - lo,
        delta=delta,
        mean=err.mean(),
        old=before.mean(),
        p85=np.quantile(err, 0.85),
        p85old=np.quantile(before, 0.85),
        med=np.median(err),
        medold=np.median(before),
        single=single(points, p, y, proposal[1]),
    )
    # Test every bay independently. Require both rising and falling
    # flanks, plus consistent relief from one gable wall to the other.
    q = np.clip(t, lo + 0.0001, hi - 0.0001)
    gains = []
    spans = []
    flanks = []
    lips = []
    for k in range(lo, hi):
        bay = (q >= k) & (q < k + 1)
        if bay.sum() < 16 or np.ptp(shape[bay]) < 0.43:
            return

        def gain(mask):
            if mask.sum() < 4 or np.ptp(shape[mask]) < 0.2:
                return 0
            return np.polyfit(shape[mask], y[mask], 1)[0] / rise

        gains.append(gain(bay))
        for side in [q < k + 1 - steep * 0.001, q >= k + 1 - steep * 0.001]:
            flanks.append(gain(bay & side))
        for i in range(3):
            cut = bay & (strip == i)
            spans.append(gain(cut))
        # Outer walls lose their low observations to the 69 cm erosion.
        # Both sides of every interior valley must have a measurable dip.
        for right, side in enumerate([q < k + 1 - steep * 0.001, q >= k + 1 - steep * 0.001]):
            if (k == lo and not right) or (k == hi - 1 and right):
                continue
            top = y[bay & (shape > 0.65)]
            base = y[bay & side & (shape < 0.4)]
            lips.append((np.median(top) - np.median(base)) / rise if len(top) and len(base) else 0)
    stats.update(gain=min(gains), high=max(gains), strip=min(spans), flank=min(flanks), lip=min(lips))
    return stats


def evidence(key, origin, points, model):
    """Check photographic light response at the *fixed* DSM pitch.

    Project the actual detail or overview pixel centres. Ignore the
    one-pixel gutters and inspect adjacent sheets where necessary.
    """
    tile = np.array(list(map(int, key.split('_'))))
    ring = origin + points
    area = sh.Polygon(ring).buffer(-0.67)
    first, last = np.floor(np.stack([ring.min(axis=0), ring.max(axis=0)]) / SPAN).astype(int)
    tones = []
    for i in range(first[0], last[0] + 1):
        for j in range(first[1], last[1] + 1):
            site = tile + [i, j]
            offset = np.array([i, j]) * SPAN
            path = f'{site[0]}_{site[1]}.js'
            file = DATA / 'detail' / path
            if not file.exists():
                file = DATA / 'ortho' / path
            if not file.exists():
                return
            with warnings.catch_warnings(), rasterio.io.MemoryFile(
                base64.b64decode(file.read_text().split('"')[3])
            ) as src:
                warnings.simplefilter('ignore', rasterio.errors.NotGeoreferencedWarning)
                with src.open() as aerial:
                    scale = (aerial.width - 2) / SPAN
                    l, t = np.maximum(1, np.floor((ring.min(axis=0) - offset) * scale)).astype(int)
                    r, b = np.minimum(
                        aerial.width - 1, np.ceil((ring.max(axis=0) - offset) * scale) + 2
                    ).astype(int)
                    if l >= r or t >= b:
                        continue
                    x, z = np.meshgrid(np.arange(l, r), np.arange(t, b))
                    x = (x - 0.5) / scale + offset[0]
                    z = (z - 0.5) / scale + offset[1]
                    ok = sh.contains_xy(area, x, z)
                    xy = np.c_[x[ok], z[ok]] - origin
                    rgb = aerial.read(window=((t, b), (l, r)))[:3, ok].astype(float)
                    light = rgb.mean(axis=0)
                    green = rgb[1] > np.maximum(rgb[0], rgb[2]) + 8
                    tones.append(np.c_[predicted(model, xy)[2], light, green])
    if not tones or not any(len(strip) for strip in tones):
        return
    t, l, g = np.concatenate(tones).T
    response = abs(np.mean(np.exp(2j * np.pi * t) * (l - l.mean()))) * 2
    contrast = l.std()
    return float(response), float(contrast), float(l.mean()), float(g.mean())


def candidate(key, row, data, stats):
    chosen = select(data)
    if not chosen:
        return
    model, proposal = chosen
    _, _, base, wall, peak, kind, floors, style, _, _, _, _, _, zone = row[:14]
    eave, top, (_, period, _, steep, section_kind) = model
    rise = (top - eave) * 0.01
    # Keep every existing storey. On pitched buildings keep both height
    # changes small. Flat roof heights can represent the middle of a slope.
    if (
        rise < 0.5
        or rise > 0.41 * period * 0.001
        or not 4000 <= period <= 28000
        or abs(eave - (base + wall) * 10) > (35 if style else 52)
        or abs(top - (base + peak) * 10) > (50 if style else 95)
        or eave - base * 10 < floors * (235 if kind < 3 else 200)
    ):
        return
    s = stats_for(data, model, proposal)
    if not s or s['delta'] > 0.17:
        return
    # Reject deep notches and missing bays even where the dominant
    # direction of a small return produced a plausible spectral peak.
    poly = sh.Polygon(data[1])
    if poly.area < 0.90 * poly.minimum_rotated_rectangle.area:
        return
    if (
        s['mean'] > min(0.18, 0.18 * rise, 0.55 * s['old'], 0.6 * s['single'])
        or s['p85'] > min(0.34, 0.68 * s['p85old'])
        or s['med'] + 0.04 >= s['medold']
    ):
        return
    if s['gain'] < 0.65 or s['high'] > 1.35 or s['strip'] < 0.45 or s['flank'] < 0.5 or s['lip'] < 0.22:
        return
    nursery = zone == 6 and kind == 6 and floors == 1 and 4000 <= period <= 10000
    if zone == 6 and not (nursery and s['n'] >= 4 and wall <= 45 and not section_kind):
        return
    if section_kind == 3 and (kind != 6 or rise < 0.7 * period * steep * 1e-6):
        return
    stats['sections'] += 1
    photo = evidence(key, *data[:2], model)
    if not photo:
        return
    response, contrast, light, green = photo
    if not nursery and green > 0.5:
        return
    if light < 110 or response < max(3.0, 0.18 * contrast):
        return
    if nursery or section_kind == 3:
        if response < max(9.0, 0.32 * contrast):
            return
        if nursery:
            model[2][4] = 1
    return model, s, photo


def result(rows, out, probes):
    stats = {}
    pages = {}
    errors = []
    controls = []
    ids = set()
    for key, row, data, model, metrics, photo in rows:
        origin, _, xy, h, old, fit, _ = data
        building = row[0]
        assert building not in ids and key != '-7_-7'
        ids.add(building)
        pages.setdefault(key, []).append([building, row[8], *model])
        estimate = predicted(model, xy)[0]
        after, before = abs(estimate - h), abs(old - h)
        errors.append(np.c_[before, after, fit])
        print(
            f'{key:>8} {building} {metrics["n"]:2d} bays, light {photo[0]:.1f}, '
            f'fit MAE {metrics["old"]:.3f} vs {metrics["mean"]:.3f}, '
            f'single {metrics["single"]:.3f}, held out {(~fit).sum()} cells '
            f'MAE {before[~fit].mean():.3f} vs {after[~fit].mean():.3f} m'
        )
        if probes:
            # Coordinates are integer cell indices plus 0.5 m. Store
            # measured and expected heights in mm for the JS mesh test.
            cells = np.column_stack(
                [
                    np.floor(xy + origin),
                    np.rint(h * 1000),
                    np.rint(old * 1000),
                    np.rint(estimate * 1000),
                    fit,
                ]
            )
            controls.append([key, building, metrics['n'], cells.astype(int).tolist()])
    if not pages:
        raise ValueError('No profiles. Check the elevation and row inputs.')
    data = np.concatenate(errors)
    for mode, index in [('training', 1), ('withheld', 0)]:
        subset = data[data[:, 2] == index, :2]
        stats[mode] = dict(
            n=len(subset),
            mae=subset.mean(axis=0).round(4).tolist(),
            p50=np.median(subset, axis=0).round(4).tolist(),
            p85=np.quantile(subset, 0.85, axis=0).round(4).tolist(),
        )
    print(stats)
    lines = [
        '  ' + json.dumps(key) + ':' + json.dumps(sorted(rows), separators=(',', ':'))
        for key, rows in sorted(pages.items())
    ]
    out.write_text('{\n' + ',\n'.join(lines) + '\n}\n')
    if probes:
        with probes.open('w') as file:
            for row in sorted(controls):
                file.write(json.dumps(row, separators=(',', ':')) + '\n')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('rows', type=Path, help='JSONL export by row-pitch-rows.mjs')
    p.add_argument('survey', type=Path, help='street-surveys.py output directory')
    p.add_argument('output', type=Path, help='sheet-indexed profiles')
    p.add_argument('--controls', type=Path, help='local JSONL samples for the mesh test')
    args = p.parse_args()
    stats = Counter()
    rows = []
    for key, row, data in survey(args.rows, args.survey, stats):
        match = candidate(key, row, data, stats)
        if match:
            rows.append((key, row, data, *match))
    print(stats)
    result(rows, args.output, args.controls)


if __name__ == '__main__':
    main()
