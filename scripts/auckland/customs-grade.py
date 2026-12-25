"""Validate the interpolated Customs Street south footway and roof edge."""
import json
import sys
from pathlib import Path
from subprocess import check_output

import laspy
import numpy as np
import shapely as sh


def points(path):
    data = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as source:
        for packet in source.chunk_iterator(250000):
            x = np.asarray(packet.x) - 1756000
            z = 5919600 - np.asarray(packet.y)
            h = np.asarray(packet.z)
            mask = (x > 1440) & (x < 1520) & (z > -1332) & (z < -1248) & (h > 1) & (h < 18)
            if mask.any():
                data.append(np.c_[x[mask], z[mask], h[mask], np.asarray(packet.classification)[mask]])
    return np.vstack(data).T


x, z, h, kind = points(Path(sys.argv[1]))
u, v = np.array([40.8, 14.3]) / np.hypot(40.8, 14.3)
s = (x - 1456.6) * u + (z + 1310.4) * v
d = (z + 1310.4) * u - (x - 1456.6) * v
foot = (kind == 2) & (h < 6) & (s >= -8) & (s < 40) & (d >= 0) & (d < 4)
road = (kind == 2) & (h < 6) & (s >= -4) & (s < 41) & (d >= -13) & (d < -9)
for name, mask in [('footpath', foot), ('carriageway', road)]:
    slope, start = np.polyfit(s[mask], h[mask], 1)
    residual = abs(h[mask] - (start + slope * s[mask]))
    print(name, int(mask.sum()), round(float(start), 3), round(float(slope), 4),
          '90th percentile residual', round(float(np.percentile(residual, 90)), 3))
    assert -.043 < slope < -.036 and 5.12 < start < 5.25
    assert np.percentile(residual, 90) < .11

# A straight line of returns. These are uncategorised as building points,
# so do not treat the entire transparent canopy as a measured roof plane.
rim = (s >= 30) & (s < 42) & (d >= .65) & (d < 1.9) & (h > 6.4) & (h < 12.5)
print('corner rim', int(rim.sum()), np.round(np.percentile(h[rim], [10, 50, 90]), 3))
assert rim.sum() >= 12 and abs(np.median(h[rim]) - 9) < .15

# Check both adjoining volumes against the active page, including the
# whole set of existing buildings. These do not have their own source ID.
root = Path(__file__).resolve().parents[2]
code = """
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from './src/auckland/archive.js'
import {podiumAdditions} from './src/auckland/architecture-podium-additions.js'
const data=readFileSync('Auckland-data/sheets/1_-2.js','utf8').split('"')[3]
const s=unpackSheet(gunzipSync(Buffer.from(data,'base64')))
console.log(JSON.stringify([podiumAdditions,s.b.map(r=>[r[0],r[1]])]))
"""
wings, plans = json.loads(check_output(['node', '--input-type=module', '-e', code], cwd=root))


def polygon(path):
    return sh.Polygon(np.array(path).reshape(-1, 2) * .1 + [1200, -2400])


for site in wings:
    r = site['r']
    p = polygon(r[1])
    assert p.is_valid and dict(plans)[r[0]] == r[1]
    # The existing east canopy and tower meet one decimetre apart
    # along z. Trace the canopy and keep the whole omitted joint within
    # one half grid unit of the neighbouring tower.
    joint = sh.LineString(list(p.exterior.coords)[:2])
    host = polygon(dict(plans)[site['host']])
    assert joint.length > 24 and host.boundary.buffer(.05).covers(joint)
    for bid, path in plans:
        if bid != r[0] and sh.intersects(p, polygon(path)):
            assert p.intersection(polygon(path)).area < .001, bid
    for level, path in [[r[3], r[1]], *r[10]]:
        q = polygon(path)
        assert p.covers(q)
        selection = sh.contains_xy(q.buffer(-.15), x, z)
        sample = h[selection & (kind == (6 if r[10] else 2))]
        print(r[0], round(q.area, 2), len(sample), int(selection.sum()),
              np.round(np.percentile(sample, [10, 50, 85, 90]), 3))

        top = (level + r[2]) / 10
        if not r[10]:
            assert len(sample) > 320 and abs(np.median(sample) - 9.15) < .08
            assert 0 < top - np.median(sample) < .5
        elif level == r[3]:
            assert len(sample) > 850 and abs(np.percentile(sample, 10) - top) < .1
        else:
            assert len(sample) > 400 and abs(np.median(sample) - top) < .15
