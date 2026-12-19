"""Fit repeated transverse gables on long rows without archived planes.

The LINZ 1 m surface and the baseline mesh use NZVD metres. Roof data
uses the existing architecture-ridges.js format. Keep the original lower
wall and recover the ridgelines, clipped hips and valleys above it.

node scripts/auckland/terrace-envelope.mjs > baseline.jsonl
python scripts/auckland/terrace-pitches.py CACHE baseline.jsonl src/auckland/architecture-terrace-pitches.js

Verify against the actual emitted triangles after writing the module.
node scripts/auckland/terrace-envelope.mjs --current > current.jsonl
python scripts/auckland/terrace-pitches.py CACHE baseline.jsonl --compare current.jsonl
"""
from argparse import ArgumentParser
from collections import Counter
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.signal import find_peaks
import shapely as sh

from roof_shape_grid import PAD, survey, roof


def raster(x, z, vertices, indices):
    """Evaluate the triangles the worker actually sent to the renderer."""
    h = np.full(x.shape, -np.inf)
    p = np.asarray(vertices).reshape(-1, 3)
    for a, c, d in p[np.asarray(indices).reshape(-1, 3)]:
        b, e = c - a, d - a
        det = b[0] * e[2] - b[2] * e[0]
        if abs(det) < 1e-8:
            continue
        u = ((x-a[0])*e[2] - (z-a[2])*e[0]) / det
        v = ((z-a[2])*b[0] - (x-a[0])*b[2]) / det
        inside = (u >= -1e-5) & (v >= -1e-5) & (u+v <= 1+1e-5)
        h[inside] = np.maximum(h[inside], a[1]+u[inside]*b[1]+v[inside]*e[1])
    return h


def samples(page, record):
    meta, path, vertices, indices = record
    poly = sh.Polygon(np.reshape(path, (-1, 2)))
    if not poly.is_valid:
        return
    l, t, r, b = map(int, poly.bounds)
    xx, zz = np.meshgrid(np.arange(l-1, r+1)+.5, np.arange(t-1, b+1)+.5)
    # Remove the mixed wall/ground cells and retain a separate eave band.
    inner = sh.contains_xy(poly.buffer(-.65), xx, zz)
    x, z = xx[inner], zz[inner]
    i, j = (x+PAD).astype(int), (z+PAD).astype(int)
    field, valid = page
    if (len(x) < 60 or min(i) < 0 or min(j) < 0
            or max(i) >= field.shape[1] or max(j) >= field.shape[0]):
        return
    old = raster(x, z, vertices, indices)
    good = (valid[j, i] > 0) & np.isfinite(old)
    if good.mean() <= .75:
        return
    x, z = x[good], z[good]
    outside = ~sh.contains_xy(poly.buffer(-2.05), x, z)
    wall = (meta[2]+meta[3]) * .1
    return np.c_[x, z], field[j[good], i[good]].astype(float)-wall, old[good]-wall, outside


def rotate(angle, pts):
    a = angle * np.pi/720
    c, s = np.cos(a), np.sin(a)
    return pts @ [[c, -s], [s, c]]


def axes(ring, pts, h):
    # Fit a common quarter-degree axis. Let the measured run rotate at
    # most four degrees from the dominant pair of perpendicular walls.
    e = ring - np.roll(ring, 1, axis=0)
    theta = np.arctan2(e[:, 1], e[:, 0])
    w = np.square(e).sum(axis=1)
    hit = np.abs(np.sin(2*(theta-theta[w.argmax()]))) < .21
    direction = np.angle((np.exp(4j*theta[hit])*w[hit]).sum()) * .25
    c, s = np.cos(direction), np.sin(direction)
    if np.ptp(ring @ [c, s]) < np.ptp(ring @ [-s, c]):
        direction += np.pi*.5
    base = int(round(direction*720/np.pi))
    choices = []
    for angle in range(base-16, base+17):
        u = rotate(angle, pts)[:, 0]
        error = 0
        for origin in (0., .315):
            idx = np.floor((u-u.min()+origin)/.63).astype(int)
            mean = np.bincount(idx, h) / np.maximum(1, np.bincount(idx))
            error += .5*np.minimum(abs(mean[idx]-h), .746).mean()
        choices.append((error+.00042*abs(angle-base), angle))
    result = [base]
    for _, angle in sorted(choices):
        if min(abs(angle-k) for k in result) >= 2:
            result.append(angle)
        if len(result) == 3:
            break
    return result


def crests(t, h):
    # Median profiles reject small vents, isolated tree returns and the
    # occasional strip of clipped scaffolding. Require relief on both sides.
    idx = np.floor((t-t.min())*1.5+.5).astype(int)
    bins = np.flatnonzero(np.bincount(idx) >= 2)
    x = np.asarray([np.median(t[idx == i]) for i in bins])
    y = np.asarray([np.median(h[idx == i]) for i in bins])
    smooth = y.copy()
    smooth[1:-1] = .76*y[1:-1] + .12*(y[2:]+y[:-2])
    peaks, _ = find_peaks(smooth, prominence=.42, height=.45, distance=4)
    return x[peaks]


def fit(t, v, h, centre, prior, following):
    span = np.clip([(centre-prior)*.52, (following-centre)*.52], 1.72, 3.68)
    use = (t >= centre-span[0]) & (t <= centre+span[1])
    if use.sum() < 19:
        return
    a, b = t[use]-centre, h[use]

    def residual(p):
        x, y, slope = p
        return np.maximum(0., y-np.abs(a-x)*slope)-b

    seed = [0., np.percentile(b, 90), .5]
    result = least_squares(residual, seed, max_nfev=28, loss='soft_l1', f_scale=.146)
    x, y, s = result.x
    if not (.154 < s < 1.15 and abs(x) < 1.14 and .49 < y < 5.1):
        return
    # All later checks use the exact quantised model shipped to the worker.
    tx, ty, ts = np.rint([10*(x+centre), 10*y, 100*s]).astype(int)
    rx = tx*.1-centre
    both = abs(residual((rx, ty*.1, ts*.01))) < .30
    if both.mean() < .57:
        return
    for sign in (-1, 1):
        flank = both & ((a-rx)*sign > 0)
        if flank.sum() < 6 or np.ptp(a[flank]) < .69:
            return
        if np.max(np.abs(a[flank]-rx))*s < .34 or np.ptp(v[use][flank]) < 3.02:
            return
    return int(tx), int(ty), int(ts)


def hips(t, v, h, crests, limits):
    # A true hip lowers its slope near the end. Require the fall over a
    # patch on the exposed plane before shortening either end of a ridge.
    lo = int(np.floor(10*limits.min()))-1
    hi = int(np.ceil(10*limits.max()))+1
    full = np.array([np.maximum(0., y*.1-abs(t-x*.1)*(s*.01)) for x, y, s in crests])
    result = []
    for k, (tx, ty, ts) in enumerate(crests):
        prior = np.delete(full, k, axis=0).max(axis=0)
        active = (full[k] > prior+.04) & (full[k] > .211)
        ends = [lo, hi]
        if active.sum() < 18:
            return
        for j, sign in enumerate((1, -1)):
            u = v[active]*sign
            low, high = np.rint([10*(u.min()+.85), 10*(np.quantile(u, .49)-.18)])
            tips = np.arange(low, high+1)
            if len(tips) < 2:
                continue
            rise = .01*ts*(tips[:, None]*.1-u[None, :])
            proposed = np.maximum(prior[active], np.minimum(full[k, active], ty*.1-rise))
            gain = np.minimum(abs(full[k, active]-h[active]), .882) - np.minimum(abs(proposed-h[active]), .882)
            best = np.argmax(gain.sum(axis=1))
            changed = full[k, active]-proposed[best] > .148
            if changed.sum() < 6 or np.ptp(u[changed]) < .72 or np.ptp(t[active][changed]) < 1.13:
                continue
            if gain[best, changed].mean() < .21 or np.mean(abs(proposed[best, changed]-h[active][changed]) < .34) < .63:
                continue
            ends[j] = int(tips[best]*sign)
        if ends[1]-ends[0] < 3:
            return
        result.extend([-ts, ty, *ends, tx])
    return result


def choose(ring, pts, h, meta, train):
    """Find the strongest common axis and ridge model using training cells only."""
    local = pts-ring.min(0)
    peak = (meta[4]-meta[3])*.1
    use = train & (h > -1.16) & (h < peak+1.14)
    if use.sum() < 80:
        return
    score, best = np.inf, None
    for angle in axes(ring, local[use], h[use]):
        u, v = rotate(angle, local[use]).T
        tops = crests(u, h[use])
        wings = []
        for i, centre in enumerate(tops):
            prior = tops[i-1] if i else centre-6
            after = tops[i+1] if i+1 < len(tops) else centre+6
            candidate = fit(u, v, h[use], centre, prior, after)
            if candidate and abs(candidate[1]*.1-peak) < 1.96:
                wings.append(candidate)
        if not 3 <= len(wings) <= 16:
            continue
        raw = hips(u, v, h[use], wings, rotate(angle, ring-ring.min(0))[:, 1])
        if not raw:
            continue
        shape = [angle]+raw
        pred = roof(ring, shape, 0, *pts.T)
        cost = np.minimum(abs(h[train]-pred[train]), 1.5).mean()
        if cost < score:
            score, best = cost, (shape, pred, cost)
    return best


def eligible(meta):
    # Do not replace existing planes, shallow decks or terraces without
    # a packed registration against which to check the longer views.
    return not meta[8] and meta[7] in (1, 2) and meta[9] > 0 and meta[4]-meta[3] >= 6


def accept(meta, ring, pts, h, old, outside):
    # Five folds to fit, one to reject weak models, one for the final
    # independent audit. Splitting before peak detection is important.
    lattice = (np.floor(pts[:, 0])+3*np.floor(pts[:, 1])) % 7
    train, validation = lattice >= 2, lattice == 1
    trial = choose(ring, pts, h, meta, train)
    if trial is None:
        return
    shape, pred, cost = trial
    if cost > .35 or abs(max(shape[2::5])-(meta[4]-meta[3])) > 6:
        return
    t, v = rotate(shape[0], pts-ring.min(0)).T
    # The median error can be small despite a missing roof at one end.
    # Require a complete sequence instead of inferring a missing bay.
    ends = rotate(shape[0], ring-ring.min(0))[:, 0]
    peaks = np.array(shape[5::5])*.1
    gaps = np.diff(peaks)
    step = np.median(gaps)
    if gaps.min() < 2.9 or gaps.max() > step*1.5 or np.ptp(peaks) < .59*np.ptp(t):
        return
    if max(peaks[0]-ends.min(), ends.max()-peaks[-1]) > step:
        return
    before, error = abs(old-h), abs(pred-h)
    prior = before[validation].mean()
    if error[validation].mean() > min(.35, prior-.18, .65*prior):
        return
    # Require separate evidence for both the eave strip and upper slopes.
    high = pred > np.percentile(pred[train], 74)
    for region, limit, gain in ((outside, .47, .1), (high, .34, .12)):
        zone = validation & region
        if zone.sum() < 6 or error[zone].mean() > min(limit, before[zone].mean()-gain):
            return
    # A good mean over a long block can still hide a phantom end gable.
    for i in range(1, len(shape), 5):
        single = roof(ring, [shape[0]]+shape[i:i+5], 0, *pts.T)
        active = (single >= pred-1e-7) & (single > .2)
        used, checked = active & train, active & validation
        if used.sum() < 16 or checked.sum() < 3:
            return
        if np.ptp(v[used]) < 4 or np.ptp(t[used]) < 2.25:
            return
        if np.mean(error[used] < .4) < .65 or np.mean(error[checked] < .4) < .5:
            return
        if error[used].mean() > before[used].mean()-.08:
            return
        top = used & (abs(t-.1*shape[i+4]) < .84)
        if not top.any() or np.median(error[top]) > .45:
            return
    return shape, pred, lattice == 0, high


def read(path):
    with path.open() as stream:
        for line in stream:
            yield json.loads(line)


def report(name, old, new):
    print(f"{name}: {len(old)} cells, MAE {old.mean():.3f} -> {new.mean():.3f} m,"
          f" within 0.32 m {np.mean(old <= .32):.1%} -> {np.mean(new <= .32):.1%}")


def generate(root, baseline, output, compare):
    checks = {}
    if compare:
        checks = {r[0][0]: r for _, rows in read(compare) for r in rows}
    rows, audit, counts = {}, [], Counter()
    for key, records in read(baseline):
        page = survey(root, key) if any(eligible(r[0]) for r in records) else None
        for record in records:
            meta, path, vertices, indices = record
            fid = meta[0]
            counts["blocks"] += 1
            match = checks.pop(fid) if compare else None
            if compare and record[:2] != match[:2]:
                raise ValueError(f"Trace changed on {fid}")
            result = None
            if eligible(meta):
                counts["without planes"] += 1
                data = samples(page, record)
                if data is not None:
                    counts["eligible"] += 1
                    ring = np.asarray(path).reshape(-1, 2)
                    result = accept(meta, ring, *data)
            if result is None:
                if compare and record[2:] != match[2:]:
                    raise ValueError(f"Unselected roof changed on {fid}")
                continue
            pts, h, old, outside = data
            shape, pred, held, high = result
            rows[fid] = [meta[1], *meta[3:8], shape]
            counts["blocks changed"] += 1
            counts["crests"] += len(shape)//5
            if compare:
                actual = raster(*pts.T, *match[2:]) - (meta[2]+meta[3])*.1
                if not np.allclose(actual, pred, atol=.002, rtol=0):
                    raise ValueError(f"Roof triangulation mismatch on {fid}")
                pred = actual
            before, after = abs(old-h)[held], abs(pred-h)[held]
            audit.append(np.c_[before, after, outside[held], high[held]])
            report(f"{key} {fid} ({len(shape)//5} ridges)", before, after)
    if checks:
        raise ValueError("Unexpected extra roofs")
    print(dict(counts))
    if audit:
        old, new, edge, crest = np.vstack(audit).T
        report("Held out", old, new)
        report("Eave band", old[edge > 0], new[edge > 0])
        report("Upper slopes", old[crest > 0], new[crest > 0])
    if output:
        lines = [f'  "{k}":'+json.dumps(v, separators=(',', ':')) for k, v in sorted(rows.items())]
        output.write_text("// Generated by scripts/auckland/terrace-pitches.py from the LINZ 2024 Auckland elevation survey.\n"
                          "export const crossPitches={\n"+",\n".join(lines)+"\n}\n")


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path, help="Survey cache used by sample.py")
    parser.add_argument("baseline", type=Path)
    parser.add_argument("output", type=Path, nargs="?")
    parser.add_argument("--compare", type=Path)
    args = parser.parse_args()
    generate(args.root, args.baseline, args.output, args.compare)
