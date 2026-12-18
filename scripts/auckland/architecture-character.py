"""Derive building-scale period priors from Auckland's public character areas.

    python -B scripts/auckland/architecture-character.py /path/to/survey/cache
    python -B scripts/auckland/architecture-character.py /path/to/cache --source=overlay.json

The optional source is the original ArcGIS JSON query result, in NZTM2000.
Re-run after changes to the surveyed building outlines. The result is a
spatial index of architectural families at occupied building centres. The
application needs neither property identities nor the planning polygons.

Plans and Places, Auckland Council, July 2026. CC BY 4.0.
https://www.arcgis.com/home/item.html?id=6c404be274c94f8e972f97d585df1751
https://creativecommons.org/licenses/by/4.0/
Auckland Unitary Plan Schedule 15, sections 15.1.6–15.1.8.
"""
from argparse import ArgumentParser
from base64 import b64decode, b64encode
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import struct

import numpy as np
import requests
import shapely

PROJECT = Path(__file__).resolve().parents[2]
DATA = PROJECT / 'Auckland-data' / 'sheets'
DEST = PROJECT / 'src' / 'auckland' / 'architecture-character-data.js'
URL = ('https://services1.arcgis.com/n4yPwebTjJCmXB6W/arcgis/rest/services/'
       'Special_Character_Areas_Overlay_Residential_and_Business/FeatureServer/0/query')
QUERY = dict(where='1=1', outFields='TYPE,NAME,SCHEDULE', returnGeometry='true',
             outSR=2193, geometryPrecision=2, f='json')
# Group areas by their documented built character. Every property in
# the same family uses the same period weighting and detailing rules.
FAMILIES = {
    1: [2, 45, 46, 47],           # urban timber villas and early bungalows
    2: [3, 4],                    # isthmus garden suburbs
    3: [1, 39, 42],               # early townships and roads
    4: [38, 41, 44],              # Californian bungalow, cottage bungalow
    5: [36],                      # post-war modernist houses
    6: [43],                      # railway-worker kit cottages
    7: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 25, 34, 35],
    8: [7, 27, 28, 33],           # early commercial townships
    9: [29, 37, 40],              # transitional tram suburbs
}
STYLE = {kind: group for group, kinds in FAMILIES.items() for kind in kinds}


def areas(path):
    if not path.exists():
        response = requests.get(URL, params=QUERY, timeout=90)
        response.raise_for_status()
        raw = response.json()
        if not raw.get('features') or raw.get('exceededTransferLimit'):
            raise ValueError('Missing or truncated character area response')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(response.content)
    layer = json.loads(path.read_bytes())
    if layer['spatialReference']['wkid'] != 2193 or layer.get('exceededTransferLimit'):
        raise ValueError('Expected a complete Auckland Council NZTM2000 overlay')
    polygons, styles = [], []
    for feature in layer['features']:
        family = STYLE[feature['attributes']['TYPE']]
        edges = shapely.MultiLineString(feature['geometry']['rings'])
        geometry = shapely.make_valid(shapely.build_area(edges))
        if geometry.is_empty:
            raise ValueError('Unexpected empty character area')
        polygons.append(geometry)
        styles.append(family)
    return shapely.STRtree(polygons), np.asarray(styles, dtype=np.uint8)


def buildings(path):
    packet = gzip.decompress(b64decode(path.read_bytes().split(b'"')[3]))
    magic, i, j, _, size = struct.unpack_from('<4siiII', packet)
    if magic != b'AKL2':
        raise ValueError(f'Unexpected format in {path}')
    items = []
    for record in json.loads(packet[-size:])['b']:
        if record[6] not in (1, 2, 3, 4, 5, 6, 8):
            continue
        x, z = record[1][::2], record[1][1::2]
        if not x:
            continue
        # Match world.pathBounds exactly. Retain twentieths of a metre so
        # equivalent JS floating-point calculations round into the same bin.
        items.append((i * 24000 + min(x) + max(x), j * 24000 + min(z) + max(z)))
    return np.asarray(items, dtype=np.int64)


def collect(index, codes):
    pages = defaultdict(dict)
    counts = Counter()
    conflict = 0
    repack = []
    for path in sorted(DATA.glob('*.js')):
        i, j = map(int, path.stem.split('_'))
        a, c = i * 1200 + 1756000, 5919600 - j * 1200
        box = shapely.box(a - 8, c - 1208, a + 1208, c + 8)
        if not len(index.query(box, predicate='intersects')):
            continue
        xy = buildings(path)
        if not len(xy):
            continue
        pts = shapely.points(1756000 + xy[:, 0] * .05, 5919600 - xy[:, 1] * .05)
        selected, matches = index.query(pts, predicate='covered_by')
        if len(selected):
            repack.append(path.stem)
        for (x, z), code in zip(xy[selected] // 40, codes[matches]):
            cell = (int(x // 600), int(z // 600))
            page = pages[cell]
            k = int((z % 600) * 600 + x % 600)
            if k in page and page[k] != code:
                conflict += 1
            page[k] = min(page.get(k, 99), int(code))
            counts[int(code)] += 1
    print('Joined buildings', sum(counts.values()), 'conflicting bins', conflict)
    print('Profiles', dict(sorted(counts.items())))
    print('Repack', ','.join(repack))
    return pages


def encode(page):
    data = bytearray()
    previous = 0
    for offset, style in sorted(page.items()):
        field = 16 * (offset - previous) + style
        previous = offset
        while field >= 128:
            data.append(128 + (field & 127))
            field >>= 7
        data.append(field)
    return b64encode(data).decode('ascii')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--source', type=Path)
    args = parser.parse_args()
    index, codes = areas(args.source or args.cache / 'special-character-areas.json')
    pages = collect(index, codes)
    if not pages:
        raise ValueError('No occupied sites found. Generate Auckland-data/sheets first.')
    lines = [
        '// Generated by scripts/auckland/architecture-character.py.',
        '// Building-centre style priors derived from Auckland Council, July 2026.',
        '// CC BY 4.0. See public/credits.txt for source, changes and attribution.',
        'export const characterData={',
    ]
    for (i, j), page in sorted(pages.items()):
        lines.append(f"  '{i}_{j}':'{encode(page)}',")
    lines.append('}')
    DEST.write_text(chr(10).join(lines) + chr(10), encoding='utf-8')
    print(len(pages), 'occupied cells,', DEST.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
