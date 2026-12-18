"""Read evidence of occupied surface spaces from the same LINZ colour and height surveys.

Run after parking-survey.py and the sheet build.
  python3 scripts/auckland/parking_evidence.py CITY /tmp/stall-evidence.json
  node scripts/auckland/parking_fit.mjs /tmp/stall-evidence.json /tmp/stall-fit.json
  node scripts/auckland/parking_occupancy.mjs /tmp/stall-fit.json src/auckland/parking-occupancy.js
No source pixels, point clouds or vehicle identities are saved. A return
is evidence for a parked vehicle, not a current count or a vehicle model.
"""
import argparse
from collections import Counter
from functools import lru_cache
import json
from pathlib import Path

import numpy as np

from forecourt_survey import project, tiles, objects, image, SPAN, catalog


def indices(runs):
    i = 0
    while i < len(runs):
        start = runs[i] - 1
        i += 1
        if i < len(runs) and runs[i] < 0:
            yield from range(start, -runs[i])
            i += 1
        else:
            yield start


@lru_cache(maxsize=2)
def heights(path):
    if path.is_file():
        with np.load(path) as data:
            return data['surface']


def sample(root, key, x, z):
    bgr = np.zeros((*x.shape, 3), np.uint8)
    surface = np.zeros(x.shape, np.uint8)
    for layer, name, left, top, w, h in catalog(root)[key]:
        use = (x >= left) & (z >= top) & (x < left + w) & (z < top + h)
        if not use.any():
            continue
        u = x[use] - left
        v = z[use] - top
        if layer.startswith('part'):
            pts = heights(root / 'heights' / (name + '-' + layer[-1] + '.npz'))
            if pts is not None:
                hit = pts[v.astype(np.int32), u.astype(np.int32)]
                surface[use] = np.maximum(surface[use], hit)
        elif layer in ('urban', 'rural'):
            tile = image(root / 'ortho60' / (name + '.webp'))
            if tile is not None:
                bgr[use] = tile[(v * (tile.shape[0] / h)).astype(np.int32),
                                (u * (tile.shape[1] / w)).astype(np.int32)]
    return bgr.astype(np.float32), surface.astype(np.float32)**2 / 128


def read_spaces(root, key, runs):
    areas = objects(tiles / (key + '.js'))['a']
    ids = np.array(list(indices(runs)))
    p = np.array([areas[i][2][:8] for i in ids]).reshape(-1, 4, 2)
    c = p.sum(axis=1)
    owner = np.all((c >= 0) & (c < SPAN * 40), axis=1)
    if not owner.any():
        return []
    ids, p, c = ids[owner], p[owner], c[owner]
    # Pair opposing edges, choosing the longer axis even on skewed quads.
    edges = np.roll(p, -1, axis=1) - p
    axes = edges[:, :2] - edges[:, 2:]
    norms = np.linalg.norm(axes, axis=2)
    direction = axes[np.arange(len(p)), np.argmax(norms, axis=1)]
    direction = direction / np.max(norms, axis=1)[:, None]
    t = (np.arange(-9, 10) * .41)[None, :, None]
    s = (np.arange(-3, 4) * .395)[None, None, :]
    key = tuple(map(int, key.split('_')))
    ox, oz = c.T / 40 + np.array(key)[:, None] * SPAN
    tx, tz = direction.T[:, :, None, None]
    bgr, dh = sample(root, key, ox[:, None, None] + tx * t - tz * s,
                     oz[:, None, None] + tz * t + tx * s)

    # A typical body fills the central 1.6 m band and falls away across
    # an end of the space. Reject tree crowns and roofs over the space.
    core = dh[:, 5:-5, 1:-1].reshape(len(ids), -1)
    sides = np.minimum(dh[:, :3, 1:-1].mean((1, 2)), dh[:, -3:, 1:-1].mean((1, 2)))
    extent = ((core >= .72) & (core <= 2.48)).mean(axis=1)
    top = np.quantile(core, .85, axis=1)
    supported = (extent >= .34) & (top >= 1.07) & (top <= 2.48) & (sides < .9)
    occupied = (extent >= .57) & supported
    shade = (core > 2.75).mean(axis=1) > .13

    # Dates of the two surveys can differ. Dark bodywork and cast shadows
    # are hard to distinguish by colour alone. Prefer strong height returns
    # for those spaces and allow unambiguous bright or colourful roofs.
    light = bgr @ np.array([.115, .588, .297], np.float32)
    centre = light[:, 7:-7, 1:-1]
    roof = np.median(centre, axis=(1, 2))
    body = light[:, 5:-5, 1:-1]
    near = np.quantile(body, .17, axis=(1, 2))
    far = np.quantile(body, .9, axis=(1, 2))
    edge = light[:, 6:-6, ::6].mean(axis=(1, 2))
    ends = np.median(light[:, [0, 1, 2, -3, -2, -1], 1:-1], axis=(1, 2))
    asphalt = np.clip(.53 * edge + .47 * ends, 58, 149)
    b, g, r = np.median(bgr[:, 7:-7, 1:-1], axis=(1, 2)).T
    red = (r > b + 34) & (r > g + 33)
    blue = (b > r + 28) & (b > g + 15)
    painted = (red | blue) & ((far - near) > 26)
    white = (roof > 171) & (roof > asphalt + 28)
    silver = (roof > 127) & (roof > asphalt + 23)
    dark = (roof < 80) & (roof < asphalt - 23)
    windscreen = (far - near > 51) & (far > asphalt + 25) & (near < asphalt - 7)
    shadow = (far - near > 35) & dark
    # A dark vehicle may have little internal contrast. Require a roof
    # darker than both the sides and the open end, away from tall cover.
    opaque = dark & (roof < edge - 20) & (roof < ends - 17) & (far - near > 17)
    visible = ((white | silver) & (far - near > 43)) | painted | windscreen | shadow | opaque
    # Canopy returns at one edge need not hide a bright roof. Physical
    # obstacles and tree wells are checked separately in parking_fit.
    shade &= ~((far > 195) & (roof > asphalt + 28) & (far - near > 78) & (top <= 2.65))
    white |= (far > 209) & (roof > 143) & (roof > asphalt + 21)
    foliage = (g > r + 11) & (g > b + 6)
    coat = np.select([red, blue, white, silver, dark], [5, 4, 1, 2, 3], default=0)
    score = np.select([shade | foliage, occupied & visible, occupied, supported & visible,
                       visible, supported], [0, 5, 4, 3, 2, 1], default=0)
    coat = np.where(visible, coat, 0)
    result = []
    for i, ident in enumerate(ids):
        if score[i]:
            result.append([int(ident), int(c[i, 0]), int(c[i, 1]), int(score[i]),
                           int(coat[i]), int(round(top[i] * 10)) if supported[i] else 0])
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('city', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    data = (project / 'src/auckland/parking-data.js').read_text().split('export default ', 1)[1]
    survey, _ = json.JSONDecoder().raw_decode(data)
    out = {}
    for key, (_, runs, _) in survey.items():
        if not runs:
            continue
        records = read_spaces(args.city, key, runs)
        if records:
            out[key] = records
    args.output.write_text(json.dumps(out, separators=(',', ':')))
    print(len(out), 'sheets', sum(map(len, out.values())), 'candidates')
    print('scores', Counter(a[3] for row in out.values() for a in row))
    print('colours', Counter(a[4] for row in out.values() for a in row))


if __name__ == '__main__':
    main()
