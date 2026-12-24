"""Estimate robust roof tones from the local orthophotos, without network access."""

from argparse import ArgumentParser
from collections import Counter
from contextlib import nullcontext
from pathlib import Path
import base64
import ctypes
import json

import cv2
import numpy as np


def read_page(key, level):
    path = Path('Auckland-data', 'detail' if level == 1 else 'ortho', key + '.js')
    data = base64.b64decode(path.read_bytes().split(b'"')[3])
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    assert image.shape[0] == image.shape[1] in (602, 1002, 2002)
    return image


def scanner(path):
    lib = ctypes.CDLL(str(path.resolve()))
    sample = lib.observations
    pointer, size = ctypes.c_void_p, ctypes.c_int
    sample.argtypes = [pointer, size, pointer, size, pointer]
    sample.restype = None
    return sample


def observe(sample, photo, rows):
    assert photo.dtype == np.uint8 and photo.flags.c_contiguous and photo.shape[2] == 3
    assert all(6 <= len(r[1]) <= 160 and len(r[1]) % 2 == 0 for r in rows)
    plans = np.asarray([v for r in rows for v in (len(r[1]), *r[1])], np.int32)
    out = np.zeros((len(rows), 5, 11), np.int32)
    sample(photo.ctypes.data, photo.shape[0], plans.ctypes.data, len(rows), out.ctypes.data)
    return out


def split(packed):
    return (packed[:, None] >> [16, 8, 0]) & 255


def tone(rgb, bright):
    # Same transformation as roofColour. Keep the shoulder for bright,
    # well-supported surfaces with both measurements near white.
    weight = 1.19 - 0.219 * np.clip(rgb.sum(axis=1) / 480, 0.7, 1.0)
    v = rgb * weight[:, None] - 13
    shoulder = np.maximum(0, v - 203) * 0.5
    return np.floor(0.5 + np.clip(v, 35, 203) + bright[:, None] * shoulder).astype(int)


def stable(q):
    # Columns are area, coverage, RGB median, p10/50/90 luminance and
    # counts within hue tolerance, foliage-coloured, dark or clipped.
    n, seen, _, _, _, low, y, high, same, green, clip = q.T
    return ((n > 0) & (seen == n) & (same >= 0.74 * n) & (green <= 0.10 * n)
            & (clip <= 0.15 * n) & (y >= 40) & (y < 247)
            & (high - low <= np.minimum(72, 0.62 * y)))


def difference(a, b):
    return np.abs(a - b).max(axis=1)


def choose(rows, size, observations):
    # Only the fitting pixels enter the estimate or any of its gates.
    a, b, c = observations.transpose(1, 0, 2)
    raw, kind, fallback, old = np.asarray([[r[5], r[6], r[9], r[10]] for r in rows]).T
    source, prior = split(raw), split(old)
    outer, inner, centre = (p[:, 2:5] for p in (a, b, c))
    # Ordinary roof. Require consistency across nested 1.0, 1.8 and
    # (when large enough) 2.6 metre insets. Never crop out dark pixels.
    roof = (stable(a) & stable(b) & (a[:, 0] >= 48) & (b[:, 0] >= 18)
            & (difference(outer, inner) <= 8)
            & ((c[:, 0] < 16) | (difference(inner, centre) <= 10)))
    # Narrow detached buildings need unusually low spread and must
    # already have a compatible archived colour. Only use 60 cm pages.
    shed = ((kind == 9) & (fallback == 0) & (size == 2002) & ~roof & stable(a)
            & (a[:, 0] >= 18) & (a[:, 8] >= 0.85 * a[:, 0]) & (a[:, 9] == 0)
            & (a[:, 7] - a[:, 5] < 40)
            & ((b[:, 0] < 6) | (difference(outer, inner) <= 6)))
    rgb = np.where(roof[:, None], inner, outer)
    delta = difference(rgb, source)
    # Keep large disagreements unresolved. A fallback (zero or foliage)
    # needs additional support as it has no reliable original swatch.
    known = (fallback == 0) & (delta <= np.where(shed, 32, 42))
    recovered = ((fallback != 0) & roof & (a[:, 0] >= 85)
                 & (a[:, 9] == 0) & (a[:, 10] == 0) & (a[:, 7] - a[:, 5] < 48))
    r, g, b0 = rgb.T
    allowed = ~((g > 1.105 * r) & (g > 1.135 * b0))
    # Do not extend the highlight scale on clipped patches or glare.
    bright = (roof & known & (prior.min(axis=1) >= 192) & (delta <= 12)
              & (a[:, 0] >= 64) & (b[:, 0] >= 32) & (b[:, 6] >= 226)
              & (a[:, 10] <= 0.04 * a[:, 0]) & (b[:, 10] <= 0.04 * b[:, 0]))
    proposed = tone(rgb, bright)
    error = np.abs(proposed - prior)
    material = (error.max(axis=1) >= np.where(shed, 10, 7)) & (error.sum(axis=1) >= 12)
    passed = material & allowed & (known | recovered) & (roof | shed)
    for i in np.flatnonzero(passed):
        reason = 'narrow' if shed[i] else 'fallback' if recovered[i] else 'light' if bright[i] else 'roof'
        yield int(i), reason, rgb[i].tolist(), proposed[i].tolist()


def observe_hues(sink, rows, readings):
    # A broader check includes unchanged roofs with a usable source colour
    # and two complete subsets of the same 1.8 m interior.
    for r, sets in zip(rows, readings):
        sample, control = sets[1], sets[4]
        if r[9] or sample[0] < 18 or control[0] < 8:
            continue
        if sample[0] == sample[1] and control[0] == control[1]:
            print(r[0], r[10], *sample[2:5], *control[2:5], file=sink)


def measure(args):
    cv2.setNumThreads(1)
    sample = scanner(args.library)
    counts = Counter()
    extra = args.hues.open('w') if args.hues else nullcontext()
    with args.plans.open() as lines, args.output.open('w') as sink, extra as hues:
        for line in lines:
            key, rows, level = json.loads(line)
            image = read_page(key, level)
            size = image.shape[0]
            q = observe(sample, image, rows)
            counts['eligible'] += len(rows)
            items = []
            for i, reason, rgb, value in choose(rows, size, q[:, :3]):
                counts[reason] += 1
                items.append([rows[i], reason, rgb, value, q[i].tolist()])
            if hues is not None:
                observe_hues(hues, rows, q)
            if items:
                sink.write(json.dumps([key, size, items], separators=(',', ':')) + '\n')
    print(counts)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('plans', type=Path)
    cli.add_argument('library', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--hues', type=Path)
    measure(cli.parse_args())
