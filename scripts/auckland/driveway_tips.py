"""Extract unshared ends of actual OSM private driveways, after osm.py."""
from collections import Counter
import gzip
import json
import math

from common import E, N


def ways(cache):
    with gzip.open(cache / 'ways.gz') as stream:
        for row in stream:
            if b'"highway"' in row:
                yield json.loads(row)


def driveway(tags):
    # The packed k21 layer also contains parking aisles and service
    # lanes. Resolve the usage from OSM before joining it to the archive.
    return (tags['highway'] == 'service' and tags.get('service') == 'driveway'
            and tags.get('area') != 'yes' and tags.get('bridge', 'no') == 'no'
            and tags.get('tunnel', 'no') == 'no' and tags.get('layer', '0') == '0'
            and tags.get('surface', '') in ('', 'paved', 'asphalt', 'concrete', 'paving_stones')
            and tags.get('access') not in ('no', 'customers', 'delivery')
            and tags.get('motor_vehicle') != 'no' and tags.get('vehicle') != 'no')


def terminals(cache):
    # Count all highway vertices, even for paths omitted by the packer.
    # A turning point, gate shared by two ways or junction is not a door.
    tips = Counter()
    source = []
    for way, line, tags in ways(cache):
        if not driveway(tags) or len(line) < 2 or line[0] == line[-1]:
            continue
        source.append((way, line))
        tips[tuple(line[0])] = tips[tuple(line[-1])] = 0
    for _, line, _ in ways(cache):
        for p in line:
            k = tuple(p)
            if k in tips:
                tips[k] += 1

    for way, line in source:
        for seq in (line, line[::-1]):
            if tips[tuple(seq[0])] != 1:
                continue
            x0, y0 = seq[0]
            short = long = None
            for x, y in seq[1:]:
                d = math.hypot(x-x0, y-y0)
                if d < 1.2:
                    continue
                long = [(x-x0)/d, (y0-y)/d]
                short = short or long
                if d >= 4:
                    break
            if long and d >= 3.2:
                yield [way, x0-E, N-y0, *short, *long]
