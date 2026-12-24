"""Replay visually reviewed street sites. See street-replacements.md for source inputs."""
from argparse import ArgumentParser
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import gzip
import io
import json
import math

import cv2
import numpy as np
import rasterio as rio
import shapely as sh
import tifffile

from estate_grounds import alignment, check_history
from open_ground import signature
from open_paving import outlines, sheet
from replacement_sites import TYPES, envelope, ridge


class Aerial(alignment.api.Native):
    # First overview of the 7.5 cm 2024-25 Auckland urban imagery (LINZ 121752).
    @lru_cache(8)
    def layout(self, name):
        with tifffile.TiffFile(io.BytesIO(self.read(name, 0, 16384))) as t:
            page = t.pages[1]
            assert page.shape[:2] == (4800, 3200) and page.tilewidth == page.tilelength == 512
            return list(zip(page.dataoffsets, page.databytecounts))

    def window(self, extent, digest):
        left, top, right, bottom = extent.buffer(3).bounds
        x0, z0 = math.floor(left / .15), math.floor(top / .15)
        w, h = math.ceil(right / .15) - x0, math.ceil(bottom / .15) - z0
        image = np.zeros((h, w, 3), 'u1')
        checksum = sha256()
        tile = alignment.api.tile
        for key, x, z in sorted({tile(i, j) for i in (left, right) for j in (top, bottom)}):
            for j in range(max(0, math.floor((top-z)/76.8)), min(10, math.ceil((bottom-z)/76.8))):
                for i in range(max(0, math.floor((left-x)/76.8)), min(7, math.ceil((right-x)/76.8))):
                    offset, count = self.layout(key)[j*7+i]
                    raw = self.read(key, offset, count)
                    checksum.update(raw)
                    rgb = cv2.imdecode(np.frombuffer(raw, np.uint8), 1)[:, :, ::-1]
                    assert rgb.shape == (512, 512, 3)
                    u, v = round(x/.15) - x0 + i*512, round(z/.15) - z0 + j*512
                    a, b = max(0, -u), max(0, -v)
                    c, d = min(512, 3200-i*512, w-u), min(512, 4800-j*512, h-v)
                    image[v+b:v+d, u+a:u+c] = rgb[b:d, a:c]
        assert checksum.hexdigest() == digest and image.max(axis=2).min() > 0
        j, i = np.indices(image.shape[:2])
        return image, (x0 + .5 + i) * .15, (z0 + .5 + j) * .15


def elevations(folder, key, extent):
    left, top, right, bottom = extent.bounds
    x, z = math.floor(left)-6, math.floor(top)-6
    w, h = math.ceil(right)-x+7, math.ceil(bottom)-z+7
    surfaces = []
    for layer in ('dem', 'dsm'):
        with rio.open(folder / layer / key) as f:
            assert f.res == (1, 1) and f.crs.to_epsg() == 2193
            j, i = f.index(1756000 + x + .5, 5919600 - z - .5)
            a = f.read(1, window=rio.windows.Window(i, j, w, h), masked=True)
            assert a.shape == (h, w) and not np.any(a.mask) and a.min() > -30 and np.isfinite(a).all()
            surfaces.append(a.data)
    j, i = np.indices((h, w))
    return x + i + .5, z + j + .5, *surfaces


def buildings(filename, wanted, cleared):
    # Require an independent closed way for each replacement. A newer
    # occupied site precludes an open-ground disposition.
    active = {}
    tree = sh.STRtree(cleared)
    for row in gzip.open(filename):
        fid, ring, tags = json.loads(row)
        if tags.get('building') == 'no':
            continue
        x, y = zip(*ring)
        bounds = sh.box(min(x)-1756001, 5919599-max(y), max(x)-1755999, 5919601-min(y))
        indices = tree.query(bounds)
        if len(indices):
            p = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
            assert all(p.distance(cleared[i]) > .8 for i in indices), fid
        if fid not in wanted:
            continue
        assert fid not in active and tags['building'] in TYPES
        assert not any(t in tags for t in ('amenity', 'name', 'shop', 'construction', 'building:part'))
        assert ring[-1] == ring[0] and 5 <= len(ring) <= 50
        xy = (np.asarray(ring[:-1]) - [1756000, 5919600]) * [1, -1]
        active[fid] = xy, tags['building']
    assert set(active) == wanted
    return active


def prior(key, ids):
    origin = np.asarray(key.split('_'), int) * 1200
    rows = {r[0]: r for r in sheet(key)['b']}
    result = []
    for fid in ids:
        r = rows[fid]
        assert len(r) == 9
        p = sh.Polygon(np.reshape(r[1], (-1, 2)) * .1 + origin)
        assert p.is_valid
        result.append((p, r + [signature([r[2], len(r[1]), *r[1]])]))
    return result


def check_routes(page, guard, old, new, origin):
    target = None
    for road in page['r']:
        way, kind, width, _, flags, _, name, path = road[:8]
        if flags & 14 or len(path) < 4:
            continue
        line = sh.LineString(np.reshape(path, (-1, 2)) * .05 + origin)
        if way == guard[0] and signature([kind, width, flags, len(path), *path]) == guard[1]:
            assert name and target is None and old.distance(line) < .22
            target = line
        if new.is_empty:
            continue
        if kind <= 8:
            assert line.distance(new) >= width * .005 - .14
        if kind in (9, 21):
            assert line.distance(new) >= .26
        if kind in (10, 11, 12, 13, 14, 17):
            assert new.buffer(-.23).intersection(line).length <= 1.1
    assert target is not None
    return target


def fit_site(item, survey, imagery, features, ways):
    key, ids, mapped, shift, guard, tile, digest, photo, scores, route, checks, probes, dates, _ = item
    origin = np.asarray(key.split('_'), int) * 1200
    old_rows = prior(key, ids)
    assert [list(check_history(r[0], features[r[0]], p)) for p, r in old_rows if r[0] > 0] == dates
    old = sh.union_all([p for p, _ in old_rows])
    assert math.hypot(*shift) <= 24 and photo
    paths, plans = [], []
    for fid in mapped:
        path = np.rint((ways[fid][0] - origin) * 10).astype('i4') + shift
        assert path.min() > 60 and path.max() < 11940
        p = sh.Polygon(path * .1 + origin)
        assert p.is_valid and p.area > 33
        plans.append(p)
    # Independent decimetre rounding of a party-wall return can leave a
    # sliver. Insert the same existing corner on the adjacent edge within
    # half a grid diagonal, then require zero area shared by any two plans.
    for j, p in enumerate(plans):
        for i, other in enumerate(plans):
            if i != j and p.intersection(other).area > .0001:
                assert p.intersection(other).area <= .08
                p = sh.snap(p, other, .071)
        assert p.is_valid
        plans[j] = p
        pts = np.rint((np.asarray(p.exterior.coords[:-1]) - origin) * 10).astype('i4')
        paths.append(pts.ravel().tolist())
    new = sh.union_all(plans)
    assert abs(new.area - sum(p.area for p in plans)) < .0001
    extent = old.union(new)
    page = sheet(key)
    line = check_routes(page, guard, old, new, origin)
    addresses = [sh.Point(origin + a[:2]) for a in page.get('d', [])]
    for point in addresses:
        if point.distance(old) <= .8:
            assert not new.is_empty and point.distance(new) <= .79
    rgb, u, v = imagery.window(extent, digest)
    x, z, ground, top = elevations(survey, tile, extent)
    depth = top - ground
    high, low = depth > 2.15, abs(depth) <= .35
    # One fifth of cells are excluded from translation and height fitting.
    # These control cells are used during screening, not blind tests.
    control = (x.astype(int) + 3 * z.astype(int)) % 5 == 0

    def mask(poly):
        return sh.contains_xy(poly, x, z)

    start, inside = mask(old), mask(new)
    corridor = mask(line.buffer(1)) & start
    assert corridor.sum() >= 6 and low[corridor].mean() >= .8
    gap = 0 if new.is_empty else round(new.distance(line), 2)
    assert [gap, round(float(low[corridor].mean()), 3), int(corridor.sum())] == route
    if new.is_empty:
        assert old.buffer(-.45).intersection(line).length > 4
        assert low[start].mean() > .75 and high[start].mean() < .01 and low[corridor].mean() > .9
    else:
        changed = inside ^ start
        assert scores == [int(np.count_nonzero(sample & changed & (high != pred)))
                          for sample in (~control, control) for pred in (start, inside)]
        a, b, c, d = scores
        assert a >= max(10, b*1.8) and c >= max(3, d*1.38) and a+c > max(16, (b+d)*2.1)
        assert high[inside].mean() > .795 and high[mask(new.buffer(-.65))].mean() > .925
        collar = mask(new.buffer(1.9)) & ~mask(new.buffer(.7))
        assert (~high[collar]).mean() > .24

    rows = []
    assert len(plans) == len(checks) == len(probes)
    for j, (fid, p, path) in enumerate(zip(mapped, plans, paths)):
        core = mask(p.buffer(-.84)) & high
        train = ~control[core]
        assert train.sum() >= 18 and (~train).sum() >= 4
        X, Z = x[core]-origin[0], z[core]-origin[1]
        basis = ridge(path, X, Z)
        loss, base, wall, peak, style, err = envelope(basis, top[core], train, ground[core])
        assert loss < .45 and err[~train].mean() < .54 and np.quantile(err, .88) < 1
        samples = rgb[sh.contains_xy(p.buffer(-.91), u, v)].astype(float)
        green = (samples[:, 1] > samples[:, 0]*1.08) & (samples[:, 1] > samples[:, 2]*1.12)
        value = np.median(samples, axis=0).astype(int)
        tone = (np.mean(abs(samples-value), axis=1) < 37).mean()
        assert green.mean() < .055 and tone > .5 and 39 <= value.mean() <= 247
        colour = int(value @ [65536, 256, 1])
        units = sum(p.contains(point) for point in addresses)
        levels = max(1, round(wall / 30.4))
        tag = ways[fid][1]
        party = any(i != j and p.distance(other) < .2 for i, other in enumerate(plans))
        kind = 2 if party or units > 1 or tag in ('terrace', 'houses', 'semidetached_house') else 1
        if tag in ('flats', 'apartments') or levels == 3 and units >= 3:
            kind = 3
        if old_rows[0][1][6] == 6:
            # A trimmed industrial hall still occupies its original site.
            assert not units and p.intersection(old).area > p.area*.95
            kind, levels = 6, 1
        else:
            assert np.ptp(ground[core]) < 2
        assert np.quantile(ground[core], .95) < (base+wall-17)*.1
        support = high[mask(p.buffer(-.56))].mean()
        held = np.where(~train)[0]
        assert checks[j] == [int(core.sum()), round(float(support)*1000), round(float(tone)*1000),
                             len(held), round(float(err[~train].sum())*1000), units]
        idx = held[np.linspace(0, len(held)-1, min(5, len(held)), dtype=int)]
        assert probes[j] == [[int(X[i]), int(Z[i]), round(float(top[core][i])*1000)] for i in idx]
        rows.append([-fid, path, int(base), int(wall), int(peak), colour, kind, levels, style])
    areas = [round(old.intersection(new).area), round(new.difference(old).area), round(old.difference(new).area)]
    return dict(key=key, old=[r for _, r in old_rows], rows=rows, delta=areas, guard=guard)


def main():
    cli = ArgumentParser()
    cli.add_argument('work', type=Path)
    cli.add_argument('survey', type=Path)
    cli.add_argument('ways', type=Path)
    cli.add_argument('--download-bytes', type=int, default=0)
    args = cli.parse_args()
    records = json.loads(Path(__file__).with_name('street-replacements.json').read_text())
    imagery = Aerial(args.work / 'native', args.download_bytes)
    if not args.download_bytes and not (args.work / 'outlines.json').exists():
        raise FileNotFoundError('Missing LINZ source cache')
    features = outlines(args.work, [('', fid) for q in records for fid in q[1] if fid > 0])
    vacant = [prior(key, ids)[0][0] for key, ids, ways, *_ in records if not ways]
    ways = buildings(args.ways, {fid for q in records for fid in q[2]}, vacant)
    with rio.Env(GDAL_CACHEMAX=24000000):
        result = [fit_site(row, args.survey, imagery, features, ways) for row in records]
    (args.work / 'proposals.json').write_text(json.dumps(result))
    print(len(result), 'sites verified,', imagery.used, 'aerial bytes downloaded')


if __name__ == '__main__':
    main()
