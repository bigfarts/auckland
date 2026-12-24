"""Match anonymous street peaks with ALTO 6.5 and extract LINZ DSM windows.

See vegetation-spread.md for inputs, reproducibility and attribution.
The subsequent fit retains only widths or template choices. Trunk
estimates disambiguate matches and never move stems.
"""
import argparse
import csv
import gzip
import json
import math
from collections import defaultdict
from operator import itemgetter
from pathlib import Path
from tempfile import TemporaryFile

import numpy as np
import rasterio


def columns(path, names):
    with gzip.open(path, 'rt', encoding='utf8') as source:
        reader = csv.reader(source)
        header = next(reader)
        pick = itemgetter(*(header.index(name) for name in names.split()))
        for row in reader:
            yield pick(row)


def survey(directory, cache, habits):
    # ALTO, Better Places Lab, University of Auckland (CC BY 4.0).
    # Use the derived estimates only. No register or scan records.
    stems = {}
    for key, x, y, radius in columns(directory / 'akl_2026-11-06_estimates-v65.csv.gz',
                                     'seg_key trunk_x trunk_y trunk_r68_m'):
        if x != 'NA':
            stems[key] = (float(x)-1756000, 5919600-float(y), float(radius))
    fields = ('seg_key crown_status evidence_tier height_check x_2193 y_2193 height_max_m '
              'crown_diameter_m elongation gap_filled_fraction crown_form_display '
              'p_evergreen_broadleaf p_deciduous_broadleaf')
    broadleaf = {'evergreen_high', 'evergreen_medium', 'deciduous_likely', 'deciduous_high', 'broadleaf'}
    out = csv.writer(cache)
    for row in columns(directory / 'akl_2026-11-06_crowns.csv.gz', fields):
        key, state, tier, check, x, y, h, d, ratio, gaps, form, green, bare = row
        if state != 'active' or tier != 'very_likely' or check != 'NA' or not 3.5 <= float(h) <= 16:
            continue
        # Retain other neighbouring peaks for masking, even when the form is
        # uncertain or the crown too elongated to fit as a single tree.
        match = (form in broadleaf and float(green)+float(bare) >= .83 and float(d) >= 2.61
                 and float(ratio) <= 2 and float(gaps) <= .41)
        if match and habits:
            # Preserve all rival peaks for the pairing and exclusion tests.
            # The class is a model estimate. Do not infer a particular species.
            if form == 'evergreen_high' and float(green) >= .95:
                match = 1
            elif form.startswith('deciduous') and float(bare) >= .62 and float(gaps) > .13:
                match = 2
            else:
                match = 0
        out.writerow([float(x)-1756000, 5919600-float(y), h, d, int(match), *stems.get(key, ())])


def candidates(source):
    for line in source:
        _, trees = json.loads(line)
        for x, z, key, h, rx, rz, _ in trees:
            form = 'road-verge' if h < 7 else 'road-lime' if key % 2 else 'road-plane'
            yield x, z, key, h, rx, rz, form


def neighbours(x, z, step):
    a, b = int(x//step), int(z//step)
    for i in range(a-1, a+2):
        for j in range(b-1, b+2):
            yield i, j


def pairs(trees, cache, habits):
    # Require a clear nearest neighbour in both directions. Normalise by
    # height so the positional tolerance does not swamp small street trees.
    index, found = defaultdict(list), defaultdict(list)
    for i, (x, z, *_) in enumerate(trees):
        for cell in neighbours(x, z, 4):
            index[cell].append(i)
    cache.seek(0)
    for row in csv.reader(cache):
        u, v, height, diameter, eligible, *stem = map(float, row)
        options = []
        for i in index.get((u//4, v//4), ()):
            x, z, _, h, *_ = trees[i]
            distance = math.hypot(x-u, z-v)
            if distance > 4 or abs(h-height) > 1.6:
                continue
            offset = (distance / min(max(height*.137, .84), 1.81))**2
            if stem:
                a, b, radius = stem
                offset = .21*offset + (math.hypot(a-x, b-z) / max(radius, .71))**2
            loss = offset + ((h-height) / max(.445, height*.061))**2
            if loss <= 4.5:
                options.append((loss, i))
        options.sort()
        for loss, i in options:
            unique = len(options) == 1 or (loss == options[0][0] and options[1][0]-loss >= .57)
            found[i].append((loss, unique and eligible, u, v, diameter))
    # Equivalent diameter of each walking mesh projected onto 35 cm squares.
    # Repeat this test with the actual worker axes after clearance fitting.
    widths = {'road-plane': 8.06, 'road-lime': 7.44, 'road-verge': 7.46}
    for i, options in found.items():
        options.sort()
        loss, good, u, v, diameter = options[0]
        if not good or (len(options) > 1 and options[1][0]-loss < .57):
            continue
        x, z, key, h, rx, rz, form = trees[i]
        tree = dict(source=[x, z], k=key, h=h, form=form, peak=[u, v], diameter=diameter, peers=[])
        if habits:
            if h >= 7 and (good == 1 or h > 1.07*diameter):
                yield dict(tree, style='broad' if good == 1 else 'trailing')
        else:
            width = widths[form]*.259*math.sqrt(rx*rz)
            if .34 <= diameter/width <= .93:
                yield tree


def separate(rows, cache):
    # The 1 m canopy may have merged two garden trees across a driveway.
    # Identify competing peaks from the 0.5 m crown segmentation.
    index = defaultdict(list)
    for tree in rows:
        for cell in neighbours(*tree['source'], 16):
            index[cell].append(tree)
    cache.seek(0)
    for row in csv.reader(cache):
        x, z, h = map(float, row[:3])
        for t in index.get((x//16, z//16), ()):
            if h < .38*t['h'] or [x, z] == t['peak']:
                continue
            if math.dist(t['source'], (x, z)) < 16:
                t['peers'].append((x, z))


def windows(rows, directory):
    pages, seams = defaultdict(list), {}
    for t in rows:
        x, z = t['source']
        pages[int(x//1200), int(z//1200)].append(t)
    for path in sorted(directory.glob('*_10000_*.tiff')):
        with rasterio.open(path) as src:
            assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
            left, top = src.bounds.left-1756000, 5919600-src.bounds.top
            hits = []
            for i in range(int(left//1200)-1, int((left+src.width)//1200)+1):
                for j in range(int(top//1200)-1, int((top+src.height)//1200)+1):
                    hits.extend(pages.get((i, j), ()))
            for tree in hits:
                x, z = tree['source']
                a, b = math.floor(x-left)-16, math.floor(z-top)-16
                u, v = max(a, 0), max(b, 0)
                right, bottom = min(a+33, src.width), min(b+33, src.height)
                if u >= right or v >= bottom:
                    continue
                frame = rasterio.windows.Window(u, v, right-u, bottom-v)
                chip = src.read(1, out_dtype='f4', window=frame)
                if chip.shape != (33, 33):
                    whole = seams.setdefault((x, z), np.full((33, 33), -9999, dtype='<f4'))
                    whole[v-b:bottom-b, u-a:right-a] = chip
                    chip = whole
                if not np.any(chip == -9999):
                    yield tree, chip.astype('<f4', copy=False).tobytes()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['rows', 'dsm', 'alto', 'chips']:
        parser.add_argument(name, type=Path)
    parser.add_argument('--habits', action='store_true')
    args = parser.parse_args()
    with TemporaryFile(mode='w+t') as data, args.rows.open() as index:
        survey(args.alto, data, args.habits)
        batch = list(pairs(list(candidates(index)), data, args.habits))
        separate(batch, data)
    with args.chips.open('wb') as output:
        for row, chip in windows(batch, args.dsm):
            output.write(chip)
            print(json.dumps(row, separators=(',', ':')))
