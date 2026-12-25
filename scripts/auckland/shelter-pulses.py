"""Find flat covers for review from split laser returns in a local Auckland tile.

Read only. A split pulse can also be caused by a translucent roof or by
vegetation. The output is a review queue, never a wall deletion rule.
See park-shelters.md. Requires NumPy, SciPy and laspy with lazrs.
"""
from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.ndimage import binary_closing, find_objects, label, median_filter
from scipy.optimize import minimize
from scipy.spatial import cKDTree


def paired(samples):
    """Match one upper echo to the next lower echo from the same shot."""
    order = np.lexsort((samples[:, 4], samples[:, 5], samples[:, 6], samples[:, 7]))
    a, b = order[:-1], order[1:]
    same = np.all(samples[a, 5:8] == samples[b, 5:8], axis=1)
    rise = samples[a, 2] - samples[b, 2]
    mask = same & (samples[a, 3] == 6) & (samples[a, 4] + 1 == samples[b, 4])
    mask &= (rise >= 1.7) & (rise <= 4.7)
    return samples[a[mask]], samples[b[mask]]


def read(path):
    roofs, echoes, ground = [], [], []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as tile:
        for p in tile.chunk_iterator(250000):
            x, z = np.asarray(p.x) - 1756000, 5919600 - np.asarray(p.y)
            y, kind = np.asarray(p.z), np.asarray(p.classification)
            n, count = np.asarray(p.return_number), np.asarray(p.number_of_returns)
            source = [np.asarray(v) for v in (p.gps_time, p.scanner_channel, p.point_source_id)]
            ok = (kind == 6) & (n == 1)
            if ok.any():
                roofs.append(np.column_stack([v[ok] for v in (x, z, y)]).astype('f4'))
            ok = ((kind == 6) & (n < count)) | ((n > 1) & np.isin(kind, [1, 2, 3, 6]))
            if ok.any():
                echoes.append(np.column_stack([v[ok] for v in (x, z, y, kind, n, *source)]))
            ok = (kind == 2) & (n == 1) & (count == 1)
            if ok.any():
                ground.append(np.column_stack([v[ok] for v in (x, z, y, *source)]))
    if not roofs or not echoes or not ground:
        return None
    return np.vstack(roofs), paired(np.vstack(echoes)), np.vstack(ground)


def patches(roofs, top, floor, step=.4):
    """Group neighbouring flat cells. Retain broad, repeated lower echoes."""
    base = np.floor(roofs[:, :2].min(axis=0)) - 1
    def pixels(points):
        return np.floor((points[:, :2] - base) / step).astype('i4').T
    a, b = pixels(roofs)
    shape = (int(a.max()) + 3, int(b.max()) + 3)
    cells, inverse, count = np.unique(a * shape[1] + b, return_inverse=True, return_counts=True)
    h = roofs[:, 2].astype(float)
    y = np.bincount(inverse, weights=h) / count
    var = np.maximum(0, np.bincount(inverse, weights=h*h) / count - y*y)
    values = np.zeros(shape, 'f4')
    values.ravel()[cells] = y
    near = median_filter(values, size=3)
    good = (count >= 2) & (var < .09**2) & (abs(y - near.ravel()[cells]) < .115)
    flat = np.zeros(shape, bool)
    flat.ravel()[cells] = good
    for axis in (0, 1):
        flat &= abs(np.roll(near, -1, axis) - np.roll(near, 1, axis)) < .115
    groups, _ = label(binary_closing(flat))
    a, b = pixels(top)
    inside = (a >= 0) & (b >= 0) & (a < shape[0]) & (b < shape[1])
    tags = np.zeros(len(a), dtype='i4')
    tags[inside] = groups[a[inside], b[inside]]
    frequency = np.bincount(tags)
    for index, sl in enumerate(find_objects(groups), 1):
        if index >= len(frequency) or frequency[index] < 15:
            continue
        region = groups[sl] == index
        area = region.sum() * step**2
        if area < 5 or area > 65:
            continue
        crest = np.median(values[sl][region])
        hits, = np.where((tags == index) & (abs(top[:, 2] - crest) < .155))
        if len(hits) <= area or len(hits) > 1500:
            continue
        z = floor[hits, 2]
        mode = np.argmax((abs(z[:, None] - z[None, :]) < .09).sum(0))
        votes = hits[abs(z - z[mode]) < .09]
        if len(votes) < 15 or len(votes) <= len(hits)*.44:
            continue
        xy = top[votes, :2]
        minor = np.linalg.eigvalsh(np.cov(xy.T))[0]
        if minor > .43**2:
            yield votes, float(crest), float(z[mode]), round(float(area), 2), len(hits)


def repeat(upper, clear):
    """Find a narrow repeat on one swath only. Fit the opposing phases."""
    # A coarse contrast spectrum seeds a continuous 2D fit.
    n, step = 512, .042
    raster = np.zeros((n, n))
    for points, sign in ((upper, 1), (clear, -1)):
        i, j = np.round(points / step).astype(int).T
        np.add.at(raster, (i % n, j % n), sign / len(points))
    score = abs(np.fft.rfft2(raster))
    a, b = np.fft.fftfreq(n, step), np.fft.rfftfreq(n, step)
    freq = np.hypot(a[:, None], b)
    score[(freq < .94) | (freq > 4.2)] = 0
    i, j = np.unravel_index(np.argmax(score), score.shape)
    def wave(k):
        return -abs(np.exp(2j*np.pi*(upper @ k)).mean() - np.exp(2j*np.pi*(clear @ k)).mean())
    fit = minimize(wave, [a[i], b[j]], method='Nelder-Mead', options={'xatol': .0001})
    return fit.x


def slats(top, floor, direct, votes, high, low):
    """Project single ground hits through the plane with a nearby ray."""
    centre = top[votes, :2].mean(axis=0)
    close = (abs(top[:, 2]-high) < .179) & (abs(floor[:, 2]-low) < .147)
    close &= (abs(top[:, :2]-centre) < 11).all(axis=1)
    ix, = np.where(close)
    keep = cKDTree(top[votes, :2]).query(top[ix, :2])[0] <= 1.84
    a, b = top[ix[keep]], floor[ix[keep]]
    direct = direct[abs(direct[:, 2]-low) < .186]
    swaths = []
    for source in np.unique(a[:, 7]):
        m = a[:, 7] == source
        root, land = a[m], b[m]
        if len(root) < 32:
            continue
        through = []
        for channel in np.unique(land[:, 6]):
            use = land[:, 6] == channel
            p, q = root[use], land[use]
            g = direct[(direct[:, 5] == source) & (direct[:, 4] == channel)]
            # Adjacent shots with close timestamps share a scan direction.
            # Reject missing scan lines and unsupported displacements.
            tree = cKDTree(np.c_[q[:, :2], 35*q[:, 5]])
            gap, match = tree.query(np.c_[g[:, :2], 35*g[:, 3]])
            l, r = q[match], p[match]
            slope = (r[:, :2]-l[:, :2]) / (r[:, 2]-l[:, 2])[:, None]
            crossings = g[:, :2] + (high-g[:, 2, None])*slope
            near = cKDTree(p[:, :2]).query(crossings)[0]
            through.extend(crossings[(gap < 4.2) & (near < 1.04)])
        if len(through) >= 24:
            swaths.append((root[:, :2]-centre, np.array(through)-centre))
    if len(swaths) < 2:
        return None
    swaths.sort(key=lambda pair: min(map(len, pair)), reverse=True)
    k = repeat(*swaths[0])
    spacing = 1 / np.linalg.norm(k)
    records, phase = [], None
    for roof, air in swaths:
        echoes, gaps = [np.exp(2j*np.pi*(points @ k)) for points in (roof, air)]
        upper, lower = echoes.mean(), gaps.mean()
        if phase is None:
            phase = np.angle(upper-lower)
        diff = np.degrees(abs(np.angle(upper*lower.conjugate())))
        r, g = [(v*np.exp(-1j*phase)).real for v in (echoes, gaps)]
        signed = r.mean() - g.mean()
        spread = np.sqrt(np.var(r)/len(r) + np.var(g)/len(g))
        ratios = abs(upper), abs(lower), diff, signed, signed / max(.001, spread)
        records.append([len(r), len(g), *[round(float(t), 3) for t in ratios]])
    # Require the same pitch, normal and phase on every usable swath.
    # The standardized contrast is a screen, not a statistical p-value.
    supported = all(min(q[2:4]) > .135 and q[4] > 125 and q[5] > .4 and q[6] > 3.65 for q in records)
    return dict(pitch=round(float(spacing),4), axis=[round(float(v), 5) for v in k*spacing],
                direction=round(float(phase),4), swaths=records, repeat=supported)


def audit(path):
    sample = read(path)
    if sample is None:
        return []
    roof, (top, floor), ground = sample
    region = cKDTree(ground[:, :2])
    result = []
    for votes, high, low, area, count in patches(roof, top, floor):
        centre = top[votes, :2].mean(axis=0)
        nearby = ground[region.query_ball_point(centre, 13)]
        rows = slats(top, floor, nearby, votes, high, low)
        result.append(dict(x=round(float(centre[0]),3), z=round(float(centre[1]),3),
                           area=area, upper=round(high,3), lower=round(low,3),
                           pairs=count, support=len(votes), slats=rows))
    return result


def synthetic():
    """Known spacing with an independent flight line in or out of phase."""
    rng = np.random.default_rng(57443)
    positions = np.arange(-4, 5).repeat(10) * .63
    def points(offset, source):
        x = positions + offset + rng.normal(0, .044, len(positions))
        z = rng.uniform(-2.8, 2.8, len(positions))
        time = 132 + source + np.arange(len(x)) * .0001
        return np.column_stack([x, z, x*0, time, x*0, x*0+source])
    roofs, clear = [], []
    for source in [1, 2]:
        q = points(0, source)
        h = q[:, 0]*0
        roofs.append(np.c_[q[:, :2], h+2.7, h+6, h+1, q[:, 3:]])
        clear.append(points(.315, source))
    roof = np.vstack(roofs)
    low = roof.copy()
    low[:, 2:5] = [0, 2, 2]
    low[1, 7] += 4
    low[2, 6] += 2
    low[3, 5] += 32
    low[4, 4] += 1
    a, b = paired(np.vstack([roof, low]))
    assert len(a) == len(roof)-4
    def analyse():
        return slats(a, b, np.vstack(clear), np.arange(len(a)), 2.7, 0)
    fit = analyse()
    assert fit['repeat'] and abs(fit['pitch']-.63) < .006
    clear[1][:, 0] += .315
    assert not analyse()['repeat']
    print('Recovered slat spacing and rejected an inconsistent pass')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('tiles', nargs='*', type=Path)
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        synthetic()
    if not args.tiles and not args.self_test:
        parser.error('supply at least one local LAZ tile or --self-test')
    for path in args.tiles:
        print(json.dumps(dict(tile=path.stem, patches=audit(path))), flush=True)
