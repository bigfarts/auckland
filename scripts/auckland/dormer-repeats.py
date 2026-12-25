"""Check repeated sections against two measured falls and a second optical outline."""

from argparse import ArgumentParser
from importlib import import_module
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import maximum_filter1d, map_coordinates
import shapely as sh

models = import_module("dormer-profiles")
clouds = models.clouds


def pixels(image, origin, target, n, t, width, length):
    # The two centres have the same height and aspect, so any local
    # lean affects both. Search only a few pixels around the measured
    # offset. Reject rows that repeat just as well on the adjacent roof.
    mono = image.astype(float).mean(axis=2)
    u, v = np.mgrid[-0.35 : length + 0.36 : 0.088, -width - 0.39 : width + 0.40 : 0.088].reshape(2, -1)
    use = u <= length - 0.6 * np.abs(v) + 0.365
    off = (u[use, None] * n + v[use, None] * t) / 0.075
    reference = map_coordinates(mono, (origin + off).T[::-1], order=1, cval=np.nan)
    if not np.isfinite(reference).all() or reference.std() < 12:
        return
    a, b = np.mgrid[-14:15:2, -14:15:2].reshape(2, -1)
    shifts = a[:, None] * n + b[:, None] * t
    location = target + off[:, None, :] + shifts[None, :, :]
    tests = map_coordinates(mono, location.transpose(2, 0, 1)[::-1], order=1, cval=np.nan)
    corr = (
        (reference - reference.mean())
        @ tests
        / (reference.std() * np.maximum(0.001, tests.std(axis=0)) * len(reference))
    )
    dist = np.hypot(a, b)
    usable = np.isfinite(corr) & (tests.std(axis=0) >= 12)
    near = corr[usable & (dist < 4.5)]
    control = corr[usable & (dist > 9)]
    if len(near) < 4 or len(control) < 40:
        return
    return near.max(), control.max()


def match(source, anchor, target, n, t, width, length):
    survey = import_module("architecture-courses").survey
    key, left, top = survey.tile(*(anchor + n * length * 0.43))
    i, j = np.floor((anchor + n * length * 0.43 - [left, top]) / 38.4).astype(int)
    try:
        photo = source.chip(key, i, j)
    except FileNotFoundError:
        return
    corner = survey.corner(key, i, j)
    points = (np.array([anchor, target]) - corner) / 0.075 - 0.5
    quality = pixels(photo, *points, n, t, width, length)
    if quality and quality[0] >= 0.85 and quality[0] - quality[1] >= 0.14:
        return (key, int(i + 13 * j), *np.round(quality, 3))


def shifts(v, y, train, peak, pitch):
    # Intersect each high return with the known paired slopes. Each
    # vote can be on either side of the gable. A peak needs both sides
    # later, when checking the two planes independently.
    offset = (peak - y[train]) / pitch
    votes = (v[train, None] + np.array([-1, 1]) * offset[:, None]).ravel()
    # Even the bin origin comes only from the training votes.
    hist, axis = np.histogram(votes, bins=np.arange(votes.min() - 0.2, votes.max() + 0.2, 0.03))
    score = np.convolve(hist, np.ones(9), mode="same")
    for j in np.where((score >= 12) & (score == maximum_filter1d(score, 31)))[0]:
        centre = axis[j] + 0.015
        for _ in range(3):
            spread = v - centre
            measured = train & (abs(y - (peak - pitch * abs(spread))) < 0.147)
            if measured.sum() < 10:
                break
            value = v[measured] - np.sign(spread[measured]) * (peak - y[measured]) / pitch
            centre = round(float(np.median(value)), 2)
        else:
            yield centre


def section(q):
    x, z, tick, width, peak, pitch, grade, base = q
    a = tick * np.pi / 720
    n = np.array([np.cos(a), np.sin(a)])
    t = np.array([-n[1], n[0]])
    return (
        np.array([x, z]) * 0.01,
        n,
        t,
        width * 0.01,
        peak * 0.01,
        pitch * 0.01,
        grade * 0.01,
        base * 0.01,
    )


def footprint(q):
    anchor, n, t, width, peak, pitch, grade, base = section(q)
    length = (peak - base) / grade
    tail = length - width * pitch / grade
    pos = np.array([[0, -width], [tail, -width], [length, 0], [tail, width], [0, width]])
    return anchor + pos[:, :1] * n + pos[:, 1:] * t


def peers(record, points, rows, source):
    origin, ring, (_, _, _, drop, r) = record
    xy = points[:, :2] * 0.001
    y = points[:, 2] * 0.001
    group = clouds.groups(xy)
    train = group < 3
    confirm = group == 3
    height = clouds.roof(ring, drop, r)[0]
    h = height(xy)
    outline = sh.Polygon(ring).buffer(-0.224)
    occupied = [sh.Polygon(footprint(q)) for q in rows]
    for q in rows:
        anchor, n, t, width, peak, pitch, grade, base = section(q)
        u = (xy - anchor) @ n
        v = (xy - anchor) @ t
        length = (peak - base) / grade
        tail = length - width * pitch / grade
        same = np.abs(h - base - grade * u) < 0.025
        high = (
            train
            & same
            & (y > h + 0.25)
            & (u > -0.14)
            & (u < length)
            & (y < peak + 0.17)
            & (y > peak - width * pitch - 0.16)
        )
        if high.sum() < 12:
            continue
        for centre in sorted(set(shifts(v, y, high, peak, pitch))):
            if abs(centre) < 2 * width + 0.43:
                continue
            lateral = v - centre
            levels = peak - pitch * np.abs(lateral)
            a, _ = models.boundary_fit(u, lateral, h, y, levels, train & same, 0, width)
            if (
                abs(a) > 0.23
                or tail - a < 0.87
                or not 0.68 < (tail - a) * grade < 2.31
                or not 1.51 < length - a < 5.17
            ):
                continue
            start = anchor + n * a + t * centre
            profile = q.copy()
            profile[:2] = [round(c * 100) for c in start]
            profile[-1] = round((base + grade * a) * 100)
            polygon = footprint(profile)
            shape = sh.Polygon(polygon)
            if not outline.contains(shape) or any(shape.distance(p) < 0.43 for p in occupied):
                continue
            probes = np.vstack(
                (polygon, 0.5 * (np.roll(polygon, 1, axis=0) + polygon), polygon.mean(axis=0))
            )
            if np.max(np.abs(height(probes) - base - grade * ((probes - anchor) @ n))) > 0.022:
                continue
            before = train & (u > a - 0.72) & (u < a - 0.07) & (abs(lateral) < width - 0.02)
            side = (
                train
                & (u > a)
                & (u < tail)
                & (abs(lateral) > width + 0.06)
                & (abs(lateral) < width + 1.05)
            )
            wings = [before, side & (lateral < 0), side & (lateral > 0)]
            if any(m.sum() < 3 or np.median(abs(y[m] - h[m])) > 0.326 for m in wings):
                continue

            changed = (u >= a) & (u < length) & (abs(lateral) < width) & (levels > h + 0.1)
            old = abs(y - h)
            err = abs(y - levels)

            def stats(mask):
                m = mask & changed
                n = int(m.sum())
                if not n:
                    return [0] * 6
                both = int(min((m & (lateral > 0)).sum(), (m & (lateral < 0)).sum()))
                return [
                    n,
                    both,
                    *[
                        round(float(x), 4)
                        for x in (
                            old[m].mean(),
                            err[m].mean(),
                            (err[m] < 0.158).mean(),
                            np.median(err[m]),
                        )
                    ],
                ]

            fit, check = stats(train), stats(confirm)
            if fit[0] < 12 or fit[1] < 5 or fit[4] < 0.82 or fit[5] > 0.073:
                continue
            if check[0] < 3 or check[1] < 1 or check[4] < 0.75 or check[5] > 0.082:
                continue
            # For a shared section we estimate two horizontal offsets.
            # Low points at the outer lip can hit the wall as well as the
            # roof. Bound their combined error and require a clean core
            # on independent confirmation points.
            combined = stats(train | confirm)
            if combined[0] < 16 or combined[3] > 0.21 or combined[2] - combined[3] < 0.53:
                continue
            core = (u > a + 0.18) & (abs(lateral) < width - 0.16) & (levels > h + 0.15)
            verify = stats(confirm & core)
            if verify[0] < 3 or verify[1] < 1 or verify[3] > 0.1 or verify[4] < 0.84:
                continue

            # Borrow the section only. Both physical gradients must still
            # appear on the second roof and agree with their own returns.
            good = train & changed & (err < 0.158)
            for sign in (-1, 1):
                m = good & (sign * lateral > 0.02)
                if m.sum() < 5 or np.ptp(u[m]) < 0.67 or np.ptp(lateral[m]) < 0.29:
                    break
                basis = np.column_stack((u[m], lateral[m], np.ones(m.sum())))
                du, dv, _ = np.linalg.lstsq(basis, y[m], rcond=None)[0]
                if abs(du) > 0.131 or abs(dv + sign * pitch) > 0.197:
                    break
            else:
                evidence = match(source, origin + anchor, origin + start, n, t, width, length)
                if evidence:
                    occupied.append(shape)
                    yield profile, [fit, check, stats(group == 4), evidence]


def run(args):
    data = import_module("architecture-courses")
    source = data.Source(args.images)
    sites = {row[-1][-1][0]: row for rows in clouds.survey(args.sites).values() for row in rows}
    with args.output.open("w") as target:
        for fields in map(json.loads, args.fits.open()):
            tile, key, fid, stamp, rows, checks = fields
            record = sites[fid]
            if record[-1][:3] != (tile, key, stamp):
                raise ValueError("Stale plan")
            with np.load(args.cache / (tile + ".npz")) as arrays:
                for profile, metrics in peers(record, arrays[str(fid)], rows.copy(), source):
                    print(fid, profile, metrics[3])
                    rows.append(profile)
                    checks.append(metrics)
            print(json.dumps(fields, separators=(",", ":")), file=target)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for name in ["sites", "cache", "fits", "output"]:
        parser.add_argument(name, type=Path)
    parser.add_argument("images", type=Path, nargs="+")
    run(parser.parse_args())
