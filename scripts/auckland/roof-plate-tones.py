"""Register roof deck perimeters and measure isolated plant enclosure tops."""

from argparse import ArgumentParser
from pathlib import Path
from importlib import import_module
import json

import cv2
import numpy as np

aerial = import_module('roof-interior')


def border(ring):
    samples = []
    for p, q in zip(ring, np.roll(ring, -1, axis=0)):
        dx, dz = q - p
        n = np.hypot(dx, dz)
        if n < 2:
            continue
        for u in np.arange(0.7, n - 0.5, 1.15):
            samples.append([*(p + (q - p) * (u / n)), -dz / n, dx / n])
    return np.array(samples, np.float32)


def gradients(rgb):
    # Withhold the odd-odd lattice from gradient registration as well as tint fitting.
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    kernel = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], np.float32) * 0.25
    gray[1::2, 1::2] = cv2.filter2D(gray, -1, kernel)[1::2, 1::2]
    return [cv2.Sobel(gray, cv2.CV_32F, 1 - i, i, ksize=3, scale=0.125) for i in range(2)]


def evidence(gradient, step, ring, shifts):
    ed = border(ring)
    if len(ed) < 8:
        return np.zeros(len(shifts)), 0
    nx, nz = ed[:, 2:].T
    ma, mz = (ed[:, :2].T[:, None, :] + shifts.T[:, :, None]) / step + 0.5
    gx, gz = (cv2.remap(s, ma, mz, cv2.INTER_LINEAR) for s in gradient)
    a = np.minimum(48, np.abs(gx * nx + gz * nz))
    return a.mean(axis=1), len(ed)


def boxes(group):
    t = group[0] * np.pi / 720
    axes = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
    for x, z, w, d, h in np.asarray(group[1:]).reshape(-1, 5) * 0.1:
        yield np.array([x, z]), np.array([w, d]) * 0.5, axes, h


def register(gradient, step, ring, wall, units):
    # Fit one camera displacement per deck, scaling it with height.
    # Score the normal component across both sets of expected edges.
    n = int(np.ceil(min(22, wall * 0.32 + 1.2) / step))
    dz, dx = np.mgrid[-n : n + 1, -n : n + 1]
    shifts = np.array([dx.flatten(), dz.flatten()], np.float32).T * step
    score, _ = evidence(gradient, step, ring, shifts)
    units_score = np.zeros(len(score))
    support = 0
    for center, half, axes, h in units:
        corners = center + (np.array([[-1, 1], [1, 1], [1, -1], [-1, -1]]) * half) @ axes
        own, m = evidence(gradient, step, corners, shifts * float(1 + h / wall))
        units_score += m * own
        support += m
    combined = 0.69 * score + 0.31 * units_score / max(1, support)
    i = combined.argmax()
    peak = combined[i]
    distant = np.linalg.norm(shifts - shifts[i], axis=1) >= 2.05
    gap = peak - combined[distant].max()
    return shifts[i], peak, gap, score[i], units_score[i] / max(1, support)


def sample(rgb, step, center, axes, half):
    # The source texture includes one pixel of overlap on every side.
    x, z = np.round(center / step + 0.5).astype(int)
    r = int(np.linalg.norm(half) / step + 1)
    if min(x, z) < r or max(x, z) + r >= len(rgb):
        return
    zz, xx = np.mgrid[z - r : z + r + 1, x - r : x + r + 1].reshape(2, -1)
    uv = ((np.array([xx, zz]).T - 0.5) * step - center) @ axes.T
    depth = (half - np.abs(uv)).min(axis=1)
    return rgb[zz, xx].astype(float), depth, uv, (xx % 2 == 1) & (zz % 2 == 1)


def measure(source, plans):
    last = None
    pending = set(plans)
    for q in source:
        id = str(q['id'])
        if id not in plans:
            continue
        key = q['key']
        stamp, layers = plans[id]
        if q['hash'] != stamp:
            raise ValueError('Wrong plan ' + id)
        pending.remove(id)
        if not any(len(group) > 1 for _, _, group in layers):
            continue
        if last != key:
            photo = np.ascontiguousarray(aerial.read_page(key, 1)[:, :, ::-1])
            step = 1200 / (len(photo) - 2)
            gradient = gradients(photo)
            last = key
        for tier, wall, group in layers:
            units = list(boxes(group))
            if not units:
                continue
            ring = q['r'][10][tier - 1][1] if tier else q['r'][1]
            sel = np.asarray(ring).reshape(-1, 2) * 0.1
            delta, peak, gap, edge, support = register(gradient, step, sel, wall * 0.1, units)
            yield q, group, wall, delta, peak, gap, edge, support, photo, step, units

    if pending:
        raise ValueError(f'Missing plans {sorted(pending)}')


def average(rgb):
    lo, hi = np.percentile(rgb, [10, 90], axis=0)
    return np.clip(rgb, lo, hi).mean(axis=0)


def tint(rgb):
    color = average(rgb)
    white = np.all(color >= 228) and np.mean(rgb.max(axis=1) >= 254) < 0.25
    return aerial.tone(color[None, :], np.array([white]))[0]


def sections(station, cross, rgb, start, end, budget=2):
    # Keep at most four bands. Only split along the long axis when
    # independently visible across each half of the width.
    if budget == 0 or end - start < 12 or len(rgb) < 100:
        return []
    value = rgb.mean(axis=1)
    best = 0.12
    found = None
    for cut in np.arange(start + 5.5, end - 5, 1):
        left = station < cut
        if min(left.sum(), (~left).sum()) < 42:
            continue
        local = np.abs(station - cut) <= 5
        near = left & local
        far = (~left) & local
        if min(near.sum(), far.sum()) < 25:
            continue
        change = value[near].mean() - value[far].mean()
        if abs(change) < 42:
            continue
        gain = (value[left].mean() - value[~left].mean()) ** 2 * left.mean() * (1 - left.mean())
        if gain < best * max(1, value.var()):
            continue
        for side in (cross >= 0, cross < 0):
            a, b = value[side & near], value[side & far]
            if min(len(a), len(b)) < 10 or (a.mean() - b.mean()) * np.sign(change) < 26:
                break
        else:
            best = gain / max(1, value.var())
            found = (cut, left)
    if found is None:
        return []
    cut, left = found
    before = sections(station[left], cross[left], rgb[left], start, cut, budget - 1)
    after = sections(station[~left], cross[~left], rgb[~left], cut, end, budget - 1)
    return before + [cut] + after


def profile(image, half):
    # Avoid sheet edges, undersampled narrow volumes and mixed margins.
    if image is None:
        return
    rgb, depth, uv, hold = image
    draw = (~hold) & (depth >= 0.95)
    if draw.sum() < 20:
        return
    inner = (~hold) & (depth >= 1.45)
    if inner.sum() < 8:
        return
    a, b = average(rgb[draw]), average(rgb[inner])
    if np.max(abs(a - b)) > 16:
        return
    axis = half.argmax()
    length = 2 * half[axis]
    station = uv[:, axis] + half[axis]
    stops = sections(station[draw], uv[draw, 1 - axis], rgb[draw], 0, length)
    values = []
    for low, high in zip([0] + stops, stops + [length]):
        mask = (station >= low) & (station < high)
        p = rgb[draw & mask]
        r, g, b = average(p)
        if min(r, g, b) < 65 or (g > 1.105 * r and g > 1.135 * b) or max(r, g, b) - min(r, g, b) > 54:
            return
        values.append((round(low * 10), tint(p), mask))
    return values


def digest(wall, group):
    h = 2166136261
    for v in [wall] + group:
        h = ((h ^ v) * 16777619) & 0xFFFFFFFF
    return h


def main():
    parser = ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('sites', type=Path)
    parser.add_argument('dest', type=Path)
    parser.add_argument('--score', action='store_true')
    args = parser.parse_args()
    plans = json.loads(args.sites.read_text().split('export const plateSites=')[1])
    cv2.setNumThreads(1)
    output = {}
    errors = []
    pixels = []
    with args.source.open() as f:
        source = list(map(json.loads, f))
    for q, group, wall, delta, peak, gap, edge, support, photo, step, units in measure(source, plans):
        if min(peak, edge) < 14 or gap < 1.05 or support < 8 or step > 0.61:
            continue
        record = [digest(wall, group)]
        for center, half, axes, h in units:
            image = sample(photo, step, center + delta * (1 + h / (wall * 0.1)), axes, half)
            fitted = profile(image, half)
            if not fitted:
                record.append(0)
                continue
            values = []
            for start, color, mask in fitted:
                values += [start, int(color @ [65536, 256, 1])]
                if args.score:
                    rgb, depth, _, hold = image
                    reserved = rgb[hold & (depth >= 0.95) & mask]
                    if len(reserved) >= 5:
                        target = tint(reserved)
                        prior = np.array([196, 201, 196])
                        errors.append([np.mean(abs(prior - target)), np.mean(abs(color - target))])
                        if errors[-1][1] > errors[-1][0]:
                            print('higher error', q['id'], start, errors[-1])
                        pixel = aerial.tone(
                            reserved, (reserved.min(axis=1) >= 228) & (reserved.max(axis=1) < 254)
                        )
                        pixels.extend(
                            np.stack(
                                [np.mean(abs(prior - pixel), axis=1), np.mean(abs(color - pixel), axis=1)],
                                axis=1,
                            )
                        )
            record.append(values[1] if len(values) == 2 else values[1:])
        if any(record[1:]):
            output.setdefault(q['id'], []).append(record)
    lines = [f'  "{id}":' + json.dumps(value, separators=(',', ':')) for id, value in sorted(output.items())]
    args.dest.write_text(
        '// Raised roof surface tones. See scripts/auckland/roof-plates.md.\n'
        'export const plateTones={\n' + ',\n'.join(lines) + '\n}\n'
    )
    colors = [tone for value in output.values() for record in value for tone in record[1:] if tone]
    print(len(output), 'plans', len(colors), 'tops', sum(isinstance(q, list) for q in colors), 'split')
    if errors:
        prior, new = np.array(errors).T
        print('regions', len(errors), 'MAE', prior.mean(), new.mean(), 'worse', np.sum(new > prior))
        print('pixels', len(pixels), 'MAE', np.mean(pixels, axis=0))


if __name__ == '__main__':
    main()
