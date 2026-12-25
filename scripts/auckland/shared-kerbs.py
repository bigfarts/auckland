"""Fit the two kerbs of a straight four-lane road alongside a shared path."""
import base64
import gzip
import json
import sys
from importlib import import_module
from pathlib import Path

import numpy as np
import shapely as sh
from scipy.ndimage import map_coordinates

from replacement_sites import tiles
from shoulder_kerbs import sealed, stamp, difference

aerial = import_module("architecture-courses")
raster = import_module("roof-party").raster

sheet = "6_8"
main = 617285217
arms = [617293022, 7977755, 8382963, 617285219]
paths = [1561486578, 1561486595]
origin = np.array([7200., 9600.])


def original():
    path = Path("Auckland-data/sheets") / f"{sheet}.js"
    data = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    return json.loads(data[-int.from_bytes(data[16:20], "little"):])


def frame(path, d, n):
    delta = np.diff(path, axis=0)
    span = np.linalg.norm(delta, axis=1)
    t = np.r_[0., span.cumsum()]
    step = np.clip(np.searchsorted(t, d) - 1, 0, len(span)-1)
    a = path[step]
    tx, tz = np.moveaxis((delta/span[:, None])[step], -1, 0)
    x = a[..., 0] + (d-t[step])*tx + n*tz
    z = a[..., 1] + (d-t[step])*tz - n*tx
    return x, z


def samples(root, source, path, t, offsets):
    x, z = frame(path+origin, t[:, None], offsets[None, :])
    key, left, top = aerial.survey.tile(x.min(), z.min())
    u = np.floor((x-left)/.075).astype(int)
    v = np.floor((z-top)/.075).astype(int)
    assert u.min() >= 0 and v.min() >= 0 and u.max() < 6400 and v.max() < 9600
    blocks = u//512 + 13*(v//512)
    rgb = np.empty(x.shape+(3,), float)
    for k in np.unique(blocks):
        q = blocks == k
        im = source.chip(key, int(k % 13), int(k // 13))
        rgb[q] = im[v[q] % 512, u[q] % 512]
    bounds = np.floor([x.min()-2, z.min()-2, x.max()+3, z.max()+3]).astype(int)
    dem = raster(root / "dem" / tiles(root)[sheet], bounds)
    assert dem.min() > 0
    ground = map_coordinates(dem, [z-bounds[1]-.5, x-bounds[0]-.5], order=1)
    return rgb, ground


def band(offsets, rgb, dem):
    r, g, b = np.moveaxis(np.median(rgb, axis=0), -1, 0)
    light = .24*r+.63*g+.13*b
    centres = np.flatnonzero(abs(offsets) < 1.18)
    i = centres[np.argmax(light[centres])]
    centre = offsets[i]
    if light[i] < 187 or light[i] - max(light[i-5], light[i+5]) < 39:
        return
    # A sustained step to pale concrete on the shared path side.
    # On the opposite side the vertical kerb casts a narrow shadow.
    result = [centre]
    for sign in (1, -1):
        delta = (offsets-centre)*sign
        k = np.flatnonzero((delta >= 5.46) & (delta < 6.71))
        a, mid, c = light[k-sign*5], light[k], light[k+sign*5]
        if sign == 1:
            strength = np.minimum(mid-a, c-a)
            valid = (mid > 139) & (a > 80) & (strength >= 15) & (r[k]-b[k] < 29)
        else:
            strength = np.minimum(a-mid, c-mid)
            valid = (mid < 119) & (a > 87) & (strength >= 8)
        if not np.any(valid):
            result.append(None)
            continue
        best = k[np.argmax(np.where(valid, strength, -1))]
        # The terrain model resolves the drainage channel less sharply.
        # Compare its local trough with the observed material boundary.
        flank = np.flatnonzero((delta > 4.65) & (delta < 7.2))
        dz = dem[:, flank] - dem[:, len(offsets)//2, None]
        foot = flank[np.argmin(np.median(dz, axis=0))]
        result.append(offsets[best] if abs(offsets[best]-offsets[foot]) < .96 else None)
    return result


def fit(root, source, path):
    length = sh.LineString(path).length
    t = np.arange(.05, length, .1)
    offsets = np.arange(-180, 181)*.05
    rgb, ground = samples(root, source, path, t, offsets)
    train, check = [], []
    # Leave intersections out and reserve every third 5 m band before
    # estimating the width. Check independently observed kerbs per side.
    for i in range(int(length/5)):
        if i < 2 or 24 <= i <= 28:
            continue
        use = (t >= i*5) & (t < (i+1)*5)
        obs = band(offsets, rgb[use], ground[use])
        if obs:
            (check if i % 3 == 2 else train).append(obs)
    train, check = np.array(train, float), np.array(check, float)
    fitted, held = np.isfinite(train).sum(axis=0), np.isfinite(check).sum(axis=0)
    assert np.all(fitted >= [14, 11, 8]) and np.all(held >= [7, 6, 4])
    centre, left, right = np.nanmedian(train, axis=0)
    error = np.nanmean(abs(check-[centre, left, right]), axis=0)
    assert np.all(error < [.10, .18, .18])
    assert abs((left+right)/2-centre) < .20 and 11.45 < left-right < 12.80
    print("fitted", fitted, "held", held, "mean absolute errors", error, file=sys.stderr)
    print("centre", centre, "kerbs", left, right, "width", left-right, file=sys.stderr)
    return np.round([centre, left, right], 2)


def cuts(path, edge, old, gap, run):
    """Transition from the old seal at each join, preserving side-road fillets."""
    sign = np.sign(edge)
    a, b = gap
    t = np.linspace(0, 1, 7)
    ease = t*t*(3.-2.*t)
    high = old+.045
    n = high + (abs(edge)-high)*ease
    start = np.c_[a+t*run, n]
    end = np.c_[b-t*run, n][::-1]
    contour = np.vstack([start, end, [b, high+.5], [a, high+.5]])
    x, z = frame(path, contour[:, 0], sign*contour[:, 1])
    return sh.Polygon(np.c_[x, z])


def axis(path, centre):
    points = []
    for a, b in zip(path, path[1:]):
        length = np.linalg.norm(b-a)
        assert length > 35.
        stations = np.array([0., 12., length-12.])
        x, z = frame(np.array([a, b]), stations, np.array([0., centre, centre]))
        points.extend(np.c_[x, z])
    points.append(path[-1])
    return np.rint(np.array(points)*20).astype(int).ravel().tolist()


def splice(page, path, left, right):
    length = sh.LineString(path).length
    fork = np.linalg.norm(path[1]-path[0])
    # Two approaches on the opposite side near the start and at the
    # middle vertex. Stay on the straight portions outside those mouths.
    cuts_left = cuts(path, left, 8.09, (.08, length-.08), 15.)
    cuts_first = cuts(path, right, 8.09, (7.24, fork-5.98), 6.)
    cuts_last = cuts(path, right, 8.09, (fork+6.84, length-.08), 6.)
    area = sh.union_all([cuts_left, cuts_first, cuts_last])
    assert area.is_valid and np.all(np.asarray(area.bounds)[:2] > 8) and max(area.bounds[2:]) < 1192
    affected = [i for i, poly in enumerate(page["c"]) if sealed(poly).intersects(area)]
    assert len(affected) == 1
    i, = affected
    rings = page["c"][i]
    source = sealed(rings)
    result = source.difference(area)
    assert result.geom_type == "Polygon" and result.is_valid and len(result.interiors) == len(source.interiors)
    revised = []
    edits = []
    for j, values in enumerate(rings):
        old = np.reshape(values, (-1, 2))
        if j == 0:
            found = result.exterior
        else:
            point = sh.Polygon(old*.02).representative_point()
            found, = [r for r in result.interiors if sh.Polygon(r).covers(point)]
        delta = difference(old, found)
        replay = list(values)
        for first, count, points in delta:
            replay[2*first:2*(first+count)] = points
        revised.append(replay)
        if delta:
            edits.append([i, j, len(values), stamp(values), delta])
    rebuilt = sealed(revised)
    assert rebuilt.is_valid and len(edits) == 3
    assert source.area-630 < rebuilt.area < source.area-480
    assert rebuilt.difference(source).area < 1.
    print("seal area change", round(rebuilt.area-source.area, 2), file=sys.stderr)
    return edits


def row_stamp(r):
    return stamp([r[1], r[2], r[4], len(r[7]), *r[7]], 2166136261)


def generate(root, source):
    page = original()
    rows = {r[0]: r for r in page["r"]}
    r = rows[main]
    assert r[1:6] == [4, 1618, 4, 384, 50]
    assert len(r[7]) == 6 and row_stamp(r) == 789352402
    path = np.asarray(r[7]).reshape(-1, 2)*.05
    centre, left, right = fit(root, source, path)
    width = int(round((left-right)*100))
    data = [main, row_stamp(r), width, axis(path, centre),
            [[way, row_stamp(rows[way])] for way in arms+paths],
            splice(page, path, left, right)]
    return ('// LINZ 2024 urban orthos, Auckland Council LiDAR and © OpenStreetMap contributors.\n'
            '// See scripts/auckland/shared-kerbs.md for checks and attribution.\n'
            'export default '+json.dumps({sheet: data}, separators=(",", ":"))+'\n')


if __name__ == "__main__":
    root, *folders = map(Path, sys.argv[1:])
    print(generate(root, aerial.Source(folders)), end="")
