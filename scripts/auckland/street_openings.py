"""Validate reviewed older outlines on sealed street and path corridors.

These checks can veto an observation. They cannot infer demolition from low
laser returns. Inspect the separate native photographs in street-openings.md.
"""
from argparse import ArgumentParser
from pathlib import Path
import gzip
import json

import cv2
import numpy as np
import shapely as sh

from estate_grounds import alignment, check_history, native, read_active, samples
from open_ground import signature
from open_paving import outlines, sheet

records = Path(__file__).with_name('street-openings.json')


def geometry(key, old, way, digest):
    ident, _, kind = old[:3]
    assert ident > 0 and kind in (1, 9) and not any(old[k] for k in (6, 7, 9))
    origin = np.asarray(key.split('_'), int) * 1200

    def path(data, scale):
        return np.reshape(data, (-1, 2)) * scale + origin

    page = sheet(key)
    source = next(r for r in page['b'] if r[0] == ident)
    assert source[3:] in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1], [32, 50, 0, 1, 1, 2])
    former = sh.Polygon(path(old[8], .1))
    assert former.is_valid and 9 < former.area < 600
    assert sh.Polygon(path(source[1], .1)).equals(former)
    assert all(former.distance(sh.Point(origin + d[:2])) > .79 for d in page.get('d', []))
    road, = [r for r in page['r'] if r[0] == way and len(r[7]) >= 4 and
             signature([r[1], r[2], r[4], len(r[7]), *r[7]]) == digest]
    assert not road[4] & 14 and road[1] in (*range(1, 15), 21)
    line = sh.LineString(path(road[7], .05))
    width = road[2] * .005
    result = crossing(former, kind, line, width)
    assert result
    return former, line, source[8], road[1], *result


def crossing(former, kind, line, width):
    through = former.buffer(-.45).intersection(line).length
    coverage = former.intersection(line.buffer(width, cap_style='flat')).area / former.area
    # Small sheds can occupy the driving lane even where only a corner
    # reaches the centreline. Require almost the entire shed inside it.
    if through >= 1.75 or kind == 9 and (through >= 1.4 or former.area < 16 and coverage >= .75):
        return round(1000 * through), round(1000 * coverage)


def lidar(folder, tile, former, line):
    h, x, z = samples(folder, tile, former.bounds)
    inside = sh.contains_xy(former, x + .5, z + .5)
    route = inside & sh.contains_xy(line.buffer(1), x + .5, z + .5)
    low = abs(h) <= .35
    high = h > 2.15
    # A new building alongside the road can occupy a sliver of the old
    # lot. Separate any high return joined to substantial exterior relief.
    _, labels = cv2.connectedComponents(high.astype('u1'), connectivity=8)
    connected = np.bincount(labels[~inside], minlength=int(labels.max()) + 1)[labels] >= 8
    total = inside.sum()
    flat = (inside & low).sum()
    tall = (inside & high).sum()
    central = route.sum()
    ground = (route & low).sum()
    other = (inside & high & ~connected).sum()
    peak = round(1000 * float(abs(h[route]).max())) if central else None
    assert total >= 10 and flat >= .50 * total and tall <= .21 * total
    # Parking bays can contain a van and a tree crown alongside an open
    # aisle. Require a completely flat transect in this case.
    assert flat >= .68 * total or central >= 8 and peak <= 100 and not other
    assert other <= max(1, .05 * total)
    assert central >= 2 and ground >= .80 * central and peak <= 2150
    return [int(q) for q in (total, flat, tall, central, ground, peak, other)]


def neighbours(former, line, nearby):
    permitted = {'house', 'yes', 'terrace', 'apartments', 'semidetached_house', 'detached', 'residential'}
    occupied = 0
    owners = []
    for way, plan, tags in nearby:
        if former.distance(plan) >= .70:
            continue
        assert plan.is_valid and plan.area > 30 and plan.distance(line) >= 1
        assert tags.get('building') in permitted
        assert not any(k in tags for k in ('name', 'amenity', 'shop', 'building:part', 'construction'))
        occupied += former.intersection(plan).area
        owners.append(way)
    assert occupied <= .23 * former.area
    return sorted(owners)


def check_neighbours(file, sites):
    # Read the complete closed-way source, including garages and service
    # structures. A filtered list of residential ways would hide conflicts.
    index = sh.STRtree([s[1] for s in sites])
    nearby = [[] for _ in sites]
    for line in gzip.open(file):
        way, ring, tags = json.loads(line)
        if tags.get('building') == 'no':
            continue
        x, y = zip(*ring)
        extent = sh.box(min(x) - 1756000.71, 5919599.29 - max(y),
                        max(x) - 1755999.29, 5919600.71 - min(y))
        close = index.query(extent)
        if len(close):
            plan = sh.Polygon((np.asarray(ring) - [1756000, 5919600]) * [1, -1])
            for i in close:
                nearby[i].append((way, plan, tags))
    for (r, former, line), others in zip(sites, nearby):
        assert neighbours(former, line, others) == r[22], r[1]


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    for name in ('plans', 'survey', 'ways', 'work'):
        cli.add_argument(name, type=Path)
    cli.add_argument('--download-bytes', type=int, default=0)
    args = cli.parse_args()
    cv2.setNumThreads(1)
    review = json.loads(records.read_text())
    active = read_active(args.plans, {r[0] for r in review})
    reader = alignment.api.Native(args.work / 'native', args.download_bytes)
    sites = []
    for start in range(0, len(review), 70):
        work = args.work / str(start)
        work.mkdir(parents=True, exist_ok=True)
        batch = review[start:start + 70]
        history = outlines(work, batch)
        for r in batch:
            key, ident, stamp, kind, way, digest = r[:6]
            old = active[key][ident]
            assert old[:3] == [ident, stamp, kind]
            former, line, form, road, depth, coverage = geometry(key, old, way, digest)
            assert list(check_history(ident, history[ident], former)) == r[6:8]
            assert native(reader, work, key, old) == r[9], ident
            assert lidar(args.survey, r[8], former, line) == r[10:15] + r[17:19], ident
            if r[11] < r[10] * .68:
                assert road == 21
            if 0 < depth < 1750 and coverage < 750:
                assert r[11] == r[10]
            assert [form, road, depth, coverage] == [r[16], *r[19:22]]
            sites.append((r, former, line))
    check_neighbours(args.ways, sites)
    print(len(sites), 'reviewed former outlines')
