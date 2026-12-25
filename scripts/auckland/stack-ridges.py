"""Check the survey's smaller domestic summit candidates for ordinary roof junctions."""

from argparse import ArgumentParser
from pathlib import Path
from collections import Counter
import json

import numpy as np
import rasterio as rio

from drive_sides import palette, tiles


# Preserve optical ambiguities. The fine photo review shows a small
# object, shadow or partial obstruction near the projected summit.
uncertain = {
    3684056, 3716174, 3718818, 3722570, 3739026, 3739294, 3764364, 3770899, 3795758,
    3796829, 3810398, 3844605, 3856045, 3861399, 3863993, 3873918, 3892799, 3895999,
    3898997, 3934722, 3938774, 3939519, 3949851, 3975562, 3989179, 3989941, 4002140,
    4010692, 4020997, 4045542, 4049647, 4080992, 4091593, 4100120, 4117726, 4121107,
    4132513, 4146353, 4154414, 4172172, 4183566, 4187793, 4196156, 4220115, 4220650,
    4223662, 4230793, 5359594,
}

# One tall off-grid return and two low-confidence fits to the crest
# on the classified 2024 laser check. Do not broaden to adjoining sites.
conflict = {4026715, 3979549, 3986529}


def compare(rows, surface):
    x, z, support = rows[:, [2, 3, 6]].T
    x, z = x.astype('i4'), z.astype('i4')
    offsets = np.arange(-1, 2)
    i, j = np.meshgrid(offsets, offsets)
    ix, iz = x[:, None] + i.ravel(), z[:, None] + j.ravel()
    a = surface[iz, ix]
    peak = np.argmax(a, axis=1)
    owner = np.arange(len(a))
    px, pz = ix[owner, peak], iz[owner, peak]
    y = a[owner, peak]
    inner = surface[pz[:, None] + j.ravel(), px[:, None] + i.ravel()]
    inner = np.delete(inner, 4, axis=1)
    offsets = np.arange(-2, 3)
    i, j = np.meshgrid(offsets, offsets)
    rim = (np.maximum(abs(i), abs(j)) == 2)
    outer = surface[pz[:, None] + j[rim], px[:, None] + i[rim]]
    return np.column_stack((
        y - support,
        y - inner.max(axis=1),
        y - np.median(inner, axis=1),
        y - outer.max(axis=1),
        y - inner.min(axis=1),
        y - outer.min(axis=1),
    ))


def contrast(rows, image):
    x, z, support, base, dx, dz, rise = rows[:, [2, 3, 6, 10, 11, 12, 1]].T
    height = support + rise * .1 - base
    u, v = (x + dx * height) / .6, (z + dz * height) / .6
    r = np.arange(-3, 4)
    i, j = np.meshgrid(r, r)
    ix = u.astype('i4')[:, None, None] + i
    iz = v.astype('i4')[:, None, None] + j
    delta = np.hypot(ix + .5 - u[:, None, None], iz + .5 - v[:, None, None]) * .6
    use = delta <= 1.62
    b, g, r = image[iz + 1, ix + 1].astype('f4').transpose(3, 0, 1, 2)
    light = .24 * r + .63 * g + .13 * b
    hi = np.max(np.where(use, light, -1.), axis=(1, 2))
    lo = np.min(np.where(use, light, 256.), axis=(1, 2))
    leaves = np.sum((g - r > 6) & (g - b > 15) & use, axis=(1, 2))
    # An isolated dark or bright pixel can be a cap or its shadow.
    a = np.lib.stride_tricks.sliding_window_view(light, (3, 3), axis=(1, 2))
    center = a[:, :, :, 1, 1]
    neighbour = np.delete(a.reshape(*a.shape[:3], 9), 4, axis=3)
    diff = np.maximum(center - neighbour.max(axis=-1), neighbour.min(axis=-1) - center)
    return np.column_stack((lo, hi, hi - lo, leaves, diff.max(axis=(1, 2))))


def usable(rows):
    # The proposed stack must be inside an ordinary roof. Medium to tall
    # responses and poorly supported projection offsets are left alone.
    return (rows[:, 7] >= 2.07) & (rows[:, 1] <= 13) & (rows[:, 13] >= .53)


def smooth(scores):
    base, top, near, rim, span, outer = scores.T
    return ((np.abs(base) < .45) & (top < .16) & (near < .46) &
            (rim < .58) & (span < .82) & (outer < 1.55))


def plain(scores):
    lo, hi, span, leaves, isolated = scores.T
    return (lo > 53) & (hi < 232) & (span < 40) & (leaves == 0) & (isolated < 9)


def score(source, survey):
    names = tiles(survey)
    for key, entries in map(json.loads, source.open()):
        if key not in names:
            continue
        rows = np.asarray(entries, dtype=float)
        origin = np.array(key.split('_'), int) * 1200
        with rio.open(survey / 'dsm' / names[key]) as ds:
            assert ds.crs.to_epsg() == 2193 and ds.res == (1, 1)
            surface = ds.read(1, window=rio.windows.Window(
                1756000 + origin[0] - ds.bounds.left,
                origin[1] + ds.bounds.top - 5919600, 1200, 1200))
        a = np.round(compare(rows, surface).astype(float), 3)
        b = np.zeros((len(rows), 5))
        keep = smooth(a) & usable(rows)
        if keep.any():
            photo = palette.read_page(key, 1)
            if photo.shape[:2] == (2002, 2002):
                b[keep] = np.round(contrast(rows[keep], photo).astype(float), 3)
        yield key, rows, a, b


def build(source, survey, output, report):
    counts = Counter()
    pages = {}
    for key, rows, a, b in score(source, survey):
        use = usable(rows)
        active = smooth(a)
        keep = use & active & plain(b)
        counts['matched'] += int(keep.sum())
        keep &= ~np.isin(rows[:, 0], list(uncertain | conflict))
        counts.update(plans=len(rows), usable=int(use.sum()), smooth=int((use & active).sum()),
                      retained=int(keep.sum()))
        if report:
            audit = np.column_stack((rows, a, b))
            print(json.dumps([key, np.round(audit, 4).tolist()]), file=report)
        if keep.any():
            pages[key] = sorted((int(row[0]), int(row[8])) for row in rows[keep])
    print(counts, len(pages))
    if output:
        with output.open("w") as f:
            print("// Auckland 2024 surface and urban photos via LINZ. See scripts/auckland/stack-ridges.md.", file=f)
            print("export const roofJunctions={", file=f)
            for key, page in pages.items():
                data = json.dumps(page, separators=(',', ':'))
                print(f"  {json.dumps(key)}:{data},", file=f)
            print("}", file=f)


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('plans', type=Path)
    p.add_argument('survey', type=Path)
    p.add_argument('--output', type=Path)
    p.add_argument('--report', type=Path)
    args = p.parse_args()
    build(args.plans, args.survey, args.output, args.report.open('w') if args.report else None)
