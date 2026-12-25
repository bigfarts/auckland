"""Measure reviewed masonry, boards, joints and lights on existing tint planes.

See wall-repeats.md. Local, processed KartaView frames only.
"""
import argparse
import json
import math
from pathlib import Path
import runpy

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

here = Path(__file__).resolve().parent
release = here.parents[1] / 'src/auckland/architecture-wall-repeats-data.js'
survey = runpy.run_path(str(here / 'street-cladding.py'))
cv2.setNumThreads(1)


def read(name):
    return json.loads((here / (name + '.json')).read_text())


def camera_sets():
    """Reuse the calibrated poses, signed wall and three colour frames."""
    bases = read('street-cladding')['sequences']
    panels = read('panel-tints')
    sites = read('wall-tints')['sequences']
    sources = {}
    controls = {}
    for key, s in bases.items():
        frames = dict(s['frames'])
        for more in [sites.get(key, {}).get('frames', {}),
                     panels['cameras'].get(key, {}).get('extra', {})]:
            for i, pose in more.items():
                # Shared poses may be rounded to seven decimal places.
                if i in frames and np.max(abs(np.subtract(frames[i], pose))) > 5.1e-8:
                    raise ValueError('Conflicting pose ' + key + '/' + i)
                frames[i] = pose
        sources[int(key)] = {'frames': frames}
        for row in sites.get(key, {}).get('walls', []):
            controls[int(key), row[0], row[1], row[5]] = row[12]
    for seq, fid, edge, stamp, a, b, c, _ in panels['reviewed']:
        controls[int(seq), fid, stamp, edge] = [a, b, c]
    return sources, controls


def ordinary(samples):
    """Retain only a persistent repeat with at least six visible courses."""
    grey = samples @ [.299, .587, .114]
    strip = np.median(grey, axis=2)
    high = strip - gaussian_filter1d(strip, 5.7, axis=1)
    w = np.hanning(strip.shape[1])
    signal = high - (w * high).sum(axis=1, keepdims=True) / w.sum()
    amplitudes = abs(np.fft.rfft(w * signal, n=1024, axis=1)) * 2 / w.sum()
    freq = np.fft.rfftfreq(1024, .01)
    indices = np.where((freq > 5.1) & (freq < 14.4), amplitudes, 0).argmax(axis=1)
    pitch = 1000 / freq[indices]
    peaks = amplitudes[np.arange(len(strip)), indices]
    strength = peaks / np.maximum(.5, np.sqrt(2 * (high ** 2).mean(axis=1)))
    colours = np.median(samples, axis=(1, 2))
    span = np.ptp(np.percentile(grey, [10, 90], axis=(1, 2)), axis=0)
    if (np.ptp(colours, axis=0).max() > 12 or span.max() > 55
            or peaks.min() < .95 or strength.min() < .58 or np.ptp(pitch) > 6
            or high.shape[1] * 10 < 6 * pitch.max()):
        raise ValueError('Weak, mixed or inconsistent course')
    for s, mm in zip(high, pitch):
        # Broad flashing, a sill and a transom can produce a common peak.
        # Verify a repeating signed signal over both of the next courses.
        for gap in (1, 2):
            d = gap * round(mm / 10)
            r = np.corrcoef(s[:-d], s[d:])[0, 1]
            if not r > .28:
                raise ValueError('Missing neighbouring course')
    return pitch, 5 * round(np.mean(pitch[:2]) / 5), None


def joints(samples, top):
    """Estimate joint spacing and phase on large, nearly flat panels."""
    strip = np.median(samples @ [.299, .587, .114], axis=2)
    high = strip - gaussian_filter1d(strip, 6, axis=1)
    pitches, centres = [], []
    for signal in high:
        where = find_peaks(-signal, distance=37, prominence=1.5)[0]
        levels = top - where / 125
        if len(levels) < 11:
            raise ValueError('Missing panel joints')
        # Measure over four or more courses to reduce pixel rounding.
        # A projecting flashing can shift one of the darker minima.
        pitch = np.median(np.concatenate([(levels[:-k] - levels[k:]) / k
                                         for k in range(4, len(levels))]))
        offsets = levels + pitch * np.arange(len(levels))
        threshold = .018 if len(pitches) < 2 else .030
        if np.percentile(abs(offsets - np.median(offsets)), 85) > threshold:
            raise ValueError('Discontinuous panel joints')
        pitches.append(float(pitch * 1000))
        centres.append(levels)
    # Phase is tied to the building datum. Estimate from the shared
    # fit pair, then check the additional view for spacing only.
    mm = 5 * round(np.mean(pitches[:2]) / 5)
    if not 335 <= mm <= 520 or np.ptp(pitches) > 14:
        raise ValueError('Inconsistent panel spacing')
    offsets = np.concatenate(centres[:2]) * 1000 % mm
    phase = round(np.median(offsets))
    if np.percentile(abs(offsets - phase), 85) > 24:
        raise ValueError('Inconsistent joint phase')
    return np.array(pitches), mm, phase


def openings(entry, row, source, photos):
    lo, hi = entry['interval']
    width = math.dist(row[6:8], row[8:10]) * .1
    if not 0 <= lo < hi <= width or not 1 <= len(entry['levels']) <= 2:
        raise ValueError('Invalid photographed interval')
    groups = []
    head = 0
    for tier in entry['levels']:
        slots = []
        for pair, depth, box in tier:
            if (len(pair) != 2 or abs(depth - row[11]) > .50
                    or box[0] < max(.17, lo) or box[1] > min(width-.17, hi)
                    or box[2] < head + .28 or slots and box[0] * 100 < slots[-1][1] + 28):
                raise ValueError('Invalid or overlapping upper light')
            glass, = survey['verify_windows'](
                [*row[:11], depth], source, photos, pair, [box], registered=True, visible=True)
            slots.append(glass)
        if not slots:
            raise ValueError('Unobserved storey')
        head = .01 * max(q[3] for q in slots)
        groups.append(slots)
    return {'interval': [round(t*100) for t in (lo, hi)], 'levels': groups}


def measure(entry, source, frames, photos):
    fid, stamp, edge = entry['id'], entry['stamp'], entry['edge']
    row = [fid, stamp, None, None, None, edge, *entry['plane']]
    kind, *box = entry['course']
    if (len(row) != 12 or abs(row[11]) > 1.5 or kind not in ('b', 'w', 's')
            or box[1] - box[0] < .17 or len(frames) != 3):
        raise ValueError('Invalid control')
    points = survey['plane'](row, box, 125 if kind == 's' else 100)
    poses = [source['frames'][str(f)] for f in frames]
    if len({p[0] for p in poses}) != 3:
        raise ValueError('Use three distinct images')
    samples = np.stack([survey['view'](p, points, photos) for p in poses])
    raw, mm, phase = joints(samples, box[3]) if kind == 's' else ordinary(samples)
    print(fid, edge, frames, raw.round(1).tolist(), mm, phase)
    lights = openings(entry, row, source, photos) if 'levels' in entry else None
    return [fid, stamp, row[6:11], kind, mm, phase, lights]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('photos', nargs='+', type=Path)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    sources, controls = camera_sets()
    data = []
    for item in read('wall-repeats')['observations']:
        key = tuple(item[k] for k in ('sequence', 'id', 'stamp', 'edge'))
        data.append(measure(item, sources[key[0]], controls[key], args.photos))
    if len(set(q[0] for q in data)) != len(data):
        raise ValueError('Duplicate tint plane')
    rows = ',\n'.join('  ' + json.dumps(r, separators=(',', ':')) for r in data)
    result = ('// Generated by scripts/auckland/wall-repeats.py. See wall-repeats.md.\n'
              '// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See public/credits.txt.\n'
              'export const wallRepeats=[\n' + rows + '\n]\n')
    if args.check:
        if release.read_text() != result:
            raise ValueError('Published wall samples differ')
    else:
        release.write_text(result)


if __name__ == '__main__':
    main()
