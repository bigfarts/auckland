"""Find private driveway ends in Auckland.
The public OSM way must not share a node with another highway at its tip.
Use a Geofabrik NZ .osm.pbf. Contains © OpenStreetMap contributors.
"""

from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json, math
import osmium
from pyproj import Transformer
from driveway_tips import driveway


def run(pbf, work):
    keys = {p.stem for p in Path('Auckland-data/sheets').glob('*.js')}
    proj = Transformer.from_crs(4326, 2193, always_xy=True)
    counts = Counter()
    rows = []
    processor = osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY)
    processor = processor.with_locations().with_filter(osmium.filter.KeyFilter('highway'))
    for way in processor:
        if not way.is_way() or len(way.nodes) < 2:
            continue
        point = way.nodes[0].location
        if not point.valid() or not (173.94 < point.lon < 175.95 and -37.62 < point.lat < -35.71):
            continue
        counts.update(n.ref for n in way.nodes)
        if way.is_closed():
            continue
        tags = dict(way.tags)
        if not driveway(tags):
            continue
        if len(way.nodes) > 72 or not all(n.location.valid() for n in way.nodes):
            continue
        points = [(n.ref, n.lon, n.lat) for n in way.nodes]
        x, y = proj.transform(*zip(*[(lon, lat) for _, lon, lat in points]))
        nodes = [(n[0], u - 1756000, 5919600 - v) for n, u, v in zip(points, x, y)]
        for end in [nodes, nodes[::-1]]:
            tip, x, z = end[0]
            key = f'{math.floor(x/1200)}_{math.floor(z/1200)}'
            if key not in keys:
                continue
            short = None
            for _, u, v in end[1:]:
                d = math.hypot(u - x, v - z)
                if d < 0.97:
                    continue
                axis = [(u - x) / d, (v - z) / d]
                short = short or axis
                if d >= 4.0:
                    break
            if short and d >= 3.16:
                out = [way.id, round(x, 3), round(z, 3), *[round(c, 6) for c in short + axis]]
                rows.append((key, tip, out))
    sheets = {}
    for key, tip, r in rows:
        if counts[tip] == 1:
            sheets.setdefault(key, []).append(r)
    print('pages', len(sheets), sum(map(len, sheets.values())))
    (work / 'tips.json').write_text(json.dumps(sheets, separators=(',', ':')))


if __name__ == '__main__':
    p = ArgumentParser()
    p.add_argument('pbf', type=Path)
    p.add_argument('work', type=Path)
    opt = p.parse_args()
    run(opt.pbf, opt.work)
