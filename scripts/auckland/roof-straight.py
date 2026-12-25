"""Require paired LiDAR steps across both slopes of a straight residential gable."""
from collections import Counter
import json
from pathlib import Path
from runpy import run_path
import sys

import numpy as np
import shapely as sh

from replacement_sites import tiles

raster = run_path(str(Path(__file__).with_name("roof-party.py")))["raster"]


def orientation(t, v, y):
    # A one metre strip is approximately a transverse cross-section
    # of the same gable. Difference out its local intercept first so
    # that an uphill sequence of steps does not rotate the fitted roof.
    bins = np.floor(t).astype(int)
    n = np.bincount(bins)
    design = np.stack((np.sign(v), np.abs(v), y))
    column = np.array([np.bincount(bins, weights=row)/np.maximum(n, 1) for row in design])
    a, b, c = design-column[:, bins]
    M = np.column_stack((a, b))
    keep = n[bins] >= 3
    for _ in range(3):
        if keep.sum() < .6*len(keep):
            raise ValueError("pitch support")
        beta = np.linalg.lstsq(M[keep], c[keep], rcond=None)[0]
        keep = (np.abs(c-M @ beta) < .186) & (n[bins] >= 3)
    if not -.62 < beta[1] < -.155 or abs(beta[0]/beta[1]) > 1.02:
        raise ValueError("pitch")
    return y-design[:2].T @ beta


def changes(t, h, length):
    # Fit a penalised sequence of plateaus. Sample possible step
    # stations every 20 cm. Require a complete run at either end.
    order = np.argsort(t)
    T = t[order]
    H = h[order]-np.median(h)
    if np.quantile(h, .87)-np.quantile(h, .13) < .17:
        raise ValueError("continuous")
    # Ignore isolated returns in the change detector only.
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(H, 2, mode="edge"), 5)
    Y = np.median(windows, axis=1)
    stations = np.linspace(0, length, int(round(length/.2))+1)
    indices = np.searchsorted(T, stations)
    sum1 = np.r_[0., Y.cumsum()][indices]
    sum2 = np.r_[0., (Y*Y).cumsum()][indices]
    best = np.full(len(indices), np.inf)
    prev = np.full(len(indices), -1, dtype=int)
    best[0] = 0.
    for k in range(1, len(stations)):
        tail = np.searchsorted(stations, stations[k]-3.7, side="right")
        if not tail:
            continue
        count = indices[k]-indices[:tail]
        cost = sum2[k]-sum2[:tail]-(sum1[k]-sum1[:tail])**2/np.maximum(count, 1)
        score = np.where(count >= 9, best[:tail]+cost+.29, np.inf)
        left = score.argmin()
        best[k], prev[k] = score[left], left
    if not np.isfinite(best[-1]):
        raise ValueError("length")
    stops = []
    k = len(stations)-1
    while prev[k] > 0:
        k = prev[k]
        stops.append(stations[k])
    if not 1 <= len(stops) <= 9:
        raise ValueError("jump")
    stops.reverse()
    return [0., *stops, length]


def evidence(t, v, h, stops):
    # Each flank must have its own localised break of the same sign
    # and similar size. Check the intercepts without any smoothing.
    for a, s, b in zip(stops, stops[1:], stops[2:]):
        positions, jumps = [], []
        for sign in (-1, 1):
            flank = sign*v > .64
            left = h[flank & (t > a+.34) & (t < s-.43)]
            right = h[flank & (t > s+.43) & (t < b-.34)]
            if min(len(left), len(right)) < 5:
                raise ValueError("support")
            l, r = np.median(left), np.median(right)
            if abs(l-r) < .174:
                raise ValueError("magnitude")
            for q, median in ((left, l), (right, r)):
                if np.quantile(abs(q-median), .78) > .115:
                    raise ValueError("plateau")
            around = flank & (t > s-1.72) & (t < s+1.72)
            stations = t[around]
            samples = h[around]
            if np.sum(stations < s) < 2 or np.sum(stations > s) < 2:
                raise ValueError("sparse")
            test = np.linspace(s-1.15, s+1.15, 47)
            err = np.abs(samples-np.where(stations < test[:, None], l, r))
            costs = np.minimum(err, abs(l-r)).sum(axis=1)
            pos = test[costs <= costs.min()+.017]
            if np.ptp(pos) > 1.18:
                raise ValueError("weak")
            positions.append(pos.mean())
            jumps.append(r-l)
        if (abs(jumps[0]-jumps[1]) > .12 or jumps[0]*jumps[1] < 0 or
                max(abs(np.array(positions)-s)) > .58 or np.ptp(positions) > .61):
            raise ValueError("disagree")


def boundary(start, ratios):
    # Both outer long walls retain the surveyed entrance frame.
    front, back = (start+1) % 4, (start+3) % 4
    stations = np.rint(ratios*65535).astype(int)
    sections = []
    cuts = sorted([[front, int(t)] for t in stations]+[[back, int(65535-t)] for t in stations])
    count = len(cuts)+4
    loc = front+sum(i < front for i, _ in cuts)
    for k in range(len(stations)+1):
        sections.append([x % count for x in (loc+k, loc+k+1, loc-k-2, loc-k-1)])
    return sections, cuts


def fit(source, file, ring, datum, start):
    D, A, B, C = np.roll(ring, -start, axis=0)
    direction = (B-A+C-D)*.5
    length = np.linalg.norm(direction)
    u = direction/length
    axis = np.array([u[1], -u[0]])
    centre = .25*(A+B+C+D)
    poly = sh.Polygon(ring)
    l, top, r, b = np.rint(poly.bounds).astype(int)
    z, x = np.mgrid[top:b, l:r]+.5
    mask = sh.contains_xy(poly.buffer(-.68), x, z)
    xy = np.column_stack((x[mask], z[mask]))
    t = (xy-centre) @ u+length*.5
    v = (xy-centre) @ axis
    if len(xy) < 76:
        raise ValueError("sample")
    order = np.argsort(v, kind="stable")
    held = np.zeros(len(t), bool)
    held[order[1::4]] = True
    training = ~held & (abs(v) > .64)
    y = raster(source/"dsm"/file, poly.bounds)[mask]-datum
    g = raster(source/"dem"/file, poly.bounds)[mask]-datum
    obs = y[training]-g[training]
    if np.min(obs) < 2.9 or np.max(obs) > 10.5 or np.quantile(obs, .16) < 4.75:
        raise ValueError("height")
    h = orientation(t[training], v[training], y[training])
    stops = changes(t[training], h, length)
    evidence(t[training], v[training], h, stops)
    sections, cuts = boundary(start, np.array(stops[1:-1])/length)
    plates, checks = [], []
    for k, (a, b) in enumerate(zip(stops, stops[1:])):
        use = (t > a+.33) & (t < b-.33)
        fit = use & training
        distance = v[fit]
        if min((distance > 0).sum(), (distance < 0).sum()) < 5:
            raise ValueError("flank")
        design = np.stack((distance < 0, distance > 0, -abs(distance)), axis=1)
        Y = y[fit]
        ok = np.ones(len(Y), bool)
        for _ in range(3):
            if ok.sum() < .8*len(Y):
                raise ValueError("outliers")
            p = np.linalg.lstsq(design[ok], Y[ok], rcond=None)[0]
            ok = np.abs(Y-design @ p) < .148
        low, high, slope = p
        if not .155 < slope < .62 or abs((high-low)/(2*slope)) > .92:
            raise ValueError("slope")
        sx, sz = np.round(axis*slope, 4)
        offset = (ring[0]-centre) @ [sx, sz]
        p, q = np.round([low+offset, high-offset], 3)
        pt = (xy-ring[0]) @ [sx, sz]
        predicted = np.minimum(p+pt, q-pt)
        for test in (use & held, use & ~held):
            e = np.abs(predicted[test]-y[test])
            if len(e) < 5 or np.median(e) > .096 or np.quantile(e, .8) > .181 or e.mean() > .122:
                raise ValueError("residual")
        grade = np.median(g[use])
        span = (ring-ring[0]) @ [sx, sz]
        if np.min(np.minimum(p+span, q-span))-grade < 4.46:
            raise ValueError("storey")
        values = [p*1000, q*1000, sx*10000, -sz*10000, grade*100]
        plates.append(sections[k]+[int(round(q)) for q in values])
        controls = np.column_stack((xy[use]-ring[0], y[use], held[use])).round(3)
        checks.append(controls.tolist())
    return plates, cuts, checks


if __name__ == "__main__":
    source = Path(sys.argv[1])
    by_key = tiles(source)
    counts = Counter()
    for line in sys.stdin:
        key, fid, stamp, local, flags, start = json.loads(line)
        if key not in by_key:
            counts["no data"] += 1
            continue
        ring = np.array(local).reshape(-1, 2)*.1+np.array(list(map(int, key.split("_"))))*1200
        try:
            plates, cuts, checks = fit(source, by_key[key], ring, flags[0]*.1, start)
        except ValueError as exc:
            counts[str(exc)] += 1
            if "--verbose" in sys.argv:
                print(fid, exc, file=sys.stderr)
            continue
        counts["accepted"] += 1
        print(json.dumps([key, [fid, stamp, 0, flags, local, plates, cuts], checks], separators=(",",":")))
    print(counts, file=sys.stderr)
