"""Audit tall industrial envelopes against OSM and the Auckland 2024 DSM."""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
import osmium as osm
from pyproj import Transformer
import rasterio
from rasterio.windows import Window
import shapely as sh


def uses(path):
    # Only closed polygons with an explicit activity. A nearby name or
    # an industrial zone is insufficient evidence for the wall volume.
    kinds = osm.filter.TagFilter(('man_made', 'works'), ('building', 'warehouse'))
    records = []
    for way in osm.FileProcessor(path, osm.osm.WAY).with_filter(kinds):
        tags = way.tags
        if not way.is_closed() or not tags.get('name'):
            continue
        if tags.get('building') not in (None, 'yes', 'warehouse', 'industrial'):
            continue
        if tags.get('building:levels', '1') not in ('1', '2'):
            continue
        records.append((way.id, tags.get('name'), [n.ref for n in way.nodes]))
    refs = sorted({k for _, _, loop in records for k in loop})
    nodes = {}
    projection = Transformer.from_crs(4326, 2193, always_xy=True)
    subset = osm.filter.IdFilter(refs)
    for node in osm.FileProcessor(path, osm.osm.NODE).with_filter(subset):
        p = node.location
        if 174 < p.lon < 176 and -37.7 < p.lat < -36:
            x, y = projection.transform(p.lon, p.lat)
            nodes[node.id] = (x-1756000, 5919600-y)
    for key, name, loop in records:
        if not all(k in nodes for k in loop):
            continue
        g = sh.Polygon([nodes[k] for k in loop])
        if g.is_valid and g.area > 1000:
            yield key, name, g


def surface(shape, sources):
    # EPSG:2193 in local metres. Read only the intersection of the
    # plate with each 4800 x 7200 metre sheet, including shared edges.
    left, top, right, bottom = shape.bounds
    xx = np.arange(np.floor(left), np.ceil(right)) + .5
    zz = np.arange(np.floor(top), np.ceil(bottom)) + .5
    x, z = np.meshgrid(xx, zz)
    y = np.full(x.shape, np.nan)
    for i in set((xx//4800).astype(int)):
        for j in set(((zz+26400)//7200).astype(int)):
            col, u = divmod(i, 5)
            row, v = divmod(j, 5)
            code = ('AY', 'AZ', 'BA', 'BB', 'BC')[row+2]
            tile = f'{code}{32+col}_10000_{v+1:02d}{u+1:02d}.tiff'
            mask = (x//4800 == i) & ((z+26400)//7200 == j)
            a = int(x[mask].min()-i*4800)
            b = int(z[mask].min()+26400-j*7200)
            n = np.unique(x[mask]).size
            m = np.unique(z[mask]).size
            for root in sources:
                file = root/tile
                if not file.exists():
                    continue
                with rasterio.open(file) as src:
                    assert src.crs.to_epsg() == 2193 and src.res == (1., 1.)
                    assert src.bounds.left == 1756000+i*4800
                    assert src.bounds.top == 5946000-j*7200
                    raw = src.read(1, window=Window(a, b, n, m), masked=True).filled(np.nan)
                    y[mask] = np.where(np.isfinite(y[mask]), y[mask], raw.ravel())
    return x, z, y


def tint(rgb):
    # Compress and temper the existing roof swatch for an estimated
    # wall finish. No colour measurement of a vertical facade is implied.
    c = np.array([rgb >> 16, (rgb >> 8) & 255, rgb & 255])
    neutral = np.floor(c.mean()*.74+38)
    tone = np.floor(.68*neutral+.32*c+.5).astype(int)
    return int(tone @ [65536, 256, 1])


def inspect(entry, zones, roots):
    r, i, j = entry['r'], entry['i'], entry['j']
    if len(r) < 11 or not r[10] or r[6:9] != [6, 1, 0] or max(h for h, _ in r[10]) < 180:
        return

    def ring(path):
        pt = np.asarray(path).reshape(-1, 2)*.1 + [1200*i, 1200*j]
        return sh.make_valid(sh.Polygon(pt))

    ground = ring(r[1])
    if ground.area < 1500:
        return
    matches = [(g.intersection(ground).area/ground.area, k, name) for k, name, g in zones
               if g.intersects(ground)]
    if not matches:
        return
    overlap, key, name = max(matches)
    if overlap < .9 or entry['stamp'] != entry['sky']:
        return
    plate = sh.union_all([ring(path) for h, path in r[10]])
    if plate.area < 300:
        return
    x, z, y = surface(ground, roots)
    inside = sh.contains_xy(ground.intersection(plate).buffer(-1.35), x, z)
    raised = y[inside] - r[2]*.1
    filled = np.count_nonzero(raised >= (r[3]*.1+1.4))
    if filled < 270 or filled < .94*len(raised):
        return
    return [r[0], entry['stamp'], r[9], f'{tint(r[5]):06x}', key, name,
            round(overlap, 5), filled, len(raised)]


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('pbf', type=Path)
    parser.add_argument('dsm', nargs='+', type=Path)
    args = parser.parse_args()
    sources = list(uses(str(args.pbf)))
    proved = []
    for item in json.loads(args.plans.read_text()):
        result = inspect(item, sources, args.dsm)
        if result:
            print(*result)
            proved.append(result)
    print('Plans, elevated cells, total interior cells', len(proved),
          sum(r[-2] for r in proved), sum(r[-1] for r in proved))
