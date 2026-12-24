"""Compare proposed shop covers to the Auckland 2024 bare earth and surface."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json
import math

import numpy as np
import rasterio as rio

from garage_chips import key_at


def cells(root, e):
    x, z, w, nx, nz = (e[k] for k in ('x', 'z', 'w', 'nx', 'nz'))
    radius = math.ceil(w * .5) + 8
    u, v = math.floor(x) - radius, math.floor(z) - radius
    size = radius * 2
    key = key_at(x, z)
    heights = []
    for layer in ['dem', 'dsm']:
        path = root / layer / (key + '.tiff')
        if not path.exists():
            return
        with rio.open(path) as src:
            assert src.res == (1, 1) and src.crs.to_epsg() == 2193
            j, k = src.index(u + 1756000.5, 5919600 - v - .5)
            box = rio.windows.Window(k, j, size, size)
            heights.append(src.read(1, window=box, masked=True).filled(np.nan))
    if any(data.shape != (size, size) for data in heights):
        return
    dz, dx = np.indices((size, size))
    dx, dz = dx + u + .5 - x, dz + v + .5 - z
    along = dx * nz - dz * nx
    out = dx * nx + dz * nz
    sel = (abs(along) < w * .5 - .43) & (out > -5.7) & (out < 5.35)
    ground, top = (data[sel] for data in heights)
    if np.all(np.isfinite(ground + top)):
        return along[sel], out[sel], ground, top


def measured(m, e, patch):
    if patch is None:
        return 'missing', None
    t, d, ground, top = patch
    h, y = top - ground, top - m['base']
    inside = (d < -.8) & (d > -3.1)
    if inside.sum() < 7 or (h[inside] > 2.6).mean() < .92:
        return 'weak roof', None
    roof = np.median(y[inside])
    if abs(roof - .5 * (m['wall'] + m['peak'])) > 2.6:
        return 'mismatched height', None
    # Cell centres sufficiently clear of the main roof, under the original
    # 2.3-2.6 m projection. Discard vegetation, outbuildings and partial runs.
    outside = (d > .78) & (d < 2.29)
    if outside.sum() < 6:
        return 'insufficient', None
    near = h[outside]
    beyond = (d > 1.37) & (d < 3.22)
    if ((near < 1.76).mean() >= .94 and near.max() < 2.21 and np.median(near) < .72
            and beyond.any() and np.quantile(h[beyond], .87) < 2.0):
        # A lower step *inside* the mapped outline can belong to a
        # recessed shop. Its wall and pavement require a separate fit.
        lip = (d < -.42) & (d > -1.74)
        inner = d < -3.93
        if min(lip.sum(), inner.sum()) < 4:
            return 'insufficient', None
        if np.median(h[lip]) < 4.78 and (e['primary'] or np.median(y[inner]) > np.median(y[lip]) + .82):
            return 'possible inset', None
        return 'open', (0, 0, int(near.size), 0)

    # Identify a continuous lower plane and the drop to pavement. Require
    # the upper wall behind every third of the run. A flat main roof
    # extending to its existing eave cannot qualify as a second canopy.
    deck = np.median(y[outside])
    if not (1.7 < roof - deck and 2.57 < deck - e['grade'] < 4.8):
        return 'indeterminate', None
    flat = (abs(y - deck) <= .5) & (h > 2.25) & (h < 5.18)
    if flat[outside].mean() < .8:
        return 'uneven', None
    sections = np.array_split(np.argsort(t), 3)
    for section in sections:
        at = section[inside[section]]
        if not len(at) or np.median(y[at]) < deck + 1.32:
            return 'uneven', None
    # Use each 1 m cell once. The precision of the fitted edge depends
    # on the wall angle. Store the midpoint of equally good cuts.
    test = (d > .78) & (d < 4.86)
    depth = d[test]
    floor = h[test] < 1.94
    choices = np.arange(16, 39)
    canopy = depth[:, None] < choices[None, :] * .1
    misses = np.where(canopy, ~flat[test, None], ~floor[:, None]).sum(axis=0)
    depth_dm = int(round(np.median(choices[misses == misses.min()])))
    if depth_dm in (16, 38) or depth_dm * .1 > e['clear']:
        return 'road', None
    proposed = depth < depth_dm * .1
    if proposed.sum() < 6 or (~proposed).sum() < 6:
        return 'insufficient', None
    if flat[test][proposed].mean() < .84 or floor[~proposed].mean() < .85:
        return 'interrupted', None
    for section in sections:
        p = section[test[section]]
        cover = p[d[p] < depth_dm * .1]
        bare = p[d[p] >= depth_dm * .1]
        if len(cover) < 2 or len(bare) < 2 or flat[cover].mean() < .7 or (h[bare] < 1.94).mean() < .7:
            return 'partial', None
    old = int(np.where(depth < e['initial'], ~flat[test], ~floor).sum())
    new = int(np.where(proposed, ~flat[test], ~floor).sum())
    if old - new < 3 or abs(depth_dm * .1 - e['initial']) < .35:
        return 'similar', None
    deck_dm = int(round(deck * 10))
    if not e['grade'] + 2.9 < deck_dm * .1 < e['cap'] + .05:
        deck_dm = 0
    return 'deck', (depth_dm, deck_dm, old, new)


def module(records):
    groups = {}
    for a in records:
        fields = groups.setdefault(a['id'], [a['stamp']])
        assert fields[0] == a['stamp']
        fields.extend([a['i'], round(a['x'] * 10), round(a['z'] * 10),
                       round(a['w'] * 10), *a['fit'][:2]])
    text = ['// Generated by scripts/auckland/shop-canopies.py.',
            '// Auckland 2024 terrain and surface © Regional Software Holdings Limited.',
            '// LINZ outlines and addresses (CC BY 4.0). © OpenStreetMap contributors, ODbL.',
            '// Plan and height signature, then wall index, midpoint X/Z, span, reach',
            '// and top in decimetres. Zero reach marks a clear strip of ground.',
            'export const shopCanopies=new Map([']
    for key in sorted(groups):
        text.append('  ' + json.dumps([key, groups[key]], separators=(',', ':')) + ',')
    return '\n'.join([*text, '])', ''])


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('rows', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('--review', type=Path)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    tally = Counter()
    accepted = []
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_CACHEMAX=24000000):
        for m in map(json.loads, args.rows.open()):
            for e in m.pop('candidates'):
                outcome, fit = measured(m, e, cells(args.survey, e))
                tally[outcome] += 1
                if fit:
                    accepted.append(dict(**m, **e, fit=fit))
    if args.review:
        args.review.write_text(json.dumps(accepted))
    if args.out:
        args.out.write_text(module(accepted))
    print(tally)
    print(len(set(a['id'] for a in accepted)), 'buildings,',
          len(set(q['suburb'] for a in accepted for q in a['fronts'] if q.get('suburb'))), 'known suburbs')
    for tag in ['open', 'deck']:
        for role in [True, False]:
            rows = [a for a in accepted if bool(a['fit'][0]) == (tag == 'deck') and a['primary'] == role]
            area = sum(a['w'] * a['initial'] for a in rows)
            target = sum(a['w'] * a['fit'][0] * .1 for a in rows)
            print(tag, 'street' if role else 'return', len(rows), 'walls,', sum(a['units'] for a in rows),
                  'bays. Approx. cover area', round(area), 'to', round(target), 'm². Cell disagreements',
                  sum(a['fit'][2] for a in rows), 'to', sum(a['fit'][3] for a in rows))


if __name__ == '__main__':
    main()
