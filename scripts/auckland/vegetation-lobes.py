"""Fit upper crown lobes to a measured avenue. See vegetation-lower-forks.md."""
import argparse
import json
from pathlib import Path
import runpy
import subprocess

import numpy as np
from scipy.spatial import cKDTree

FORK = runpy.run_path(Path(__file__).with_name('vegetation-lower-forks.py'))
BEARINGS = [0, 2, 4, 6, 1, 3, 7, 5]  # E S W N SE SW NE NW
REACH = np.array([0, .144, -.234, -.535])
LIFT = np.array([0, .864, 1.728, 2.592])
TOP = np.array([0, .66, 1.32, -.66])


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def fields(points):
    x, y, z = points.T
    sectors = np.rint(np.arctan2(z, x)*4/np.pi).astype(int) % 8
    return y, np.hypot(x, z), sectors


def deform(probes, codes):
    # Match vegetation-pollard.wgsl.js. Height in metres above the root
    # and the original normalised branch level are distinct here.
    x, y, z, level = probes.T
    ax, az = np.abs(x), np.abs(z)
    fx, fz = (x < 0).astype(int), (z < 0).astype(int)
    side = np.where(ax > az, 2*fx, 1+2*fz)
    diagonal = 4+fx+2*fz
    radius = np.maximum(ax, az)
    t = np.minimum(ax, az)/np.maximum(.01, radius)
    rail = smooth(2.55, 4.15, level)
    lever = smooth(2.55, 4.15, np.maximum(level, .91*np.hypot(x, z)))
    reach, rise, top = REACH[codes & 3], LIFT[(codes >> 2) & 3], TOP[codes >> 4]

    def blend(table):
        return (1-t)*table[side]+t*table[diagonal]

    scale = 1+rail*blend(reach)
    high = blend(top)*(1-smooth(8.12, 10.31, level))
    lift = blend(rise)+(high-blend(rise))*smooth(4.9, 9.08, level)
    return np.column_stack([x*scale, y+lever*smooth(.46, 2.18, radius)*lift, z*scale])


def distance(model, cloud, tree=None):
    # A cap limits the influence of gardens and adjacent trees.
    if tree is None:
        tree = cKDTree(cloud)
    a = tree.query(model, distance_upper_bound=3)[0]
    b = cKDTree(model).query(cloud, distance_upper_bound=3)[0]
    return np.array([np.minimum(3, a).mean(), np.minimum(3, b).mean()])


def fit(probes, unit, groups):
    y, r, s = fields(probes[:, :3])
    widths = np.array([np.quantile(r[s == k], .967) for k in range(8)])
    codes = np.zeros(8, dtype=int)
    parts = [fields(cloud) for cloud in groups]
    good = []
    for i, k in enumerate(BEARINGS):
        # Reject broad discrepancies between flights (or spatial splits).
        # Ignore returns close to the stem or above the surveyed crown.
        w = s == k
        inner = .83*np.quantile(r[w], .22)
        outer = 1.295*np.quantile(r[w], .955)+.51
        ref = np.quantile(y[w & (r > inner)], [.04, .93])
        readings = []
        for height, radius, sector in parts:
            use = ((sector == k) & (height > max(3.16, unit*2.11)) &
                   (height < unit*10.55) & (radius > inner) & (radius < outer))
            if use.sum() >= 65:
                readings.append(np.quantile(height[use], [.04, .93])-ref)
        if len(readings) != 2:
            continue
        good.append(i)
        delta = np.mean(readings, axis=0)*[.84, .62]
        delta[np.abs(readings[0]-readings[1]) > [1.942, 1.331]] = 0
        codes[i] = np.argmin(abs(delta[0]-LIFT))*4+np.argmin(abs(delta[1]-TOP))*16
    # Retain only trees with useful independent coverage on most bearings.
    if len(good) < 5:
        return

    # The next tree can share the same crown boundary. Do not assume
    # it ends at a Voronoi boundary or expand into the neighbour simply
    # because the outermost laser return is far from this stem.
    raised = deform(probes, codes)
    for i in good:
        k = BEARINGS[i]
        model = raised[s == k]
        votes = []
        for cloud, (height, radius, sector) in zip(groups, parts):
            select = ((sector == k) & (height > max(unit*2.38, 3.33)) &
                      (height < unit*10.56) & (radius < widths[k]+.26))
            ref = cloud[select]
            if len(ref) < 85:
                break
            tree = cKDTree(ref)
            cost = [distance(model*[1+d, 1, 1+d], ref, tree) @ [.674, .326] for d in REACH[:3]]
            votes.append(np.asarray(cost)-cost[0])
        if len(votes) == 2:
            votes = np.array(votes)
            win = np.argmin(votes.mean(axis=0))
            if votes[:, win].max() < -.017 and votes[:, win].mean() < -.029:
                codes[i] += win
    return codes


def compare(probes, codes, unit, cloud):
    model = probes[:, :3]
    _, r, s = fields(model)
    widths = np.array([np.quantile(r[s == k], .972) for k in range(8)])
    height, radius, sector = fields(cloud)
    local = cloud[(radius < widths[sector]+.72) &
                  (height > max(unit*2.51, 3.33)) & (height < unit*10.6)]
    if len(local) < 100:
        return
    return np.stack([distance(p, local) for p in [model, deform(probes, codes)]])


def generate(work, dest, sources):
    frames = json.loads((work/'frames.json').read_text())
    stems = json.loads((work/'stems.json').read_text())
    target, audit = {}, {}
    for i, sample in sources:
        unit = frames[i]['m'][5]
        split = FORK['groups'](sample[sample[:, 1] < unit*11.17])
        if split is None:
            continue
        points, parts = split
        a, b, held = [points[use] for use in parts]
        probes = np.fromfile(work/f'{i}.bin', '<f4').reshape(-1, 4)
        # The existing lower profile can still be checked against the
        # walk even when the canopy lacks enough directional coverage.
        target[i] = [0]*8
        codes = fit(probes, unit, [a, b])
        if codes is None or not codes.any():
            continue
        target[i] = codes.tolist()
        audit[i] = (probes, unit, a, b, held)
    (work/'target.json').write_text(json.dumps(target))
    subprocess.run(['node', '--max-old-space-size=300', Path(__file__).with_suffix('.mjs'),
                    work, 'fit'], check=True)
    accepted = json.loads((work/'approved.json').read_text())
    forks = {i: row['profile'] for i, row in enumerate(frames) if row['profile']}
    records, errors = [], []
    for key, entry in accepted.items():
        i = int(key)
        codes = np.array(entry['codes'])
        if entry['profile']:
            forks[i] = entry['profile']
        if i not in audit:
            continue
        probes, unit, a, b, held = audit[i]
        train = [compare(probes, codes, unit, cloud) for cloud in (a, b)]
        if any(check is None for check in train):
            continue
        gain = np.array(train).mean(axis=2) @ [1, -1]
        # A mapped wall is a hard constraint. Otherwise require an
        # improvement on both halves before consulting reserved data.
        if min(gain) < .006 and not entry['wall']:
            continue
        error = compare(probes, codes, unit, held)
        if error is None:
            continue
        errors.append(error)
        x, z = [round(frames[i][axis]*100) for axis in ('x', 'z')]
        u, v = [int(chunk @ [1, 64, 4096, 262144]) for chunk in np.split(codes, 2)]
        records.append(f'  "{x},{z}":[{u},{v}],')
        print('fit', i, 'train', gain.round(3), 'reserved', error.mean(axis=1).round(3))

    dest.mkdir(exist_ok=True, parents=True)
    lines = ['// Classified 2024 LINZ avenue crowns. See scripts/auckland/vegetation-lower-forks.md.',
             '// Stem centre in regional cm, then cardinal and diagonal lobe words.',
             'export const measuredLobes={', *sorted(records), '}', '']
    (dest/'vegetation-lobe-survey.js').write_text('\n'.join(lines))
    FORK['write'](frames, stems, forks, dest/'vegetation-stem-survey.js')
    means = np.array(errors).mean(axis=2)
    print('Clouds, directional coverage, accepted, better on reserved cells',
          len(target), len(audit), len(errors),
          int((means[:, 1] < means[:, 0]).sum()))
    print('Mean two-way distance before and after (metres)', means.mean(axis=0))
    print('Mean directed distances before and after (metres)', np.mean(errors, axis=0))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('dest', type=Path)
    parser.add_argument('laz', type=Path, nargs='+')
    args = parser.parse_args()
    frames = json.loads((args.work/'frames.json').read_text())
    generate(args.work, args.dest, FORK['scans'](args.laz, frames, 14, 1, 80))
