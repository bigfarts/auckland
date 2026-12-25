"""Measure five silos and the service loop beside the Manurewa feedmill."""

from argparse import ArgumentParser
import json
from pathlib import Path

import laspy
import numpy as np
from scipy.optimize import least_squares
from shapely import Point, Polygon, contains_xy

# Centre seeds are approximate metres east and south of NZTM (1770300,5899670).
# The first three IDs reference OSM ways. The two positive IDs are LINZ.
seeds = [
    (-1348139783, -7, 11, 11), (-1348139784, -14, -12, 11),
    (-1348139785, 8, -19, 11), (4237817, 8, 25, 5.5), (4237818, -3, 28, 5.5)
]


def read(path):
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
        for g in file.chunk_iterator(250000):
            x = np.asarray(g.x) - 1770300
            z = 5899670 - np.asarray(g.y)
            use = ((abs(x) < 54) & (abs(z) < 58)
                   & (g.classification != 7) & (g.classification != 18))
            rows.append(np.column_stack((x[use], z[use], np.asarray(g.z)[use],
                                         g.point_source_id[use], g.intensity[use])))
    return np.vstack(rows).round(3).T


def check_map(path):
    import osmium as osm
    from pyproj import Transformer

    ids = [1348139783, 1348139784, 1348139785, 849026127, 849026126]
    records = {}
    wanted = osm.filter.IdFilter(ids + [975107557, 962553934])
    for way in osm.FileProcessor(path, osm.osm.WAY).with_filter(wanted):
        assert way.is_closed()
        if way.id == 962553934:
            assert way.tags.get('landuse') == 'industrial' and way.tags.get('name') == 'Tegel Feedmill'
        elif way.id == 975107557:
            assert way.tags.get('highway') == 'service'
        else:
            assert way.tags.get('man_made') == 'silo'
        records[way.id] = [n.ref for n in way.nodes]
    assert len(records) == 7
    source = osm.filter.IdFilter(list({k for loop in records.values() for k in loop}))
    projection = Transformer.from_crs(4326, 2193, always_xy=True)
    nodes = {}
    for node in osm.FileProcessor(path, osm.osm.NODE).with_filter(source):
        e, n = projection.transform(node.location.lon, node.location.lat)
        nodes[node.id] = (e-1770300, 5899670-n)
    factory = Polygon([nodes[k] for k in records[962553934]])
    for key, (_, x, z, radius) in zip(ids, seeds):
        footprint = Polygon([nodes[k] for k in records[key]])
        offset = footprint.centroid.distance(Point(x, z))
        print('OSM', key, 'seed displacement', round(offset, 2))
        assert offset < (3.1 if radius > 6 else 6)
        assert factory.contains(Point(x, z).buffer(radius))


def fit(x, z, y, mask, a, b, r):
    wall = (mask & (y >= 13) & (y <= 30)
            & (abs(np.hypot(x-a, z-b)-r) < 1.25))

    def radial(p):
        return np.hypot(x[wall]-p[0], z[wall]-p[1])-p[2]

    assert wall.sum() > 230
    u, v, radius = least_squares(radial, [a, b, r], loss='cauchy', f_scale=.066).x
    d = np.hypot(x-u, z-v)
    cap = mask & (d < radius-.28) & (y > 29) & (y < 37.55)
    assert cap.sum() > 650
    initial = [37.95, .6] if r > 6 else [33.52, .36]
    peak, slope = least_squares(lambda p: p[0]-p[1]*d[cap]-y[cap], initial,
                                loss='cauchy', f_scale=.034).x
    return np.array([u, v, radius, peak-radius*slope, peak])


def survey(path):
    x, z, y, strip, intensity = read(path)
    assert set(np.unique(strip)) == {2493, 2494}
    frozen = (np.floor(x/2)*3+np.floor(z/2)) % 5 == 1
    angle = -.2989
    u, v = x*np.cos(angle)+z*np.sin(angle), z*np.cos(angle)-x*np.sin(angle)
    # Vertical rays for the caps cannot pass through overhead conveyors.
    # Exclude those corridors by position, independent of measured height.
    outside = ((abs(u+10.3) > 1.7) | (v > 26.34)) & (abs(v+15.43) > 2) & (abs(v-26.2) > 2.8)
    rings, controls = [], []
    for key, a, b, r in seeds:
        result = fit(x, z, y, ~frozen, a, b, r)
        # Cross-check the plan, rim and crest levels with two independent
        # swath fits, keeping the spatially withheld cells out of the result.
        checks = [fit(x, z, y, strip == k, a, b, r) for k in (2493, 2494)]
        assert np.max(np.abs(checks[0]-checks[1])) < .1
        X, Z, R, lip, peak = result
        rings.append([key, *np.rint(result*100).astype(int).tolist()])
        d = np.hypot(x-X, z-Z)
        walls = frozen & (y > 13) & (y < 30) & (abs(d-R) < .62)
        roof = frozen & outside & (y > 29) & (d < R-.35)
        assert walls.sum() > 60 and roof.sum() > 25
        print(key, 'wall', int(walls.sum()), 'roof', int(roof.sum()),
              'swath variation', round(float(np.max(abs(checks[0]-checks[1]))), 3))
        controls.append([key, np.column_stack((x[walls], z[walls])).tolist(),
                         np.column_stack((x[roof], z[roof], y[roof])).tolist()])
    print('Rings', rings)

    # Old 4237601 and 4237610 are completely inside the NE silo.
    # Check the exposed part of 4237602 clear of the drum and both edges.
    drum = Point(8.28, -18.65).buffer(10.95)
    for path in [[(13.9, -13.7), (7.9, -21.1), (10.9, -23.6), (17, -16.1)],
                 [(8.8, -20), (12.3, -15.7), (10, -13.8), (6.5, -18.2)]]:
        assert drum.contains(Polygon(path))
    exposed = Polygon([(11.1, -3.6), (8.8, -10.8), (18.1, -13.8), (20.4, -6.6)])
    clear = exposed.difference(Point(8.28, -18.65).buffer(11.35)).buffer(-.3)
    yard = y[contains_xy(clear, x, z)]
    print('Ground', len(yard), float(yard.min()), float(yard.max()))
    assert len(yard) >= 430 and yard.max() < 13

    for start in (-20, -10, 0, 10):
        ground = (v > start) & (v < start+10) & (y < 13)
        lane = ground & (u > -25.1) & (u < -21.4)
        berm = ground & (u > -28) & (u < -26)
        surface = np.median(intensity[lane])
        edge = np.median(intensity[berm])
        print('West approach', start, int(lane.sum()), int(surface), int(edge))
        assert lane.sum() > 340 and surface < edge*.55
    return controls


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('laz', type=Path)
    parser.add_argument('controls', type=Path)
    parser.add_argument('--pbf', type=Path)
    options = parser.parse_args()
    controls = survey(options.laz)
    if options.pbf:
        check_map(options.pbf)
    options.controls.write_text(json.dumps(controls, separators=(',', ':'))+'\n')
