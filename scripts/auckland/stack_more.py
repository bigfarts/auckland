"""Look for continuous roofs at additional inferred masonry stacks.

The additional grid sites use the same score as stack_surface.py. Where
there are direct laser returns under the cap, test that sampling instead
of requiring a 1 m cell to have its centre under the proposed stack.
"""
from argparse import ArgumentParser
from base64 import b64decode
from collections import Counter
from pathlib import Path
from struct import iter_unpack
import json

import numpy as np

from stack_points import plans, windows
from stack_surface import classify, scan


def cap_window(row, points):
    """Inspect all non-ground, non-noise echoes around one proposed stack."""
    fid, x, z, c, s, h, fixture = row
    px, pz, y, codes, echo = points.T
    a, b = px - x, z - pz
    u, v = a * c + b * s, b * c - a * s
    d = np.hypot(a, b)
    cap = (abs(u) <= 0.48) & (abs(v) <= 0.375)
    ring = (d >= 1.06) & (codes == 6)
    if ring.sum() < 17 or cap.sum() < 3:
        return
    xyz = np.column_stack([np.ones(len(y)), a, b])
    coef = np.linalg.lstsq(xyz[ring], y[ring], rcond=None)[0]
    kept = ring & (abs(y - xyz @ coef) < 0.22)
    if kept.sum() < 12:
        return
    coef = np.linalg.lstsq(xyz[kept], y[kept], rcond=None)[0]
    delta = y - xyz @ coef
    # A low wall or ground return does not establish the roof surface.
    # Support needs first building returns on both sides of the centre.
    direct = cap & (codes == 6) & (echo == 1) & (abs(delta) < 0.16)
    core = direct & (abs(u) < 0.385) & (abs(v) < 0.29)
    across = (direct & (u < -0.08)).any() and (direct & (u > 0.08)).any()
    along = (direct & (v < -0.06)).any() and (direct & (v > 0.06)).any()
    return [int(cap.sum()), int(direct.sum()), int(core.sum()), bool(across and along),
            float(delta[cap].max()), float(delta[d < 0.84].max()),
            float(abs(coef[0] - h)), float(np.hypot(*coef[1:])),
            float(np.median(abs(delta[kept]))), int(kept.sum())]


def sampled(q):
    _, hits, core, spread, cap, near, gap, slope, median, _ = q
    return (hits >= 5 and core >= 2 and spread and cap < 0.23 and near < 0.30
            and gap < 0.35 and slope < 0.70 and median < 0.09)


def agrees(scores):
    (use, _, obs, bump, scatter, gap, slope, _, span, contrast,
     foliage, nlaser, laser, nrgb, aerial) = scores
    # The raw first returns provide the direct observation. Both grids can
    # veto it, including the pixels held outside the local plane fit.
    return bool(use and obs < 0.46 and bump < 0.19 and scatter < 0.27
                and gap < 0.35 and slope < 0.70 and span < 22 and contrast < 14
                and foliage == 0 and nlaser >= 1 and laser < 0.36 and nrgb >= 1 and aerial < 24)


def needed(row, clouds):
    # The rotated rectangle has a diagonal under 1 m. Only the nearest
    # centre can lie inside it. Skip reading a detailed page otherwise.
    if row[7] < 2.07:
        return False
    if row[0] in clouds:
        return True
    if row[0] >= 0:
        return False
    x, z, c, s = row[2:6]
    a, b = 0.5 - x % 1, 0.5 - z % 1
    return abs(a * c + b * s) < 0.385 and abs(b * c - a * s) < 0.29


def existing():
    path = Path('src/auckland/architecture-stack-data.js')
    data = json.loads(path.read_text().split('export const clearRoofs=', 1)[1])
    return {fid for page in data.values() for fid, _ in iter_unpack('<II', b64decode(page))}


def readings(spots, tiles):
    candidates = np.array(list(plans(spots)))
    for path in tiles:
        for row, points in windows(path, candidates):
            q = cap_window(row, points)
            yield int(row[0]), (path.stem, q)


def survey(spots, raster, clouds, laser_only=False):
    def select(row):
        return (not laser_only or row[0] in clouds) and needed(row, clouds)

    for key, rows, scores in scan(spots, raster, select):
        eligible, fit, passed = classify(rows, scores)
        for i, r in enumerate(rows):
            fid = int(r[0])
            tile, q = clouds.get(fid, (None, None))
            yield key, r.tolist(), scores[i].tolist(), tile, q, bool(eligible[i]), bool(fit[i]), bool(passed[i])


def accepted(fid, scores, tile, q, passed):
    # If the tile covers the site, require the denser check as well.
    # Missing, sparse and ambiguous point windows do not qualify.
    if tile:
        return 'laser' if q is not None and sampled(q) and agrees(scores) else None
    if fid < 0 and passed:
        return 'grid'


def pack(rows, output, audit=None, previous=None):
    prior = existing()
    used, counts, pages, additions = set(), Counter(), {}, []
    if previous:
        pages = json.loads(previous.read_text().split('export const extraRoofs=', 1)[1])
        for group in pages.values():
            for fid, stamp in group:
                if fid in prior or not fid or abs(fid) >= 2**53:
                    raise ValueError(f'Invalid prior site {fid}')
                prior.add(fid)
    for key, row, scores, tile, q, eligible, fit, passed in rows:
        fid, stamp = int(row[0]), int(row[8])
        control = bool(row[1])
        if fid < 0 and eligible:
            counts['mapped_fixtures' if control else 'mapped_sites'] += 1
        if q is not None:
            counts['laser_fixtures' if control else 'laser_sites'] += 1
        if previous and not tile:
            continue
        source = accepted(fid, scores, tile, q, passed)
        if not source:
            continue
        if control:
            raise ValueError(f'Existing fixture at {fid} passed. Recheck support and alignment.')
        if fid in prior:
            counts['prior'] += 1
            continue
        if fid in used or not fid or abs(fid) >= 2**53:
            raise ValueError(f'Invalid site {fid}')
        used.add(fid)
        counts[source] += 1
        counts['mapped'] += int(fid < 0)
        counts['aerials'] += int(row[9])
        pages.setdefault(key, []).append([fid, stamp])
        additions.append([key, row, tile, q, scores])
    pages = {key: sorted(group) for key, group in sorted(pages.items())}
    print(len(used), 'sites on', len(pages), 'sheets', dict(counts))
    if not used:
        raise ValueError('No supported exclusions')
    if audit:
        audit.write_text(json.dumps(additions, separators=(',', ':')) + '\n')
    data = ',\n'.join(f'  "{k}":' + json.dumps(v, separators=(',', ':')) for k, v in pages.items())
    output.write_text('// Generated by scripts/auckland/stack_more.py. See stack-survey.md.\n'
                      + 'export const extraRoofs={\n' + data + '\n}\n')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('spots', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('tiles', type=Path, nargs='+')
    parser.add_argument('--audit', type=Path)
    parser.add_argument('--previous', type=Path,
                        help='Retain the previous supplement and only add new laser observations')
    args = parser.parse_args()
    clouds = {}
    for fid, record in readings(args.spots, args.tiles):
        if fid in clouds:
            raise ValueError(f'Duplicate point-cloud coverage at {fid}')
        clouds[fid] = record
    pack(survey(args.spots, args.survey, clouds, bool(args.previous)), args.output, args.audit, args.previous)
