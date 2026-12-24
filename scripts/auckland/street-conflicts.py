"""Find potential through-route conflicts in a regional outline audit.

Run after outline-report.py. Output is a queue for review, never an edit.
In particular a laser survey can be newer than the covering photograph.
"""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
import shapely as sh

from open_ground import signature
from open_paving import sheet
from street_openings import crossing


def candidates(folder):
    # Include small sheds below the report's usual 15-cell sample cutoff.
    weak = {}
    for key, rows in map(json.loads, (folder / 'laser.jsonl').open()):
        for ident, stamp, total, valid, tall, *_ in rows:
            if ident > 0 and total == valid and total >= 10 and tall < .22 * total:
                weak[ident] = stamp
    older = {}
    for ident, stamp, _, date, changed, _, _, _, gap, fit in map(json.loads, (folder / 'matched.jsonl').open()):
        if weak.get(ident) == stamp and date == 2017 and changed < 2025 and gap <= 8 and fit >= 9500:
            older[ident] = stamp
    for key, rows in map(json.loads, (folder / 'pages.jsonl').open()):
        wanted = [r for r in rows if older.get(r[0]) == r[1] and r[2] in (1, 9) and
                  not r[6] and not r[7] and not r[9]]
        if not wanted:
            continue
        page = sheet(key)
        raw = {r[0]: r for r in page['b']}
        addresses = sh.STRtree([sh.Point(*q[:2]) for q in page.get('d', [])])
        links = [t for t in page.get('r', []) if not t[4] & 14 and len(t[7]) >= 4 and
                 t[1] in (*range(1, 15), 21)]
        roads = sh.STRtree([sh.LineString(np.reshape(t[7], (-1, 2)) * .05) for t in links])
        for row in wanted:
            ident, stamp, kind = row[:3]
            b = raw.get(ident)
            if not b or b[3:] not in ([30, 30, 0, 9, 1, 0], [32, 50, 0, 1, 1, 1], [32, 50, 0, 1, 1, 2]):
                continue
            plan = sh.Polygon(np.reshape(row[8], (-1, 2)) * .1)
            if not plan.is_valid or not 9 < plan.area < 600:
                continue
            if len(addresses.query(plan, predicate='dwithin', distance=.79)):
                continue
            for j in roads.query(plan, predicate='intersects'):
                t = links[j]
                result = crossing(plan, kind, roads.geometries[j], t[2] * .005)
                if result:
                    digest = signature([t[1], t[2], t[4], len(t[7]), *t[7]])
                    yield [key, ident, stamp, kind, t[0], digest, t[1], t[6], *result]


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path)
    for row in sorted(candidates(cli.parse_args().folder)):
        print(json.dumps(row, ensure_ascii=False))
