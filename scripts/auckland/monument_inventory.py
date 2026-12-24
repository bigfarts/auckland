"""Write a review list of mapped monuments on hosted sheets, never a spawn list.

Input is Geofabrik's NZ .osm.pbf. Requires osmium, pyproj, shapely.
Map records © OpenStreetMap contributors, Open Database License 1.0.
"""
import argparse
from collections import Counter
import csv
from math import floor
from pathlib import Path

import osmium
from pyproj import Transformer
from shapely.geometry import LineString, Polygon


fields = ('name name:mi name:en alt_name historic tourism memorial artwork_type man_made '
          'amenity height material start_date wikidata location indoor access building').split()
covered = {'w188726506', 'w188726534', 'n1225171553', 'w958058632'}
measured = {
    'n630951303': 'three lamps',
    'n8886497250': 'beacon', 'n7286960255': 'howick', 'w809880082': 'manurewa',
    'n6313709579': 'clevedon', 'n7821482188': 'clevedon tablet',
    'n10129314308': 'drury', 'n7189931349': 'waiuku',
}


def candidate(tags):
    return ('artwork_type' in tags or 'memorial' in tags or tags.get('tourism') == 'artwork'
            or tags.get('historic') in ('monument', 'memorial', 'wayside_cross', 'wayside_shrine')
            or tags.get('man_made') in ('obelisk', 'statue', 'sculpture', 'monument')
            or tags.get('amenity') == 'fountain')


def review(key, tags):
    if key in covered:
        return 'existing site'
    if key in measured:
        return 'measured ' + measured[key]
    kind = tags.get('memorial') or tags.get('artwork_type')
    if kind in ('plaque', 'blue_plaque', 'mural', 'graffiti', 'bench', 'mosaic', 'tilework'):
        return 'exclude surface or furniture'
    if tags.get('indoor') == 'yes' or tags.get('location') == 'indoor':
        return 'exclude interior'
    if kind in ('statue', 'bust', 'sculpture', 'pouwhenua') or tags.get('tourism') == 'artwork':
        return 'artwork needs individual review'
    if tags.get('building') or kind == 'gate':
        return 'check existing building or gate'
    if tags.get('amenity') == 'fountain':
        return 'check water feature'
    return 'check form and site'


def centre(coords):
    if len(coords) == 1:
        return coords[0]
    if len(coords) > 3 and coords[0] == coords[-1]:
        return Polygon(coords).centroid.coords[0]
    return LineString(coords).centroid.coords[0]


def inventory(pbf, sheets):
    nz = Transformer.from_crs(4326, 2193, always_xy=True)
    hosted = {p.stem for p in sheets.glob('*.js')}
    rows = []

    def add(key, pt, tags):
        lon, lat = pt
        east, north = nz.transform(lon, lat)
        x, z = east - 1756000, 5919600 - north
        sheet = f'{floor(x/1200)}_{floor(z/1200)}'
        if sheet in hosted:
            rows.append(dict(id=key, sheet=sheet, x=round(x, 2), z=round(z, 2),
                             lat=round(lat, 7), lon=round(lon, 7), review=review(key, tags), **tags))

    # Resolve only the node references actually needed. The centroid
    # of an outline or its longest outer member is a search hint.
    ways, refs, relations = {}, {}, {}
    keys = ('historic', 'tourism', 'artwork_type', 'memorial', 'man_made', 'amenity')
    for obj in osmium.FileProcessor(pbf).with_filter(osmium.filter.KeyFilter(*keys)):
        if not candidate(obj.tags):
            continue
        tags = {k: obj.tags[k] for k in fields if k in obj.tags}
        if obj.is_node():
            add('n'+str(obj.id), (obj.location.lon, obj.location.lat), tags)
        elif obj.is_way():
            nodes = [n.ref for n in obj.nodes]
            ways[obj.id] = nodes, tags
            refs.update(dict.fromkeys(nodes))
        else:
            outer = [m.ref for m in obj.members if m.type == 'w' and m.role == 'outer']
            relations[obj.id] = outer, tags
    missing = {w for ws, _ in relations.values() for w in ws if w not in ways}
    if missing:
        for obj in osmium.FileProcessor(pbf, osmium.osm.WAY).with_filter(osmium.filter.IdFilter(missing)):
            nodes = [n.ref for n in obj.nodes]
            ways[obj.id] = nodes, None
            refs.update(dict.fromkeys(nodes))
    for obj in osmium.FileProcessor(pbf, osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs.keys())):
        refs[obj.id] = obj.location.lon, obj.location.lat
    for key, (nodes, tags) in ways.items():
        if tags and nodes and all(refs[n] for n in nodes):
            add('w'+str(key), centre([refs[n] for n in nodes]), tags)
    for key, (outer, tags) in relations.items():
        nodes = max((ways[w][0] for w in outer if w in ways), key=len, default=[])
        if nodes and all(refs[n] for n in nodes):
            add('r'+str(key), centre([refs[n] for n in nodes]), tags)
    return sorted(rows, key=lambda r: r['x']**2 + r['z']**2)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('pbf', type=Path)
    cli.add_argument('csv', type=Path)
    cli.add_argument('--sheets', type=Path, default=Path('Auckland-data/sheets'))
    args = cli.parse_args()
    rows = inventory(args.pbf, args.sheets)
    with args.csv.open('w', newline='', encoding='utf-8') as out:
        writer = csv.DictWriter(out, ['id', 'sheet', 'x', 'z', 'lat', 'lon', 'review', *fields])
        writer.writeheader()
        writer.writerows(rows)
    print(len(rows), 'OSM features', Counter(r['review'] for r in rows))
