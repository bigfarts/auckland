"""Fit existing roller doors to the blind ends of mapped OSM vehicle drives.

Run from the application root after regenerating the streets and buildings:
    python scripts/auckland/driveway_survey.py CITY_CACHE [--check]

The end of a driveway is not a surveyed opening. Require agreement between
the OSM approach, the building outline, the 2024 LINZ normalized surface
(1 m), and Auckland's 2024–25 urban aerial colour (60 cm here). Independently
check the proposed shutter, front door and walk with the actual worker.
"""

from argparse import ArgumentParser
from collections import defaultdict
from pathlib import Path
import json
import subprocess
import tempfile

import cv2
import numpy as np

from common import SPAN
from driveway_tips import terminals
from frontage_profiles import sample

TARGET = Path("src/auckland/architecture-driveway-data.js")
MATCH = Path("scripts/auckland/driveway-bays.mjs")


def grid(origin, normal, depth, offset):
    # Camera looks back from the drive. Positive lateral is wall-right.
    n = np.asarray(normal)[:, None, None, :]
    across = n[..., ::-1] * [1, -1]
    return (np.asarray(origin)[:, None, None, :] + n * np.asarray(depth)[None, :, None, None]
            + across * np.asarray(offset)[None, None, :, None])


def surfaces(cache, key, points):
    """Reject foliage, deep shadow, white roofs, missing tiles and tall returns."""
    bgr = sample(cache, key, points, True)
    b, g, r = np.moveaxis(bgr.astype('i2'), -1, 0)
    y = .2*r + .68*g + .12*b
    garden = ((g-r > 3) & (g-b > 6)) | ((g-b > 15) & (g-r > -4)) | ((g-b > 25) & (g-r > -9))
    mineral = (np.ptp(bgr, axis=-1) < 23) & (y > 47) & (y < 229) & ~garden
    return sample(cache, key, points), mineral, garden


def apron(cache, key, origin, direction):
    # Keep the first 1.4 m for the low eave, its shadow and registration
    # tolerance. The lane must support a car, not only a single file path.
    depths = [1.42, 2.02, 2.62, 3.22, 3.82, 4.42, 5.02]
    offsets = [-2, -1.52, -1.04, -.52, 0, .52, 1.04, 1.52, 2]
    height, stone, green = surfaces(cache, key, grid(origin, direction, depths, offsets))
    low = height < .36
    paved = low & stone
    core = np.s_[:, :, 2:7]
    support = paved[core].mean((1, 2))
    clear = ((support >= .68) & (low[core].mean((1, 2)) >= .76)
             & (stone[core].mean((1, 2)) >= .74) & (green[core].mean((1, 2)) <= .12)
             & (paved[:, :4, 2:7].mean((1, 2)) >= .6)
             & ((height[core] > 1.92).sum((1, 2)) <= 2)
             & (paved[core].mean(1).min(1) >= .43))
    # Only retain a double opening when a broad hardstand reaches the
    # face. A single car-width centreline does not by itself imply two bays.
    wide = (paved[:, :5].mean(1).min(1) >= .6) & (paved[:, :5].mean((1, 2)) >= .8)
    return support, clear, wide


def walks(cache, key, rows):
    # A relocated shutter may cover the inferred pedestrian opening.
    # Try the nearest viable strip along this same wall, without crossing
    # the bay or competing for its approach. Preserve the existing door if
    # the shutter does not conflict.
    candidates = []
    for q in rows:
        if (q['kind'] == 9 or q['index'] != q['front']
                or abs(q['door'][2] - q['t']) >= q['width']*.5 + .99):
            continue
        q['walk'] = None
        t = q['t']
        for side in (-1, 1):
            for gap in (1.03, 1.31, 1.59, 1.87, 2.15):
                u = round(t + side*(q['width']*.5 + gap), 2)
                if abs(u) + .91 > q['w']*.5 or abs(u - q['door'][2]) > 3.32:
                    continue
                x = q['gx'] + (u - t)*q['nz']
                z = q['gz'] - (u - t)*q['nx']
                candidates.append((q, u, [x, z], [q['nx'], q['nz']]))
    if not candidates:
        return
    _, _, origins, normals = zip(*candidates)
    start = np.asarray(origins) - np.asarray(key)*SPAN
    points = grid(start, normals, [1.27, 1.83, 2.39, 2.95], [-.36, 0, .36])
    h, stone, green = surfaces(cache, key, points)
    contact = ((h < .39) & stone).mean((1, 2))
    weights = {}
    for i, (q, u, _, _) in enumerate(candidates):
        if contact[i] < .65 or green[i].sum() > 1 or (h[i] > 1.22).sum() > 1:
            continue
        score = contact[i] - .14*abs(u - q['door'][2])
        if score > weights.get(q['id'], -1):
            weights[q['id']] = score
            q['walk'] = u


def align(cache, key, rows):
    local = np.asarray(key)*SPAN
    start = np.array([[q['gx'], q['gz']] for q in rows]) - local
    normals = [[q['nx'], q['nz']] for q in rows]
    axes = [[q['dx'], q['dz']] for q in rows]
    roof = grid(start, normals, [-4.57, -3.25, -2.1, -1.1], [-1.04, -.52, 0, .52, 1.04])
    tall = sample(cache, key, roof) >= 1.93
    behind = (tall.mean((1, 2)) >= .9) & (tall.mean(2).min(1) >= .6)
    support, clear, wide = apron(cache, key, start, axes)
    old = np.array([q['prior'] or [q['gx'], q['gz'], 0, q['nx'], q['nz']] for q in rows])
    prior, competing, _ = apron(cache, key, old[:, :2] - local, old[:, 3:])
    selected = []
    for i, q in enumerate(rows):
        if not behind[i] or not clear[i]:
            continue
        # Ambiguous pairs of existing hardstands are not evidence to
        # abandon either approach. Retain the original entrance.
        if q['prior'] and (competing[i] or support[i] - prior[i] < .23):
            continue
        width = 2.65
        room = q['w'] - 2*abs(q['t']) - .47
        if wide[i] and old[i, 2] > 3.55 and room > 3.55:
            width = round(min(room, old[i, 2]), 2)
        selected.append(dict(q, width=width, before=round(float(prior[i]), 3),
                             after=round(float(support[i]), 3)))
    walks(cache, key, selected)
    for q in selected:
        if q.get('walk', True) is not None:
            yield q


def proposals(cache, data):
    by_sheet = defaultdict(list)
    for q in data:
        key = int(q['gx']//SPAN), int(q['gz']//SPAN)
        by_sheet[key].append(q)
    # Visit neighboring 1.2 km pages together to reuse the small tile cache.
    for key in sorted(by_sheet, key=lambda p: (p[0]//4, (p[1]+22)//6, *p)):
        yield from align(cache, key, by_sheet[key])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--check', action='store_true')
    opts = parser.parse_args()
    cv2.setNumThreads(1)
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        raw, walls, fits = (directory / (name + '.json') for name in ('tips', 'walls', 'fits'))
        raw.write_text(json.dumps(list(terminals(opts.cache))))
        node = ['node', '--single-threaded', str(MATCH)]
        subprocess.run([*node, 'match', raw, walls], check=True)
        rows = [q for q in json.loads(walls.read_text()) if q['prior']]
        fits.write_text(json.dumps(list(proposals(opts.cache, rows))))
        result = directory / TARGET.name
        subprocess.run([*node, 'verify', fits, result], check=True)
        if opts.check:
            if result.read_bytes() != TARGET.read_bytes():
                raise SystemExit(f'{TARGET} is out of date')
        else:
            TARGET.write_bytes(result.read_bytes())


if __name__ == '__main__':
    main()
