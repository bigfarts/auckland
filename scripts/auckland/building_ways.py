"""Extract closed Auckland building ways in the viewer's NZTM grid.
Use a Geofabrik New Zealand .osm.pbf ordered by node ID followed by way ID.
© OpenStreetMap contributors, ODbL 1.0. See public/credits.txt.
"""

from pathlib import Path
import gzip
import json
import sys

import numpy as np
import osmium
from pyproj import Transformer


def extract(source, out):
    keys = {tuple(map(int, p.stem.split('_'))) for p in Path('Auckland-data/sheets').glob('*.js')}
    transform = Transformer.from_crs(4326, 2193, always_xy=True)
    processor = osmium.FileProcessor(source, osmium.osm.NODE | osmium.osm.WAY)
    processor = processor.with_locations().with_filter(osmium.filter.KeyFilter('building', 'building:part'))
    count = 0
    with gzip.open(out, 'wt', compresslevel=3) as f:
        for way in processor:
            if not way.is_way() or not way.is_closed() or len(way.nodes) < 4:
                continue
            first = way.nodes[0].location
            if not first.valid():
                continue
            if not (173.9 < first.lon < 175.9 and -37.59 < first.lat < -35.72):
                continue
            x, y = transform.transform(first.lon, first.lat)
            if ((x - 1756000) // 1200, (5919600 - y) // 1200) not in keys:
                continue
            if not all(n.location.valid() for n in way.nodes):
                continue
            a, b = zip(*[(n.lon, n.lat) for n in way.nodes])
            x, y = transform.transform(a, b)
            ring = (np.rint(np.column_stack((x, y)) * 20) * 0.05).round(2).tolist()
            tags = {
                k: v
                for k, v in way.tags
                if k.startswith(('building', 'roof', 'facade', 'cladding', 'material'))
                or k
                in (
                    'start_date',
                    'height',
                    'min_height',
                    'levels',
                    'colour',
                    'color',
                    'construction',
                    'layer',
                    'building:levels',
                    'name',
                    'type',
                    'landuse',
                    'amenity',
                    'source',
                    'min_level',
                    'wall',
                    'covered',
                )
            }
            f.write(json.dumps([way.id, ring, tags], ensure_ascii=False, separators=(',', ':')) + '\n')
            count += 1
    print(count)


if __name__ == '__main__':
    extract(sys.argv[1], sys.argv[2])
