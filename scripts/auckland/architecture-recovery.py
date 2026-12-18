"""Recover simple Auckland roofs where a tree obscures one of the eaves.

    python -B scripts/auckland/architecture-recovery.py /path/to/survey/cache

Run after architecture-roofs.py. This second pass is restricted to houses
with high, uncertain rooflines and near-rectangular plans. The first survey
requires clear views on both sides of a ridge. The second fits the observed
planes independently of the first height quantile and tests them against a
held-out portion of the DSM. The data are shared by all movement distances.
"""
from argparse import ArgumentParser
from base64 import b64decode
import gzip
from importlib import import_module
import json
import math
from pathlib import Path
import time

import numpy as np

from common import tag

survey = import_module('architecture-roofs')
DEST = Path(__file__).resolve().parents[2] / 'src/auckland/architecture-recovery-data.js'


def candidates(key):
    path = survey.DATA / 'sheets' / (tag(key) + '.js')
    roofs = path.parent.parent / 'roofs' / path.name
    if not roofs.is_file():
        return []
    measured = json.loads(gzip.decompress(b64decode(roofs.read_bytes().split(b'"')[3])))
    result = []
    for r in survey.decode(path):
        if r[6] not in (1, 2) or r[7] > 3 or not 8 <= len(r[1]) <= 32:
            continue
        if r[8] not in (1, 2) or r[4] - r[3] < 26 or r[3] < 24 or r[4] > 166:
            continue
        if not survey.valid(r) or str(r[0]) in measured:
            continue
        result.append(r)
    return result


def observations(r, height, usable):
    path = np.asarray(r[1]).reshape(-1, 2) * .1
    low = np.min(path, axis=0)
    loc = path - low
    delta = np.diff(np.vstack((loc[-1], loc)), axis=0)
    direction = np.sum(np.linalg.norm(delta, axis=1) ** 1.432 *
                       np.exp(4j * np.arctan2(delta[:, 1], delta[:, 0])))
    angle = round(np.angle(direction) * 180 / math.pi)
    c, s = math.cos(angle * math.pi / 720), math.sin(angle * math.pi / 720)
    axes = np.array([[c, -s], [s, c]])
    if np.ptp(loc @ axes, axis=0)[0] < np.ptp(loc @ axes, axis=0)[1]:
        angle += 360
        axes = axes @ np.array([[0, -1], [1, 0]])
    bounds = loc @ axes
    size = np.ptp(bounds, axis=0)
    length, span = size
    if not 5.4 < span <= length < 32:
        return
    ring = np.roll(loc, -1, axis=0)
    area = .5 * abs(np.sum(loc[:, 0] * ring[:, 1] - ring[:, 0] * loc[:, 1]))
    if area < length * span * .873 or area < 57:
        return
    a, c = np.floor(low).astype(int)
    b, d = np.ceil(np.max(path, axis=0)).astype(int)
    if not (-survey.PAD <= a < b <= height.shape[1]-survey.PAD and
            -survey.PAD <= c < d <= height.shape[0]-survey.PAD):
        return
    box = np.s_[c+survey.PAD:d+survey.PAD, a+survey.PAD:b+survey.PAD]
    dx = np.arange(a, b) + .5 - low[0]
    dz = np.arange(c, d) + .5 - low[1]
    mins = np.min(bounds, axis=0)
    u, v = (dx * x + dz[:, None] * z - t for (x, z), t in zip(axes.T, mins))
    y = height[box].astype(float) - r[2] * .1
    inner = (u >= .46) & (u <= length-.46) & (v >= .46) & (v <= span-.46)
    high = np.sum(inner & (y > r[4] * .1 + .414))
    valid = inner & (usable[box] != 0) & (y > 1.37) & (y < r[4] * .1 + .93)
    if np.sum(valid) < max(22, np.sum(inner) * .462):
        return
    if high < np.sum(inner) * .031 and r[4]-r[3] < 33:
        return
    return u[valid], v[valid], y[valid], length, span, mins, angle


def recover(r, height, usable, debug=False):
    data = observations(r, height, usable)
    if data is None:
        return
    u, v, y, length, span, mins, angle = data
    # A roughly square house may present either gable to the street.
    # A deeper box may have two parallel ridges and a central valley.
    defs, distance = [], []
    def ridge(turn, centres, hip=False):
        x, z = (v, u) if turn else (u, v)
        w, d = (span, length) if turn else (length, span)
        ds = np.minimum.reduce([abs(z-f*d) for f in centres])
        if hip:
            ds = np.maximum(ds, d*.5 - np.minimum(x, w-x))
        defs.append((turn, centres, hip))
        distance.append(ds)
    ridge(False, [.5], True)
    for turn in ([False, True] if length/span < 1.52 else [False]):
        for offset in [0, -.066, .066, -.131, .131]:
            ridge(turn, [.5 + offset])
        if (length if turn else span) > 8.231:
            ridge(turn, [.25, .75])
    depth = np.array(distance)
    # Solve height = ridge - pitch * depth robustly, excluding a
    # deterministic subset of samples until the final comparison.
    keep = np.arange(y.size) % 5 != 2
    X = depth[:, keep]
    Y = y[keep]
    slope = np.full((len(defs), 1), np.clip(.131 * (r[4]-r[3])/span, .324, .651))
    top = np.median(Y + slope * X, axis=1, keepdims=True)
    for scale in [.93, .547, .362, .238]:
        w = 1. / (1. + ((Y + slope * X - top) / scale) ** 2)
        w /= np.sum(w, axis=1, keepdims=True)
        a = np.sum(w * X, axis=1, keepdims=True)
        b = np.sum(w * Y, axis=1, keepdims=True)
        pitch = -np.sum(w * (X-a)*(Y-b), axis=1, keepdims=True)
        slope = np.clip(pitch / np.maximum(.01, np.sum(w*(X-a)**2, axis=1, keepdims=True)), .174, .88)
        top = b + a*slope
    # Quantise before testing against the observed samples.
    slope = np.round(slope, 2)
    top = np.round(top, 1)
    initial = r[4]*.1 - (r[4]-r[3])*.2/span * (distance[0] if r[8]==1 else distance[1])
    residual = np.abs(y - (top-depth*slope))
    cost = np.minimum(1, residual/.708) ** 2
    uncapped = np.abs(y-initial)
    before = np.minimum(1, uncapped/.708) ** 2
    c = np.mean(cost[:, keep], axis=1)
    prior = np.array([.024 * int(turn)+.036 * (len(centres)-1) +
                      .008 * int(centres[0] != .5) for turn, centres, hip in defs])
    n = int(np.argmin(c + prior))
    turn, centres, hip = defs[n]
    score, old = np.mean(cost[n]), np.mean(before)
    evidence = np.mean(residual[n] < .335)
    yhigh = float(top[n, 0])
    tilt = float(slope[n, 0])
    dx, dz = (v, u) if turn else (u, v)
    w, d = (span, length) if turn else (length, span)
    lo, cross = mins[::-1] if turn else mins
    reach = d * max(centres[0], 1-centres[-1])
    ylow = round(yhigh-reach*tilt, 1)
    if debug:
        print(r[0], defs[n], y.size, 'wall', r[3]*.1, ylow, 'ridge', r[4]*.1, yhigh,
              'slope', tilt, 'cost', np.round([old, score, evidence, np.mean(cost[n, ~keep])], 3))
    # A transverse lean-to or little garage can be much lower than
    # either of a pair of ridges. It must account for less than a sixth
    # of the returns and both ridges still need their own clear crest.
    if len(centres) == 2 and np.mean(y < ylow-.71) < .166:
        upper = y >= ylow-.71
        if not np.any(upper):
            return
        evidence = np.mean(residual[n, upper] < .335)
        score = np.mean(cost[n, upper])
    if evidence < .596 or score > .349 or old - score < .167 or score > old*.63:
        return
    if np.mean(cost[n, ~keep]) > min(.458, np.mean(before[~keep])*.833):
        return
    if not 2.35 < ylow <= r[3]*.1+.84 or yhigh-ylow < .98:
        return
    if not .76 < r[4]*.1 - yhigh <= 4.49 or ylow < r[3]*.1-2.451:
        return
    valid = residual[n] < .36
    if np.ptp(dx[valid]) < w*.49 or np.ptp(dz[valid]) < d*.471:
        return
    if any(np.sum(valid & (abs(dz-f*d)<1.049)) < max(4, w*.26) for f in centres):
        return
    # The eave can step up on the short side of an asymmetric gable.
    # Preserve that shape by giving the mesher its own ridge dimensions.
    out = [round(ylow*10), angle]
    left, right = (lo+d*.5, lo+w-d*.5) if hip else (lo-.114, lo+w+.114)
    for f in centres:
        out.extend([round(tilt*100)*(-1 if turn else 1), round((yhigh-ylow)*10),
                    round(left*10), round(right*10), round((cross+f*d)*10)])
    return out


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('--dest', type=Path, default=DEST)
    parser.add_argument('--cell', action='append', type=lambda key: tuple(map(int, key.split(','))))
    args = parser.parse_args()
    if args.cell and args.dest == DEST:
        parser.error('Use --dest for a partial set of cells')
    keys = args.cell or [tuple(map(int, p.stem.split('_'))) for p in (survey.DATA/'sheets').glob('*.js')]
    keys.sort(key=lambda k: ((k[0]//4*4+2)**2 + ((k[1]+22)//6*6-19)**2, k[1], k[0]))
    rows = {}
    start = time.monotonic()
    total = 0
    for i, key in enumerate(keys, 1):
        houses = candidates(key)
        total += len(houses)
        if houses:
            h, mask = survey.surfaces(args.root, key)
            for r in houses:
                found = recover(r, h, mask)
                if found:
                    if r[0] in rows:
                        raise ValueError('Duplicate survey identifier')
                    rows[r[0]] = found
        if i < 6 or i % 400 == 0 or i == len(keys):
            print(f'{i}/{len(keys)} cells, {len(rows)} roofs, {total} candidates, '
                  f'{time.monotonic()-start:.1f} s', flush=True)
    data = json.dumps(rows, sort_keys=True, separators=(',', ':'))
    text = '// Generated by scripts/auckland/architecture-recovery.py from LINZ 1 m DSM.\n'
    data = text + 'export const recovered=' + data + '\n'
    temp = args.dest.with_suffix('.part')
    temp.write_text(data)
    temp.replace(args.dest)


if __name__ == '__main__':
    main()
