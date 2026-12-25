"""Synthetic cap probes independent of cached LAS and DSM files."""

from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
from stack_more import accepted, cap_window, sampled

row = [-155000000111, 1756000, 5919600, 0.8, 0.6, 15, 0]
u, v = np.meshgrid(np.arange(-7, 8) * 0.244, np.arange(-6, 7) * 0.257)
a, b = 0.8 * u - 0.6 * v, 0.6 * u + 0.8 * v
keep = np.hypot(a, b) < 2.07
a, b = a[keep], b[keep]
height = 15 + 0.17 * a - 0.2 * b
cloud = np.column_stack([1756000 + a, 5919600 - b, height,
                         np.full(len(a), 6), np.ones(len(a))])
valid = cap_window(row, cloud)
assert sampled(valid)

for radius in [0, 0.69]:
    # Any high return, including an unclassified later echo, vetoes
    # the nearby plane independently of the count of low returns.
    point = [1756000 + radius, 5919600, 15.84, 1, 2]
    assert not sampled(cap_window(row, np.vstack([cloud, point])))

later = cloud.copy()
later[:, 4] = 2
assert not sampled(cap_window(row, later))
one_side = cloud.copy()
one_side[(0.8 * a + 0.6 * b) > 0, 4] = 2
assert not sampled(cap_window(row, one_side))
wrong_height = row.copy()
wrong_height[5] += 0.5
assert not sampled(cap_window(wrong_height, cloud))
assert cap_window(row, cloud[:5]) is None

grid = [1, 0, 0.05, 0.05, 0.13, 0.04, 0.26, 134, 8, 4, 0, 1, 0.12, 1, 9]
assert accepted(row[0], grid, 'survey', valid, False) == 'laser'
assert accepted(row[0], grid, None, None, True) == 'grid'
assert not accepted(row[0], grid, 'survey', None, True)
assert not accepted(-row[0], grid, None, None, True)
for column, veto in [(0, 0), (2, 0.7), (9, 23), (11, 0), (12, 0.4), (13, 0), (14, 25)]:
    high = grid.copy()
    high[column] = veto
    assert not accepted(row[0], high, 'survey', valid, True)
print('Cap support, return and grid vetoes passed')

# Replaying a strip extension only adds a direct observation. Never let
# a previously unseen grid site slip in, or erase a recorded fitting.
from tempfile import TemporaryDirectory
import json
from stack_more import pack


def proof(fid, plant=0, tile='survey', stamp=543212):
    site = [fid, plant, 17.5, 32.5, 1, 0, 17, 3.1, stamp, 0]
    return ('-2_1', site, grid, tile, valid if tile else None, True, True, True)


with TemporaryDirectory() as root:
    parent, dest, report = [Path(root) / f for f in ('earlier.js', 'new.js', 'proof.json')]
    parent.write_text('export const extraRoofs={"-2_1":[[-155000000110,81792]]}\n')
    pack([proof(-155000000110), proof(row[0]), proof(-155000000112, tile=None)],
         dest, report, parent)
    assert json.loads(dest.read_text().split('export const extraRoofs=')[1]) == {
        '-2_1': [[row[0], 543212], [-155000000110, 81792]]}
    assert [r[1][0] for r in json.loads(report.read_text())] == [row[0]]
    saved = dest.read_bytes()
    try:
        pack([proof(row[0]), proof(-155000000113, plant=13)], dest, previous=parent)
    except ValueError as error:
        assert 'Existing fixture' in str(error)
    else:
        raise AssertionError('A known stack was suppressed')
    assert dest.read_bytes() == saved
print('Cumulative surface checks preserve previous signatures and halt on positive controls')
