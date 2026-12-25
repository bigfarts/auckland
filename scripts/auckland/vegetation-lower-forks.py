"""Fit a constrained lower fork to classified Auckland 2024 laser returns.

See vegetation-lower-forks.md. Run after vegetation-boughs and vegetation-lower-forks.mjs.
No aerial assignment, crown placement or street axis changes are made here.
"""
import argparse
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.spatial import cKDTree

# The plane wood shader decodes these nine choices from the instance.
# (0, 0) is the existing tree. The independent variables are the amount
# of upright growth and a slight lean along the fitted scaffold axis.
PROFILES = [(height, lean) for lean in (0, 1, -1) for height in range(3)]


def scans(files, frames, radius=2.166, low=1.599, high=3.739):
    x, y, z = np.array([row['base'] for row in frames]).T
    samples = [[] for _ in frames]
    seen = set()
    for path in sorted(set(files)):
        with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as source:
            h = source.header
            l, b, _ = h.mins
            r, t, _ = h.maxs
            bounds = (l, b, r, t)
            if bounds in seen:
                continue
            seen.add(bounds)
            use = np.nonzero((x > l-1756000-radius) & (x < r-1756000+radius) &
                             (z > 5919600-t-radius) & (z < 5919600-b+radius))[0]
            if not len(use):
                continue
            for points in source.chunk_iterator(100000):
                mask = np.asarray(points.classification) == 5
                u = points.X[mask]*h.scales[0] + (h.offsets[0]-1756000)
                v = 5919600-h.offsets[1] - points.Y[mask]*h.scales[1]
                height = points.Z[mask]*h.scales[2] + h.offsets[2]
                line = np.asarray(points.point_source_id)[mask]
                for i in use:
                    dx, dy, dz = u-x[i], height-y[i], v-z[i]
                    within = (dx*dx+dz*dz < radius**2) & (dy > low) & (dy < high)
                    if within.any():
                        group = np.column_stack([a[within] for a in (dx, dy, dz, line)])
                        samples[i].append(group.astype('f4'))
    for i, parts in enumerate(samples):
        if parts:
            yield i, np.concatenate(parts)


def groups(sample):
    # Give each 12.5 cm voxel one vote and keep a sixth of the larger
    # 33 cm cells aside. Prefer separate flight lines as the two sets.
    if len(sample) < 11:
        return
    vox = np.floor(sample[:, :3]*8).astype('i8')
    sample = sample[np.unique(vox, axis=0, return_index=True)[1]]
    if len(sample) < 10:
        return
    cells = np.floor(sample[:, :3]*3).astype('i8')
    held = np.sum(cells*[73856093, 19349663, 83492791], axis=1) % 6 == 0
    lines, counts = np.unique(sample[:, 3], return_counts=True)
    a = sample[:, 3] == lines[counts.argmax()]
    if min((a & ~held).sum(), (~a & ~held).sum()) < 4:
        a = np.sum(cells*[421, 173, 397], axis=1) % 2 == 0
    left, right = a & ~held, ~a & ~held
    if min(left.sum(), right.sum()) >= 3 and held.any():
        return sample[:, :3], (left, right, held)


def shape(shell, code):
    height, lean = PROFILES[code]
    p = shell[:, :3] + height*shell[:, 3:6]
    p[:, [0, 2]] += lean*shell[:, 6:]
    return p


def preserves_curb(shells, curb, code):
    nx, nz, gap = curb
    for shell in shells:
        p = shape(shell, code)
        before = shell[:, 0]*nx + shell[:, 2]*nz - gap
        after = p[:, 0]*nx + p[:, 2]*nz - gap
        for height, margin in [(2.291, 0), (4.198, 1.92)]:
            old = np.where(shell[:, 1] < height, before-margin, 0.)
            new = np.where(p[:, 1] < height, after-margin, 0.)
            if np.any(new > np.maximum(old, 0) + .00001):
                return False
    return True


def evaluate(q, points, parts):
    distance = cKDTree(q[q[:, 1] > .7]).query(points, distance_upper_bound=.73)[0]
    surface = np.array([np.minimum(.73, distance[use]).mean() for use in parts])
    # A fork with many low branches can match almost every point by
    # proximity alone. Also measure its radial spread in two height bands.
    radius = np.linalg.norm(q[:, [0, 2]], axis=1)
    measured = np.linalg.norm(points[:, [0, 2]], axis=1)
    spread = np.zeros(3)
    for lo, hi in [(2.025, 2.715), (2.715, 3.485)]:
        band = radius[(q[:, 1] >= lo) & (q[:, 1] < hi) & (radius < 2.166)]
        model = np.median(band) if len(band) else 2.166
        selected = (points[:, 1] >= lo) & (points[:, 1] < hi)
        for j, use in enumerate(parts):
            observed = measured[selected & use]
            if len(observed):
                spread[j] += .5*np.minimum(.741, abs(model-observed)).mean()
    return surface, spread


def choose(shells, curb, points, parts):
    scores = [evaluate(shape(shells[0], k), points, parts) for k in range(len(PROFILES))]
    surface, spread = np.array(scores).transpose(1, 0, 2)
    error = surface + .571*spread
    gain = error[0, :2] - error[:, :2]
    penalty = [.01*h + .009*abs(a) for h, a in PROFILES]
    saved = gain.mean(axis=1) - penalty
    for k in np.argsort(-saved):
        if saved[k] < .012 or min(gain[k]) <= .009:
            continue
        if surface[k, :2].mean() > surface[0, :2].mean() + .024:
            continue
        if preserves_curb(shells, curb, k):
            check = np.array([surface, spread, error])[:, [0, k], 2]
            return int(k), check


def write(frames, source, codes, dest):
    by_centre = {(round(frames[i]['x']*100), round(frames[i]['z']*100)): code
                 for i, code in codes.items()}
    output = ['// Fitted to LINZ Auckland LAZ. Rebuild with scripts/auckland/vegetation-stems.py',
              '// then vegetation-boughs.mjs and vegetation-boughs.py. Sheet cm, height and two',
              '// radii dm, inward yaw mrad, canopy offset cm, optional branch form and turn in degrees.',
              '// Optional final lower fork profile from vegetation-lower-forks.py.',
              'export const stemSurvey={']
    for key, records in sorted(source.items()):
        i, j = map(int, key.split('_'))
        output.append('  "'+key+'":[')
        for row in records:
            code = by_centre.pop((120000*i+row[0], 120000*j+row[1]), 0)
            record = row[:10] + ([code] if code else [])
            output.append('    '+json.dumps(record, separators=(',', ':'))+',')
        output.append('  ],')
    if by_centre:
        raise ValueError('Survey changed since export')
    dest.write_text('\n'.join(output+['}', '']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('dest', type=Path)
    parser.add_argument('laz', nargs='+', type=Path)
    args = parser.parse_args()
    frames = json.loads((args.work/'frames.json').read_text())
    source = json.loads((args.work/'stems.json').read_text())
    codes, checks = {}, []
    eligible = 0
    for i, sample in scans(args.laz, frames):
        data = groups(sample)
        if not data:
            continue
        eligible += 1
        shells = [np.fromfile(args.work/f'{i}-{level}.bin', '<f4').reshape(-1, 8)
                  for level in range(3)]
        fit = choose(shells, frames[i]['curb'], *data)
        if fit:
            codes[i] = fit[0]
            checks.append(fit[1])
    write(frames, source, codes, args.dest)
    print(len(codes), 'profiles from', eligible, 'eligible clouds')
    if checks:
        for label, results in zip(['surface', 'spread', 'combined'], np.array(checks).transpose(1,0,2)):
            print('Held-out', label, 'before and after', results.mean(axis=0),
                  'improved', int((results[:, 1] < results[:, 0]).sum()))


if __name__ == '__main__':
    main()
