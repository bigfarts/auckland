"""One measured MainFeeds grain group. Fit swath 2390, hold back all of 2490."""

from argparse import ArgumentParser
from importlib import import_module
import json
from pathlib import Path

import laspy
import numpy as np
import osmium as osm
from pyproj import Transformer
from shapely import Polygon, Point

ring = import_module('silo-survey').ring
origin = (9730, 17792)
# Building ID, silo polygon, centre and radius seeds read from the archive.
seeds = [
    (4080412, 832824896, -17.85, 8.16, 7.8),
    (4079978, 832824897, 19.24, -7.75, 7.8),
    (4080414, 832824898, -4.00, 9.27, 5.22),
    (4079976, 832824899, 6.36, 4.70, 5.22),
    (4079972, 832824900, 1.91, -6.60, 5.22),
    (4079974, 832824901, -8.55, -2.13, 5.22),
]


def grain_plans(path):
    records = {}
    ids = [s[1] for s in seeds] + [849161197]
    for way in osm.FileProcessor(path, osm.osm.WAY).with_filter(osm.filter.IdFilter(ids)):
        tags = way.tags
        assert way.is_closed()
        if way.id == 849161197:
            assert tags.get('man_made') == 'works' and tags.get('name') == 'MainFeeds'
        else:
            assert tags.get('man_made') == 'silo' and tags.get('crop') == 'grain'
        records[way.id] = [n.ref for n in way.nodes]
    source = osm.filter.IdFilter(list({k for loop in records.values() for k in loop}))
    projection = Transformer.from_crs(4326, 2193, always_xy=True)
    nodes = {}
    for node in osm.FileProcessor(path, osm.osm.NODE).with_filter(source):
        e, n = projection.transform(node.location.lon, node.location.lat)
        nodes[node.id] = (e-1756000-origin[0], 5919600-n-origin[1])
    return {k: Polygon([nodes[n] for n in loop]) for k, loop in records.items()}


def swaths(path):
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
        for g in file.chunk_iterator(250000):
            x = np.asarray(g.x) - (1756000+origin[0])
            z = 5919600-origin[1] - np.asarray(g.y)
            y = np.asarray(g.z)
            mask = ((abs(x) < 45) & (abs(z) < 54) & (y > 16) & (y < 65)
                    & (g.classification != 7) & (g.classification != 18))
            rows.append(np.column_stack((x[mask], z[mask], y[mask], g.point_source_id[mask])))
    data = np.vstack(rows)
    return tuple(data[data[:, 3] == layer, :3] for layer in (2390, 2490))


def mill(rows):
    # Take the line through the two large caps as the x axis. Examine the
    # upper front wall and east returns, excluding the western junction.
    t = np.arctan2(-15.847, 36.732)
    c, s = np.cos(t), np.sin(t)
    x, z = ((rows[:, :2] - [0, .285]) @ [[c, -s], [s, c]]).T
    y = rows[:, 2]
    front = (x > 12) & (x < 22.78) & (z > -26) & (z < -23.8)
    east = (x > 22) & (x < 26) & (z > -38.7) & (z < -25)
    wall = rows[(front | east) & (y > 34) & (y < 51), :2]
    # Test the separated layers directly. A solid triangular wall in
    # the middle of this strip would hide the visible lower roof.
    link = y[(x > 7.96) & (x < 11) & (z > -21.7) & (z < -13)]
    belt = np.histogram(link, [31, 34, 47, 51, 54])[0]
    print('Mill wall', len(wall), 'lower roof / open / transfer / high roof', belt)
    assert len(wall) > 370 and min(belt[::2]) > 120 and not any(belt[1::2])
    return wall.round(3).tolist()


def survey(path, pbf):
    plans = grain_plans(pbf)
    q, check = swaths(path)
    rings, controls = [], []
    for key, way, u, v, radius in seeds:
        low = 36 if radius < 6 else 43
        p, (lip, peak) = ring(q, (key, u, v, radius, 23, low))
        x, z, r = p
        assert np.hypot(x-u, z-v) < 1 and abs(radius-r) < .4
        assert .54 < (peak-lip)/r < .61
        disc = Point(x, z).buffer(r, quad_segs=24)
        plan = plans[way]
        overlap = plan.intersection(disc).area / plan.union(disc).area
        assert overlap > .70 and plans[849161197].contains(disc)
        rings.append([key, *np.rint(np.r_[p, lip, peak]*100).astype(int).tolist()])
        # A wide radial belt, narrower than any gap between the shells.
        d = np.hypot(check[:, 0]-x, check[:, 1]-z)
        h = check[:, 2]
        wall = check[(abs(d-r) < .62) & (h >= 23) & (h < low)]
        # Surface rays inside the cap, below any horizontal conveyor.
        # Retain vents and junctions. No residual filter is applied.
        cap = check[(d < r-.35) & (h >= low) & (h < peak+.6)]
        print(key, 'map overlap', round(overlap, 3), 'wall', len(wall), 'cap', len(cap))
        assert len(wall) > 115 and len(cap) > 500
        controls.append([key, wall.round(3).tolist(), cap.round(3).tolist()])
    mill(q)
    return [dict(origin=origin, grounded=True, rings=rings)], controls, mill(check)


if __name__ == '__main__':
    parser = ArgumentParser()
    for name in ('laz', 'pbf', 'plans', 'controls', 'wall'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    sites, samples, sides = survey(args.laz, args.pbf)
    for dest, data in [(args.plans, sites), (args.controls, samples), (args.wall, sides)]:
        dest.write_text(json.dumps(data, separators=(',', ':')) + '\n')
